/**
 * Short "something happened" email to Hamilton. Sent by the site itself because the CRM's own
 * triggers (form submitted, appointment booked / no-show / completed) stopped starting workflows
 * in December 2026. Never throws: the lead or booking is already saved when this runs.
 */
import * as crm from "@/lib/booking/crm-api";

const HOST_EMAIL = process.env.HOST_ALERT_EMAIL ?? process.env.STRATEGY_CALL_ALERT_EMAIL ?? "hpintojr@gmail.com";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function alertHost(o: { subject: string; lines: [string, string | undefined | null | false][]; footer?: string }) {
  const subject = o.subject.replace(/[\r\n]+/g, " ").slice(0, 180);
  const lines = o.lines.filter((l): l is [string, string] => !!l[1]);
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a"><p><strong>${esc(subject)}</strong></p><table cellpadding="6" style="border-collapse:collapse">${lines
    .map(([k, v]) => `<tr><td style="vertical-align:top;color:#475569;white-space:nowrap">${esc(k)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join("")}</table>${o.footer ? `<p style="color:#475569">${esc(o.footer)}</p>` : ""}</div>`;
  const text = [subject, "", ...lines.map(([k, v]) => `${k}: ${v}`), ...(o.footer ? ["", o.footer] : [])].join("\n");
  try {
    await crm.sendEmail({ to: HOST_EMAIL, subject, html, text });
    return true;
  } catch (err) {
    console.warn("[host-alert]", String(err));
    return false;
  }
}
