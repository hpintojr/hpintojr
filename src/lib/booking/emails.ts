/**
 * Branded booking emails for hamiltonpinto.com, in the Hamilton Pinto Jr. style used by the
 * Strategy Session emails: green header with the white signature, cream page, Georgia headline.
 */
import type { BookingCalendar } from "./config";
import { formatShortDate, formatWhen, googleCalendarUrl, icsUrl, manageUrl } from "./links";

export type EmailKind = "confirmed" | "rescheduled" | "cancelled" | "reminder";

export type EmailInput = {
  kind: EmailKind;
  cal: BookingCalendar;
  appointmentId: string;
  firstName: string;
  start: string | number;
  end: string | number;
  tz: string;
  /** For reminders: minutes before the start */
  minutesBefore?: number;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function lead(m: number) {
  if (m >= 24 * 60) return m === 24 * 60 ? "tomorrow" : `in ${Math.round(m / 1440)} days`;
  if (m >= 60) return m === 60 ? "in 1 hour" : `in ${Math.round(m / 60)} hours`;
  return `in ${m} minutes`;
}

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 12px 12px 0;display:inline-table;"><tr><td style="border-radius:8px;background-color:#172b34;"><a href="${href}" style="display:inline-block;padding:14px 26px;font:600 15px/1 Inter,Arial,sans-serif;color:#faf9f6;text-decoration:none;border-radius:8px;">${label}</a></td></tr></table>`;
}

function detailsBox(when: string, cal: BookingCalendar) {
  const row = (k: string, v: string) =>
    `<tr><td style="padding:10px 0;border-top:1px solid #dedfd8;font:600 11px/1.4 Inter,Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase;color:#7a8689;width:110px;vertical-align:top;">${k}</td><td style="padding:10px 0;border-top:1px solid #dedfd8;font:400 15px/1.5 Inter,Arial,sans-serif;color:#172b34;">${v}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-bottom:1px solid #dedfd8;">${row("When", esc(when))}${row("Where", "Google Meet. The join link is in your calendar invite.")}${row("Length", `${cal.durationMin} minutes`)}</table>`;
}

function shell(eyebrow: string, h1: string, inner: string, footerWhy: string) {
  return `<div style="margin:0;padding:0;background:#faf9f6;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf9f6;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;"><tr><td style="background:#284d45;border-radius:12px 12px 0 0;padding:26px 32px;" align="left"><a href="https://hamiltonpinto.com" style="text-decoration:none;"><img src="https://hamiltonpinto.com/hamilton-signature-email-white.png" width="180" height="58" alt="Hamilton Pinto Jr." style="display:block;width:180px;height:58px;border:0;outline:none;font:italic 400 22px/1.3 Georgia,'Times New Roman',serif;color:#ffffff;" /></a></td></tr><tr><td style="background:#ffffff;border:1px solid #dedfd8;border-top:0;border-radius:0 0 12px 12px;padding:36px 32px;"><p style="margin:0 0 14px;font:600 11px/1.4 Inter,Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase;color:#59686b;">Hamilton Pinto Jr. &middot; ${eyebrow}</p><h1 style="margin:0 0 20px;font:400 32px/1.15 Georgia,'Times New Roman',serif;letter-spacing:-0.5px;color:#172b34;">${h1}</h1>${inner}<p style="margin:24px 0 0;font:400 16px/1.6 Inter,Arial,sans-serif;color:#172b34;">Talk soon,</p><p style="margin:10px 0 0;"><img src="https://hamiltonpinto.com/hamilton-signature-email.png" width="200" height="65" alt="Hamilton Pinto Jr." style="display:block;width:200px;height:65px;border:0;outline:none;font:italic 400 20px/1.4 Georgia,'Times New Roman',serif;color:#346459;" /></p></td></tr><tr><td style="padding:22px 8px 0;font:400 12px/1.6 Inter,Arial,sans-serif;color:#7a8689;text-align:center;"><a href="https://hamiltonpinto.com" style="color:#346459;text-decoration:underline;">hamiltonpinto.com</a> &middot; hpinto@xbeton.com<br>${footerWhy}</td></tr></table></td></tr></table></div>`;
}

