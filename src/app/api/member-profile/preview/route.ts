import { NextResponse } from "next/server";
import { render, requests, thanks } from "@/lib/member-profile/emails";

/** GET /api/member-profile/preview → all four Member Profile emails with a sample name, for Hamilton's approval. Sends nothing. */
export function GET() {
  const mails = [
    ["Day 0: request", requests.request],
    ["Day 1: reminder", requests.reminder1],
    ["Day 2: last reminder", requests.reminder2],
    ["After they finish the form", thanks],
  ] as const;
  const body = mails
    .map(([when, mail]) => {
      const { subject, html } = render(mail, "Alex", "https://hamiltonpinto.com/member-profile");
      return `<p style="font-family:Arial;padding:12px 20px;margin:0;background:#eee">${when} · Subject: <b>${subject}</b></p>${html}`;
    })
    .join("");
  return new NextResponse(`<!doctype html><meta name="viewport" content="width=device-width"><title>Member Profile emails</title><body style="margin:0">${body}`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
