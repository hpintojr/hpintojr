/** Strategy Session emails, built from the session's entry in sessions.json. Same design as the Dec 21 set Hamilton approved. */
import type { MailId, Session } from "./plan";

const SITE = "https://hamiltonpinto.com";
const PAGE = `${SITE}/strategy`;
const TITLE = "Strategy Session with Hamilton Pinto Jr.";
const SANS = "font-family:Helvetica,Arial,sans-serif;";
const SERIF = "font-family:Georgia,'Times New Roman',serif;";
const KICKER = `${SANS}font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#346459;font-weight:700;`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The form is public, so only something that looks like a name is ever put in an email */
const safeName = (s: string) => (/^[\p{L}\p{M}' ’-]{1,40}$/u.test(s.trim()) ? s.trim() : "friend");

const STYLE =
  "<style>@media only screen and (max-width:520px){td.hc{display:block !important;width:100% !important;padding:0 0 10px 0 !important;}td.px{padding-left:18px !important;padding-right:18px !important;}td.tkt{padding:18px 16px !important;}.tkday{font-size:20px !important;}img.sig{width:130px !important;}td.outer{padding:16px 8px !important;}}</style>";

function copyFor(id: MailId, s: Session, name: string, thanks: boolean) {
  const day = s.longDate.replace(/, \d{4}$/, ""); // Monday, January 4
  const weekday = day.split(",")[0];
  const at = `${s.timeLabel.split(" to ")[0].replace(":00", "")} PT`; // 3:00 -> "3 PM PT" (PM added below)
  const time = /[AP]M/.test(at) ? at : at.replace(" PT", ` ${/PM/.test(s.timeLabel) ? "PM" : "AM"} PT`);
  const plan = `Two hours on Google Meet: ${(s.ticketNote ?? `${s.hourOne.title}, then ${s.hourTwo.title}`).toLowerCase().replace("q&a", "Q&A")}. Here is your link and the plan.`;
  const all: Record<MailId, { subject: string; preheader: string; when: string; tile: string; heading: string; intro: string }> = {
    confirm: {
      subject: `You're in | Strategy Session, ${day}, ${time}`,
      preheader: "Your seat is confirmed. Save this email, it has your Google Meet link.",
      when: s.dateLabel,
      tile: "You're registered",
      heading: `You're in, ${name}.`,
      intro: `Your seat is confirmed for the two-hour Strategy Session. Keep this email: it has your Google Meet link.${
        thanks ? " Thanks for telling me about your work. I'll use your answers to choose examples that fit the room." : ""
      }`,
    },
    invite: {
      subject: `Your seat is saved | Strategy Session, ${day}, ${time}`,
      preheader: "Same Google Meet link. You don't need to register again.",
      when: s.dateLabel,
      tile: "You're already in",
      heading: `We're back Monday, ${name}.`,
      intro: "You've joined us before, so your seat is already saved and you don't need to register again. It's the same Google Meet link as every Monday.",
    },
    fri: { subject: `${weekday}, ${time} | Strategy Session, ${day.split(", ")[1]}`, preheader: plan, when: s.dateLabel, tile: weekday, heading: `See you ${weekday}, ${name}.`, intro: plan },
    "24h": { subject: `Tomorrow, ${time} | Strategy Session, ${day}`, preheader: plan, when: "Tomorrow", tile: "Tomorrow", heading: `See you tomorrow, ${name}.`, intro: plan },
    "8am": { subject: `Today, ${time} | Strategy Session, ${day}`, preheader: plan, when: "Today", tile: "Today", heading: `See you today, ${name}.`, intro: plan },
    "15m": { subject: `Starting in 15 minutes | Strategy Session, ${day}`, preheader: plan, when: "Starting in 15 minutes", tile: "Today", heading: `Starting in 15 minutes, ${name}.`, intro: plan },
  };
  return { ...all[id], day };
}

const compact = (iso: string) => iso.replace(/[-:]/g, "");
const clock = (ms: number) => new Date(ms).toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }).replace(":00", "");
const span = (from: number, to: number) => `${clock(from).replace(/ [AP]M/, "")} to ${clock(to)} PT`;

