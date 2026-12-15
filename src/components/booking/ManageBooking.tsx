"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/booking/Icon";
const CONTACT_EMAIL = "hpinto@xbeton.com";
import SlotPicker, { detectTz, fmtLong, fmtTime, type Slot } from "./SlotPicker";

type Data = {
  appointment: { id: string; start: string; end: string; status: string; firstName: string };
  calendar: { key: "strategy"; name: string; durationMin: number; bookUrl: string };
  tz: string;
};

type View = "overview" | "reschedule" | "confirmCancel" | "rescheduled" | "cancelled";

const btn = "tap inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition";

export default function ManageBooking() {
  const params = useSearchParams();
  const a = params.get("a") ?? "";
  const s = params.get("s") ?? "";
  const want = params.get("do");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("overview");
  const [tz, setTz] = useState("America/Los_Angeles");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/booking/manage?a=${encodeURIComponent(a)}&s=${encodeURIComponent(s)}`);
    const d = await r.json();
    if (!d.ok) throw new Error(d.error);
    return d as Data;
  }, [a, s]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- same behaviour as the getmercurycrm.com widget this was ported from
    setTz(detectTz());
    load()
      .then((d) => {
        setData(d);
        if (d.appointment.status === "cancelled") setView("cancelled");
        else if (want === "reschedule") setView("reschedule");
        else if (want === "cancel") setView("confirmCancel");
      })
      .catch((e: Error) => setError(e.message || "We couldn't load this booking."));
  }, [load, want]);

  async function post(body: Record<string, unknown>) {
    setBusy(true);
    setNotice(null);
    try {
      const r = await fetch("/api/booking/manage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a, s, ...body }) });
      const d = await r.json();
      if (!d.ok) {
        setNotice(d.error ?? "Something went wrong. Please try again.");
        return null;
      }
      return d;
    } catch {
      setNotice("Something went wrong. Please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <Card>
        <h1 className="text-2xl font-extrabold text-foreground">We couldn&apos;t open this booking</h1>
        <p className="mt-2 text-muted-foreground">{error} Email <a className="font-semibold text-brand" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and we&apos;ll sort it out.</p>
      </Card>
    );
  }
  if (!data) return <p className="text-center text-sm text-muted-foreground">Loading your booking…</p>;

  const { appointment: ap, calendar: cal } = data;
  const when = `${fmtLong(ap.start, tz)} at ${fmtTime(ap.start, tz)}`;

  return (
    <Card>
      <p className="eyebrow">{cal.name}</p>

      {view === "overview" && (
        <>
          <h1 className="mt-2 text-2xl font-extrabold text-foreground sm:text-3xl">{ap.firstName ? `Hi ${ap.firstName}, here's your booking` : "Your booking"}</h1>
          <When when={when} minutes={cal.durationMin} />
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button onClick={() => setView("reschedule")} className={`${btn} bg-gradient-to-r from-brand via-brand to-brand text-primary-foreground shadow-lg shadow-brand/30 hover:brightness-110`}>Reschedule</button>
            <button onClick={() => setView("confirmCancel")} className={`${btn} border border-border text-foreground hover:border-red-300 hover:text-red-600`}>Cancel booking</button>
          </div>
        </>
      )}

      {view === "reschedule" && (
        <>
          <h1 className="mt-2 text-2xl font-extrabold text-foreground">Pick a new time</h1>
          <p className="mt-1 text-sm text-muted-foreground">Currently booked for {when}.</p>
          <div className="mt-6">
            <SlotPicker cal={cal.key} tz={tz} onTzChange={setTz} selected={slot?.start ?? null} onSelect={setSlot} />
          </div>
          {notice && <p role="alert" className="mt-4 text-sm text-red-600">{notice}</p>}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button disabled={!slot || busy} onClick={async () => {
              if (!slot) return;
              const d = await post({ action: "reschedule", start: slot.start, tz });
              if (d) { setData({ ...data, appointment: { ...ap, start: d.start, end: d.end } }); setView("rescheduled"); }
            }} className={`${btn} bg-gradient-to-r from-brand via-brand to-brand text-primary-foreground shadow-lg shadow-brand/30 hover:brightness-110 disabled:opacity-50`}>
              {busy ? "Saving…" : slot ? `Move to ${fmtTime(slot.start, tz)}, ${fmtLong(slot.start, tz)}` : "Choose a time above"}
            </button>
            <button onClick={() => { setView("overview"); setNotice(null); }} className={`${btn} text-muted-foreground hover:text-foreground`}>Keep my current time</button>
          </div>
        </>
      )}

      {view === "confirmCancel" && (
        <>
          <h1 className="mt-2 text-2xl font-extrabold text-foreground">Cancel this booking?</h1>
          <When when={when} minutes={cal.durationMin} />
          <p className="mt-4 text-sm text-muted-foreground">Rather move it? <button onClick={() => setView("reschedule")} className="font-semibold text-brand hover:underline">Pick a new time instead</button>.</p>
          {notice && <p role="alert" className="mt-4 text-sm text-red-600">{notice}</p>}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button disabled={busy} onClick={async () => { if (await post({ action: "cancel" })) setView("cancelled"); }}
              className={`${btn} bg-primary text-white hover:bg-primary disabled:opacity-50`}>{busy ? "Cancelling…" : "Yes, cancel it"}</button>
            <button onClick={() => setView("overview")} className={`${btn} border border-border text-foreground`}>Keep my booking</button>
          </div>
        </>
      )}

      {view === "rescheduled" && (
        <>
          <Done />
          <h1 className="mt-4 text-2xl font-extrabold text-foreground">You&apos;re rescheduled</h1>
          <When when={when} minutes={cal.durationMin} />
          <p className="mt-4 text-sm text-muted-foreground">We&apos;ve emailed you the new time.</p>
        </>
      )}

      {view === "cancelled" && (
        <>
          <h1 className="mt-2 text-2xl font-extrabold text-foreground">This booking is cancelled</h1>
          <p className="mt-2 text-muted-foreground">If you&apos;d like a new time, you can book again in a few clicks.</p>
          <a href={cal.bookUrl.replace("https://hamiltonpinto.com", "")} className={`${btn} mt-6 bg-gradient-to-r from-brand via-brand to-brand text-primary-foreground shadow-lg shadow-brand/30 hover:brightness-110`}>Book a new time</a>
        </>
      )}
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-border bg-white p-6 shadow-sm sm:p-8">{children}</div>;
}

function When({ when, minutes }: { when: string; minutes: number }) {
  return (
    <div className="mt-5 space-y-2 rounded-lg bg-accent p-4 text-sm text-foreground">
      <p className="flex items-center gap-2"><Icon name="calendar" className="h-4 w-4 text-brand" /> <strong>{when}</strong></p>
      <p className="flex items-center gap-2"><Icon name="clock" className="h-4 w-4 text-brand" /> {minutes} minutes on Google Meet</p>
    </div>
  );
}

function Done() {
  return (
    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand text-white">
      <Icon name="check" className="h-6 w-6" />
    </span>
  );
}
