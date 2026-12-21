/**
 * Member Profile (hamiltonpinto.com/member-profile): five questions for people already in the cohort.
 *
 * Option text is also what the CRM dropdown fields store (sc_role, industry, sc_team_size, sc_focus in the
 * Hamilton Pinto sub-account), so change both together. Lists come from the Dec 21, 2026 plan in Notion.
 */
export const ROLE = ["Owner or Founder", "C-suite", "VP or Director", "Manager", "Individual Contributor"] as const;

export const INDUSTRY = [
  "Professional Services",
  "Software and Technology",
  "Financial Services and Insurance",
  "Healthcare and Life Sciences",
  "Real Estate and Construction",
  "Manufacturing and Industrial",
  "Retail, Ecommerce and Consumer",
  "Education and Training",
  "Media and Marketing",
  "Nonprofit and Government",
  "Other",
] as const;

export const COMPANY_SIZE = ["1 to 10", "11 to 50", "51 to 200", "201 to 1,000", "1,000+"] as const;

export const FOCUS = [
  "Reporting and Data",
  "Operations and Workflows",
  "Knowledge and SOPs",
  "Sales Follow Up",
  "Marketing and Content",
  "Other",
] as const;

export type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  role: (typeof ROLE)[number];
  industry: (typeof INDUSTRY)[number];
  companySize: (typeof COMPANY_SIZE)[number];
  focus: (typeof FOCUS)[number];
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const pick = <T extends readonly string[]>(list: T, v: unknown): T[number] | null =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T[number]) : null;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Validates raw input. Returns the clean profile, or the first problem found. */
export function parseProfile(raw: Record<string, unknown>): { ok: true; profile: Profile } | { ok: false; error: string } {
  const firstName = text(raw.firstName, 60);
  const lastName = text(raw.lastName, 60);
  const email = text(raw.email, 120).toLowerCase();
  const company = text(raw.company, 120);
  const role = pick(ROLE, raw.role);
  const industry = pick(INDUSTRY, raw.industry);
  const companySize = pick(COMPANY_SIZE, raw.companySize);
  const focus = pick(FOCUS, raw.focus);
  if (!firstName) return { ok: false, error: "Please enter your first name." };
  if (!lastName) return { ok: false, error: "Please enter your last name." };
  if (!EMAIL.test(email)) return { ok: false, error: "Please enter a valid email." };
  if (!company) return { ok: false, error: "Please enter your company name." };
  if (!role) return { ok: false, error: "Please choose your role." };
  if (!industry) return { ok: false, error: "Please choose your industry." };
  if (!companySize) return { ok: false, error: "Please choose your company size." };
  if (!focus) return { ok: false, error: "Please choose where AI could help you most." };
  return { ok: true, profile: { firstName, lastName, email, company, role, industry, companySize, focus } };
}

/** Senior role at a company of 11 to 200. Only prioritizes Hamilton's outreach; never shown to the member. */
export function isSprintProspect(p: Pick<Profile, "role" | "companySize">) {
  return (
    (p.role === "Owner or Founder" || p.role === "C-suite" || p.role === "VP or Director") &&
    (p.companySize === "11 to 50" || p.companySize === "51 to 200")
  );
}