function hourCard(n: "01" | "02", when: string, title: string, body: string) {
  const dark = n === "02";
  const box = dark ? "background:#172b34;background-image:linear-gradient(160deg,#172b34,#244651);border:1px solid #172b34;" : "background:#ffffff;border:1px solid #dedfd8;";
  return `<td class="hc" width="50%" valign="top" style="padding:${dark ? "0 0 0 6px" : "0 6px 0 0"};"><div style="${box}border-radius:16px;padding:18px 18px 20px;min-height:211px;"><div style="${SERIF}font-size:30px;line-height:1;color:${dark ? "#3d5862" : "#d7e3de"};">${n}</div><div style="${SANS}font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${dark ? "#cfe3dc" : "#346459"};margin:8px 0 6px;">${when}</div><div style="${SERIF}font-size:17px;line-height:1.3;color:${dark ? "#ffffff" : "#172b34"};margin-bottom:6px;">${esc(title)}</div><div style="${SANS}font-size:13.5px;line-height:1.55;color:${dark ? "#c9d6d9" : "#59686b"};">${esc(body)}</div></div></td>`;
}

const row = (inner: string, top = 22) => `<tr><td class="px" style="padding:${top}px 32px 0 32px;">${inner}</td></tr>`;
const calButton = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#ffffff;border:1px solid #dedfd8;color:#172b34;text-decoration:none;${SANS}font-size:13px;font-weight:700;padding:9px 16px;border-radius:999px;margin:0 8px 8px 0;">${label}</a>`;

