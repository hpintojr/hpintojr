/**
 * Branded booking emails for hamiltonpinto.com, matching the Strategy Session reminder emails:
 * dark header with the white signature, date-tile ticket, pill buttons, cream page.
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

const SANS = "Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";
const RESPONSIVE = `<style>@media only screen and (max-width:520px){td.px{padding-left:18px !important;padding-right:18px !important;}td.tkt{padding:18px 16px !important;}.tkday{font-size:20px !important;}img.sig{width:130px !important;}td.outer{padding:16px 8px !important;}}</style>`;

/** Date parts for the calendar tile, in the guest's time zone. */
function dateParts(start: string | number, end: string | number, tz: string) {
  const d = new Date(start);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: tz, ...o }).format(d);
  const t = (x: string | number, o: Intl.DateTimeFormatOptions = {}) =>
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", ...o }).format(new Date(x));
  return {
    mon: f({ month: "short" }).toUpperCase(),
    day: f({ day: "numeric" }),
    dow: f({ weekday: "short" }).toUpperCase(),
    full: f({ weekday: "long", month: "long", day: "numeric" }),
    time: `${t(start)} to ${t(end, { timeZoneName: "short" })}`,
  };
}

function pillButton(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;background:#172b34;color:#ffffff;text-decoration:none;font-family:${SANS};font-weight:700;font-size:15px;padding:14px 28px;border-radius:999px;">${label}</a>`;
}

function chip(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;background:#ffffff;border:1px solid #dedfd8;color:#172b34;text-decoration:none;font-family:${SANS};font-size:13px;font-weight:700;padding:9px 16px;border-radius:999px;margin:0 8px 8px 0;">${label}</a>`;
}

/** Dark ticket with the date tile, like the Strategy Session reminder emails. */
function ticket(label: string, start: string | number, end: string | number, tz: string, cal: BookingCalendar, after: string) {
  const dp = dateParts(start, end, tz);
  return `<tr><td class="px" style="padding:22px 32px 0 32px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border:1px solid #dedfd8;border-radius:16px;"><tr><td class="tkt" style="background:#172b34;background-image:linear-gradient(135deg,#172b34 0%,#244651 100%);border-radius:16px 16px 0 0;padding:22px 22px;"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="vertical-align:middle;padding-right:18px;"><table role="presentation" width="84" cellspacing="0" cellpadding="0" border="0" style="width:84px;background:#ffffff;border-radius:14px;"><tr><td align="center" style="background:#c94f3d;border-radius:14px 14px 0 0;padding:5px 0;font-family:${SANS};font-size:12px;font-weight:700;letter-spacing:2px;color:#ffffff;">${dp.mon}</td></tr><tr><td align="center" style="padding:8px 0 0 0;font-family:${SERIF};font-size:40px;line-height:1;color:#172b34;">${dp.day}</td></tr><tr><td align="center" style="padding:3px 0 9px 0;font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:1.6px;color:#7a8689;">${dp.dow}</td></tr></table></td><td style="vertical-align:middle;"><div style="font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#9fc2b6;">${esc(label)}</div><div class="tkday" style="font-family:${SERIF};font-size:24px;line-height:1.2;color:#ffffff;margin-top:4px;">${esc(dp.full)}</div><div style="font-family:${SANS};font-size:15px;font-weight:700;color:#e6efe9;margin-top:6px;">${esc(dp.time)}</div><div style="font-family:${SANS};font-size:13px;color:#9fb3b8;margin-top:2px;">${cal.durationMin} minutes, 1:1 with Hamilton</div></td></tr></table></td></tr><tr><td style="padding:18px 22px 0 22px;"><div style="font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#7a8689;margin-bottom:4px;">Where</div><div style="font-family:${SANS};font-size:15px;font-weight:700;color:#172b34;">Google Meet</div><div style="font-family:${SANS};font-size:13.5px;color:#59686b;margin-top:2px;">The join link is in your Google Calendar invite. Join a few minutes early.</div></td></tr><tr><td style="padding:16px 22px 22px 22px;">${after}</td></tr></table></td></tr>`;
}

const sectionLabel = (t: string) =>
  `<div style="font-family:${SANS};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#346459;font-weight:700;margin-bottom:10px;">${t}</div>`;
const row = (inner: string, pad = "22px 32px 0 32px") => `<tr><td class="px" style="padding:${pad};">${inner}</td></tr>`;
const link = (href: string, label: string) => `<a href="${href}" style="color:#346459;">${label}</a>`;

