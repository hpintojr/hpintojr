import { NextResponse } from "next/server";
import { getCalendar } from "@/lib/booking/config";
import { crmConfigured } from "@/lib/booking/crm-api";
import { listSlots, ymd } from "@/lib/booking/service";

/** GET /api/booking/slots?cal=strategy&from=YYYY-MM-DD&days=14 → open start times (ISO, UTC) */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const cal = getCalendar(url.searchParams.get("cal"));
  if (!cal) return NextResponse.json({ ok: false, error: "Unknown calendar" }, { status: 400 });
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Booking is not configured" }, { status: 503 });

  const today = ymd(new Date(), cal.timezone);
  let from = url.searchParams.get("from") ?? today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || from < today) from = today;
  const lastDay = ymd(new Date(Date.now() + cal.maxDays * 86_400_000), cal.timezone);
  const days = Math.min(Math.max(Number(url.searchParams.get("days")) || 14, 1), 21);
  try {
    const slots = from > lastDay ? [] : await listSlots(cal, from, days);
    return NextResponse.json(
      { ok: true, calendar: cal.key, durationMin: cal.durationMin, from, days, lastDay, slots },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
    );
  } catch (err) {
    console.error("[booking] slots", String(err));
    return NextResponse.json({ ok: false, error: "Could not load times" }, { status: 502 });
  }
}
