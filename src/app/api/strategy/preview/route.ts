import { NextResponse } from "next/server";
import data from "../../../../../scripts/strategy/sessions.json";
import { render } from "@/lib/strategy/emails";
import type { MailId, Session } from "@/lib/strategy/plan";

/** GET /api/strategy/preview → every email for the upcoming session with a sample name, for Hamilton's approval. Sends nothing. */
export function GET() {
  const s = (data.sessions as Session[]).find((x) => x.status === "upcoming")!;
  const mails: [string, MailId][] = [
    ["Right after registering", "confirm"],
    ["Past registrants: seat saved", "invite"],
    ["Friday before, 6 PM PT", "fri"],
    ["Day before", "24h"],
    ["Day of, 8 AM PT", "8am"],
    ["15 minutes before", "15m"],
  ];
  const body = mails
    .map(([when, id]) => {
      const { subject, html } = render(id, s, "Alex", true);
      return `<p style="font-family:Arial;padding:12px 20px;margin:0;background:#eee">${when} · Subject: <b>${subject}</b></p>${html}`;
    })
    .join("");
  return new NextResponse(`<!doctype html><meta name="viewport" content="width=device-width"><title>Strategy Session emails</title><body style="margin:0">${body}`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
