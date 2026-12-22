import { NextResponse } from "next/server";
import { CrmError, crmConfigured, getContact } from "@/lib/booking/crm-api";
import { missingQuestions, verifyMemberToken } from "@/lib/strategy-call/member-link";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

/**
 * GET /api/strategy-call/member?m=<token> → what the form needs for a returning member:
 *   200 { status: "verified", firstName, missing: [...], expiresAt }
 *   410 { status: "expired" }   genuine link past its lifetime: offer to email a new one
 *   400 { status: "invalid" }   tampered, cut off or unknown: show the normal form
 * Saved answers are never returned, only the names of the questions still to ask.
 */
export async function GET(req: Request) {
  const check = verifyMemberToken(new URL(req.url).searchParams.get("m"));
  if (check.status === "expired") return NextResponse.json({ status: "expired" }, { status: 410, headers });
  if (check.status !== "ok") return NextResponse.json({ status: "invalid" }, { status: 400, headers });
  if (!crmConfigured()) return NextResponse.json({ status: "unavailable" }, { status: 503, headers });
  try {
    const contact = await getContact(check.contactId);
    if (contact.deletedAt) return NextResponse.json({ status: "invalid" }, { status: 400, headers });
    return NextResponse.json(
      { status: "verified", firstName: contact.firstName ?? "", missing: missingQuestions(contact), expiresAt: check.expiresAt },
      { headers },
    );
  } catch (err) {
    if (err instanceof CrmError && err.status === 404) return NextResponse.json({ status: "invalid" }, { status: 400, headers });
    console.error("[strategy-call] member lookup:", String(err));
    return NextResponse.json({ status: "unavailable" }, { status: 503, headers });
  }
}
