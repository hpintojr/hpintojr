import { NextResponse } from "next/server";
import { groupInvite, oneOnOneInvite, reminder, render } from "@/lib/feedback/emails";

const mails = { group: groupInvite, "1on1": oneOnOneInvite, reminder };

/**
 * GET /api/feedback/preview?email=group|1on1|reminder → the survey email as it will look, with a
 * sample name and a sample link (no personal data, no send). For Hamilton's approval.
 */
export function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("email") ?? "group";
  const mail = mails[key as keyof typeof mails];
  if (!mail) return NextResponse.json({ ok: false, error: "Unknown email" }, { status: 404 });
  const { subject, html } = render(mail, "Alex", "https://hamiltonpinto.com/feedback");
  return new NextResponse(`<!doctype html><title>${subject}</title><p style="font-family:Arial;padding:12px 20px;margin:0;background:#eee">Subject: <b>${subject}</b></p>${html}`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
