/**
 * Sends the Feedback and Review survey emails from the Hamilton Pinto account, in two waves.
 * Called by GET /api/feedback/send (Vercel Cron, vercel.json) only inside each wave's window, so
 * nothing goes out before the date Hamilton approved. Move a wave by changing its date here and
 * its cron line in vercel.json together. FEEDBACK_ENABLED=false stops every send.
 *
 * Who: contacts tagged strategy-session-registered (Monday group) or strategy-session (1:1s).
 * Skipped: no email, bounced, unsubscribed/opted out, tagged feedback-do-not-ask.
 * Reminder: only people without feedback-responded (that tag is written by this site the moment
 * they answer through their personal link, not by a CRM trigger).
 * Each send is recorded as a tag first, so nothing goes out twice.
 */
import * as crm from "@/lib/booking/crm-api";
import { groupInvite, oneOnOneInvite, reminder, render } from "./emails";
import { RESPONDED_TAG } from "./submit";
import { feedbackEnabled, feedbackUrl } from "./token";

const GROUP = "strategy-session-registered";
const ONE_ON_ONE = "strategy-session";
const DO_NOT_ASK = "feedback-do-not-ask";
const MIN = 60_000;
/** Stop early enough that a run is never cut off between recording a tag and sending */
const RUN_BUDGET = 200_000;

export const waves = [
  { id: "invite", tag: "feedback-sent-invite", at: Date.parse("2026-12-22T10:00:00-08:00"), windowMin: 120 },
  { id: "reminder", tag: "feedback-sent-reminder", at: Date.parse("2026-12-28T10:00:00-08:00"), windowMin: 120 },
] as const;

type Raw = crm.Contact & {
  emailBounced?: unknown;
  unsubscribed?: unknown;
  dnd?: unknown;
  emailConsent?: unknown;
};

/** True when the person must not get a survey email */
export function blocked(c: Raw) {
  const t = c.tags ?? [];
  if (!c.email || t.includes(DO_NOT_ASK) || t.some((x) => /unsubscribe/i.test(x))) return true;
  if (c.emailBounced || c.unsubscribed || c.dnd === true) return true;
  return /opted.?out|unsubscribed|revoked/i.test(JSON.stringify(c.emailConsent ?? ""));
}

/**
 * Everyone tagged for the group or a 1:1, one email per person: some people have two records
 * (a typo'd or second address), so records with the same full name are merged and the one with
 * the most history (tags) is kept.
 */
export async function audience() {
  const byId = new Map<string, Raw>();
  for (const tag of [ONE_ON_ONE, GROUP]) for (const c of await crm.listContactsByTag(tag)) byId.set(c.id, c);
  const byPerson = new Map<string, Raw>();
  for (const c of byId.values()) {
    const name = `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim().toLowerCase().replace(/\s+/g, " ");
    const key = name || c.email?.toLowerCase() || c.id;
    const kept = byPerson.get(key);
    if (!kept || (c.tags?.length ?? 0) > (kept.tags?.length ?? 0)) byPerson.set(key, c);
  }
  return [...byPerson.values()];
}

function pickEmail(c: Raw, wave: (typeof waves)[number]) {
  if (wave.id === "reminder") return reminder;
  return (c.tags ?? []).includes(ONE_ON_ONE) ? oneOnOneInvite : groupInvite;
}

async function run(now: number) {
  const report = { wave: "", sent: 0, skipped: 0, failed: 0 };
  if (!feedbackEnabled()) return report;
  const wave = waves.find((w) => now >= w.at && now < w.at + w.windowMin * MIN);
  if (!wave) return report;
  report.wave = wave.id;
  const needs = (c: Raw) => {
    const t = c.tags ?? [];
    if (blocked(c) || t.includes(wave.tag)) return false;
    if (wave.id === "reminder" && (t.includes(RESPONDED_TAG) || !t.includes(waves[0].tag))) return false;
    return true;
  };
  const began = Date.now();
  for (const row of await audience()) {
    if (Date.now() - began > RUN_BUDGET) break; // the next run carries on
    if (!needs(row)) {
      report.skipped++;
      continue;
    }
    try {
      // Fresh copy, so an overlapping run can't double-send
      const c = (await crm.getContact(row.id)) as Raw;
      if (!needs(c)) {
        report.skipped++;
        continue;
      }
      const before = c.tags ?? [];
      await crm.updateContact(c.id, { tags: [...new Set([...before, wave.tag])] });
      try {
        await crm.sendEmail({ to: c.email!, ...render(pickEmail(c, wave), c.firstName ?? "", feedbackUrl(c.id)) });
        report.sent++;
      } catch (err) {
        await crm.updateContact(c.id, { tags: before }).catch(() => {});
        throw err;
      }
    } catch (err) {
      report.failed++;
      console.error("[feedback] email failed", row.id, String(err));
    }
  }
  return report;
}

type Report = Awaited<ReturnType<typeof run>>;
let current: Promise<Report> | null = null;

/** One run at a time per server; a call during a run gets that run's result */
export function sendFeedbackEmails(): Promise<Report> {
  if (current) return current;
  const p = run(Date.now());
  current = p;
  const done = () => {
    if (current === p) current = null;
  };
  p.then(done, done);
  return p;
}
