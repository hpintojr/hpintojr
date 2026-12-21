import { NextResponse } from "next/server";
import * as crm from "@/lib/booking/crm-api";
import { parseFeedback } from "@/lib/feedback/questions";
import { saveFeedback } from "@/lib/feedback/submit";
import { feedbackEnabled, verifyFeedbackToken } from "@/lib/feedback/token";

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
 * POST /api/feedback → saves a Feedback and Review survey answer to the Hamilton Pinto CRM.
 * With a valid personal token (t) the person is taken from the CRM record, so the name and email
 * can't be faked. Without one the answer is still saved, marked unverified.
 */
export async function POST(req: Request) {
  if (!feedbackEnabled()) return NextResponse.json({ ok: false, error: "The survey is closed." }, { status: 503 });
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  // Honeypot: bots get a polite "thanks" and nothing is saved
  if (b.website_hp) return NextResponse.json({ ok: true });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });

  const parsed = parseFeedback((b.answers && typeof b.answers === "object" ? b.answers : {}) as Record<string, unknown>);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });

  if (!crm.crmConfigured()) {
    console.error("[feedback] CRM_BOOKING_API_KEY is not set; answer was not saved.");
    return NextResponse.json({ ok: false, error: "The survey is paused for a moment. Please try again later." }, { status: 503 });
  }

  let person: Parameters<typeof saveFeedback>[0];
  const contactId = verifyFeedbackToken(b.t);
  if (contactId) {
    const c = await crm.getContact(contactId).catch(() => null);
    if (!c?.email) return NextResponse.json({ ok: false, error: "This link has expired. Please reply to the email instead." }, { status: 400 });
    person = { contactId, firstName: c.firstName?.trim() || "", lastName: c.lastName?.trim() || "", email: c.email.toLowerCase(), verified: true };
  } else {
    const firstName = str(b.firstName, 60);
    const email = str(b.email, 120).toLowerCase();
    if (!firstName) return NextResponse.json({ ok: false, error: "Please enter your first name." }, { status: 400 });
    if (!EMAIL.test(email)) return NextResponse.json({ ok: false, error: "Please enter a valid email." }, { status: 400 });
    person = { firstName, lastName: str(b.lastName, 60), email, verified: false };
  }

  try {
    await saveFeedback(person, parsed.answers, "hamiltonpinto.com/feedback");
  } catch (err) {
    console.error("[feedback] save failed", String(err));
    return NextResponse.json({ ok: false, error: "We couldn't save your answers. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
