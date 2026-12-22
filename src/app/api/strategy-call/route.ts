import { NextResponse } from "next/server";
import { CrmError, crmConfigured, getContact } from "@/lib/booking/crm-api";
import { savedProfile, verifyMemberToken } from "@/lib/strategy-call/member-link";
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

  if (!crmConfigured()) {
    console.error("[strategy-call] CRM_BOOKING_API_KEY is not set; application was not saved.");
    return NextResponse.json({ ok: false, error: "Applications are paused for a moment. Please email or message Hamilton instead." }, { status: 503 });
  }

  const rawAnswers = { ...((b.answers && typeof b.answers === "object" ? b.answers : {}) as Record<string, unknown>) };
  let firstName = str(b.firstName, 60);
  let lastName = str(b.lastName, 60);
  let email = str(b.email, 120).toLowerCase();
  let phone = str(b.phone, 30);
  let member = false;

  // Returning member (Notion handoff C4): the link names the contact. Saved profile answers and the
  // contact's own name and email are used; the browser only sends what was still missing.
  if (b.memberToken !== undefined && b.memberToken !== "") {
    const check = verifyMemberToken(b.memberToken);
    if (check.status === "expired") {
      return NextResponse.json({ ok: false, expired: true, error: "This link has expired. Ask for a new one, or fill in the form without it." }, { status: 410 });
    }
    if (check.status !== "ok") return NextResponse.json({ ok: false, error: "This link isn't valid. Please fill in the form without it." }, { status: 400 });
    let contact;
    try {
      contact = await getContact(check.contactId);
    } catch (err) {
      if (err instanceof CrmError && err.status === 404) return NextResponse.json({ ok: false, error: "This link isn't valid. Please fill in the form without it." }, { status: 400 });
      console.error("[strategy-call] member lookup failed", String(err));
      return NextResponse.json({ ok: false, error: "We couldn't save your answers. Please try again." }, { status: 502 });
    }
    if (contact.deletedAt || !contact.email) return NextResponse.json({ ok: false, error: "This link isn't valid. Please fill in the form without it." }, { status: 400 });
    for (const [k, v] of Object.entries(savedProfile(contact))) if (v) rawAnswers[k] = v;
    firstName = (contact.firstName ?? "").trim() || firstName;
    lastName = (contact.lastName ?? "").trim() || lastName;
    email = contact.email.toLowerCase();
    if ((contact.phone ?? "").replace(/\D/g, "").length >= 10) phone = contact.phone!;
    member = true;
  }

  const parsed = parseAnswers(rawAnswers);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });

  if (!firstName) return NextResponse.json({ ok: false, error: "Please enter your first name." }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ ok: false, error: "Please enter a valid email." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 10) return NextResponse.json({ ok: false, error: "Please enter a valid mobile number." }, { status: 400 });

  const assessment = assess(parsed.answers);
  const applicant = {
    firstName,
    lastName,
    email,
    phone,
    website: str(b.site, 200),
    smsTransactional: b.smsTransactional === true,
    smsMarketing: b.smsMarketing === true,
  };

  try {
    await saveApplication(applicant, parsed.answers, assessment, `hamiltonpinto.com/strategy-call${member ? " (member link)" : ""}${str(b.utm, 80) ? `?${str(b.utm, 80)}` : ""}`);
  } catch (err) {
    console.error("[strategy-call] save failed", String(err));
    return NextResponse.json({ ok: false, error: "We couldn't save your answers. Please try again." }, { status: 502 });
  }

  // A verified member never typed their details, so the calendar gets them from here
  return NextResponse.json({
    ok: true,
    result: assessment.result,
    ...(member ? { prefill: { firstName, lastName, email, phone } } : {}),
  });
}
