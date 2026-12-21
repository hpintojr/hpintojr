/**
 * Saves a Feedback and Review survey answer to the Hamilton Pinto CRM sub-account
 * (location w6CA5fq4MHC59AXR3rQD, never Mercury CRM) and emails Hamilton.
 *
 * Done here, in the same request, because CRM form-submitted triggers are unreliable.
 * What lands in the CRM:
 *  - Contact fields (group "Feedback and Review"): fb_worked_with, fb_rating, fb_takeaway, fb_changed,
 *    fb_review, fb_permission, fb_interview, fb_role_company, fb_submitted_at.
 *    A second answer from the same person overwrites the first (latest wins).
 *  - Tags: feedback-responded; case-study-yes when open to an interview.
 *  - A note with every answer.
 * An answer that did not come through a personal link may be from someone using another person's
 * email, so it never touches the contact fields or the responded tag (it can't overwrite a real
 * answer or stop someone's reminder). It only adds a note, the feedback-unverified tag and the alert.
 */
import * as crm from "@/lib/booking/crm-api";
import { DID_NOT_ATTEND, mayPublish, type FeedbackAnswers } from "./questions";

const HOST_EMAIL = process.env.FEEDBACK_ALERT_EMAIL ?? process.env.STRATEGY_CALL_ALERT_EMAIL ?? "hpintojr@gmail.com";
export const RESPONDED_TAG = "feedback-responded";
export const CASE_STUDY_TAG = "case-study-yes";
export const UNVERIFIED_TAG = "feedback-unverified";

export type Person = { contactId?: string; firstName: string; lastName: string; email: string; verified: boolean };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function answerLines(p: Person, a: FeedbackAnswers) {
  return [
    ["Name", `${p.firstName} ${p.lastName}`.trim()],
    ["Email", p.email],
    ["Identity", p.verified ? "Verified (personal link)" : "NOT verified: came without a personal link, never publish under a name"],
    ["Worked with Hamilton", a.workedWith],
    ["Rating", a.rating ? `${a.rating} of 5` : ""],
    ["Most valuable takeaway", a.takeaway],
    ["What changed since", a.changed],
    ["Review to share", a.review],
    ["Permission", a.permission ?? ""],
    ["Case study interview", a.interview ?? ""],
    ["Role and company", a.roleCompany],
  ].filter(([, v]) => v) as [string, string][];
}

export async function saveFeedback(p: Person, a: FeedbackAnswers, source: string) {
  const tags = p.verified
    ? [RESPONDED_TAG, "hamiltonpinto.com", ...(a.interview === "Yes" ? [CASE_STUDY_TAG] : [])]
    : [UNVERIFIED_TAG, "hamiltonpinto.com"];
  // POST /contacts merges by email, so this updates the person's existing record
  const contact = await crm.createContact({
    firstName: p.firstName,
    ...(p.lastName ? { lastName: p.lastName } : {}),
    email: p.email,
    source,
    tags,
    ...(p.verified
      ? {
          customFields: {
            fb_worked_with: a.workedWith,
            fb_rating: a.rating ?? "",
            fb_takeaway: a.takeaway,
            fb_changed: a.changed,
            fb_review: a.review,
            fb_permission: a.permission ?? "",
            fb_interview: a.interview ?? "",
            fb_role_company: a.roleCompany,
            fb_submitted_at: new Date().toISOString().slice(0, 10),
          },
        }
      : {}),
  });
  const id = p.contactId ?? contact.id;
  // A merge may not union tags on every CRM release, so add them explicitly too
  await crm.addContactTags(id, tags).catch((e) => console.warn("[feedback] tags:", String(e)));

  const lines = answerLines(p, a);
  await crm
    .addContactNote(id, `Feedback and Review survey (${source})\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}`)
    .catch((e) => console.warn("[feedback] note:", String(e)));

  // Alert Hamilton. A failed alert never fails the answer: the CRM already has it.
  const name = `${p.firstName} ${p.lastName}`.trim() || p.email;
  const subject =
    a.workedWith === DID_NOT_ATTEND
      ? `Feedback: ${name} signed up but didn't attend`
      : `Feedback: ${name} · ${a.rating}/5${mayPublish(a) ? " · OK to share" : ""}${a.interview === "Yes" ? " · case study yes" : ""}${p.verified ? "" : " · unverified"}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a"><p><strong>${esc(subject)}</strong></p><table cellpadding="6" style="border-collapse:collapse">${lines
    .map(([k, v]) => `<tr><td style="vertical-align:top;color:#475569;white-space:nowrap">${esc(k)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join("")}</table><p style="color:#475569">Saved to the Hamilton Pinto CRM sub-account. To publish a review, approve it on permission and identity only, never on whether it is positive.</p></div>`;
  const text = `${subject}\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}`;
  await crm.sendEmail({ to: HOST_EMAIL, subject, html, text }).catch((e) => console.warn("[feedback] alert:", String(e)));

  return { contactId: id };
}
