import { NextResponse } from "next/server";
import { crmConfigured } from "@/lib/booking/crm-api";
import { parseProfile } from "@/lib/member-profile/questions";
import { register } from "@/lib/strategy/register";

export const maxDuration = 60;

const hits = new Map<string, number[]>();
/** Generous on purpose: several members may share one office or event network */
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 20;
}

const PHONE = /^[+()\d][\d\s().+-]{6,24}$/;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/**
 * POST /api/strategy/register: registers someone for the upcoming Strategy Session (form on /strategy).
 * The page sends JSON. Without JavaScript the browser posts the form itself and is redirected.
 */
export async function POST(req: Request) {
  const isForm = !(req.headers.get("content-type") ?? "").includes("application/json");
  const done = () =>
    isForm ? new NextResponse(null, { status: 303, headers: { Location: "/strategy/confirmed" } }) : NextResponse.json({ ok: true, next: "/strategy/confirmed" });
  const fail = (status: number, error: string) =>
    isForm
      ? new NextResponse(
          `<!doctype html><meta name="viewport" content="width=device-width"><title>Please check the form</title><body style="font-family:Arial,sans-serif;padding:40px 20px;max-width:520px;margin:auto"><h1 style="font-size:22px">${esc(error)}</h1><p>Use your browser's Back button. Your answers should still be there.</p>`,
          { status, headers: { "Content-Type": "text/html; charset=utf-8" } },
        )
      : NextResponse.json({ ok: false, error }, { status });

  let b: Record<string, unknown>;
  try {
    b = isForm ? Object.fromEntries(await req.formData()) : ((await req.json()) as Record<string, unknown>);
  } catch {
    return fail(400, "We couldn't read the form. Please try again.");
  }
  if (!b || typeof b !== "object") return fail(400, "We couldn't read the form. Please try again.");
  // Honeypot: bots get a polite "thanks" and nothing is saved
  if (b.website_hp) return done();

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return fail(429, "Too many attempts. Please try again in a few minutes.");

  const parsed = parseProfile(b);
  if (!parsed.ok) return fail(400, parsed.error);
  const phone = typeof b.phone === "string" ? b.phone.trim() : "";
  if (phone && !PHONE.test(phone)) return fail(400, "Please check your phone number, or leave it blank.");

  if (!crmConfigured()) {
    console.error("[strategy] CRM_BOOKING_API_KEY is not set; registration was not saved.");
    return fail(503, "We couldn't save your seat. Please try again later.");
  }
  try {
    await register(parsed.profile, phone);
  } catch (err) {
    console.error("[strategy] registration failed", String(err));
    return fail(502, "We couldn't save your seat. Please try again.");
  }
  return done();
}
