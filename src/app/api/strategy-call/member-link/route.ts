import { after, NextResponse } from "next/server";
import { crmConfigured, findContactByEmail, sendContactEmail } from "@/lib/booking/crm-api";
import { memberUrl, linkEmail } from "@/lib/strategy-call/member-link";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const hits = new Map<string, number[]>();
function limited(key: string, max: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}

/** Same words whether or not the email is in the CRM, so this never reveals who is a member */
const SENT = "If that email is on file, a link is on its way. It can take a minute or two. Check your spam folder too.";

/**
 * POST /api/strategy-call/member-link {email} → emails a signed returning-member link to that address
 * when it belongs to a CRM contact. The lookup and the email run after the response is sent, so the
 * answer and its timing are the same for every email.
 */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (b.website_hp) return NextResponse.json({ ok: true, message: SENT });
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase().slice(0, 120) : "";
  if (!EMAIL.test(email)) return NextResponse.json({ ok: false, error: "Please enter a valid email." }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(`ip:${ip}`, 5)) return NextResponse.json({ ok: false, error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });
  // Over the per-email limit the answer stays the same and nothing is sent, so nobody can flood an inbox
  const quiet = limited(`email:${email}`, 2);

  if (crmConfigured() && !quiet) {
    after(async () => {
      try {
        const contact = await findContactByEmail(email);
        if (!contact?.email) return;
        const mail = linkEmail(contact.firstName ?? "", memberUrl(contact.id));
        await sendContactEmail({ contactId: contact.id, to: contact.email, ...mail });
      } catch (err) {
        console.error("[strategy-call] member link:", String(err));
      }
    });
  }
  return NextResponse.json({ ok: true, message: SENT });
}
