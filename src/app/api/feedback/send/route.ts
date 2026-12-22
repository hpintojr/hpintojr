import { connection, NextResponse } from "next/server";
import { crmConfigured } from "@/lib/booking/crm-api";
import { sendFeedbackEmails } from "@/lib/feedback/send";

// Long enough to wait out the CRM's rate limit without being cut off between recording a tag and sending
export const maxDuration = 300;

/**
 * GET /api/feedback/send: sends the Feedback and Review survey wave that is due (see
 * src/lib/feedback/send.ts for the dates). Called by a Vercel Cron during each wave's window.
 * Outside a window it does nothing. Repeat calls are harmless: every send is recorded on the contact.
 */
export async function GET() {
  await connection();
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Not configured" }, { status: 503 });
  try {
    const report = await sendFeedbackEmails();
    return NextResponse.json({ ok: report.failed === 0, ...report }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[feedback] run failed", String(err));
    return NextResponse.json({ ok: false, error: "Run failed" }, { status: 502 });
  }
}
