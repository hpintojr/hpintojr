"use client";

import { useState } from "react";
import { track } from "@/lib/track";
import { COMPANY_SIZE, FOCUS, INDUSTRY, ROLE } from "@/lib/member-profile/questions";

// 16px text keeps iPhones from zooming in on focus
const field =
  "mt-1.5 min-h-12 w-full rounded-lg border border-border bg-white px-3.5 py-2.5 text-base text-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40";
const label = "text-[15px] font-semibold text-foreground";
const Req = () => <span aria-hidden className="text-brand">*</span>;

const EMPTY = { firstName: "", lastName: "", email: "", company: "", role: "", industry: "", companySize: "", focus: "" };
type Key = keyof typeof EMPTY;

export default function MemberProfileForm() {
  const [v, setV] = useState(EMPTY);
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const set = (k: Key) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams(window.location.search);
      const utm = { medium: params.get("utm_medium"), campaign: params.get("utm_campaign") };
      const res = await fetch("/api/member-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...v, utm, website_hp: hp }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !out.ok) throw new Error(out.error ?? "Something went wrong. Please try again.");
      track("member_profile_submitted", { focus: v.focus });
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="rounded-xl border border-border bg-white p-6 site-panel sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Thank you</p>
        <h2 className="mt-2 text-2xl font-bold">I&apos;ve got your answers.</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          I&apos;ll use them to choose examples and workflows for our upcoming sessions. See you at the next lab.
        </p>
        <p className="mt-3 font-semibold">Hamilton</p>
      </div>
    );
  }

  const select = (k: Key, text: string, options: readonly string[]) => (
    <label className="block sm:col-span-2">
      <span className={label}>{text}<Req /></span>
      <select required name={k} value={v[k]} onChange={set(k)} className={field}>
        <option value="" disabled>Choose one</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <form onSubmit={submit} className="grid gap-5 rounded-xl border border-border bg-white p-5 site-panel sm:grid-cols-2 sm:p-8">
      <label className="block">
        <span className={label}>First name<Req /></span>
        <input required name="firstName" maxLength={60} autoComplete="given-name" value={v.firstName} onChange={set("firstName")} className={field} />
      </label>
      <label className="block">
        <span className={label}>Last name<Req /></span>
        <input required name="lastName" maxLength={60} autoComplete="family-name" value={v.lastName} onChange={set("lastName")} className={field} />
      </label>
      <label className="block sm:col-span-2">
        <span className={label}>Email<Req /></span>
        <input required name="email" type="email" maxLength={120} autoComplete="email" value={v.email} onChange={set("email")} className={field} />
        <span className="mt-1 block text-sm text-muted-foreground">Use the email you registered with, if you can.</span>
      </label>
      <label className="block sm:col-span-2">
        <span className={label}>Company name<Req /></span>
        <input required name="company" maxLength={120} autoComplete="organization" value={v.company} onChange={set("company")} className={field} />
      </label>
      {select("role", "Your role", ROLE)}
      {select("industry", "Industry", INDUSTRY)}
      {select("companySize", "Company size", COMPANY_SIZE)}
      {select("focus", "Where could AI help you most right now?", FOCUS)}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} name="website_hp" />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">{error}</p>}
      <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50 sm:col-span-2">
        {busy ? "Sending…" : "Send my answers"}
      </button>
    </form>
  );
}
