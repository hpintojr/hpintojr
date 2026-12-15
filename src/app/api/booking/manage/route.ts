import { NextResponse } from "next/server";
import { CrmError, crmConfigured } from "@/lib/booking/crm-api";
import { isValidTimeZone, verifyAppointment } from "@/lib/booking/links";
import { cancel, loadManaged, reschedule } from "@/lib/booking/service";

/** GET /api/booking/manage?a=<id>&s=<sig> → the appointment, for the manage page */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("a");
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Booking is not configured" }, { status: 503 });
  if (!verifyAppointment(id, url.searchParams.get("s"))) return NextResponse.json({ ok: false, error: "This link isn't valid." }, { status: 403 });
  try {
    const { appt, cal, tz } = await loadManaged(id);
    return NextResponse.json({
      ok: true,
      appointment: { id: appt.id, start: appt.startTime, end: appt.endTime, status: appt.status, firstName: appt.contact?.firstName ?? "" },
      calendar: { key: cal.key, name: cal.name, durationMin: cal.durationMin, bookUrl: cal.bookUrl },
      tz,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const status = err instanceof CrmError && err.status === 404 ? 404 : 502;
    return NextResponse.json({ ok: false, error: status === 404 ? "We couldn't find that booking." : "Something went wrong." }, { status });
  }
}

/** POST { a, s, action: "reschedule", start, tz } | { a, s, action: "cancel" } */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Booking is not configured" }, { status: 503 });
  if (!verifyAppointment(b.a, b.s)) return NextResponse.json({ ok: false, error: "This link isn't valid." }, { status: 403 });
  const id = b.a as string;
  try {
    if (b.action === "cancel") {
      await cancel(id);
      return NextResponse.json({ ok: true, status: "cancelled" });
    }
    if (b.action === "reschedule") {
      const start = typeof b.start === "string" ? b.start : "";
      if (!start || Number.isNaN(new Date(start).getTime()) || new Date(start).getTime() < Date.now()) {
        return NextResponse.json({ ok: false, error: "Please pick a time." }, { status: 400 });
      }
      const r = await reschedule(id, start, isValidTimeZone(b.tz) ? b.tz : undefined);
      if (!r.ok) {
        const msg = r.error === "cancelled" ? "This booking was cancelled. Please book a new time." : "That time was just taken. Please pick another.";
        return NextResponse.json({ ok: false, error: msg, code: r.error }, { status: 409 });
      }
      return NextResponse.json({ ok: true, status: "rescheduled", start: r.start, end: r.end });
    }
    return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("[booking] manage failed", String(err));
    return NextResponse.json({ ok: false, error: "Something went wrong. Please try again." }, { status: 502 });
  }
}
