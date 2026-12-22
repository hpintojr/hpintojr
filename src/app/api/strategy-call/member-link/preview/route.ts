import { NextResponse } from "next/server";
import { linkEmail } from "@/lib/strategy-call/member-link";

/** GET /api/strategy-call/member-link/preview → the returning-member link email with a sample name. Sends nothing. */
export function GET() {
  const { subject, html } = linkEmail("Alex", "https://hamiltonpinto.com/strategy-call?m=SAMPLE");
  return new NextResponse(
    `<!doctype html><meta name="viewport" content="width=device-width"><title>Strategy Call link email</title><body style="margin:0"><p style="font-family:Arial;padding:12px 20px;margin:0;background:#eee">Subject: <b>${subject}</b></p>${html}`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } },
  );
}
