/**
 * Returning-member links for the Strategy Call application (Notion handoff C4, Dec 22, 2026).
 *
 * A member asks for a link by typing their email. If that email is in the CRM, a one-off link is emailed
 * to it; the page answers the same way whether or not the email exists, so typing an email never reveals
 * anything. The link carries the contact id, an expiry time and an HMAC signature:
 *
 *   /strategy-call?m=<contactId>.<expires, unix seconds in base 36>.<signature>
 *
 * Opening it shows only the member's first name and which profile questions are still missing, never the
 * saved answers. When the application is sent with the link, the server fills in the saved answers itself.
 *
 * Secret: STRATEGY_CALL_LINK_SECRET, else BOOKING_LINK_SECRET, else derived from CRM_BOOKING_API_KEY.
 * Lifetime: STRATEGY_CALL_LINK_HOURS (default 72).
 */
import { createHmac, timingSafeEqual } from "crypto";
import { site } from "@/config/site";
import type { Contact } from "@/lib/booking/crm-api";
import { COMPANY_SIZE, FOCUS, INDUSTRY, ROLE } from "./questions";

function secret() {
  const s = process.env.STRATEGY_CALL_LINK_SECRET ?? process.env.BOOKING_LINK_SECRET ?? process.env.CRM_BOOKING_API_KEY;
  if (!s) throw new Error("No strategy call link secret");
  return s;
}

export const linkHours = () => {
  const h = Number(process.env.STRATEGY_CALL_LINK_HOURS);
  return Number.isFinite(h) && h > 0 && h <= 24 * 30 ? h : 72;
};

const sign = (id: string, exp: string) => createHmac("sha256", secret()).update(`hp-strategy-call:${id}.${exp}`).digest("base64url").slice(0, 24);

export function memberToken(contactId: string, now = Date.now()) {
  const exp = Math.floor(now / 1000 + linkHours() * 3600).toString(36);
  return `${contactId}.${exp}.${sign(contactId, exp)}`;
}

export type TokenCheck = { status: "ok"; contactId: string; expiresAt: string } | { status: "expired" } | { status: "invalid" };

/** The signature is checked before the expiry, so an expired link is only reported for a genuine one */
export function verifyMemberToken(t: unknown, now = Date.now()): TokenCheck {
  if (typeof t !== "string" || t.length > 160) return { status: "invalid" };
  const [id, exp, sig, extra] = t.split(".");
  if (extra !== undefined || !id || !exp || !sig || !/^[a-z0-9]{10,64}$/i.test(id) || !/^[a-z0-9]{1,10}$/.test(exp)) return { status: "invalid" };
  let want: Buffer;
  try {
    want = Buffer.from(sign(id, exp));
  } catch {
    return { status: "invalid" };
  }
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return { status: "invalid" };
  const expires = parseInt(exp, 36) * 1000;
  if (!(expires > now)) return { status: "expired" };
  return { status: "ok", contactId: id, expiresAt: new Date(expires).toISOString() };
}

export function memberUrl(contactId: string) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? site.url).replace(/\/$/, "");
  return `${base}/strategy-call?m=${memberToken(contactId)}`;
}

/** Profile questions a verified member can skip when they are already saved */
export const PROFILE_KEYS = ["company", "role", "industry", "teamSize", "focus"] as const;
export type ProfileKey = (typeof PROFILE_KEYS)[number];
/** Questions a verified member may still be asked. hasTeam is never saved, so it is always asked for "1 to 10". */
export type MissingKey = ProfileKey | "hasTeam" | "phone";

const inList = (list: readonly string[], v: unknown) => (typeof v === "string" && list.includes(v) ? v : "");

/**
 * Saved profile answers, read from the CRM contact. A saved value that is not on today's list (older
 * wording) counts as missing, so it is asked again; the old value stays on the record until they answer.
 */
export function savedProfile(c: Contact): Record<ProfileKey, string> {
  const f = c.customFields ?? {};
  return {
    company: typeof c.company === "string" ? c.company.trim() : "",
    role: inList(ROLE, f.sc_role),
    industry: inList(INDUSTRY, f.industry),
    teamSize: inList(COMPANY_SIZE, f.sc_team_size),
    focus: inList(FOCUS, f.sc_focus),
  };
}

export function missingQuestions(c: Contact): MissingKey[] {
  const saved = savedProfile(c);
  const missing: MissingKey[] = PROFILE_KEYS.filter((k) => !saved[k]);
  if (!saved.teamSize || saved.teamSize === "1 to 10") missing.push("hasTeam");
  if ((c.phone ?? "").replace(/\D/g, "").length < 10) missing.push("phone");
  return missing;
}

/** The email that carries the link. No saved answers are put in it. */
export function linkEmail(firstName: string, url: string, hours = linkHours()) {
  const name = firstName.trim() || "there";
  const life = hours % 24 === 0 ? `${hours / 24} day${hours === 24 ? "" : "s"}` : `${hours} hours`;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lines = [
    `Hi ${name},`,
    "Here's your link to request a 1:1 Strategy Call. I'll skip the questions you've already answered, so it only takes a minute.",
    `The link works for ${life} and only for you, so please don't forward it.`,
  ];
  const after = "Didn't ask for this? You can ignore this email. Nothing changes unless you open the link and send the form.";
  const p = (t: string, style = "font-size:16px;line-height:1.6;color:#172b34;") => `<p style="margin:0 0 16px;${style}">${esc(t)}</p>`;
  const html = `<div style="margin:0;padding:0;background:#faf9f6;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#faf9f6;"><tr><td align="center" style="padding:28px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #dedfd8;border-radius:18px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;"><tr><td style="background:#172b34;padding:20px 32px;color:#ffffff;font-size:15px;font-weight:bold;letter-spacing:.3px;">Hamilton Pinto Jr.</td></tr><tr><td style="padding:32px 32px 8px;">${lines.map((l) => p(l)).join("")}<p style="margin:8px 0 24px;"><a href="${esc(url)}" style="display:inline-block;background:#e8b931;color:#172b34;font-weight:bold;font-size:16px;text-decoration:none;padding:14px 26px;border-radius:10px;">Continue my application</a></p>${p("Hamilton")}</td></tr><tr><td style="padding:0 32px 28px;font-size:12px;line-height:1.5;color:#6b7280;">${esc(after)}<br>Hamilton Pinto Jr. · 231 E Alessandro Blvd Ste A-208, Riverside, CA 92508</td></tr></table></td></tr></table></div>`;
  const text = [...lines, `Continue my application: ${url}`, "Hamilton", after].join("\n\n");
  return { subject: "Your Strategy Call link", html, text };
}
