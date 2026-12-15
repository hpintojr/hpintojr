/**
 * Native booking (hamiltonpinto.com) -> Hamilton Pinto Jr. CRM sub-account calendars.
 * IDs belong to the Hamilton Pinto sub-account (location w6CA5fq4MHC59AXR3rQD), never Mercury CRM.
 * Verify both IDs against the sub-account before switching /card/book over (see README).
 */
export type CalendarKey = "strategy";

export type BookingCalendar = {
  key: CalendarKey;
  /** Shown in the widget and emails */
  name: string;
  /** Eyebrow in emails: "HAMILTON PINTO JR. · STRATEGY SESSION" */
  eyebrow: string;
  calendarId: string;
  appointmentTypeId: string;
  durationMin: number;
  /** Calendar's own time zone (availability dates are asked in this zone) */
  timezone: string;
  /** Where to send people to book again */
  bookUrl: string;
  /** One-line "what happens on the call" for emails */
  summary: string;
  /** Reminder emails before the start, in minutes */
  reminders: number[];
  /** Tags the contact gets */
  tags: string[];
  /** Days ahead the widget shows */
  maxDays: number;
};

export const calendars: Record<CalendarKey, BookingCalendar> = {
  strategy: {
    key: "strategy",
    name: "1:1 Strategy Session",
    eyebrow: "STRATEGY SESSION",
    calendarId: process.env.HP_BOOKING_CALENDAR_ID ?? "n974xk50t42a1ne2hv698hmbt18m1qpz",
    appointmentTypeId: process.env.HP_BOOKING_APPOINTMENT_TYPE_ID ?? "kn788p3nv2q59cbbkyfm0sam8s8m0g1x",
    durationMin: 60,
    timezone: "America/Los_Angeles",
    bookUrl: "https://hamiltonpinto.com/book",
    summary: "One hour together on technology, marketing, CRM or AI automation for your business.",
    reminders: [24 * 60, 2 * 60, 60, 20],
    tags: ["strategy-session", "hamilton-card", "HP website booking"],
    maxDays: 60,
  },
};

export function getCalendar(key: unknown): BookingCalendar | null {
  return typeof key === "string" && key in calendars ? calendars[key as CalendarKey] : null;
}

export function calendarById(calendarId: string): BookingCalendar | null {
  return Object.values(calendars).find((c) => c.calendarId === calendarId) ?? null;
}
