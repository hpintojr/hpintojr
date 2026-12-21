import { connection, NextResponse } from "next/server";
import { crmConfigured } from "@/lib/booking/crm-api";
import { sendStrategyEmails } from "@/lib/strategy/send";

export const maxDuration = 300; // a cohort-wide reminder takes about two minutes

/**
 * GET /api/strategy/send: sends Strategy Session confirmations and reminders that are due.
 * Called by the /strategy/confirmed page right after a signup, and by a Vercel Cron (vercel.json).
 * Repeat calls are harmless: every send is recorded on the contact.
 */
export async function GET() {
  await connection(); // always run on request, never at build time
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Not configured" }, { status: 503 });
  try {
    const report = await sendStrategyEmails();
    return NextResponse.json({ ok: report.failed === 0, ...report }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[strategy] run failed", String(err));
    return NextResponse.json({ ok: false, error: "Run failed" }, { status: 502 });
  }
}
