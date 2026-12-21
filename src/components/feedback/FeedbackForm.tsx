"use client";

import { useState } from "react";
import { site } from "@/config/site";
import { track } from "@/lib/track";
import { DID_NOT_ATTEND, INTERVIEW, LIMITS, PERMISSION, WORKED_WITH } from "@/lib/feedback/questions";

const field =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40";
const legend = "text-[15px] font-semibold text-foreground";
/** Set when Hamilton has a Google Business Profile; the link is then shown to everyone, whatever their rating */
const GOOGLE_REVIEW_URL = "";

function Choice({ name, options, value, onChange, label, required = true }: {
  name: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
  required?: boolean;
}) {
  return (
    <fieldset>
      <legend className={legend}>
        {label}
        {required && <span className="text-brand">*</span>}
      </legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-[15px] transition-colors ${value === o ? "border-brand bg-brand/5" : "border-border bg-white hover:bg-muted"}`}
          >
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="mt-1 accent-[var(--color-brand)]" />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Long({ label, hint, value, onChange, max }: { label: string; hint?: string; value: string; onChange: (v: string) => void; max: number }) {
  return (
    <label className="block">
      <span className={legend}>{label}</span>
      {hint && <span className="mt-1 block text-sm text-muted-foreground">{hint}</span>}
      <textarea rows={4} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} className={field} />
      <span className="mt-1 block text-right text-xs text-muted-foreground">{value.length}/{max}</span>
    </label>
  );
}

export default function FeedbackForm({ token, firstName }: { token: string; firstName: string }) {
  const [a, setA] = useState({ workedWith: "", rating: 0, takeaway: "", changed: "", review: "", permission: "", interview: "", roleCompany: "" });
  const [who, setWho] = useState({ firstName: "", lastName: "", email: "" });
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof a) => (v: string | number) => setA((s) => ({ ...s, [k]: v }));
  const skipped = a.workedWith === DID_NOT_ATTEND;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: token, ...who, website_hp: hp, answers: a }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !out.ok) throw new Error(out.error ?? "Something went wrong. Please try again.");
      track("feedback_submitted", { rating: a.rating || 0, verified: !!token });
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
      <div className="rounded-xl border border-border bg-white p-6 site-panel sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Thank you</p>
        <h2 className="mt-2 text-2xl font-bold">{skipped ? "Thanks for letting me know." : "This means a lot. Thank you."}</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          {skipped
            ? "Sessions start again Monday, January 4. I'd love to see you there."
            : "Your answers went straight to Hamilton. If you'd like to go one step further, these are optional:"}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!skipped && (
            <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85">
              Recommend Hamilton on LinkedIn
            </a>
          )}
          {!skipped && GOOGLE_REVIEW_URL && (
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-md border bg-card px-6 py-3 text-sm font-semibold hover:bg-muted">
              Leave a Google review
            </a>
          )}
          <a href="/strategy" className="inline-flex min-h-12 items-center rounded-md border bg-card px-6 py-3 text-sm font-semibold hover:bg-muted">Monday Strategy Sessions</a>
        </div>
        {!skipped && <p className="mt-4 text-sm text-muted-foreground">On LinkedIn: open the profile, tap More, then Recommend.</p>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-8 rounded-xl border border-border bg-white p-5 site-panel sm:p-8">
      {token ? (
        <p className="text-[15px] text-muted-foreground">{firstName ? `Hi ${firstName}, this` : "This"} link is just for you, so there&apos;s nothing to fill in about yourself.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={legend}>First name<span className="text-brand">*</span></span>
            <input required maxLength={60} value={who.firstName} onChange={(e) => setWho({ ...who, firstName: e.target.value })} className={field} autoComplete="given-name" />
          </label>
          <label className="block">
            <span className={legend}>Last name</span>
            <input maxLength={60} value={who.lastName} onChange={(e) => setWho({ ...who, lastName: e.target.value })} className={field} autoComplete="family-name" />
          </label>
          <label className="block sm:col-span-2">
            <span className={legend}>Email<span className="text-brand">*</span></span>
            <input required type="email" maxLength={120} value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} className={field} autoComplete="email" />
          </label>
        </div>
      )}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} name="website_hp" />

      <Choice name="workedWith" label="How did you work with Hamilton?" options={WORKED_WITH} value={a.workedWith} onChange={set("workedWith")} />

      {a.workedWith && !skipped && (
        <>
          <fieldset>
            <legend className={legend}>Overall, how would you rate it?<span className="text-brand">*</span></legend>
            <div className="mt-3 flex gap-2" role="radiogroup">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={a.rating === n}
                  aria-label={`${n} of 5`}
                  onClick={() => set("rating")(n)}
                  className={`size-12 rounded-lg border text-lg font-bold transition-colors ${a.rating >= n ? "border-brand bg-brand text-white" : "border-border bg-white hover:bg-muted"}`}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">1 = not useful, 5 = extremely useful</p>
          </fieldset>
          <Long label="What was the most valuable thing you took away?" value={a.takeaway} onChange={set("takeaway")} max={LIMITS.takeaway} />
          <Long label="What have you put into action since, and what changed?" hint="Hours saved, a tool you now use, a client won. Anything concrete." value={a.changed} onChange={set("changed")} max={LIMITS.changed} />
          <Long label="A short review we can share (2 to 4 sentences)" value={a.review} onChange={set("review")} max={LIMITS.review} />
          <div>
            <Choice name="permission" label="Can Hamilton share your review?" options={PERMISSION} value={a.permission} onChange={set("permission")} />
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Where it may appear: hamiltonpinto.com and Hamilton&apos;s LinkedIn posts, until you ask for it to be removed. Typos may be fixed; the meaning is never changed.
            </p>
          </div>
          <Choice name="interview" label="Open to a 15-minute case study interview?" options={INTERVIEW} value={a.interview} onChange={set("interview")} required={false} />
          {a.interview === "Yes" && (
            <label className="block">
              <span className={legend}>Your role and company</span>
              <input maxLength={LIMITS.roleCompany} value={a.roleCompany} onChange={(e) => set("roleCompany")(e.target.value)} className={field} placeholder="e.g. Founder, Acme Dental" />
            </label>
          )}
        </>
      )}

      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy || !a.workedWith} className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-50 sm:w-auto">
        {busy ? "Sending…" : "Send my feedback"}
      </button>
    </form>
  );
}
