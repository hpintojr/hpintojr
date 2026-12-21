/**
 * 1:1 Strategy Call application (hamiltonpinto.com/strategy-call).
 *
 * The questions and the fit rules live here so the page, the API route and the tests all
 * use the same lists. Option text is also what the CRM custom fields store, so if you change an
 * option here, change it on the matching "Strategy Call: ..." field in the Hamilton Pinto
 * sub-account too.
 *
 * Fit rules come from Hamilton's ICP (Notion, Dec 19 2026), loosened by Hamilton on Dec 20 for the
 * first 30 days (goal: 5 calls, 1 paid $5K sprint): an owner or leader with a team of 2 or more,
 * $2,500+ to spend (the sprint's first half), the decision maker on the call, one named bottleneck,
 * and ready to start. Anti-ICP: students and job seekers, free-only, just researching, no decision maker.
 */

export const ROLE = [
  "Founder, CEO or owner",
  "Executive or leadership team",
  "Agency owner",
  "Employee exploring AI for my company",
  "Student, job seeker or just learning",
] as const;

export const TEAM_SIZE = ["Just me", "2 to 9", "10 to 49", "50 to 100", "More than 100"] as const;

export const FOCUS = [
  "Missed calls, booking and follow-up",
  "Sales pipeline and CRM",
  "Reporting, P&L or dashboards",
  "Customer intake and onboarding",
  "Training my team to use AI",
  "AI strategy, roadmap and governance",
  "Something else",
] as const;

export const HOURS_LOST = ["Under 5", "5 to 10", "10 to 20", "More than 20", "Not sure yet"] as const;

export const TIMELINE = ["Right away", "Within 30 days", "Within 30 to 90 days", "Just researching for now"] as const;

export const BUDGET = [
  "$10K or more",
  "$5K to $10K",
  "$2,500 to $5K",
  "Under $2,500",
  "Looking for free resources for now",
] as const;

export const DECISION_MAKER = [
  "I make the decision",
  "Yes, the decision makers will join",
  "No, I'd bring it to someone else",
] as const;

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
  role: (typeof ROLE)[number];
  teamSize: (typeof TEAM_SIZE)[number];
  focus: (typeof FOCUS)[number][];
  bottleneck: string;
  hoursLost: (typeof HOURS_LOST)[number];
  timeline: (typeof TIMELINE)[number];
  budget: (typeof BUDGET)[number];
  decisionMaker: (typeof DECISION_MAKER)[number];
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
  const role = pick(ROLE, raw.role);
  const teamSize = pick(TEAM_SIZE, raw.teamSize);
  const focus = Array.isArray(raw.focus) ? raw.focus.map((f) => pick(FOCUS, f)).filter((f): f is Answers["focus"][number] => !!f) : [];
  const bottleneck = text(raw.bottleneck, 1000);
  const hoursLost = pick(HOURS_LOST, raw.hoursLost);
  const timeline = pick(TIMELINE, raw.timeline);
  const budget = pick(BUDGET, raw.budget);
  const decisionMaker = pick(DECISION_MAKER, raw.decisionMaker);
  if (!role) return { ok: false, error: "Please choose what best describes you." };
  if (!teamSize) return { ok: false, error: "Please choose your team size." };
  if (!focus.length) return { ok: false, error: "Please choose at least one area you want help with." };
  if (!bottleneckOk(bottleneck)) return { ok: false, error: "Please describe the bottleneck in a sentence or two (at least 20 characters)." };
  if (!hoursLost) return { ok: false, error: "Please choose how many hours it costs each week." };
  if (!timeline) return { ok: false, error: "Please choose when you want to start." };
  if (!budget) return { ok: false, error: "Please choose a budget range." };
  if (!decisionMaker) return { ok: false, error: "Please tell us who makes the decision." };
  return {
    ok: true,
    answers: {
      role, teamSize, focus: [...new Set(focus)], bottleneck, hoursLost, timeline, budget, decisionMaker,
      heardFrom: pick(HEARD_FROM, raw.heardFrom) ?? "",
    },
  };
}