const p = (html: string) => `<p style="margin:0 0 16px;font:400 16px/1.6 Inter,Arial,sans-serif;color:#172b34;">${html}</p>`;
const link = (href: string, label: string) => `<a href="${href}" style="color:#346459;">${label}</a>`;

export function buildEmail(i: EmailInput): { subject: string; html: string; text: string } {
  const name = esc(i.firstName || "there");
  const when = formatWhen(i.start, i.tz);
  const short = formatShortDate(i.start, i.tz);
  const callName = i.cal.name;
  const why = "You're receiving this email because you booked a session on hamiltonpinto.com.";
  const resched = manageUrl(i.appointmentId, "reschedule");
  const cancel = manageUrl(i.appointmentId, "cancel");
  const gcal = googleCalendarUrl({ title: callName, start: i.start, end: i.end, details: `${i.cal.summary}\n\nReschedule or cancel: ${manageUrl(i.appointmentId)}` });
  const addCal = p(`Add it to your calendar: ${link(gcal, "Google")} &middot; ${link(icsUrl(i.appointmentId), "Apple / Outlook (.ics)")}`);
  const changeLine = p(`Need a different time? ${link(resched, "Reschedule")} &middot; ${link(cancel, "Cancel")}`);

  switch (i.kind) {
    case "confirmed": {
      const subject = `Hamilton Pinto Jr. | Your ${callName} is confirmed: ${short}`;
      const html = shell(i.cal.eyebrow, `You're confirmed, ${name}!`,
        p(`Your ${esc(callName)} is booked. ${esc(i.cal.summary)}`) + detailsBox(when, i.cal) + addCal + changeLine, why);
      const text = `You're confirmed, ${i.firstName}!\n\nYour ${callName} is booked.\n\nDate & Time: ${when}\nWhere: Google Meet (join link in your calendar invite)\nDuration: ${i.cal.durationMin} minutes\n\nReschedule: ${resched}\nCancel: ${cancel}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
    case "rescheduled": {
      const subject = `Hamilton Pinto Jr. | ${callName} rescheduled: ${short}`;
      const html = shell(i.cal.eyebrow, `You're all set, ${name}`,
        p(`Your ${esc(callName)} has been moved. Here is your new time.`) + detailsBox(when, i.cal) + addCal + changeLine, why);
      const text = `Your ${callName} has been rescheduled.\n\nNew time: ${when}\n\nReschedule: ${resched}\nCancel: ${cancel}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
    case "cancelled": {
      const subject = `Hamilton Pinto Jr. | ${callName} cancelled: ${short}`;
      const html = shell(i.cal.eyebrow, `Your session is cancelled, ${name}`,
        p(`Your ${esc(callName)} on ${esc(when)} has been cancelled.`) + p("If that was a mistake or you'd like a new time, you can book again in a few clicks.") + button(i.cal.bookUrl, "Book a new time"), why);
      const text = `Your ${callName} on ${when} has been cancelled.\n\nBook a new time: ${i.cal.bookUrl}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
    case "reminder": {
      const l = lead(i.minutesBefore ?? 60);
      const subject = l === "tomorrow" ? `Hamilton Pinto Jr. | Your ${callName} is tomorrow` : `Hamilton Pinto Jr. | Your ${callName} starts ${l}`;
      const html = shell(i.cal.eyebrow, `See you soon, ${name}`,
        p(`Quick reminder: your ${esc(callName)} is ${l === "tomorrow" ? "tomorrow" : `coming up ${l}`}.`) + detailsBox(when, i.cal) +
        p(`Can't make it? No problem. ${link(resched, "Reschedule here")} and pick a better time, or ${link(cancel, "cancel")}.`), why);
      const text = `Quick reminder: your ${callName} is ${l === "tomorrow" ? "tomorrow" : `coming up ${l}`}.\n\nDate & Time: ${when}\nWhere: Google Meet (join link in your calendar invite)\n\nReschedule: ${resched}\nCancel: ${cancel}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
  }
}
