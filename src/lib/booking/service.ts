/**
 * Native booking flow: availability, book, reschedule, cancel and reminder emails.
 * The CRM holds the appointments; the site sends the branded emails itself (calendar
 * built-in guest emails are switched off in the CRM so guests never get two).
 */
import { after } from "next/server";
import { calendars, calendarById, type BookingCalendar } from "./config";
import * as crm from "./crm-api";
import { buildEmail, type EmailKind } from "./emails";
import { TZ_LINE, timeZoneFromNotes } from "./links";
import { alertHost } from "@/lib/host-alert";
import { syncDeal } from "@/lib/pipeline/deals";

/** YYYY-MM-DD for a moment, in a time zone */
export function ymd(d: Date, tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export async function listSlots(cal: BookingCalendar, from: string, days: number) {
  const start = new Date(`${from}T12:00:00Z`);
  const dates = Array.from({ length: days }, (_, i) => ymd(new Date(start.getTime() + i * 86_400_000), "UTC"));
  const results = await Promise.all(
    dates.map(async (date) => {
      try {
        return await crm.getAvailability(cal.appointmentTypeId, date);
      } catch (err) {
        if (err instanceof crm.CrmError && err.status >= 500) return [];
        throw err;
      }
    }),
  );
  const now = Date.now();
  const seen = new Set<string>();
  const slots: { start: string; end: string }[] = [];
  for (const list of results) {
    for (const s of list) {
      if (new Date(s.start).getTime() <= now || seen.has(s.start)) continue;
      seen.add(s.start);
      slots.push({ start: new Date(s.start).toISOString(), end: new Date(s.end).toISOString() });
    }
  }
  return slots.sort((a, b) => a.start.localeCompare(b.start));
}

/** True if `startIso` is still an open slot on the calendar */
export async function isSlotOpen(cal: BookingCalendar, startIso: string) {
  const day = ymd(new Date(startIso), cal.timezone);
  const t = new Date(startIso).getTime();
  const list = await crm.getAvailability(cal.appointmentTypeId, day);
  return list.some((s) => new Date(s.start).getTime() === t);
}

async function email(kind: EmailKind, o: { cal: BookingCalendar; appointmentId: string; contactId: string; to: string; firstName: string; start: string | number; end: string | number; tz: string; minutesBefore?: number }) {
  const msg = buildEmail({ kind, cal: o.cal, appointmentId: o.appointmentId, firstName: o.firstName, start: o.start, end: o.end, tz: o.tz, minutesBefore: o.minutesBefore });
  return crm.sendContactEmail({ contactId: o.contactId, to: o.to, subject: msg.subject, html: msg.html, text: msg.text });
}

export type BookInput = {
  cal: BookingCalendar;
  start: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  website?: string;
  answers?: Record<string, string>;
  message?: string;
  tz: string;
  source: string;
};

export async function book(i: BookInput) {
  if (!(await isSlotOpen(i.cal, i.start))) return { ok: false as const, error: "slot_taken" };
  const startMs = new Date(i.start).getTime();
  const endMs = startMs + i.cal.durationMin * 60_000;
  const notes = [
    `Booked on ${i.source}`,
    `${TZ_LINE} ${i.tz}`,
    i.company && `Company: ${i.company}`,
    i.website && `Website: ${i.website}`,
    ...Object.entries(i.answers ?? {}).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    i.message && `Notes from guest: ${i.message}`,
  ].filter(Boolean).join("\n");

  const created = await crm.createAppointment({
    appointmentTypeId: i.cal.appointmentTypeId,
    startTime: startMs,
    endTime: endMs,
    firstName: i.firstName,
    lastName: i.lastName,
    email: i.email,
    phone: i.phone,
    notes,
    formData: { ...(i.company ? { company: i.company } : {}), ...(i.website ? { website: i.website } : {}), ...(i.answers ?? {}) },
  });
  const id = created.appointmentId;

  // Contact id comes from the appointment record
  let contactId = "";
  try {
    const appt = await crm.getAppointment(id);
    contactId = appt.contactId;
    const extra: Record<string, unknown> = {};
    if (i.company) extra.company = i.company;
    if (Object.keys(extra).length) await crm.updateContact(contactId, extra).catch((e) => console.warn("[booking] contact update:", String(e)));
    await crm.addContactTags(contactId, i.cal.tags).catch((e) => console.warn("[booking] tags:", String(e)));
  } catch (err) {
    console.error("[booking] could not load new appointment", id, String(err));
  }

  let emailed = false;
  if (contactId) {
    try {
      await email("confirmed", { cal: i.cal, appointmentId: id, contactId, to: i.email, firstName: i.firstName, start: startMs, end: endMs, tz: i.tz });
      emailed = true;
    } catch (err) {
      console.error("[booking] confirmation email failed", id, String(err));
    }
    // The CRM's "appointment booked" trigger is unreliable, so the deal and alert happen here. They run after the guest has their answer, so they can neither slow nor fail the booking.
    after(async () => {
      const guest = `${i.firstName} ${i.lastName}`.trim();
      const deal = await syncDeal("booked", { contactId, name: `${guest}: ${i.cal.name}`, source: i.source });
      const when = new Intl.DateTimeFormat("en-US", { timeZone: i.cal.timezone, dateStyle: "full", timeStyle: "short" }).format(new Date(startMs));
      await alertHost({
        subject: `Session booked: ${guest}, ${when} PT`,
        lines: [
          ["Name", guest],
          ["Email", i.email],
          ["Phone", i.phone],
          ["Company", i.company],
          ["Website", i.website],
          ...Object.entries(i.answers ?? {}),
          ["Notes", i.message],
          ["Deal", { created: "Created in Discovery Call Booked", moved: "Moved to Discovery Call Booked", kept: "Already further along, left where it is", failed: "Not updated, please check the CRM" }[deal]],
        ],
      });
    });
  }
  return { ok: true as const, appointmentId: id, start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString(), emailed };
}

export async function loadManaged(id: string) {
  const appt = await crm.getAppointment(id);
  const cal = calendarById(appt.calendarId);
  if (!cal) throw new crm.CrmError(404, "Not a website calendar");
  return { appt, cal, tz: timeZoneFromNotes(appt.notes, cal.timezone) };
}

export async function reschedule(id: string, startIso: string, tz?: string) {
  const { appt, cal, tz: savedTz } = await loadManaged(id);
  if (appt.status === "cancelled") return { ok: false as const, error: "cancelled" };
  if (!(await isSlotOpen(cal, startIso))) return { ok: false as const, error: "slot_taken" };
  const startMs = new Date(startIso).getTime();
  const endMs = startMs + cal.durationMin * 60_000;
  await crm.rescheduleAppointment(id, startMs, endMs);
  const useTz = tz ?? savedTz;
  if (tz && tz !== savedTz && appt.notes) {
    await crm.updateAppointmentNotes(id, appt.notes.replace(/Guest time zone:.*$/m, `${TZ_LINE} ${tz}`)).catch(() => {});
  }
  const to = appt.contact?.email;
  if (to) {
    await email("rescheduled", { cal, appointmentId: id, contactId: appt.contactId, to, firstName: appt.contact?.firstName ?? "", start: startMs, end: endMs, tz: useTz })
      .catch((e) => console.error("[booking] reschedule email failed", id, String(e)));
  }
  return { ok: true as const, start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString() };
}

export async function cancel(id: string) {
  const { appt, cal, tz } = await loadManaged(id);
  if (appt.status === "cancelled") return { ok: true as const, already: true };
  await crm.cancelAppointment(id, "Cancelled by guest on hamiltonpinto.com");
  const to = appt.contact?.email;
  if (to) {
    await email("cancelled", { cal, appointmentId: id, contactId: appt.contactId, to, firstName: appt.contact?.firstName ?? "", start: appt.startTime, end: appt.endTime, tz })
      .catch((e) => console.error("[booking] cancel email failed", id, String(e)));
  }
  return { ok: true as const };
}

const marker = (id: string, startMs: number, minutes: number) => `[mc-reminder:${id}:${startMs}:${minutes}]`;

/**
 * Sends reminder emails that are due. Safe to call often: each reminder is recorded as a contact
 * note and never sent twice. Run every ~10 minutes.
 */
export async function sendDueReminders(now = Date.now()) {
  const report: { appointmentId: string; minutes: number; status: string }[] = [];
  for (const cal of Object.values(calendars)) {
    const maxLead = Math.max(...cal.reminders) * 60_000;
    const appts = await crm.listAppointments({ calendarId: cal.calendarId, startDate: now, endDate: now + maxLead + 60 * 60_000 });
    for (const a of appts) {
      if (a.status === "cancelled" || a.status === "no_show" || a.status === "completed") continue;
      const startMs = new Date(a.startTime).getTime();
      if (startMs <= now) continue;
      // Every booking on the calendar gets the site's branded reminders (the calendar's own
      // reminder emails are turned off). Bookings made outside the site fall back to the calendar time zone.
      const createdMs = (a as { createdAt?: string }).createdAt ? new Date((a as { createdAt?: string }).createdAt!).getTime() : 0;
      // The tightest reminder that is due now, and that wasn't already due when the call was booked
      const due = [...cal.reminders]
        .sort((x, y) => x - y)
        .find((m) => now >= startMs - m * 60_000 && startMs - m * 60_000 > createdMs + 5 * 60_000);
      if (!due) continue;
      const to = a.contact?.email;
      if (!to) continue;
      const notes = await crm.listContactNotes(a.contactId).catch(() => null);
      if (notes === null) {
        report.push({ appointmentId: a.id, minutes: due, status: "skipped: notes unavailable" });
        continue;
      }
      const sent = notes.map((n) => n.content ?? n.body ?? "").join("\n");
      // Already sent this one, or a later (tighter) one
      if (cal.reminders.some((m) => m <= due && sent.includes(marker(a.id, startMs, m)))) continue;
      const tz = timeZoneFromNotes(a.notes, cal.timezone);
      try {
        // Record first so an overlapping run can't double-send
        await crm.addContactNote(a.contactId, `Reminder email sent: ${cal.name}, ${due >= 60 ? `${due / 60}h` : `${due}m`} before the call. ${marker(a.id, startMs, due)}`);
        await email("reminder", { cal, appointmentId: a.id, contactId: a.contactId, to, firstName: a.contact?.firstName ?? "", start: startMs, end: a.endTime, tz, minutesBefore: due });
        report.push({ appointmentId: a.id, minutes: due, status: "sent" });
      } catch (err) {
        report.push({ appointmentId: a.id, minutes: due, status: `error: ${String(err).slice(0, 120)}` });
      }
    }
  }
  return report;
}
