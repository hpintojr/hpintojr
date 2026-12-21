/**
 * 1:1 Strategy Call application (hamiltonpinto.com/strategy-call).
 *
 * The questions and the fit rules live here so the page, the API route and the tests all
 * use the same lists. Option text is also what the CRM dropdown fields store, so if you change an
 * option here, change it on the matching field in the Hamilton Pinto sub-account too.
 *
 * Lists come from the Dec 21, 2026 Notion plan ("Lab registration, member profiles and Strategy Call
 * updates", section 2). The profile lists (role, industry, company size, focus) are shared with
 * /member-profile, so one contact carries the same answers from both forms.
 *
 * Fit rules (Hamilton's ICP, Dec 20, kept through the Dec 21 list change): a team of 2 or more, $2,500+
 * set aside (the sprint's first half), the person who signs off on the call, one named task worth 5+ hours
 * a week, and starting within 3 months. Everyone's entry is saved, and nobody is told they don't qualify.
 */
import { COMPANY_SIZE, FOCUS, INDUSTRY, ROLE } from "@/lib/member-profile/questions";

export { COMPANY_SIZE, FOCUS, INDUSTRY, ROLE };

/** Asked only when the company size is "1 to 10", to tell a solo owner from a small team */
export const HAS_TEAM = ["Just me", "Yes, I have a team"] as const;

export const HOURS_LOST = ["Under 5", "5 to 10", "10 to 20", "20 to 40", "40+"] as const;

export const TIMELINE = ["Now", "Within 30 days", "1 to 3 months", "3+ months", "Just exploring"] as const;

export const BUDGET = ["Under $2,500", "$2,500 to $5,000", "$5,000 to $10,000", "$10,000+", "Not sure yet"] as const;

export const DECISION_MAKER = ["I decide", "I decide with a partner", "Someone else decides", "Committee or procurement"] as const;

/** Asked unless the applicant decides alone: can whoever signs off join the call? */
export const SIGNER_JOINS = ["Yes, they'll join", "Not this time"] as const;

export const HEARD_FROM = [
  "LinkedIn",
  "Instagram",
  "Monday Strategy Session",
  "MasterClass or AI Labs",
  "Referral or partner",
  "Google or AI search",
  "Event or talk",
  "Other",
] as const;

export type Answers = {
  company: string;
  role: (typeof ROLE)[number];
  industry: (typeof INDUSTRY)[number];
  teamSize: (typeof COMPANY_SIZE)[number];
  /** Only set when teamSize is "1 to 10" */
  hasTeam: (typeof HAS_TEAM)[number] | "";
  focus: (typeof FOCUS)[number];
  bottleneck: string;
  hoursLost: (typeof HOURS_LOST)[number];
  timeline: (typeof TIMELINE)[number];
  budget: (typeof BUDGET)[number];
  decisionMaker: (typeof DECISION_MAKER)[number];
  /** Only set when decisionMaker is not "I decide" */
  signerJoins: (typeof SIGNER_JOINS)[number] | "";
  heardFrom: string;
};

export type Result = "qualified" | "mercury" | "nurture" | "not_fit";

/** CRM labels for each result (the sc_result field options) and the tag each result adds */
export const RESULT_LABEL: Record<Result, string> = {
  qualified: "Qualified",
  mercury: "Mercury CRM fit",
  nurture: "Nurture",
  not_fit: "Not a fit",
};
export const RESULT_TAG: Record<Result, string> = {
  qualified: "strategy-call-qualified",
  mercury: "strategy-call-mercury-fit",
  nurture: "strategy-call-nurture",
  not_fit: "strategy-call-not-fit",
};
export const APPLIED_TAG = "strategy-call-applied";

export const BOTTLENECK_MIN = 20;

/** At least 20 characters and four real, varied words, so keyboard mashing doesn't get through */
export function bottleneckOk(v: string) {
  const t = v.replace(/\s+/g, " ").trim();
  if (t.length < BOTTLENECK_MIN) return false;
  // Keyboard mashing: runs like "asdf", "qwer", "hjkl", or the same letter four times
  if (/asdf|sdfg|dfgh|fghj|ghjk|hjkl|qwer|wert|erty|uiop|zxcv|xcvb|cvbn|vbnm|(.)\1{3,}/i.test(t)) return false;
  const words = t.toLowerCase().split(" ").filter((w) => /[a-z]{2,}/.test(w) && /[aeiouy]/.test(w));
  return words.length >= 4 && new Set(words).size >= 3;
}

