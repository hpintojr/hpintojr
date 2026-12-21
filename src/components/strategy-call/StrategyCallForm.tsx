"use client";

import { useEffect, useRef, useState } from "react";
import BookingWidget, { type BookingPrefill } from "@/components/booking/BookingWidget";
import { track } from "@/lib/track";
import {
  AI_STAGE, BOTTLENECK_MIN, BUDGET, DECISION_MAKER, FOCUS, HEARD_FROM, HOURS_LOST, REVENUE, ROLE, TEAM_SIZE, TIMELINE,
  type Result,
} from "@/lib/strategy-call/questions";

const field =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40";
const legend = "text-[15px] font-semibold text-foreground";

type Draft = Record<string, string | string[] | boolean>;

const STEPS = ["About you", "The bottleneck", "Readiness", "Your details"] as const;

function Choice({ name, options, value, onChange, multiple = false, label, required = true }: {
  name: string;
  options: readonly string[];
  value: string | string[] | undefined;
  onChange: (v: string | string[]) => void;
  multiple?: boolean;
  label: string;
  required?: boolean;
}) {
  const selected = new Set(Array.isArray(value) ? value : value ? [value] : []);
  return (
    <fieldset>
      <legend className={legend}>
        {label}
        {required && <span className="text-brand">*</span>}
        {multiple && <span className="ml-2 text-sm font-normal text-muted-foreground">Choose all that apply</span>}
      </legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const on = selected.has(o);
          return (
            <label
              key={o}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-[15px] transition-colors ${on ? "border-brand bg-brand/5 text-foreground" : "border-border bg-white text-foreground hover:bg-muted"}`}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name={name}
                value={o}
                checked={on}
                onChange={() => {
                  if (!multiple) return onChange(o);
                  const next = new Set(selected);
                  if (on) next.delete(o);
                  else next.add(o);
                  onChange(options.filter((x) => next.has(x)));
                }}
                className="mt-1 accent-[var(--color-brand)]"
              />
              <span>{o}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * The 1:1 Strategy Call application. Four short steps, then the answers go to /api/strategy-call,
 * which saves them in the Hamilton Pinto CRM and says what to show: the calendar for qualified
 * applicants, Mercury CRM for front-desk fits, free resources for everyone else.
 */
export default function StrategyCallForm({ bookingEnabled }: { bookingEnabled: boolean }) {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({});
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [prefill, setPrefill] = useState<BookingPrefill>({});
  const boxRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const set = (k: string) => (v: string | string[] | boolean) => {
    setD((prev) => ({ ...prev, [k]: v }));
    if (!started.current) {
      started.current = true;
      track("strategy_call_started");
    }
  };
  const s = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const el = boxRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step, result]);

  function check(i: number): string | null {
    if (i === 0) {
      if (!s("role")) return "Please choose what best describes you.";
      if (!s("teamSize")) return "Please choose your team size.";
      if (!s("revenue")) return "Please choose your annual revenue.";
    }
    if (i === 1) {
      if (!Array.isArray(d.focus) || !d.focus.length) return "Please choose at least one area you want help with.";
      if (s("bottleneck").trim().length < BOTTLENECK_MIN) return "Please describe the bottleneck in a sentence or two.";
      if (!s("hoursLost")) return "Please choose how many hours it costs each week.";
      if (!s("aiStage")) return "Please choose where you are with AI today.";
    }
    if (i === 2) {
      if (!s("timeline")) return "Please choose when you want to start.";
      if (!s("budget")) return "Please choose a budget range.";
      if (!s("decisionMaker")) return "Please tell us who makes the decision.";
    }
    return null;
  }

  function next(e: React.FormEvent) {
    e.preventDefault();
    const problem = check(step);
    if (problem) return setError(problem);
    setError(null);
    track("strategy_call_step", { step: step + 1 });
    setStep(step + 1);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
    const contact = { firstName: get("firstName"), lastName: get("lastName"), email: get("email"), phone: get("phone"), company: get("company"), site: get("site") };
    setSending(true);
    setError(null);
    try {
      const params = new URLSearchParams(window.location.search);
      const utm = ["utm_source", "utm_medium", "utm_campaign"].map((k) => params.get(k) && `${k}=${params.get(k)}`).filter(Boolean).join("&");
      const res = await fetch("/api/strategy-call", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...contact,
          website_hp: get("website_hp"),
          smsTransactional: f.get("smsTransactional") === "on",
          smsMarketing: f.get("smsMarketing") === "on",
          utm,
          answers: {
            role: s("role"), teamSize: s("teamSize"), revenue: s("revenue"), focus: d.focus ?? [], bottleneck: s("bottleneck"),
            hoursLost: s("hoursLost"), aiStage: s("aiStage"), timeline: s("timeline"), budget: s("budget"),
            decisionMaker: s("decisionMaker"), goal: s("goal"), heardFrom: s("heardFrom"),
          },
        }),
      });
      const out = await res.json();
      if (!out.ok) return setError(out.error ?? "Something went wrong. Please try again.");
      setPrefill(contact);
      setResult(out.result as Result);
      track("strategy_call_submitted", { result: out.result });
      try {
        window.fbq?.("track", "Lead", { content_name: "strategy-call", status: out.result });
        window.gtag?.("event", "generate_lead", { form: "strategy-call", result: out.result });
      } catch {}
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (result === "qualified") {
    return (
      <div ref={boxRef} className="scroll-mt-24">
        <div className="rounded-xl border border-brand/30 bg-brand/5 p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">You&apos;re a fit</p>
          <h2 className="mt-2 text-2xl font-bold">Pick a time that works for you.</h2>
          <p className="mt-2 text-muted-foreground">
            Thanks, {prefill.firstName}. Your answers are saved, so we&apos;ll start the call on your bottleneck, not on introductions.
            {s("decisionMaker") === "Yes, the decision makers will join" && " Please add the decision makers to the invite once it arrives."}
          </p>
        </div>
        <div className="mt-6">
          {bookingEnabled ? (
            <BookingWidget cal="strategy" placement="strategy-call" prefill={prefill} hideQuestions />
          ) : (
            <a href="/book" className="inline-flex min-h-12 items-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">Open the calendar</a>
          )}
        </div>
      </div>
    );
  }

  if (result) {
    const copy: Record<Exclude<Result, "qualified">, { eyebrow: string; title: string; body: string }> = {
      mercury: {
        eyebrow: "Thanks for applying",
        title: "Mercury CRM is the faster fix for this.",
        body: "From your answers, the quickest win is an AI front desk that answers, books and follows up, not a consulting engagement. That's exactly what Mercury CRM does, with no setup fee on standard plans.",
      },
      nurture: {
        eyebrow: "Thanks for applying",
        title: "A 1:1 isn't the right next step yet.",
        body: "From your answers, the timing, budget or decision maker isn't lined up for a private session yet. Start with the free resources below. When that changes, apply again and you'll see the calendar.",
      },
      not_fit: {
        eyebrow: "Thanks for applying",
        title: "Start with the free resources.",
        body: "1:1 Strategy Calls are for business owners and leadership teams ready to install a system. The free sessions and write-ups below are the best place to learn how it works.",
      },
    };
    const c = copy[result];
    return (
      <div ref={boxRef} className="scroll-mt-24 rounded-xl border border-border bg-white p-6 site-panel sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">{c.eyebrow}</p>
        <h2 className="mt-2 text-2xl font-bold">{c.title}</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">{c.body}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {result === "mercury" && (
            <a href="https://getmercurycrm.com/?utm_source=hamiltonpinto&utm_medium=strategy-call" className="inline-flex min-h-12 items-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85">See Mercury CRM</a>
          )}
          <a href="/strategy" className={`inline-flex min-h-12 items-center rounded-md px-6 py-3 text-sm font-semibold ${result === "mercury" ? "border bg-card text-foreground hover:bg-muted" : "bg-primary text-primary-foreground hover:bg-primary/85"}`}>Join a free Monday Strategy Session</a>
          <a href="/masterclass" className="inline-flex min-h-12 items-center rounded-md border bg-card px-6 py-3 text-sm font-semibold text-foreground hover:bg-muted">Read the MasterClass write-ups</a>
        </div>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="scroll-mt-24 overflow-hidden rounded-xl border border-border bg-white site-panel">
      <div className="border-b border-border px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between text-sm">
          <p className="font-semibold text-foreground">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
          {step > 0 && (
            <button type="button" onClick={() => { setError(null); setStep(step - 1); }} className="font-semibold text-brand hover:underline">Back</button>
          )}
        </div>
        <div className="mt-3 h-1.5 rounded-full bg-muted" aria-hidden>
          <div className="h-1.5 rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <form onSubmit={step < 3 ? next : submit} className="space-y-8 p-5 sm:p-6" noValidate={step < 3}>
        {step === 0 && (
          <>
            <Choice name="role" label="Which best describes you?" options={ROLE} value={s("role")} onChange={set("role")} />
            <Choice name="teamSize" label="How many people are on your team?" options={TEAM_SIZE} value={s("teamSize")} onChange={set("teamSize")} />
            <Choice name="revenue" label="What is your company's annual revenue?" options={REVENUE} value={s("revenue")} onChange={set("revenue")} />
          </>
        )}

        {step === 1 && (
          <>
            <Choice name="focus" label="Where do you want help?" options={FOCUS} value={d.focus as string[] | undefined} onChange={set("focus")} multiple />
            <label className="block">
              <span className={legend}>What is the one bottleneck costing you the most right now?<span className="text-brand">*</span></span>
              <textarea
                rows={3}
                value={s("bottleneck")}
                onChange={(e) => set("bottleneck")(e.target.value)}
                placeholder="We miss calls after 5 PM and leads go cold before anyone follows up…"
                className={field}
              />
            </label>
            <Choice name="hoursLost" label="Roughly how many hours a week does it cost your team?" options={HOURS_LOST} value={s("hoursLost")} onChange={set("hoursLost")} />
            <Choice name="aiStage" label="Where are you with AI today?" options={AI_STAGE} value={s("aiStage")} onChange={set("aiStage")} />
          </>
        )}

        {step === 2 && (
          <>
            <Choice name="timeline" label="If there's a strong fit, how soon do you want to start?" options={TIMELINE} value={s("timeline")} onChange={set("timeline")} />
            <Choice name="budget" label="What budget have you set aside to fix this?" options={BUDGET} value={s("budget")} onChange={set("budget")} />
            <Choice name="decisionMaker" label="Will everyone who makes the decision be on the call?" options={DECISION_MAKER} value={s("decisionMaker")} onChange={set("decisionMaker")} />
            <label className="block">
              <span className={legend}>What would make this call a win for you?</span>
              <textarea rows={3} value={s("goal")} onChange={(e) => set("goal")(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className={legend}>How did you hear about Hamilton?</span>
              <select value={s("heardFrom")} onChange={(e) => set("heardFrom")(e.target.value)} className={field}>
                <option value="">Choose one</option>
                {HEARD_FROM.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          </>
        )}

        {step === 3 && (
          <>
            <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-foreground">First name<span className="text-brand">*</span>
                <input name="firstName" required autoComplete="given-name" defaultValue={prefill.firstName} className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Last name<span className="text-brand">*</span>
                <input name="lastName" required autoComplete="family-name" defaultValue={prefill.lastName} className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Best email<span className="text-brand">*</span>
                <input name="email" type="email" required autoComplete="email" inputMode="email" defaultValue={prefill.email} className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Mobile<span className="text-brand">*</span>
                <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" defaultValue={prefill.phone} className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Company
                <input name="company" autoComplete="organization" defaultValue={prefill.company} className={field} />
              </label>
              <label className="block text-sm font-semibold text-foreground">Website
                <input name="site" autoComplete="url" placeholder="example.com" defaultValue={prefill.site} className={field} />
              </label>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <label className="flex items-start gap-3">
                <input type="checkbox" name="smsTransactional" className="mt-0.5 accent-[var(--color-brand)]" />
                <span>I agree to receive appointment texts (confirmations and reminders) from Hamilton Pinto Jr. at the number above. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help.</span>
              </label>
              <label className="flex items-start gap-3">
                <input type="checkbox" name="smsMarketing" className="mt-0.5 accent-[var(--color-brand)]" />
                <span>I agree to receive occasional marketing texts about sessions and offers from Hamilton Pinto Jr. Consent is not a condition of purchase. Message and data rates may apply. Reply STOP to opt out or HELP for help.</span>
              </label>
              <p>Your answers are used only to prepare for the call and are never sold.</p>
            </div>
          </>
        )}

        {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}

        <button
          type="submit"
          disabled={sending}
          className="tap w-full rounded-full bg-brand px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-lg shadow-brand/30 transition hover:brightness-110 disabled:opacity-60"
        >
          {step < 3 ? "Next" : sending ? "Checking your fit…" : "See if we're a fit"}
        </button>
      </form>
    </div>
  );
}
