/**
 * When the Member Profile emails go out, and to whom. No imports, so the tests can run it as is.
 *
 * Approved by Hamilton on Dec 21, 2026: the thank-you, and requests on Dec 29, 30 and 31 at 10 AM Pacific.
 *  - THANKS_APPROVED: the thank-you a member gets after finishing the form. false stops it.
 *  - REQUESTS_START: the first request email's send time. The two reminders follow at the same time on the
 *    next two days. null stops them all. To move it, change the /api/member-profile/send cron in vercel.json too.
 */
export const THANKS_APPROVED: boolean = true;
export const REQUESTS_START: string | null = "2026-12-29T10:00:00-08:00";

export const COMPLETE_TAG = "profile-complete";
export const PROSPECT_TAG = "sprint-prospect";
export const THANKS_TAG = "profile-sent-thanks";
export const COHORT_TAG = "strategy-session-registered";

export const WAVES = [
  { id: "request", tag: "profile-sent-request", day: 0 },
  { id: "reminder1", tag: "profile-sent-reminder-1", day: 1 },
  { id: "reminder2", tag: "profile-sent-reminder-2", day: 2 },
] as const;
export type Wave = (typeof WAVES)[number];

const DAY = 24 * 60 * 60_000;
const WINDOW = 2 * 60 * 60_000;

/** The wave whose two-hour window is open now, if any */
export function dueWave(now: number, start: string | null = REQUESTS_START): Wave | null {
  if (!start) return null;
  const first = Date.parse(start);
  return WAVES.find((w) => now >= first + w.day * DAY && now < first + w.day * DAY + WINDOW) ?? null;
}

/** True when this person should get this wave: not finished, not already sent, and had the email before it */
export function needsWave(tags: string[], wave: Wave) {
  if (tags.includes(COMPLETE_TAG) || tags.includes(wave.tag)) return false;
  const previous = WAVES[WAVES.indexOf(wave) - 1];
  return !previous || tags.includes(previous.tag);
}

type Row = { id: string; email?: string | null; firstName?: string | null; lastName?: string | null; tags?: string[] };

/**
 * One record per person, leaving out anyone who finished the profile on any of their records. Some people
 * have two (a typo'd or second address); records with the same full name count as one person.
 */
export function peopleToAsk<T extends Row>(cohort: T[], completed: Row[]): T[] {
  const nameOf = (c: Row) => `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim().toLowerCase().replace(/\s+/g, " ");
  const keyOf = (c: Row) => nameOf(c) || c.email?.toLowerCase() || c.id;
  const done = new Set(completed.map(keyOf));
  const people = new Map<string, T>();
  for (const c of cohort) {
    const key = keyOf(c);
    if (done.has(key)) continue;
    const kept = people.get(key);
    if (!kept || (c.tags?.length ?? 0) > (kept.tags?.length ?? 0)) people.set(key, c);
  }
  return [...people.values()];
}
