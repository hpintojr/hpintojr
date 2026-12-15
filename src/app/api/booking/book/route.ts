import { NextResponse } from "next/server";
import { getCalendar } from "@/lib/booking/config";
import { crmConfigured } from "@/lib/booking/crm-api";
import { isValidTimeZone, manageUrl } from "@/lib/booking/links";
import { book } from "@/lib/booking/service";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 6;
}

/** POST /api/booking/book → books the slot in the CRM and sends the branded confirmation */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (b.website_hp) return NextResponse.json({ ok: true, appointmentId: "", manageUrl: "" }); // honeypot
  const cal = getCalendar(b.cal);
  if (!cal) return NextResponse.json({ ok: false, error: "Unknown calendar" }, { status: 400 });
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Booking is not configured" }, { status: 503 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });

  const firstName = str(b.firstName, 60);
  const lastName = str(b.lastName, 60);
  const email = str(b.email, 120).toLowerCase();
  const phone = str(b.phone, 30);
  const start = str(b.start, 40);
  if (!firstName || !lastName) return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ ok: false, error: "Please enter a valid email." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 10) return NextResponse.json({ ok: false, error: "Please enter a valid phone number." }, { status: 400 });
  if (!start || Number.isNaN(new Date(start).getTime()) || new Date(start).getTime() < Date.now()) {
    return NextResponse.json({ ok: false, error: "Please pick a time." }, { status: 400 });
  }
  const tz = isValidTimeZone(b.tz) ? b.tz : cal.timezone;
  const answers: Record<string, string> = {};
  if (b.answers && typeof b.answers === "object") {
    for (const [k, v] of Object.entries(b.answers as Record<string, unknown>).slice(0, 8)) {
      const val = str(v, 200);
      if (val) answers[str(k, 80)] = val;
    }
  }

  try {
    const r = await book({
      cal,
      start,
      firstName,
      lastName,
      email,
      phone,
      company: str(b.company, 120),
      website: str(b.site, 200),
      message: str(b.message, 1000),
      answers,
      tz,
      source: `hamiltonpinto.com/${str(b.placement, 40) || cal.key}`,
    });
    if (!r.ok) {
      return NextResponse.json({ ok: false, error: "That time was just taken. Please pick another.", code: r.error }, { status: 409 });
    }
    return NextResponse.json({ ok: true, appointmentId: r.appointmentId, start: r.start, end: r.end, manageUrl: manageUrl(r.appointmentId) });
  } catch (err) {
    console.error("[booking] book failed", String(err));
    return NextResponse.json({ ok: false, error: "We couldn't book that time. Please try again." }, { status: 502 });
  }
}
