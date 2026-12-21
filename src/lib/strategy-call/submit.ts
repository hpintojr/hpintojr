/**
 * Saves a Strategy Call application to the Hamilton Pinto CRM sub-account (location
 * w6CA5fq4MHC59AXR3rQD, never Mercury CRM) and alerts Hamilton.
 *
 * What lands in the CRM:
 *  - The contact (merged by email), with the "Strategy Call: ..." custom fields filled in.
 *  - Tags: strategy-call-applied, one result tag (strategy-call-qualified / -mercury-fit / -nurture / -not-fit),
 *    hamiltonpinto.com, and SMS consent tags when ticked. The HP - Strategy Call smart lists read these.
 *  - A note with every answer, so the call prep is in one place.
 *  - Qualified and Mercury-fit applicants get an open deal on the Hamilton Pinto Pipeline, stage New Lead.
 */
import * as crm from "@/lib/booking/crm-api";
import { APPLIED_TAG, RESULT_LABEL, RESULT_TAG, type Answers, type Assessment } from "./questions";

const PIPELINE_ID = process.env.HP_PIPELINE_ID ?? "kd7gn52hb530dc9hhcmp4kzq6h8m109s"; // Hamilton Pinto Pipeline
const NEW_LEAD_STAGE_ID = process.env.HP_PIPELINE_NEW_LEAD_STAGE_ID ?? "k17n3gmc1fzn3cc7614mq5xcb18m02bt";
const HOST_EMAIL = process.env.STRATEGY_CALL_ALERT_EMAIL ?? "hpintojr@gmail.com";

export type Applicant = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  website: string;
  smsTransactional: boolean;
  smsMarketing: boolean;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function answerLines(p: Applicant, a: Answers, r: Assessment) {
  return [
    ["Result", `${RESULT_LABEL[r.result]} (fit score ${r.score}/100)`],
    ["Why", r.reasons.join("; ")],
    ["Name", `${p.firstName} ${p.lastName}`.trim()],
    ["Email", p.email],
    ["Mobile", p.phone],
    ["Company", a.company],
    ["Website", p.website],
    ["Role", a.role],
    ["Industry", a.industry],
    ["Company size", a.teamSize],
    ["Anyone else on the team", a.hasTeam],
    ["AI could help most with", a.focus],
    ["Task to hand to AI", a.bottleneck],
    ["Hours a week", a.hoursLost],
    ["Start", a.timeline],
    ["Budget", a.budget],
    ["Who decides", a.decisionMaker],
    ["Signer joins the call", a.signerJoins],
    ["Heard about Hamilton", a.heardFrom],
    ["SMS consent", [p.smsTransactional && "appointment texts", p.smsMarketing && "marketing texts"].filter(Boolean).join(", ") || "none"],
  ].filter(([, v]) => v) as [string, string][];
}

export async function saveApplication(p: Applicant, a: Answers, r: Assessment, source: string) {
  const tags = [
    APPLIED_TAG,
    RESULT_TAG[r.result],
    "hamiltonpinto.com",
    ...(p.smsTransactional ? ["sms-consent-transactional"] : []),
    ...(p.smsMarketing ? ["sms-consent-marketing"] : []),
  ];
  const contact = await crm.createContact({
    firstName: p.firstName,
    ...(p.lastName ? { lastName: p.lastName } : {}),
    email: p.email,
    phone: p.phone,
    company: a.company,
    source,
    tags,
    customFields: {
      sc_role: a.role,
      industry: a.industry,
      sc_team_size: a.teamSize,
      sc_focus: a.focus,
      sc_bottleneck: a.bottleneck,
      sc_hours_lost: a.hoursLost,
      sc_timeline: a.timeline,
      sc_budget: a.budget,
      sc_decision_maker: a.decisionMaker,
      sc_score: r.score,
      sc_result: RESULT_LABEL[r.result],
      sc_reasons: r.reasons.join("; "),
      sc_submitted_at: new Date().toISOString().slice(0, 10),
    },
  });
  // A merge by email may keep an old company name, so set it explicitly (same as /member-profile)
  await crm.updateContact(contact.id, { company: a.company }).catch((e) => console.warn("[strategy-call] company:", String(e)));
  // A merge may not union tags on every CRM release, so add them explicitly too
  await crm.addContactTags(contact.id, tags).catch((e) => console.warn("[strategy-call] tags:", String(e)));

  const lines = answerLines(p, a, r);
  await crm
    .addContactNote(contact.id, `Strategy Call application (${source})\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}`)
    .catch((e) => console.warn("[strategy-call] note:", String(e)));

  if (r.result === "qualified" || r.result === "mercury") {
    const deal = {
      pipelineId: PIPELINE_ID,
      stageId: NEW_LEAD_STAGE_ID,
      contactId: contact.id,
      name: `${`${p.firstName} ${p.lastName}`.trim()}${a.company ? ` (${a.company})` : ""}: ${r.result === "qualified" ? "Strategy Call" : "Mercury CRM"}`,
      source,
      tags: [APPLIED_TAG, RESULT_TAG[r.result]],
    };
    try {
      await crm.upsertOpportunity(deal);
    } catch (err) {
      // Older CRM releases have no upsert route: look for an open deal, create one if there is none
      if (!(err instanceof crm.CrmError) || (err.status !== 404 && err.status !== 405)) {
        console.warn("[strategy-call] deal upsert:", String(err));
      } else {
        try {
          const open = await crm.listOpenOpportunities(contact.id, PIPELINE_ID);
          if (!open.length) await crm.createOpportunity(deal);
        } catch (e) {
          console.warn("[strategy-call] deal:", String(e));
        }
      }
    }
  }

  // Alert Hamilton. A failed alert never fails the application: the CRM already has it.
  const subject = `Strategy Call application: ${`${p.firstName} ${p.lastName}`.trim()} · ${RESULT_LABEL[r.result]} (${r.score}/100)`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a"><p><strong>${esc(subject)}</strong></p><table cellpadding="6" style="border-collapse:collapse">${lines
    .map(([k, v]) => `<tr><td style="vertical-align:top;color:#475569;white-space:nowrap">${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join("")}</table><p style="color:#475569">Saved to the Hamilton Pinto CRM sub-account. Qualified applicants were shown your 1:1 calendar.</p></div>`;
  const text = `${subject}\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}`;
  await crm.sendEmail({ to: HOST_EMAIL, subject, html, text }).catch((e) => console.warn("[strategy-call] alert:", String(e)));

  return { contactId: contact.id };
}
