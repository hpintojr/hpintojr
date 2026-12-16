"use client";

import { useEffect, useMemo, useState } from "react";
import Icon from "@/components/booking/Icon";

export type Slot = { start: string; end: string };

const COMMON_TZ = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Phoenix",
  "America/Chicago",
  "America/New_York",
  "America/Anchorage",
  "Pacific/Honolulu",
  "America/Toronto",
  "Europe/London",
  "Australia/Sydney",
];

export function detectTz() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles";
  } catch {
    return "America/Los_Angeles";
  }
}

export function tzLabel(tz: string) {
  try {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "long" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value;
    return `${name ?? tz} (${tz.split("/").pop()?.replace(/_/g, " ")})`;
  } catch {
    return tz;
  }
}

const dayKey = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export const fmtTime = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export const fmtLong = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric" }).format(new Date(iso));

/**
 * Two-step date then time picker over a calendar's open slots. Pages through 14 days at a time.
 */
export default function SlotPicker({
  cal,
  tz,
  onTzChange,
  selected,
  onSelect,
}: {
  cal: "strategy";
  tz: string;
  onTzChange: (tz: string) => void;
  selected: string | null;
  onSelect: (slot: Slot) => void;
}) {
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState<Record<number, { slots: Slot[]; last: boolean }>>({});
  const [error, setError] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const PAGE_DAYS = 14;

  useEffect(() => {
    if (pages[page]) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- same behaviour as the getmercurycrm.com widget this was ported from
    setError(null);
    const from = new Date(Date.now() + page * PAGE_DAYS * 86_400_000);
    const fromStr = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(from);
    fetch(`/api/booking/slots?cal=${cal}&from=${fromStr}&days=${PAGE_DAYS}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (!d.ok) throw new Error(d.error);
        setPages((p) => ({ ...p, [page]: { slots: d.slots as Slot[], last: d.from >= d.lastDay || page >= 3 } }));
      })
      .catch(() => !cancelled && setError("We couldn't load open times. Please refresh, or reach out at hamiltonpinto.com/contact."));
    return () => {
      cancelled = true;
    };
  }, [cal, page, pages]);

  const current = pages[page];
  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of current?.slots ?? []) {
      const k = dayKey(s.start, tz);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [current, tz]);

  const days = useMemo(() => {
    // eslint-disable-next-line react-hooks/purity -- same behaviour as the getmercurycrm.com widget this was ported from
    const start = new Date(Date.now() + page * PAGE_DAYS * 86_400_000);
    return Array.from({ length: PAGE_DAYS }, (_, i) => dayKey(new Date(start.getTime() + i * 86_400_000).toISOString(), tz));
  }, [page, tz]);

  useEffect(() => {
    if (!current) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- same behaviour as the getmercurycrm.com widget this was ported from
    if (!day || !byDay.has(day)) setDay([...byDay.keys()][0] ?? null);
  }, [current, byDay, day]);

  const tzOptions = COMMON_TZ.includes(tz) ? COMMON_TZ : [tz, ...COMMON_TZ];

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-bold text-foreground">Select a date</h3>
        <div className="flex gap-1">
          <button type="button" aria-label="Earlier dates" disabled={page === 0} onClick={() => setPage((p) => p - 1)}
            className="rounded-full border border-border p-2 text-foreground transition hover:bg-accent disabled:opacity-30">
            <Icon name="chevron" className="h-4 w-4 rotate-90" />
          </button>
          <button type="button" aria-label="Later dates" disabled={!current || current.last} onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-border p-2 text-foreground transition hover:bg-accent disabled:opacity-30">
            <Icon name="chevron" className="h-4 w-4 -rotate-90" />
          </button>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7" aria-busy={!current}>
        {days.map((k) => {
          const d = new Date(`${k}T12:00:00Z`);
          const has = byDay.has(k);
          const active = day === k;
          return (
            <button key={k} type="button" disabled={!has} onClick={() => setDay(k)}
              className={`flex flex-col items-center rounded-xl border px-1 py-2.5 text-center transition ${
                active ? "border-brand bg-brand text-white shadow-md shadow-brand/25"
                  : has ? "border-border bg-white text-foreground hover:border-brand"
                  : "border-transparent bg-accent text-muted-foreground/50"}`}>
              <span className="text-[11px] font-semibold uppercase tracking-wide">{d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}</span>
              <span className="text-lg font-extrabold leading-tight">{d.getUTCDate()}</span>
              <span className="text-[10px]">{d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}</span>
            </button>
          );
        })}
      </div>

      {!current && !error && <p className="mt-6 text-sm text-muted-foreground">Loading open times…</p>}
      {current && byDay.size === 0 && <p className="mt-6 text-sm text-muted-foreground">No open times in these two weeks. Try the next dates.</p>}

      {day && byDay.has(day) && (
        <div className="mt-6">
          <h3 className="text-base font-bold text-foreground">{fmtLong(byDay.get(day)![0].start, tz)}</h3>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {byDay.get(day)!.map((s) => (
              <button key={s.start} type="button" onClick={() => onSelect(s)}
                className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                  selected === s.start ? "border-brand bg-brand text-white" : "border-border text-foreground hover:border-brand hover:text-brand"}`}>
                {fmtTime(s.start, tz)}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="mt-6 flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:gap-2">
        <span className="inline-flex items-center gap-1 font-semibold text-foreground"><Icon name="globe" className="h-3.5 w-3.5" /> Time zone</span>
        <select value={tz} onChange={(e) => onTzChange(e.target.value)}
          className="rounded-lg border border-border bg-white px-2 py-1.5 text-xs text-foreground focus:border-brand focus:outline-none">
          {tzOptions.map((z) => <option key={z} value={z}>{tzLabel(z)}</option>)}
        </select>
      </label>
    </div>
  );
}
