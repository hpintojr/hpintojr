/**
 * Saves a Member Profile to the Hamilton Pinto CRM sub-account (location w6CA5fq4MHC59AXR3rQD, never Mercury CRM).
 * Done in the request because CRM form-submitted triggers are unreliable.
 *
 *  - Contact, merged by email: Company plus sc_role, industry, sc_team_size, sc_focus. The latest answers win.
 *  - Tags: profile-complete, and sprint-prospect when isSprintProspect() holds.
 *    Profiles from the QR code, Meet chat or group post also get profile-via-qr, -chat or -group (source.ts).
 *  - A note with every answer.
 *  - Hamilton gets an email the first time someone becomes a sprint prospect.
 *  - The member gets one thank-you email once Hamilton approves it (THANKS_APPROVED in schedule.ts).
 * No booking or registration is created.
 */
import * as crm from "@/lib/booking/crm-api";
import { isSprintProspect, type Profile } from "./questions";
import { COMPLETE_TAG, PROSPECT_TAG } from "./schedule";
import { sendThanks } from "./send";

const HOST_EMAIL = process.env.STRATEGY_CALL_ALERT_EMAIL ?? "hpintojr@gmail.com";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Pass thankYou: false when the caller's own email already thanks them, such as a lab registration confirmation */
export async function saveProfile(p: Profile, source: string, { thankYou = true, tags = [] }: { thankYou?: boolean; tags?: string[] } = {}) {
  const customFields = { sc_role: p.role, industry: p.industry, sc_team_size: p.companySize, sc_focus: p.focus };
  const { id } = await crm.createContact({
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email,
    company: p.company,
    source,
    tags: [COMPLETE_TAG, ...tags],
    customFields,
  });
  // A merge only fills an empty Company, so write it again for returning members
  await crm.updateContact(id, { company: p.company }).catch((e) => console.warn("[member-profile] company:", String(e)));

  const lines: [string, string][] = [
    ["Name", `${p.firstName} ${p.lastName}`],
    ["Email", p.email],
    ["Company", p.company],
    ["Role", p.role],
    ["Industry", p.industry],
    ["Company size", p.companySize],
    ["Where AI could help most", p.focus],
  ];
  const body = lines.map(([k, v]) => `${k}: ${v}`).join("\n");
  await crm.addContactNote(id, `Member Profile (${source})\n\n${body}`).catch((e) => console.warn("[member-profile] note:", String(e)));

  try {
    const prospect = isSprintProspect(p);
    const alreadyFlagged = ((await crm.getContact(id)).tags ?? []).includes(PROSPECT_TAG);
    await crm.addContactTags(id, [COMPLETE_TAG, ...tags, ...(prospect ? [PROSPECT_TAG] : [])]);
    if (prospect && !alreadyFlagged) {
      const subject = `Sprint prospect: ${p.firstName} ${p.lastName} at ${p.company} · ${p.role} · ${p.focus}`;
      await crm.sendEmail({
        to: HOST_EMAIL,
        subject,
        text: `${subject}\n\n${body}\n\nReview the CRM record before reaching out.`,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a"><p><strong>${esc(subject)}</strong></p><p>${lines
          .map(([k, v]) => `${esc(k)}: ${esc(v)}`)
          .join("<br>")}</p><p style="color:#475569">Review the CRM record before reaching out.</p></div>`,
      });
    }
  } catch (e) {
    // The answers are already saved, so a failed tag or alert never fails the submission
    console.warn("[member-profile] tags or alert:", String(e));
  }
  if (thankYou) await sendThanks(id).catch((e) => console.warn("[member-profile] thank-you:", String(e)));
  return { contactId: id };
}
