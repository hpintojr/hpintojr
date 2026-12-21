/** Feedback and Review survey emails. {{name}} and {{url}} are filled in per person by send.ts. */
export type SurveyEmail = { subject: string; preheader: string; paragraphs: string[]; button: string };

export const groupInvite: SurveyEmail = {
  subject: "Quick favor: how have the Monday sessions helped you?",
  preheader: "3 minutes, and it shapes what we cover when we're back on January 4.",
  paragraphs: [
    "Hi {{name}},",
    "Thank you for being part of the Monday Strategy Sessions this fall. Six sessions in, I want to hear what has actually worked for you and what hasn't, so the sessions we start again on Monday, January 4 are even more useful.",
    "Would you take 3 minutes to answer a few questions? The link is just for you.",
    "If something you picked up changed how you work, I'd love to hear the story. There's a space for that, and an option for a short 15-minute call if you're up for it.",
    "Your answers come straight to me. I'll only share a review on hamiltonpinto.com if you say yes in the survey, and only the way you choose: with your name, first name only, or anonymously.",
    "Thank you,<br>Hamilton",
  ],
  button: "Share your feedback",
};

export const oneOnOneInvite: SurveyEmail = {
  subject: "How has our strategy session helped since?",
  preheader: "3 minutes of honest feedback would mean a lot.",
  paragraphs: [
    "Hi {{name}},",
    "Thank you again for our strategy session. I'm asking everyone I've worked with 1:1 a few quick questions about what was useful, what you've put into action since, and what you'd want help with next.",
    "Would you take 3 minutes? The link is just for you.",
    "Honest answers help me most, including what didn't land. I'll only share a review on hamiltonpinto.com if you say yes in the survey, and only the way you choose: with your name, first name only, or anonymously.",
    "Thank you,<br>Hamilton",
  ],
  button: "Share your feedback",
};

export const reminder: SurveyEmail = {
  subject: "In case this got buried: 3 quick questions",
  preheader: "Your feedback link is still open.",
  paragraphs: [
    "Hi {{name}},",
    "In case my note last week got lost in the holiday inbox: I'd really value 3 minutes of your feedback on our sessions. Your link is still open.",
    "If you'd rather not, no problem at all, and this is the last reminder.",
    "Thank you,<br>Hamilton",
  ],
  button: "Share your feedback",
};

const FOOTER =
  "You're getting this because you registered for Hamilton Pinto Jr.'s member-hosted Monday Strategy Sessions or had a 1:1 strategy session with him. These sessions are not an official MasterClass Executive or Chicago Booth event. Don't want emails like this? Reply \"unsubscribe\" and you won't get any more.<br>Hamilton Pinto Jr. · 231 E Alessandro Blvd Ste A-208, Riverside, CA 92508";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function render(mail: SurveyEmail, firstName: string, url: string) {
  const name = esc(firstName.trim() || "there");
  const href = esc(url);
  const p = mail.paragraphs
    .map((t) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#172b34;">${t.split("{{name}}").join(name)}</p>`)
    .join("");
  const html = `<div style="margin:0;padding:0;background:#faf9f6;"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(mail.preheader)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#faf9f6;"><tr><td align="center" style="padding:28px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #dedfd8;border-radius:18px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;"><tr><td style="background:#172b34;padding:20px 32px;color:#ffffff;font-size:15px;font-weight:bold;letter-spacing:.3px;">Hamilton Pinto Jr.</td></tr><tr><td style="padding:32px 32px 8px;">${p.replace(
    /(<p[^>]*>Thank you,<br>Hamilton<\/p>)$/,
    `<p style="margin:8px 0 24px;"><a href="${href}" style="display:inline-block;background:#e8b931;color:#172b34;font-weight:bold;font-size:16px;text-decoration:none;padding:14px 26px;border-radius:10px;">${esc(mail.button)}</a></p>$1`,
  )}</td></tr><tr><td style="padding:0 32px 28px;font-size:12px;line-height:1.5;color:#6b7280;">${FOOTER}</td></tr></table></td></tr></table></div>`;
  const text = [
    ...mail.paragraphs.slice(0, -1).map((t) => t.split("{{name}}").join(firstName.trim() || "there")),
    `${mail.button}: ${url}`,
    "",
    "Thank you,",
    "Hamilton",
    "",
    FOOTER.replace(/<br>/g, "\n"),
  ].join("\n\n");
  return { subject: mail.subject, html, text };
}
