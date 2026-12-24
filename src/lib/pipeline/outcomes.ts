/**
 * Records what happened on past strategy sessions. Runs with the reminder cron (every 10 minutes).
 *  - Completed: the deal moves from Discovery Call Booked to Discovery Call Completed.
 *  - No-show:   the contact gets the discovery-no-show tag.
 * Hamilton gets an email either way. The guest is never emailed or texted from here.
 * Each outcome is recorded as a contact note first, so it is handled once.
 */
import { calendars } from "@/lib/booking/config";
import * as crm from "@/lib/booking/crm-api";
import { alertHost } from "@/lib/host-alert";
import { syncDeal } from "./deals";
import { OUTCOMES_FROM, outcomeDue, outcomeMarker } from "./stages";

const LOOKBACK = 14 * 86_400_000;

export async function recordOutcomes(now = Date.now()) {
  const report: { appointmentId: string; status: string; deal?: string }[] = [];
  for (const cal of Object.values(calendars)) {
    const appts = await crm.listAppointments({ calendarId: cal.calendarId, startDate: Math.max(OUTCOMES_FROM, now - LOOKBACK), endDate: now });
    for (const a of appts) {
      if (!outcomeDue(a, "", now)) continue;
      const notes = await crm.listContactNotes(a.contactId).catch(() => null);
      if (notes === null || !outcomeDue(a, notes.map((n) => n.content ?? n.body ?? "").join("\n"), now)) continue;
      const name = `${a.contact?.firstName ?? ""} ${a.contact?.lastName ?? ""}`.trim() || a.contact?.email || "Guest";
      const done = a.status === "completed";
      try {
        await crm.addContactNote(a.contactId, `${cal.name} marked ${done ? "completed" : "no-show"}. ${outcomeMarker(a.id, a.status)}`);
        let deal: string | undefined;
        if (done) deal = await syncDeal("completed", { contactId: a.contactId, name: `${name}: ${cal.name}`, source: "hamiltonpinto.com/book" });
        else await crm.addContactTags(a.contactId, ["discovery-no-show"]);
        const when = new Intl.DateTimeFormat("en-US", { timeZone: cal.timezone, dateStyle: "medium", timeStyle: "short" }).format(new Date(a.startTime));
        await alertHost({
          subject: done ? `Session completed: ${name}` : `No-show: ${name}`,
          lines: [
            ["Session", `${cal.name}, ${when} PT`],
            ["Email", a.contact?.email],
            ["Phone", a.contact?.phone],
            ["Deal", done ? (deal === "moved" ? "Moved to Discovery Call Completed" : deal === "failed" ? "Could not be moved, please check it" : "No deal was waiting in Discovery Call Booked") : false],
          ],
          footer: done ? "Next: send the recap and proposal." : "They have not been emailed. Reach out to rebook when you are ready.",
        });
        report.push({ appointmentId: a.id, status: a.status, deal });
      } catch (err) {
        console.error("[pipeline] outcome", a.id, String(err));
        report.push({ appointmentId: a.id, status: "error" });
      }
    }
  }
  return report;
}
