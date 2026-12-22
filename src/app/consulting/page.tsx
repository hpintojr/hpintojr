import type { Metadata } from "next";
import { ArrowDown, CalendarCheck, PhoneMissed, MessageSquareText, UserRoundCheck, Search, Rocket } from "lucide-react";
import { services } from "@/content/consulting";
import { InquiryLink } from "./inquiry-link";
import { site } from "@/config/site";
import { ButtonLink, Card, Container, Eyebrow } from "@/components/site/ui";
import { connection } from "next/server";
import { Suspense } from "react";
import { crmConfigured } from "@/lib/booking/crm-api";
import StrategyCallForm from "@/components/strategy-call/StrategyCallForm";

const title = `AI Consulting with ${site.name}`;
const description =
  "AI consulting for business owners. Choose a practical first project, connect your systems, and train your team to use AI confidently.";

export const metadata: Metadata = {
  title: "AI Consulting",
  description,
  alternates: { canonical: `${site.url}/consulting` },
  openGraph: {
    type: "website",
    images: [site.ogImage],
    url: `${site.url}/consulting`,
    siteName: site.name,
    title,
    description,
  },
};

const example = [
  { Icon: PhoneMissed, title: "A customer calls after hours", body: "Your phone system captures the request." },
  { Icon: MessageSquareText, title: "AI prepares the follow-up", body: "It summarizes the call and creates a task in your CRM." },
  { Icon: UserRoundCheck, title: "Your team takes it from here", body: "A person reviews the details and sends the quote." },
];

const steps = [
  {
    Icon: CalendarCheck,
    title: "Discovery call",
    body: "Bring one task that slows your team down. We’ll walk through how you handle it today.",
  },
  {
    Icon: Search,
    title: "Proposal",
    body: "I’ll outline the work, timeline, fee, and how we’ll measure progress before you commit.",
  },
  {
    Icon: Rocket,
    title: "Test and hand off",
    body: "We’ll test the approach on real examples and document what your team can repeat.",
  },
];

// The Strategy Call application is on this page (Dec 22, 2026), so the hero button scrolls to it
const bookHref = "#consulting-form";

async function CallForm() {
  // Read CRM_BOOKING_API_KEY at request time, not build time (same as /strategy-call)
  await connection();
  return <StrategyCallForm bookingEnabled={crmConfigured()} />;
}

export default function Consulting() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: title,
    url: `${site.url}/consulting`,
    description,
    areaServed: "US",
    provider: { "@id": `${site.url}/#person` },
    serviceType: services.map((s) => s.title),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="home-hero">
        <Container className="grid items-center gap-10 py-12 md:grid-cols-[1.2fr_1fr] lg:gap-16 lg:py-20">
          <div>
            <p className="hero-identity">AI consulting for business owners</p>
            <h1 className="mt-5 text-[clamp(2.4rem,5vw,4.75rem)] leading-[1.04]">
              What should you <em className="block text-brand">automate first?</em>
            </h1>
            <p className="mt-6 max-w-[48ch] leading-relaxed text-muted-foreground">
              I’ll help you choose one task worth automating, connect the tools
              you already use, and show your team where human judgment matters.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
              <ButtonLink href={bookHref}>Request a strategy call</ButtonLink>
              <a className="text-link" href="#services">Explore services <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
          </div>
          <aside className="rounded-2xl bg-primary p-6 text-primary-foreground shadow-lg lg:p-9">
            <p className="text-xs font-semibold tracking-[.16em] text-[#b4ccc3] uppercase">A workflow in practice</p>
            <h2 className="mt-3 text-3xl">From missed call to quote</h2>
            <ol className="mt-6 space-y-5">
              {example.map(({ Icon, title, body }) => (
                <li className="flex gap-4" key={title}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-[#b4ccc3]">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#d0dad6]">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </Container>
      </section>

      <section aria-labelledby="services" className="section-space">
        <Container>
          <div className="section-heading">
            <div>
              <Eyebrow>How I can help</Eyebrow>
              <h2 id="services" className="text-balance">Choose your <em className="text-brand">starting point.</em></h2>
            </div>
            <p>We can work on one service or combine all three. If you’re unsure, bring your biggest bottleneck to our first call.</p>
          </div>
          <div className="service-grid">
            {services.map(({ id, step, title, scope, deliverable, Visual }) => (
              <article key={id} id={id} className="site-card service-card rounded-xl border bg-card target:ring-2 target:ring-brand">
                <div className="service-visual" aria-hidden="true"><Visual /></div>
                <div className="service-content">
                  <span className="service-number">{step}</span>
                  <h3>{title}</h3>
                  <p>{scope}</p>
                  <div className="service-detail"><strong className="block">What you get</strong>{deliverable}</div>
                  <InquiryLink service={title} label={id} />
                </div>
              </article>
            ))}
          </div>
          <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
            I also advise on technology, marketing, and creative direction when a project calls for it.
            {" "}<a href="/about" className="font-semibold text-brand underline underline-offset-4">Meet Hamilton</a>
          </p>
        </Container>
      </section>

      <section aria-labelledby="process" className="border-y bg-muted/30 py-20">
        <Container>
          <h2 id="process" className="text-4xl">
            How it works
          </h2>
          <ol className="mt-10 grid gap-[22px] md:grid-cols-3">
            {steps.map(({ Icon, title, body }, i) => (
              <li key={title}>
                <Card className="h-full p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <Icon className="size-5 text-muted-foreground" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {body}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section
        id="consulting-form"
        aria-labelledby="start"
        className="section-space"
      >
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 id="start" className="text-4xl">
              Request a strategy call
            </h2>
            <p className="mt-4 text-muted-foreground">
              What&apos;s one task you&apos;d like to hand off to AI? Tell me how much time it takes and when you&apos;d like to tackle it, so we can spend the hour on it instead of introductions.
            </p>
            <p className="mt-4 text-muted-foreground">
              It takes about two minutes. Something else?{" "}
              <a href="/message" className="font-semibold text-brand underline underline-offset-4">Send me a note</a>.
            </p>
          </div>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading the application…</p>}>
            <CallForm />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
