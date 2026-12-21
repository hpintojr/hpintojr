/**
 * Feedback and Review survey (hamiltonpinto.com/feedback): answer options and validation.
 * Pure module (no imports) so tests can load it directly. Option text is what lands in the
 * CRM contact fields (group "Feedback and Review", fb_*), so change both together.
 */

export const WORKED_WITH = [
  "Monday group Strategy Sessions",
  "1:1 strategy session",
  "Both",
  "I signed up but didn't attend",
] as const;
export const DID_NOT_ATTEND = WORKED_WITH[3];

export const PERMISSION = [
  "Yes, with my name and role",
  "Yes, first name only",
  "Yes, anonymously",
  "No, this is just for Hamilton",
] as const;

export const INTERVIEW = ["Yes", "Maybe later", "No"] as const;

export const LIMITS = { takeaway: 1500, changed: 1500, review: 600, roleCompany: 120 } as const;

export type FeedbackAnswers = {
  workedWith: (typeof WORKED_WITH)[number];
  rating?: number;
  takeaway: string;
  changed: string;
  review: string;
  permission?: (typeof PERMISSION)[number];
  interview?: (typeof INTERVIEW)[number];
  roleCompany: string;
};

const clean = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
        .trim()
        .slice(0, max)
    : "";
const pick = <T extends readonly string[]>(list: T, v: unknown): T[number] | undefined =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T[number]) : undefined;

export function parseFeedback(raw: Record<string, unknown>): { ok: true; answers: FeedbackAnswers } | { ok: false; error: string } {
  const workedWith = pick(WORKED_WITH, raw.workedWith);
  if (!workedWith) return { ok: false, error: "Please tell us how you worked with Hamilton." };
  const base = { workedWith, takeaway: "", changed: "", review: "", roleCompany: "" };
  // People who didn't attend only get a thank-you: no rating, no review
  if (workedWith === DID_NOT_ATTEND) return { ok: true, answers: base };

  const rating = typeof raw.rating === "number" ? raw.rating : Number(raw.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: "Please pick a rating from 1 to 5." };
  const permission = pick(PERMISSION, raw.permission);
  if (!permission) return { ok: false, error: "Please choose whether we can share your review." };
  const interview = pick(INTERVIEW, raw.interview) ?? "No";
  const answers: FeedbackAnswers = {
    ...base,
    rating,
    takeaway: clean(raw.takeaway, LIMITS.takeaway),
    changed: clean(raw.changed, LIMITS.changed),
    review: clean(raw.review, LIMITS.review),
    permission,
    interview,
    roleCompany: clean(raw.roleCompany, LIMITS.roleCompany),
  };
  if (!answers.takeaway && !answers.changed && !answers.review) {
    return { ok: false, error: "Please answer at least one of the written questions." };
  }
  return { ok: true, answers };
}

/** True when the person agreed to any public use of their review */
export const mayPublish = (a: FeedbackAnswers) => !!a.permission && a.permission !== PERMISSION[3];