const pick = <T extends readonly string[]>(list: T, v: unknown): T[number] | null =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T[number]) : null;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Validates raw input. Returns the clean answers, or the first problem found. */
export function parseAnswers(raw: Record<string, unknown>): { ok: true; answers: Answers } | { ok: false; error: string } {
  const company = text(raw.company, 120);
  const role = pick(ROLE, raw.role);
  const industry = pick(INDUSTRY, raw.industry);
  const teamSize = pick(COMPANY_SIZE, raw.teamSize);
  const hasTeam = teamSize === "1 to 10" ? pick(HAS_TEAM, raw.hasTeam) : null;
  const focus = pick(FOCUS, raw.focus);
  const bottleneck = text(raw.bottleneck, 1000);
  const hoursLost = pick(HOURS_LOST, raw.hoursLost);
  const timeline = pick(TIMELINE, raw.timeline);
  const budget = pick(BUDGET, raw.budget);
  const decisionMaker = pick(DECISION_MAKER, raw.decisionMaker);
  const signerJoins = decisionMaker && decisionMaker !== "I decide" ? pick(SIGNER_JOINS, raw.signerJoins) : null;
  if (!company) return { ok: false, error: "Please enter your company name." };
  if (!role) return { ok: false, error: "Please choose your role." };
  if (!industry) return { ok: false, error: "Please choose your industry." };
  if (!teamSize) return { ok: false, error: "Please choose your company size." };
  if (teamSize === "1 to 10" && !hasTeam) return { ok: false, error: "Please tell us whether anyone else works with you." };
  if (!focus) return { ok: false, error: "Please choose where AI could help you most." };
  if (!bottleneckOk(bottleneck)) return { ok: false, error: "Please describe the task in a sentence or two (at least 20 characters)." };
  if (!hoursLost) return { ok: false, error: "Please choose how many hours a week it takes." };
  if (!timeline) return { ok: false, error: "Please choose when you want to start." };
  if (!budget) return { ok: false, error: "Please choose a budget range." };
  if (!decisionMaker) return { ok: false, error: "Please tell us who decides on this investment." };
  if (decisionMaker !== "I decide" && !signerJoins) return { ok: false, error: "Please tell us whether the person who signs off can join the call." };
  return {
    ok: true,
    answers: {
      company, role, industry, teamSize, hasTeam: hasTeam ?? "", focus, bottleneck, hoursLost, timeline, budget,
      decisionMaker, signerJoins: signerJoins ?? "", heardFrom: pick(HEARD_FROM, raw.heardFrom) ?? "",
    },
  };
}

export type Assessment = { result: Result; score: number; reasons: string[] };

const BUDGET_RANK: Record<Answers["budget"], number> = {
  "$10,000+": 4, "$5,000 to $10,000": 3, "$2,500 to $5,000": 2, "Under $2,500": 1, "Not sure yet": 0,
};
const TEAM_RANK: Record<Answers["teamSize"], number> = { "1 to 10": 2, "11 to 50": 3, "51 to 200": 3, "201 to 1,000": 2, "1,000+": 2 };
const TIMELINE_RANK: Record<Answers["timeline"], number> = { Now: 3, "Within 30 days": 3, "1 to 3 months": 2, "3+ months": 1, "Just exploring": 0 };
const HOURS_RANK: Record<Answers["hoursLost"], number> = { "Under 5": 0, "5 to 10": 1, "10 to 20": 2, "20 to 40": 3, "40+": 4 };
const ROLE_POINTS: Record<Answers["role"], number> = { "Owner or Founder": 10, "C-suite": 10, "VP or Director": 8, Manager: 5, "Individual Contributor": 3 };

/**
 * Decides which next step an applicant sees. Every entry is saved either way; only "qualified" sees the calendar.
 *  - qualified: a team of 2+, $2,500+ set aside, the person who signs off on the call, 5+ hours a week, starting within 3 months.
 *  - mercury: ready to start, a sales follow-up task, and either solo or under $2,500. Mercury CRM is shown first.
 *  - nurture: everyone else, including "Not sure yet" budgets. Free Monday sessions; Hamilton reviews by hand.
 *  - not_fit: no longer reachable. The Dec 21 lists have no student or free-only answers (Notion plan,
 *    section 4: don't read "Not sure yet" as free-only). Kept so older CRM records still have a label.
 */
export function assess(a: Answers): Assessment {
  const reasons: string[] = [];
  const solo = a.teamSize === "1 to 10" && a.hasTeam === "Just me";
  const budget = BUDGET_RANK[a.budget];
  const team = solo ? 0 : TEAM_RANK[a.teamSize];
  const timeline = TIMELINE_RANK[a.timeline];
  const signer = a.decisionMaker === "I decide" || a.signerJoins === "Yes, they'll join";

  // Score is for Hamilton's eyes in the CRM (0 to 100). The result below is what routes people.
  const score = Math.round(
    (budget / 4) * 30 + (team / 3) * 20 + (timeline / 3) * 15 + (HOURS_RANK[a.hoursLost] / 4) * 15 + (signer ? 10 : 0) + ROLE_POINTS[a.role],
  );

  if (!signer) reasons.push("The person who signs off won't be on the call");
  if (timeline < 2) reasons.push(a.timeline === "Just exploring" ? "Just exploring, no start date" : "Starting in 3+ months");
  if (a.budget === "Not sure yet") reasons.push("Budget not set yet: review by hand");
  else if (budget < 2) reasons.push("Budget under $2,500");
  if (solo) reasons.push("Solo, no team");
  if (a.hoursLost === "Under 5") reasons.push("Task takes under 5 hours a week");

  const ready = signer && timeline >= 2;

  if (ready && !solo && budget >= 2 && a.hoursLost !== "Under 5") {
    return { result: "qualified", score, reasons: ["Matches the ICP: team of 2+, $2,500+ budget, signer on the call, starting within 3 months"] };
  }
  // Solo or small-budget owners whose task is sales follow-up are a Mercury CRM fit
  if (ready && a.focus === "Sales Follow Up" && (solo || budget === 1)) {
    return { result: "mercury", score, reasons: ["Sales follow-up task, too small for a sprint: Mercury CRM fit", ...reasons] };
  }
  return { result: "nurture", score, reasons };
}
