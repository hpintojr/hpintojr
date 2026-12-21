/** Member Profile emails. Copy is from section 3 of the Dec 21, 2026 plan in Notion. */
import type { Wave } from "./schedule";

export type ProfileEmail = { subject: string; preheader: string; paragraphs: string[]; button?: string };

export const requests: Record<Wave["id"], ProfileEmail> = {
  request: {
    subject: "Help me choose our next AI lab examples",
    preheader: "About 60 seconds: your company, your role and where AI could help.",
    paragraphs: [
      "Hi {{name}},",
      "Thanks for being part of the cohort. What would make our next session useful to you?",
      "Tell me a little about your company, your role and where AI could save you time.",
    ],
    button: "Share your priorities",
  },
  reminder1: {
    subject: "What should we work on next?",
    preheader: "I'm picking examples for the next labs.",
    paragraphs: ["Hi {{name}},", "I'm picking examples for the next labs. If you have a minute, tell me what you'd like to improve at work."],
    button: "Tell me what to cover",
  },
  reminder2: {
    subject: "Last reminder to share your lab preferences",
    preheader: "One last note before I plan the next sessions.",
    paragraphs: [
      "Hi {{name}},",
      "One last reminder before I plan the next sessions. You can share your priorities here.",
      "Thanks for helping me choose examples that fit your work.",
    ],
    button: "Share your priorities",
  },
};

/** No name on purpose: the form is public, so nothing a visitor typed is ever put in an email to someone else */
export const thanks: ProfileEmail = {
  subject: "Thanks for sharing your priorities",
  preheader: "I'll use your answers to plan our next sessions.",
  paragraphs: ["I've got your answers. I'll use them to choose examples and workflows for our upcoming sessions.", "See you at the next lab."],
};

const ADDRESS = "Hamilton Pinto Jr. · 231 E Alessandro Blvd Ste A-208, Riverside, CA 92508";
const NOT_OFFICIAL = "These sessions are not an official MasterClass Executive or Chicago Booth event.";
const footer = (mail: ProfileEmail) =>
  mail.button
    ? [`You're getting this because you registered for Hamilton Pinto Jr.'s member-hosted Monday Strategy Sessions. ${NOT_OFFICIAL} Don't want emails like this? Reply "unsubscribe" and you won't get any more.`, ADDRESS]
    : [`You're getting this because this email address was used on the Member Profile form at hamiltonpinto.com. ${NOT_OFFICIAL}`, ADDRESS];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function render(mail: ProfileEmail, firstName: string, url: string) {
  const lines = mail.paragraphs.map((t) => t.split("{{name}}").join(firstName.trim() || "there"));
  const p = (t: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#172b34;">${esc(t)}</p>`;
  const button = mail.button
    ? `<p style="margin:8px 0 24px;"><a href="${esc(url)}" style="display:inline-block;background:#e8b931;color:#172b34;font-weight:bold;font-size:16px;text-decoration:none;padding:14px 26px;border-radius:10px;">${esc(mail.button)}</a></p>`
    : "";
  const html = `<div style="margin:0;padding:0;background:#faf9f6;"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(mail.preheader)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#faf9f6;"><tr><td align="center" style="padding:28px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #dedfd8;border-radius:18px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;"><tr><td style="background:#172b34;padding:20px 32px;color:#ffffff;font-size:15px;font-weight:bold;letter-spacing:.3px;">Hamilton Pinto Jr.</td></tr><tr><td style="padding:32px 32px 8px;">${lines.map(p).join("")}${button}${p("Hamilton")}</td></tr><tr><td style="padding:0 32px 28px;font-size:12px;line-height:1.5;color:#6b7280;">${footer(mail).map(esc).join("<br>")}</td></tr></table></td></tr></table></div>`;
  const text = [...lines, ...(mail.button ? [`${mail.button}: ${url}`] : []), "Hamilton", footer(mail).join("\n")].join("\n\n");
  return { subject: mail.subject, html, text };
}
