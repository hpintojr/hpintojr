import { NextResponse } from "next/server";
import { crmConfigured } from "@/lib/booking/crm-api";
import { parseProfile } from "@/lib/member-profile/questions";
import { profileSource } from "@/lib/member-profile/source";
import { saveProfile } from "@/lib/member-profile/submit";

const hits = new Map<string, number[]>();
/** Generous on purpose: several members may share one office or event network */
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 20;
}

/** POST /api/member-profile → saves a cohort member's profile to the Hamilton Pinto CRM sub-account */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!b || typeof b !== "object") return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  // Honeypot: bots get a polite "thanks" and nothing is saved
  if (b.website_hp) return NextResponse.json({ ok: true });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });

  const parsed = parseProfile(b);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });

  if (!crmConfigured()) {
    console.error("[member-profile] CRM_BOOKING_API_KEY is not set; profile was not saved.");
    return NextResponse.json({ ok: false, error: "We couldn't save your answers. Please try again later." }, { status: 503 });
  }
  try {
    const { source, tags } = profileSource(b.utm);
    await saveProfile(parsed.profile, source, { tags });
  } catch (err) {
    console.error("[member-profile] save failed", String(err));
    return NextResponse.json({ ok: false, error: "We couldn't save your answers. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
