import { verifyAppointment } from "@/lib/booking/links";
import { loadManaged } from "@/lib/booking/service";
import { manageUrl } from "@/lib/booking/links";

/** GET /api/booking/ics?a=<id>&s=<sig> → calendar file for Apple Calendar / Outlook */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("a");
  if (!verifyAppointment(id, url.searchParams.get("s"))) return new Response("Invalid link", { status: 403 });
  try {
    const { appt, cal } = await loadManaged(id);
    const fmt = (v: string) => new Date(v).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Hamilton Pinto Jr.//Booking//EN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${appt.id}@hamiltonpinto.com`,
      `DTSTAMP:${fmt(new Date().toISOString())}`,
      `DTSTART:${fmt(appt.startTime)}`,
      `DTEND:${fmt(appt.endTime)}`,
      `SUMMARY:${esc(cal.name)}`,
      `DESCRIPTION:${esc(`${cal.summary}\n\nThe Google Meet link is in your calendar invite.\nReschedule or cancel: ${manageUrl(appt.id)}`)}`,
      `URL:${manageUrl(appt.id)}`,
      appt.status === "cancelled" ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    return new Response(ics, {
      headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="hamilton-pinto-${cal.key}.ics"` },
    });
  } catch {
    return new Response("Booking not found", { status: 404 });
  }
}
