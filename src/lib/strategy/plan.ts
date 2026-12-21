/**
 * Dates, tags and "who gets what now" for the upcoming Monday Strategy Session. Everything comes from the
 * session's entry in scripts/strategy/sessions.json, so a new week needs no code change here.
 * No imports, so the tests can run it as is.
 */
export type Session = {
  slug: string;
  status: string;
  dateLabel: string;
  longDate: string;
  shortDate: string;
  timeLabel: string;
  etLabel: string;
  startUtc: string;
  endUtc: string;
  meetUrl: string;
  ticketNote?: string;
  hourOne: { title: string; body: string };
  hourTwo: { title: string; body: string };
  /** When past registrants are told their seat is already saved. Leave out to send no such email. */
  inviteAt?: string;
};

export const COHORT = "strategy-session-registered";
export const PROFILE_THANKS = "profile-sent-thanks";
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export type MailId = "confirm" | "invite" | "fri" | "24h" | "8am" | "15m";
export type Reminder = { id: Exclude<MailId, "confirm">; tag: string; at: number; windowMin: number };

export function planFor(s: Session) {
  const start = Date.parse(s.startUtc);
  const key = `strategy-${s.shortDate.toLowerCase().replace(/\s+/g, "")}`; // e.g. strategy-jan4
  // Hours past midnight Pacific at the start, to place the 8 AM and Friday 6 PM emails
  const [h, m] = new Date(start)
    .toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit" })
    .split(":")
    .map(Number);
  const midnight = start - h * HOUR - m * MIN;
  const weekday = new Date(`${s.slug}T12:00:00Z`).getUTCDay();
  const friday = midnight - ((weekday + 2) % 7) * DAY;
  const reminders: Reminder[] = [
    { id: "fri", tag: `${key}-sent-fri`, at: friday + 18 * HOUR, windowMin: 120 },
    { id: "24h", tag: `${key}-sent-24h`, at: start - DAY, windowMin: 120 },
    { id: "8am", tag: `${key}-sent-8am`, at: midnight + 8 * HOUR, windowMin: 120 },
    { id: "15m", tag: `${key}-sent-15m`, at: start - 15 * MIN, windowMin: 12 },
  ];
  if (s.inviteAt) reminders.unshift({ id: "invite", tag: `${key}-sent-invite`, at: Date.parse(s.inviteAt), windowMin: 120 });
  return {
    start,
    end: Date.parse(s.endUtc),
    registered: `${key}-registered`,
    confirmed: `${key}-sent-confirm`,
    /** One failed send so far; the next run tries once more */
    retry: `${key}-email-retry`,
    /** Two failed sends: no more emails for this session, and Hamilton is told once */
    failed: `${key}-email-failed`,
    reminders,
  };
}
export type Plan = ReturnType<typeof planFor>;

/** The email this person should get now, if any. Registered for this session: confirmation first. Past registrants: reminders only. */
export function nextMail(tags: string[], plan: Plan, now: number): MailId | null {
  if (now >= plan.end || tags.includes(plan.failed)) return null;
  const registered = tags.includes(plan.registered);
  if (registered && !tags.includes(plan.confirmed)) return "confirm";
  if (!registered && !tags.includes(COHORT)) return null;
  const due = now < plan.start ? plan.reminders.find((r) => now >= r.at && now < r.at + r.windowMin * MIN) : undefined;
  if (!due || tags.includes(due.tag)) return null;
  // The confirmation already says what the "your seat is saved" email says
  if (due.id === "invite" && registered) return null;
  return due.id;
}

/** Tags recorded with a send. A confirmation also covers any reminder that is past, or due within 30 minutes. */
export function tagsFor(id: MailId, plan: Plan, now: number): string[] {
  if (id !== "confirm") return [plan.reminders.find((r) => r.id === id)!.tag];
  return [COHORT, plan.confirmed, ...plan.reminders.filter((r) => r.at <= now + 30 * MIN).map((r) => r.tag)];
}

type Row = { firstName?: string | null; lastName?: string | null; tags?: string[] };

/** Leaves out a past record of someone who registered this time with another email address, so they get one set of emails */
export function onePerPerson<T extends Row>(rows: T[], plan: Plan): T[] {
  const nameOf = (c: Row) => `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim().toLowerCase().replace(/\s+/g, " ");
  const isIn = (c: Row) => (c.tags ?? []).includes(plan.registered);
  const names = new Set(rows.filter(isIn).map(nameOf).filter(Boolean));
  return rows.filter((c) => isIn(c) || !names.has(nameOf(c)));
}