export type Assessment = { result: Result; score: number; reasons: string[] };

const BUDGET_RANK: Record<Answers["budget"], number> = {
  "$10K or more": 4, "$5K to $10K": 3, "$2,500 to $5K": 2, "Under $2,500": 1, "Looking for free resources for now": 0,
};
const TEAM_RANK: Record<Answers["teamSize"], number> = { "Just me": 0, "2 to 9": 2, "10 to 49": 3, "50 to 100": 3, "More than 100": 2 };
const TIMELINE_RANK: Record<Answers["timeline"], number> = { "Right away": 3, "Within 30 days": 3, "Within 30 to 90 days": 2, "Just researching for now": 0 };
const HOURS_RANK: Record<Answers["hoursLost"], number> = { "Under 5": 0, "5 to 10": 1, "10 to 20": 2, "More than 20": 3, "Not sure yet": 1 };

/**
 * Decides where an applicant goes. Only "qualified" ever sees the calendar.
 *  - qualified: owner or leader (or someone bringing the decision maker), team of 2+, $2,500+ budget, starting within 90 days.
 *  - mercury: agency owners under $5K, and solo or small-budget owners whose bottleneck is calls or CRM.
 *  - nurture: right kind of buyer, wrong moment. Goes to the free Monday Strategy Sessions.
 *  - not_fit: students and job seekers, or free resources only. Also goes to the Monday sessions.
 */
export function assess(a: Answers): Assessment {
  const reasons: string[] = [];
  const budget = BUDGET_RANK[a.budget];
  const team = TEAM_RANK[a.teamSize];
  const timeline = TIMELINE_RANK[a.timeline];
  const decides = a.decisionMaker !== "No, I'd bring it to someone else";
  const leader = a.role === "Founder, CEO or owner" || a.role === "Executive or leadership team";
  const frontDesk = a.focus.includes("Missed calls, booking and follow-up") || a.focus.includes("Sales pipeline and CRM");

  // Score is for Hamilton's eyes in the CRM (0 to 100). The result below is what routes people.
  const score = Math.round(
    (budget / 4) * 30 + (team / 3) * 20 + (timeline / 3) * 15 + (HOURS_RANK[a.hoursLost] / 3) * 15 + (decides ? 10 : 0) + (leader ? 10 : a.role === "Agency owner" ? 7 : 3),
  );

  if (a.role === "Student, job seeker or just learning") {
    return { result: "not_fit", score: Math.min(score, 10), reasons: ["Student, job seeker or just learning"] };
  }
  if (budget === 0) {
    return { result: "not_fit", score: Math.min(score, 10), reasons: ["Looking for free resources only"] };
  }

  if (!decides) reasons.push("Decision maker will not be on the call");
  if (timeline === 0) reasons.push("Just researching, no start date");
  if (budget < 2) reasons.push("Budget under $2,500");
  if (team === 0) reasons.push("Solo, no team");
  if (a.hoursLost === "Under 5") reasons.push("Bottleneck costs under 5 hours a week");

  const ready = decides && timeline > 0;

  if (a.role === "Agency owner") {
    if (ready && budget >= 3) return { result: "qualified", score, reasons: ["Agency owner with a $5K+ budget, ready to start"] };
    if (decides && timeline > 0) return { result: "mercury", score, reasons: ["Agency owner: Mercury CRM fit", ...reasons] };
    return { result: "nurture", score, reasons };
  }
  if (ready && team >= 2 && budget >= 2 && a.hoursLost !== "Under 5") {
    return { result: "qualified", score, reasons: ["Matches the ICP: team of 2+, $2,500+ budget, decision maker, ready to start"] };
  }
  // Solo or small-budget owners whose bottleneck is the phones or CRM are a Mercury CRM fit
  if (frontDesk && ready && (team === 0 || budget < 2)) {
    return { result: "mercury", score, reasons: ["Front-desk or CRM bottleneck, too small for a sprint: Mercury CRM fit", ...reasons] };
  }
  return { result: "nurture", score, reasons };
}
