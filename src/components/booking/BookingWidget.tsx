"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/booking/Icon";
import { track } from "@/lib/track";
import SlotPicker, { detectTz, fmtLong, fmtTime, type Slot } from "./SlotPicker";

const field =
  "mt-1 w-full rounded-lg border border-border bg-white px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40";

const META = {
  strategy: { title: "1:1 Strategy Session with Hamilton", blurb: "60 minutes on Google Meet" },
} as const;

const QUESTIONS: { label: string; options: string[] }[] = [
  { label: "What do you want to work on?", options: ["Technology", "Marketing", "CRM", "AI automation", "Not sure yet"] },
];

type Step = "pick" | "details" | "done";

/**
 * Native booking widget: open times come from the Hamilton Pinto sub-account calendar through /api/booking,
 * the booking is created in the CRM, and the branded confirmation email is sent from there.
 */
export type BookingPrefill = { firstName?: string; lastName?: string; email?: string; phone?: string; company?: string; site?: string };

export default function BookingWidget({
  cal = "strategy",
  placement,
  prefill,
  hideQuestions = false,
}: {
  cal?: "strategy";
  placement: string;
  /** Fills the details form, e.g. from the Strategy Call application the guest just sent */
  prefill?: BookingPrefill;
  /** Skip the "What do you want to work on?" question when it was already answered */
  hideQuestions?: boolean;
}) {
  const [tz, setTz] = useState("America/Los_Angeles");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const meta = META[cal];
  const questions = hideQuestions ? [] : QUESTIONS;

  // eslint-disable-next-line react-hooks/set-state-in-effect -- same behaviour as the getmercurycrm.com widget this was ported from
  useEffect(() => setTz(detectTz()), []);

  // Keep the widget in view when the step changes (the form is taller than the picker)
  const boxRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const el = boxRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  function choose(s: Slot) {
    setSlot(s);
    setError(null);
    setStep("details");
    track("book_slot_selected", { placement });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot) return;
    const f = new FormData(e.currentTarget);
    const answers: Record<string, string> = {};
    questions.forEach((q, i) => {
      const v = f.get(`q${i}`);
      if (typeof v === "string" && v) answers[q.label] = v;
    });
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/booking/book", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          cal,
          placement,
          start: slot.start,
          tz,
          firstName: f.get("firstName"),
          lastName: f.get("lastName"),
          email: f.get("email"),
          phone: f.get("phone"),
          company: f.get("company"),
          site: f.get("site"),
          message: f.get("message"),
          website_hp: f.get("website_hp"),
          answers,
        }),
      });
      const d = await res.json();
      if (!d.ok) {
        setError(d.error ?? "Something went wrong. Please try again.");
        if (res.status === 409) {
          setSlot(null);
          setStep("pick");
          setPickerKey((k) => k + 1);
        }
        return;
      }
      setStep("done");
      track("book_complete", { placement, calendar: cal });
      try {
        window.fbq?.("track", "Schedule", { content_name: cal });
        window.gtag?.("event", "book_appointment", { placement, calendar: cal });
      } catch {}
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div ref={boxRef} className="scroll-mt-24 overflow-hidden rounded-xl border border-border bg-white site-panel">
      <div className="flex items-center gap-3 border-b border-border bg-primary px-5 py-4 text-white sm:px-6">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
          <Icon name="calendar" className="h-5 w-5 text-white" />
        </span>
        <div>
          <p className="text-sm font-bold">{meta.title}</p>
          <p className="flex items-center gap-1 text-xs text-white/70"><Icon name="clock" className="h-3.5 w-3.5" /> {meta.blurb}</p>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {step === "pick" && (
          <>
            {error && <p role="alert" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
            <SlotPicker key={pickerKey} cal={cal} tz={tz} onTzChange={setTz} selected={slot?.start ?? null} onSelect={choose} />
          </>
        )}

        {step === "details" && slot && (
          <form onSubmit={onSubmit}>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent px-4 py-3">
              <p className="text-sm font-semibold text-foreground">
                {fmtLong(slot.start, tz)} · {fmtTime(slot.start, tz)} to {fmtTime(slot.end, tz)}
              </p>
              <button type="button" onClick={() => setStep("pick")} className="text-sm font-semibold text-brand hover:underline">Change time</button>
            </div>

            <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-foreground">First name<span className="text-brand">*</span>
                <input name="firstName" defaultValue={prefill?.firstName} required autoComplete="given-name" className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Last name<span className="text-brand">*</span>
                <input name="lastName" defaultValue={prefill?.lastName} required autoComplete="family-name" className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Email<span className="text-brand">*</span>
                <input name="email" defaultValue={prefill?.email} type="email" required autoComplete="email" inputMode="email" className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Phone<span className="text-brand">*</span>
                <input name="phone" defaultValue={prefill?.phone} type="tel" required autoComplete="tel" inputMode="tel" className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Company
                <input name="company" defaultValue={prefill?.company} autoComplete="organization" className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Website
                <input name="site" defaultValue={prefill?.site} autoComplete="url" placeholder="example.com" className={field} />
              </label>
              {questions.map((q, i) => (
                <label key={q.label} className="block text-sm font-semibold text-foreground">{q.label}
                  <select name={`q${i}`} defaultValue="" className={field}>
                    <option value="">Choose one</option>
                    {q.options.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
              ))}
              <label className="block text-sm font-semibold text-foreground sm:col-span-2">Anything we should know?
                <textarea name="message" rows={3} className={field} />
              </label>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              We&apos;ll email your confirmation and reminders. Your details are used only for this session.
            </p>
            {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={sending}
              className="tap mt-5 w-full rounded-full bg-gradient-to-r from-brand via-brand to-brand px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-lg shadow-brand/30 transition hover:brightness-110 disabled:opacity-60">
              {sending ? "Booking…" : "Confirm booking"}
            </button>
          </form>
        )}

        {step === "done" && slot && (
          <div className="py-6 text-center">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand text-white">
              <Icon name="check" className="h-7 w-7" />
            </span>
            <h3 className="mt-4 text-2xl font-extrabold text-foreground">You&apos;re booked!</h3>
            <p className="mt-2 text-foreground">{fmtLong(slot.start, tz)} at {fmtTime(slot.start, tz)}</p>
            <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
              Your confirmation is on its way by email, with links to add it to your calendar, reschedule or cancel.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
