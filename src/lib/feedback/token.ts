/**
 * Personal survey links: /feedback?t=<contactId>.<signature>. The signature is an HMAC of the CRM
 * contact id, so a link only works for the person it was sent to and nobody can submit a review
 * in someone else's name. Secret: FEEDBACK_LINK_SECRET, else BOOKING_LINK_SECRET, else derived
 * from CRM_BOOKING_API_KEY (same fallback as the booking links), so no new env var is required.
 */
import { createHmac, timingSafeEqual } from "crypto";
import { site } from "@/config/site";

function secret() {
  const s = process.env.FEEDBACK_LINK_SECRET ?? process.env.BOOKING_LINK_SECRET ?? process.env.CRM_BOOKING_API_KEY;
  if (!s) throw new Error("No feedback link secret");
  return s;
}

const sign = (id: string) => createHmac("sha256", secret()).update(`hp-feedback:${id}`).digest("base64url").slice(0, 24);

export function feedbackToken(contactId: string) {
  return `${contactId}.${sign(contactId)}`;
}

/** Returns the contact id when the token is genuine, otherwise null */
export function verifyFeedbackToken(t: unknown): string | null {
  if (typeof t !== "string" || t.length > 120) return null;
  const [id, sig] = t.split(".");
  if (!id || !sig || !/^[a-z0-9]{10,64}$/i.test(id)) return null;
  let want: Buffer;
  try {
    want = Buffer.from(sign(id));
  } catch {
    return null;
  }
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}

export function feedbackUrl(contactId: string) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? site.url).replace(/\/$/, "");
  return `${base}/feedback?t=${feedbackToken(contactId)}`;
}

/** Kill switch: FEEDBACK_ENABLED=false closes the survey and stops every survey email */
export const feedbackEnabled = () => process.env.FEEDBACK_ENABLED !== "false";
