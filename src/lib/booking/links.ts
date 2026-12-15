/**
 * Signed manage links (reschedule / cancel) and time formatting for booking emails and pages.
 * The signature is an HMAC of the appointment id. Secret: BOOKING_LINK_SECRET, or derived from
 * CRM_BOOKING_API_KEY so no extra env var is needed.
 */
import { createHmac, timingSafeEqual } from "crypto";
import { site } from "@/config/site";

function secret() {
  const s = process.env.BOOKING_LINK_SECRET ?? process.env.CRM_BOOKING_API_KEY;
  if (!s) throw new Error("No booking link secret");
  return s;
}

export function signAppointment(id: string) {
  return createHmac("sha256", secret()).update(`mc-booking:${id}`).digest("base64url").slice(0, 32);
}

export function verifyAppointment(id: unknown, sig: unknown): id is string {
  if (typeof id !== "string" || typeof sig !== "string" || !/^[a-z0-9]{10,64}$/i.test(id)) return false;
  const want = Buffer.from(signAppointment(id));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? site.url).replace(/\/$/, "");

export function manageUrl(id: string, action?: "reschedule" | "cancel") {
  return `${siteUrl()}/book/manage?a=${id}&s=${signAppointment(id)}${action ? `&do=${action}` : ""}`;
}

export function icsUrl(id: string) {
  return `${siteUrl()}/api/booking/ics?a=${id}&s=${signAppointment(id)}`;
}

export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "Tuesday, December 8, 2026 at 9:00 AM PST" */
export function formatWhen(iso: string | number, tz: string) {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(d);
  return `${date} at ${time}`;
}

/** "Dec 8" for subject lines */
export function formatShortDate(iso: string | number, tz: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "short", day: "numeric" }).format(new Date(iso));
}

export function googleCalendarUrl(o: { title: string; start: string | number; end: string | number; details: string }) {
  const fmt = (v: string | number) => new Date(v).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(o.title)}&dates=${fmt(o.start)}/${fmt(o.end)}&details=${encodeURIComponent(o.details)}`;
}

/** Guest details kept in the appointment notes so later emails can use the guest's own time zone. */
export const TZ_LINE = "Guest time zone:";

export function timeZoneFromNotes(notes: string | null | undefined, fallback: string) {
  const m = notes?.match(/Guest time zone:\s*([A-Za-z_\/+-]+)/);
  return m && isValidTimeZone(m[1]) ? m[1] : fallback;
}
