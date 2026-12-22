/**
 * Emails for the upcoming Monday Strategy Session: confirmation, host alert and reminders. The site sends
 * them because the CRM's form trigger stops firing and its "Send Email" step drops the subject line.
 * Keep the CRM's own strategy registration and reminder workflows off, or people get two of each.
 *
 * Who, all in the Hamilton Pinto account:
 *  - registered through /strategy for this session: confirmation, then reminders
 *  - registered for any past Monday (strategy-session-registered): reminders only, their seat carries over
 * Skipped: bounced, unsubscribed or opted out.
 * Dates and tags: plan.ts. Each send is recorded as a tag first, so nothing goes out twice.
 */
import data from "../../../scripts/strategy/sessions.json";
import * as crm from "@/lib/booking/crm-api";
import { blocked } from "@/lib/feedback/send";
import { render } from "./emails";
import { COHORT, PROFILE_THANKS, nextMail, onePerPerson, planFor, tagsFor, type MailId, type Session } from "./plan";

const session = (data.sessions as Session[]).find((s) => s.status === "upcoming")!;
export const plan = planFor(session);

const HOST_EMAIL = "hpintojr@gmail.com";
/** The CRM form that /strategy used through Dec 21. Someone with an old tab open can still submit it. */
const OLD_FORM = { id: "z17ev98f5f6a3w3rrya63dxrkn8m0g73", since: Date.parse("2026-12-22T01:00:00Z") };
/** Stop early enough that a run is never cut off between recording a tag and sending */
const RUN_BUDGET = 200_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The CRM limits bursts of calls, so wait and try again when it says so */
async function patient<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if (!(err instanceof crm.CrmError) || err.status !== 429 || i >= 3) throw err;
      await sleep(3000 * (i + 1));
    }
  }
}

const setTags = (id: string, tags: string[]) => patient(() => crm.updateContact(id, { tags: [...new Set(tags)] }));

async function tellHost(subject: string, line: string) {
  const html = `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`;
  await patient(() => crm.sendEmail({ to: HOST_EMAIL, subject, html, text: line })).catch((err) =>
    console.error("[strategy] host alert failed", String(err)),
  );
}

/** Bounced, unsubscribed or opted out. Asking not to get the feedback survey doesn't stop session emails. */
const stopped = (c: crm.Contact) => blocked({ ...c, tags: (c.tags ?? []).filter((t) => t !== "feedback-do-not-ask") });

const nameOf = (c: crm.Contact) => [c.firstName, c.lastName].filter(Boolean).join(" ") || "Someone";

/** Record the tags, then send. If the send fails, undo them and note the failure: one more try, then stop and tell Hamilton. */
async function sendOnce(c: crm.Contact, id: MailId, now: number) {
  const before = c.tags ?? [];
  const thanked = id === "confirm" && before.includes("profile-complete") ? [PROFILE_THANKS] : [];
  await setTags(c.id, [...before, ...tagsFor(id, plan, now), ...thanked]);
  try {
    // Direct send: conversation emails wait in the CRM's background queue, which can stall
    await patient(() => crm.sendEmail({ to: c.email!, ...render(id, session, c.firstName ?? "", thanked.length > 0) }));
  } catch (err) {
    const giveUp = before.includes(plan.retry);
    await setTags(c.id, [...before, giveUp ? plan.failed : plan.retry]).catch(() => {});
    if (giveUp) {
      await tellHost(
        `Can't email ${nameOf(c)} about ${session.shortDate}`,
        `Two emails to ${nameOf(c)} (${c.email}) failed, so the site stopped trying for the ${session.shortDate} session. Please send them the Meet link another way: ${session.meetUrl}`,
      );
    }
    throw err;
  }
  if (id === "confirm") await tellHost(`New ${session.shortDate} registration: ${nameOf(c)}`, `${nameOf(c)} (${c.email}) registered for the ${session.shortDate} Strategy Session.`);
}

/** Sends the confirmation right after someone registers. Registering again sends nothing. */
export async function confirmRegistration(contactId: string) {
  const c = await crm.getContact(contactId);
  const now = Date.now();
  if (!stopped(c) && nextMail(c.tags ?? [], plan, now) === "confirm") await sendOnce(c, "confirm", now);
}

/** Tags anyone who used the old CRM form after the Dec 21 session, so they count as registered */
async function adoptOldFormSignups(known: crm.Contact[]) {
  const have = new Set(known.filter((c) => (c.tags ?? []).includes(plan.registered)).map((c) => c.id));
  for (const id of new Set(await crm.listFormContactIds(OLD_FORM.id, OLD_FORM.since))) {
    if (have.has(id)) continue;
    try {
      const c = await patient(() => crm.getContact(id));
      if (!(c.tags ?? []).includes(plan.registered)) await setTags(id, [...(c.tags ?? []), plan.registered, COHORT]);
      known.push({ ...c, tags: [...(c.tags ?? []), plan.registered, COHORT] });
    } catch (err) {
      if (!(err instanceof crm.CrmError && err.status === 404)) console.error("[strategy] old form signup", id, String(err));
    }
  }
}

async function run(now: number) {
  const report = { confirmed: 0, reminded: 0, failed: 0 };
  if (now >= plan.end) return report;
  const began = Date.now();
  const byId = new Map<string, crm.Contact>();
  for (const tag of [COHORT, plan.registered]) for (const c of await crm.listContactsByTag(tag)) byId.set(c.id, c);
  const list = [...byId.values()];
  await adoptOldFormSignups(list).catch((err) => console.error("[strategy] old form check failed", String(err)));

  for (const row of onePerPerson(list, plan)) {
    if (stopped(row) || !nextMail(row.tags ?? [], plan, now)) continue;
    if (Date.now() - began > RUN_BUDGET) break; // the next run carries on
    try {
      // Fresh copy, so an overlapping run can't double-send
      const c = await patient(() => crm.getContact(row.id));
      const id = stopped(c) ? null : nextMail(c.tags ?? [], plan, now);
      if (!id) continue;
      await sendOnce(c, id, now);
      if (id === "confirm") report.confirmed++;
      else report.reminded++;
    } catch (err) {
      report.failed++;
      console.error("[strategy] email failed", row.id, String(err));
    }
    await sleep(500);
  }
  return report;
}

type Report = Awaited<ReturnType<typeof run>>;

// One run at a time per server. Calls that arrive during a run share one follow-up run.
let current: Promise<Report> | null = null;
let next: Promise<Report> | null = null;

function start(): Promise<Report> {
  next = null;
  const p = run(Date.now());
  current = p;
  const done = () => {
    if (current === p) current = null;
  };
  p.then(done, done);
  return p;
}

export function sendStrategyEmails(): Promise<Report> {
  if (next) return next;
  if (!current) return start();
  next = current.then(start, start);
  return next;
}
