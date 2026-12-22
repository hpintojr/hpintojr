import { connection, NextResponse } from "next/server";
import { crmConfigured } from "@/lib/booking/crm-api";
import { sendProfileRequests } from "@/lib/member-profile/send";

// Long enough to wait out the CRM's rate limit without being cut off between recording a tag and sending
export const maxDuration = 300;

/**
 * GET /api/member-profile/send: sends the Member Profile request or reminder that is due (dates in
 * src/lib/member-profile/schedule.ts). Outside a window, or with no start date set, it does nothing.
 */
export async function GET() {
  await connection();
  if (!crmConfigured()) return NextResponse.json({ ok: false, error: "Not configured" }, { status: 503 });
  try {
    const report = await sendProfileRequests();
    return NextResponse.json({ ok: report.failed === 0, ...report }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[member-profile] run failed", String(err));
    return NextResponse.json({ ok: false, error: "Run failed" }, { status: 502 });
  }
}
