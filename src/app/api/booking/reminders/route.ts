import { NextResponse } from "next/server";
import { crmConfigured } from "@/lib/booking/crm-api";
import { sendDueReminders } from "@/lib/booking/service";
import { recordOutcomes } from "@/lib/pipeline/outcomes";

export const maxDuration = 60;

/**
 * GET /api/booking/reminders → sends booking reminder emails that are due.
 * Called every 10 minutes by .github/workflows/booking-reminders.yml. Idempotent: each reminder is
 * recorded on the contact and never sent twice, so extra calls do nothing.
 * Also records sessions marked completed or no-show (see src/lib/pipeline/outcomes.ts).
 */
let running = false;
let lastRun = 0;

export async function GET() {
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Booking is not configured" }, { status: 503 });
  if (running || Date.now() - lastRun < 60_000) return NextResponse.json({ ok: true, skipped: true });
  running = true;
  try {
    const report = await sendDueReminders();
    // Reminders come first: a problem here must not hold them up
    const outcomes = await recordOutcomes().catch((err) => {
      console.error("[booking] outcomes failed", String(err));
      return [];
    });
    lastRun = Date.now();
    return NextResponse.json({ ok: true, sent: report.filter((r) => r.status === "sent").length, report, outcomes: outcomes.length }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[booking] reminders failed", String(err));
    return NextResponse.json({ ok: false, error: "Reminder run failed" }, { status: 502 });
  } finally {
    running = false;
  }
}