function shell(eyebrow: string, h1: string, intro: string, rows: string, footerWhy: string) {
  return `${RESPONSIVE}<div style="margin:0;padding:0;background:#faf9f6;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#faf9f6;"><tr><td class="outer" align="center" style="padding:28px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #dedfd8;border-radius:18px;color:#172b34;overflow:hidden;"><tr><td class="px" style="background:#172b34;border-radius:18px 18px 0 0;padding:20px 32px;"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="vertical-align:middle;"><a href="https://hamiltonpinto.com" style="text-decoration:none;"><img src="https://hamiltonpinto.com/email/hamilton-signature-white.png" alt="Hamilton Pinto Jr., Consultant" class="sig" width="170" style="display:block;width:170px;height:auto;border:0;" /></a></td><td style="vertical-align:middle;padding:0 14px;font-family:${SANS};font-size:22px;color:#4d6670;">|</td><td style="vertical-align:middle;font-family:${SANS};font-size:14px;color:#c9d2d4;white-space:nowrap;">1:1 Strategy Session</td></tr></table></td></tr><tr><td class="px" style="padding:30px 32px 0 32px;"><div style="font-family:${SANS};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#346459;font-weight:700;">${eyebrow}</div><h1 style="margin:10px 0 10px 0;font-family:${SERIF};font-size:30px;line-height:1.15;font-weight:400;color:#172b34;">${h1}</h1><p style="margin:0 0 4px 0;font-family:${SANS};font-size:16px;line-height:1.6;color:#59686b;">${intro}</p></td></tr>${rows}<tr><td style="padding:24px 32px 28px 32px;"><div style="border-top:1px solid #dedfd8;padding-top:14px;font-family:${SANS};font-size:12px;line-height:1.6;color:#7a8689;">Hamilton Pinto Jr. &middot; <a href="https://hamiltonpinto.com" style="color:#346459;">hamiltonpinto.com</a> &middot; hpinto@xbeton.com<br>${footerWhy}</div></td></tr></table></td></tr></table></div>`;
}

export function buildEmail(i: EmailInput): { subject: string; html: string; text: string } {
  const name = esc(i.firstName || "there");
  const when = formatWhen(i.start, i.tz);
  const short = formatShortDate(i.start, i.tz);
  const callName = i.cal.name;
  const why = "You're receiving this email because you booked a session on hamiltonpinto.com.";
  const resched = manageUrl(i.appointmentId, "reschedule");
  const cancel = manageUrl(i.appointmentId, "cancel");
  const gcal = googleCalendarUrl({ title: callName, start: i.start, end: i.end, details: `${i.cal.summary}\n\nReschedule or cancel: ${manageUrl(i.appointmentId)}` });
  const calRow = row(sectionLabel("Not on your calendar yet?") + chip(icsUrl(i.appointmentId), "Apple Calendar") + chip(gcal, "Google Calendar") + chip(icsUrl(i.appointmentId), "Outlook"));
  const changeRow = row(`<div style="background:#e7efeb;border-radius:12px;padding:12px 16px;font-family:${SANS};font-size:14px;line-height:1.5;color:#172b34;"><strong style="color:#346459;">Need a different time?</strong> ${link(resched, "Reschedule")} &middot; ${link(cancel, "Cancel")}</div>`, "20px 32px 0 32px");
  const manageBtn = pillButton(resched, "Manage my booking");

  switch (i.kind) {
    case "confirmed": {
      const subject = `You're booked | ${callName}, ${short}`;
      const html = shell(`Strategy Session &middot; Confirmed`, `You're booked, ${name}.`,
        `${esc(i.cal.summary)} Here are your details.`,
        ticket("Confirmed", i.start, i.end, i.tz, i.cal, manageBtn) + calRow + changeRow, why);
      const text = `You're booked, ${i.firstName}!\n\nYour ${callName} is confirmed.\n\nDate & Time: ${when}\nWhere: Google Meet (join link in your calendar invite)\nDuration: ${i.cal.durationMin} minutes\n\nReschedule: ${resched}\nCancel: ${cancel}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
    case "rescheduled": {
      const subject = `New time | ${callName}, ${short}`;
      const html = shell(`Strategy Session &middot; Rescheduled`, `You're all set, ${name}.`,
        `Your ${esc(callName)} has moved. Here is your new time.`,
        ticket("New time", i.start, i.end, i.tz, i.cal, manageBtn) + calRow + changeRow, why);
      const text = `Your ${callName} has been rescheduled.\n\nNew time: ${when}\n\nReschedule: ${resched}\nCancel: ${cancel}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
    case "cancelled": {
      const subject = `Cancelled | ${callName}, ${short}`;
      const html = shell(`Strategy Session &middot; Cancelled`, `Your session is cancelled, ${name}.`,
        `Your ${esc(callName)} on ${esc(when)} has been cancelled. If that was a mistake, or you'd like a new time, you can book again in a few clicks.`,
        row(pillButton(i.cal.bookUrl, "Book a new time")), why);
      const text = `Your ${callName} on ${when} has been cancelled.\n\nBook a new time: ${i.cal.bookUrl}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
    case "reminder": {
      const l = lead(i.minutesBefore ?? 60);
      const tomorrow = l === "tomorrow";
      const subject = tomorrow ? `Tomorrow | ${callName}, ${short}` : `Starting ${l} | ${callName}`;
      const html = shell(`Strategy Session &middot; ${tomorrow ? "Tomorrow" : "Starting soon"}`,
        tomorrow ? `See you tomorrow, ${name}.` : `See you soon, ${name}.`,
        `Quick reminder: your ${esc(callName)} is ${tomorrow ? "tomorrow" : `coming up ${l}`}.`,
        ticket(tomorrow ? "Tomorrow" : `Starts ${l}`, i.start, i.end, i.tz, i.cal, manageBtn) + changeRow, why);
      const text = `Quick reminder: your ${callName} is ${tomorrow ? "tomorrow" : `coming up ${l}`}.\n\nDate & Time: ${when}\nWhere: Google Meet (join link in your calendar invite)\n\nReschedule: ${resched}\nCancel: ${cancel}\n\nHamilton Pinto Jr.\nhamiltonpinto.com`;
      return { subject, html, text };
    }
  }
}
