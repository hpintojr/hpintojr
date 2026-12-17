/**
 * Strategy Session (Dec 21) registration emails, sent by the site because the CRM's workflow
 * "Send Email" step drops the subject line. The CRM form and its tags stay the source of truth.
 *
 * Who: Hamilton Pinto account contacts tagged strategy-dec21-registered.
 * Each send is recorded as a tag first, so nothing goes out twice.
 * Contacts also tagged strategy-dec21-mercury get their reminders from Mercury CRM, so only the
 * confirmation is sent to them from here.
 */
import * as crm from "@/lib/booking/crm-api";
import * as emails from "./dec21-emails";

const REGISTERED = "strategy-dec21-registered";
const VIA_MERCURY = "strategy-dec21-mercury";
const CONFIRMED = "strategy-dec21-sent-confirm";
const SESSION_START = Date.parse("2026-12-21T15:00:00-08:00");
const SESSION_END = Date.parse("2026-12-21T17:00:00-08:00");
const MIN = 60_000;

const reminders = [
  { tag: "strategy-dec21-sent-fri", at: Date.parse("2026-12-18T18:00:00-08:00"), windowMin: 120, mail: emails.fri },
  { tag: "strategy-dec21-sent-24h", at: Date.parse("2026-12-20T15:00:00-08:00"), windowMin: 120, mail: emails.h24 },
  { tag: "strategy-dec21-sent-8am", at: Date.parse("2026-12-21T08:00:00-08:00"), windowMin: 120, mail: emails.am8 },
  { tag: "strategy-dec21-sent-15m", at: Date.parse("2026-12-21T14:45:00-08:00"), windowMin: 10, mail: emails.m15 },
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function text(subject: string) {
  return [
    subject,
    "",
    "Monday, December 21, 3:00 to 5:00 PM PT (6:00 to 8:00 PM ET), on Google Meet.",
    "Join: https://meet.google.com/pnf-bhve-vek",
    "Details: https://hamiltonpinto.com/strategy",
    "",
    "Hosted by Hamilton Pinto Jr., Pod 3 lead. Member-run session, not an official MasterClass Executive or Chicago Booth event.",
  ].join("\n");
}

async function send(c: crm.Contact, mail: emails.StrategyEmail) {
  const name = esc(c.firstName?.trim() || "friend");
  await crm.sendContactEmail({
    contactId: c.id,
    to: c.email!,
    subject: mail.subject,
    html: mail.html.split("{{contact.firstName}}").join(name),
    text: text(mail.subject),
  });
}

/** Record the tags, send, and take the tags back off if the send failed so the next run retries. */
async function sendOnce(c: crm.Contact, mail: emails.StrategyEmail, tags: string[]) {
  const before = c.tags ?? [];
  await crm.updateContact(c.id, { tags: [...new Set([...before, ...tags])] });
  try {
    await send(c, mail);
  } catch (err) {
    await crm.updateContact(c.id, { tags: before }).catch(() => {});
    throw err;
  }
}

async function run(now: number) {
  const report = { confirmed: 0, reminded: 0, failed: 0 };
  if (now >= SESSION_END) return report;
  const due = now < SESSION_START ? reminders.find((r) => now >= r.at && now < r.at + r.windowMin * MIN) : undefined;
  const needs = (c: crm.Contact) => {
    const t = c.tags ?? [];
    if (!t.includes(CONFIRMED)) return "confirm";
    if (due && !t.includes(due.tag) && !t.includes(VIA_MERCURY)) return "remind";
    return null;
  };
  for (const row of await crm.listContactsByTag(REGISTERED)) {
    if (!row.email || !needs(row)) continue;
    try {
      // Fresh copy, so an overlapping run can't double-send
      const c = await crm.getContact(row.id);
      const need = c.email ? needs(c) : null;
      if (need === "confirm") {
        // A reminder that is already due, or due within 30 minutes, would repeat the confirmation
        const covered = reminders.filter((r) => r.at <= now + 30 * MIN).map((r) => r.tag);
        await sendOnce(c, emails.confirm, [CONFIRMED, ...covered]);
        report.confirmed++;
      } else if (need === "remind" && due) {
        await sendOnce(c, due.mail, [due.tag]);
        report.reminded++;
      }
    } catch (err) {
      report.failed++;
      console.error("[strategy] email failed", row.id, String(err));
    }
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
