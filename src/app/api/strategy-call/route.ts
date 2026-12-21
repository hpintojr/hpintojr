import { NextResponse } from "next/server";
import { crmConfigured } from "@/lib/booking/crm-api";
import { assess, parseAnswers } from "@/lib/strategy-call/questions";
import { saveApplication } from "@/lib/strategy-call/submit";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

/**
 * POST /api/strategy-call → scores a 1:1 Strategy Call application, saves it to the Hamilton Pinto
 * CRM sub-account and says where to send the visitor next (calendar, Mercury CRM, or free resources).
 */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  // Honeypot: bots get a polite "thanks" and nothing is saved
  if (b.website_hp) return NextResponse.json({ ok: true, result: "nurture" });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });

  const parsed = parseAnswers((b.answers && typeof b.answers === "object" ? b.answers : {}) as Record<string, unknown>);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });

  const firstName = str(b.firstName, 60);
  const lastName = str(b.lastName, 60);
  const email = str(b.email, 120).toLowerCase();
  const phone = str(b.phone, 30);
  if (!firstName || !lastName) return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ ok: false, error: "Please enter a valid email." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 10) return NextResponse.json({ ok: false, error: "Please enter a valid mobile number." }, { status: 400 });

  if (!crmConfigured()) {
    console.error("[strategy-call] CRM_BOOKING_API_KEY is not set; application was not saved.");
    return NextResponse.json({ ok: false, error: "Applications are paused for a moment. Please email or message Hamilton instead." }, { status: 503 });
  }

  const assessment = assess(parsed.answers);
  const applicant = {
    firstName,
    lastName,
    email,
    phone,
    company: str(b.company, 120),
    website: str(b.site, 200),
    smsTransactional: b.smsTransactional === true,
    smsMarketing: b.smsMarketing === true,
  };

  try {
    await saveApplication(applicant, parsed.answers, assessment, `hamiltonpinto.com/strategy-call${str(b.utm, 80) ? `?${str(b.utm, 80)}` : ""}`);
  } catch (err) {
    console.error("[strategy-call] save failed", String(err));
    return NextResponse.json({ ok: false, error: "We couldn't save your answers. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, result: assessment.result });
}