export function render(id: MailId, s: Session, firstName: string, thanks = false) {
  const name = safeName(firstName);
  const c = copyFor(id, s, name, thanks);
  const start = Date.parse(s.startUtc);
  const mid = start + 3_600_000;
  const [mon, dayNum] = s.shortDate.split(" ");
  const join = esc(s.meetUrl);
  const details = `Two hour member-hosted Strategy Session. Join: ${s.meetUrl}`;
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(TITLE)}&dates=${compact(s.startUtc)}/${compact(s.endUtc)}&location=${encodeURIComponent(s.meetUrl)}&details=${encodeURIComponent(details)}`;
  const outlook = `https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=${encodeURIComponent(TITLE)}&startdt=${encodeURIComponent(s.startUtc)}&enddt=${encodeURIComponent(s.endUtc)}&location=${encodeURIComponent(s.meetUrl)}&body=${encodeURIComponent(details)}`;
  const link = `<a href="${PAGE}" style="color:#346459;">hamiltonpinto.com/strategy</a>`;
  const optOut = id === "confirm" ? "" : `<br>You're getting this because you registered for these Monday sessions. Don't want these emails? Reply "unsubscribe".`;

  const ticket = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border:1px solid #dedfd8;border-radius:16px;"><tr><td class="tkt" style="background:#172b34;background-image:linear-gradient(135deg,#172b34 0%,#244651 100%);border-radius:16px 16px 0 0;padding:22px 22px;"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="vertical-align:middle;padding-right:18px;"><table role="presentation" width="84" cellspacing="0" cellpadding="0" border="0" style="width:84px;background:#ffffff;border-radius:14px;"><tr><td align="center" style="background:#c94f3d;border-radius:14px 14px 0 0;padding:5px 0;${SANS}font-size:12px;font-weight:700;letter-spacing:2px;color:#ffffff;">${mon.toUpperCase()}</td></tr><tr><td align="center" style="padding:8px 0 0 0;${SERIF}font-size:40px;line-height:1;color:#172b34;">${dayNum}</td></tr><tr><td align="center" style="padding:3px 0 9px 0;${SANS}font-size:11px;font-weight:700;letter-spacing:1.6px;color:#7a8689;">${c.day.slice(0, 3).toUpperCase()}</td></tr></table></td><td style="vertical-align:middle;"><div style="${SANS}font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#9fc2b6;">${esc(c.tile)}</div><div class="tkday" style="${SERIF}font-size:24px;line-height:1.2;color:#ffffff;margin-top:4px;">${esc(c.day)}</div><div style="${SANS}font-size:15px;font-weight:700;color:#e6efe9;margin-top:6px;">${esc(s.timeLabel)}</div><div style="${SANS}font-size:13px;color:#9fb3b8;margin-top:2px;">${esc(s.etLabel)}</div></td></tr></table></td></tr><tr><td style="padding:18px 22px 0 22px;"><div style="${SANS}font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#7a8689;margin-bottom:4px;">Where</div><div style="${SANS}font-size:15px;font-weight:700;color:#172b34;">Google Meet</div><div style="${SANS}font-size:13.5px;color:#59686b;margin-top:2px;">Same link every Monday. No waiting room. Join a few minutes early.</div></td></tr><tr><td style="padding:16px 22px 22px 22px;"><a href="${join}" style="display:inline-block;background:#172b34;color:#ffffff;text-decoration:none;${SANS}font-weight:700;font-size:15px;padding:14px 28px;border-radius:999px;">Join Google Meet</a><div style="${SANS}font-size:12px;color:#7a8689;margin-top:10px;">Link: <a href="${join}" style="color:#346459;">${join.replace("https://", "")}</a></div></td></tr></table>`;

  const body = [
    `<tr><td class="px" style="background:#172b34;border-radius:18px 18px 0 0;padding:20px 32px;"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="vertical-align:middle;"><a href="${SITE}" style="text-decoration:none;"><img src="${SITE}/email/hamilton-signature-white.png" alt="Hamilton Pinto Jr., Consultant" class="sig" width="170" style="display:block;width:170px;height:auto;border:0;"></a></td><td style="vertical-align:middle;padding:0 14px;${SANS}font-size:22px;color:#4d6670;">|</td><td style="vertical-align:middle;${SANS}font-size:14px;color:#c9d2d4;white-space:nowrap;">MasterClass Executive</td></tr></table></td></tr>`,
    row(
      `<div style="${KICKER}">Strategy Session &middot; ${esc(c.when)}</div><h1 style="margin:10px 0 10px 0;${SERIF}font-size:30px;line-height:1.15;font-weight:400;color:#172b34;">${esc(c.heading)}</h1><p style="margin:0 0 16px 0;${SANS}font-size:16px;line-height:1.6;color:#59686b;">${esc(c.intro)}</p>`,
      30,
    ),
    row(ticket),
    row(
      `<div style="${KICKER}margin-bottom:12px;">The two-hour plan</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>${hourCard("01", `Hour one &middot; ${span(start, mid)}`, s.hourOne.title, s.hourOne.body)}${hourCard("02", `Hour two &middot; ${span(mid, Date.parse(s.endUtc))}`, s.hourTwo.title, s.hourTwo.body)}</tr></table>`,
    ),
    row(`<div style="${SANS}font-size:14px;line-height:1.55;color:#59686b;"><strong style="color:#346459;">Bring your pod:</strong> Know someone in your pod who should be in the room? Share this with them and bring them along.</div>`, 20),
    row(
      `<div style="${KICKER}margin-bottom:10px;">${id === "confirm" ? "Add it to your calendar" : "Not on your calendar yet?"}</div>${calButton(`${PAGE}/strategy-session.ics`, "Apple Calendar")}${calButton(google, "Google Calendar")}${calButton(outlook, "Outlook")}`,
    ),
    row(
      `<div style="background:#e7efeb;border-radius:12px;padding:12px 16px;${SANS}font-size:14px;line-height:1.5;color:#172b34;"><strong style="color:#346459;">Heads up:</strong> this session is recorded for Hamilton's private notes only. Recordings are never shared or posted. Details at ${link}.</div>`,
      20,
    ),
    `<tr><td style="padding:24px 32px 28px 32px;"><div style="border-top:1px solid #dedfd8;padding-top:14px;${SANS}font-size:12px;line-height:1.6;color:#7a8689;">Hosted by Hamilton Pinto Jr., Pod 3 lead. Member-run session, not an official MasterClass Executive or Chicago Booth event.${optOut}<br>Powered by Mercury CRM.</div></td></tr>`,
  ].join("");

  const html = `${STYLE}<div style="margin:0;padding:0;background:#faf9f6;"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.preheader)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#faf9f6;"><tr><td class="outer" align="center" style="padding:28px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #dedfd8;border-radius:18px;color:#172b34;overflow:hidden;">${body}</table></td></tr></table></div>`;
  const text = [
    c.heading,
    c.intro,
    `${c.day}, ${s.timeLabel} (${s.etLabel}), on Google Meet.\nJoin: ${s.meetUrl}\nDetails: ${PAGE}`,
    `Hour one: ${s.hourOne.title}\nHour two: ${s.hourTwo.title}`,
    `Hosted by Hamilton Pinto Jr., Pod 3 lead. Member-run session, not an official MasterClass Executive or Chicago Booth event.${id === "confirm" ? "" : ' Don\'t want these emails? Reply "unsubscribe".'}`,
  ].join("\n\n");
  return { subject: c.subject, html, text };
}
