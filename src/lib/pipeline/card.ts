/** Business card sign-up (/card/join). Pure parsing, so it can be tested without the CRM. */
export type CardLead = { firstName: string; lastName: string; email: string; phone: string; address: string };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function parseCardLead(b: Record<string, unknown>): { ok: true; lead: CardLead } | { ok: false; error: string } {
  const lead = {
    firstName: text(b.firstName, 60),
    lastName: text(b.lastName, 60),
    email: text(b.email, 120).toLowerCase(),
    phone: text(b.phone, 30),
    address: text(b.address, 200),
  };
  if (!lead.firstName || !lead.lastName) return { ok: false, error: "Please enter your first and last name." };
  if (!EMAIL.test(lead.email)) return { ok: false, error: "Please enter a valid email." };
  const digits = lead.phone.replace(/\D/g, "").length;
  if (digits < 10 || digits > 15) return { ok: false, error: "Please enter a valid phone number." };
  return { ok: true, lead };
}
