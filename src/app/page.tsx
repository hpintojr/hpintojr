import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { site } from "@/config/site";
import { personJsonLd } from "@/content/person";
import { ButtonLink, Card, Container, Eyebrow } from "@/components/site/ui";
import { VentureCard } from "@/components/site/venture-card";
import { PressSection } from "@/components/site/press-section";
import { StrategyVisual, AutomationVisual, TrainingVisual } from "@/components/site/service-visuals";
import headshot from "../../public/hamilton-pinto-jr.jpg";

const services = [
  {
    step: "01 / Understand it",
    title: "AI Strategy & Advisory",
    body: "We’ll map how your team works and pick one place to test AI. You’ll leave with a plan and a way to measure whether it helps.",
    example: "Compare the time it takes to write a proposal with and without AI.",
    action: "Explore my process",
    href: "/consulting#process",
    Visual: StrategyVisual,
  },
  {
    step: "02 / Build it",
    title: "AI Integration & Automation",
    body: "I connect your phone, calendar, and CRM so routine tasks happen automatically and your team knows when to step in.",
    example: "Turn a missed call into a callback task with the caller’s details already filled in.",
    action: "Explore automation",
    href: "/consulting#services",
    Visual: AutomationVisual,
  },
  {
    step: "03 / Own it",
    title: "AI Training & Enablement",
    body: "Your team practices on everyday tasks and learns how to check AI’s work. We turn those steps into a guide everyone can use.",
    example: "Practice reviewing an AI-drafted customer reply for accuracy and tone.",
    action: "Ask about training",
    href: "/consulting#consulting-form",
    Visual: TrainingVisual,
  },
];
const clients: { name: string; logo?: string; width: number; height: number }[] = [
  { name: "Johnson & Johnson", logo: "/clients/johnson-and-johnson.svg", width: 143, height: 26 },
  { name: "Nestlé", logo: "/clients/nestle.svg", width: 87, height: 24 },
  { name: "Anchor Blue", width: 0, height: 0 },
  { name: "Bimbo Bakeries", logo: "/clients/bimbo.svg", width: 82, height: 38 },
  { name: "Lancôme", logo: "/clients/lancome.svg", width: 104, height: 25 },
  { name: "MTV", logo: "/clients/mtv.svg", width: 58, height: 36 },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()) }} />
      <section className="home-hero" aria-labelledby="hero-title">
        <Container>
          <div className="hero-grid">
            <div className="hero-copy">
              <p className="hero-identity">AI consulting for business owners</p>
              <h1 id="hero-title" className="hero-tagline">
                From AI confused <em>to AI confident.</em>
              </h1>
              <p className="hero-description">
                I help business owners choose what to automate and what to
                keep personal. For example, AI can follow up on a missed call
                while your team handles the custom quote.
              </p>
              <div className="hero-actions">
                <ButtonLink href="/consulting">Explore consulting</ButtonLink>
                <Link href="/masterclass#labs" className="text-link">
                  See my AI Labs <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <p className="hero-disciplines">Technology advisor <span aria-hidden="true">/</span> Marketing strategist <span aria-hidden="true">/</span> Creative director</p>
            </div>
            <figure className="hero-portrait">
              <div className="portrait-frame">
                <Image src={headshot} alt={`${site.name}, portrait`} priority placeholder="blur" sizes="(min-width: 1024px) 440px, (min-width: 640px) 480px, 100vw" className="portrait-image" />
              </div>
              <figcaption>
                <Link href="/about" className="text-link">
                  Meet Hamilton Pinto Jr. <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <span className="hero-location"><MapPin size={13} aria-hidden="true" /> {site.location}</span>
              </figcaption>
            </figure>
          </div>
        </Container>
      </section>
      <section aria-labelledby="clients" className="client-section">
        <Container>
          <div className="client-inner">
            <h2 id="clients" className="client-label">Selected client experience<br /><span>through Benny &amp; Penny</span></h2>
            <ul className="client-list">
              {clients.map(({ name, logo, width, height }) => (
                <li key={name} className="client-logo">
                  {logo ? <Image src={logo} alt={name} width={width} height={height} unoptimized className="client-logo-img" style={{ height, width: "auto" }} /> : <span className="client-logo-text">{name}</span>}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>
      <section aria-labelledby="services" className="section-space">
        <Container>
          <div className="section-heading">
            <div>
              <Eyebrow>How I can help</Eyebrow>
              <h2 id="services">From AI strategy to<br /> <em className="text-brand">real results.</em></h2>
            </div>
            <p>Start with a business problem. I’ll help you decide where AI fits, build a working solution, and teach your team to run it.</p>
          </div>
          <div className="service-grid">
            {services.map(({ step, title, body, example, action, href, Visual }) => (
              <Card key={step} className="service-card">
                <div className="service-visual" aria-hidden="true"><Visual /></div>
                <div className="service-content">
                  <span className="service-number">{step}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <div className="service-detail">{example}</div>
                  <Link href={href} className="service-link">
                    {action} <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </Container>
      </section>
      <section aria-labelledby="ventures" className="venture-section section-space">
        <Container>
          <div className="section-heading">
            <div><Eyebrow>Ventures &amp; collaborations</Eyebrow><h2 id="ventures">Built on real work.</h2></div>
            <p>Companies I lead, advise, market, and create for. Different industries, connected by technology, marketing, and brand.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{site.ventures.filter((venture) => !venture.hideOnHome && !venture.ugcOnly).map((venture) => <VentureCard key={venture.name} venture={venture} />)}</div>
        </Container>
      </section>
      <PressSection className="pt-20" />
      <section aria-labelledby="cta" className="section-space">
        <Container>
          <div className="contact-banner">
            <p className="contact-eyebrow">Let&apos;s work together</p>
            <h2 id="cta">What&apos;s your <em>next move?</em></h2>
            <p className="contact-banner-copy">
              Tell me where your business is getting stuck. I&apos;ll help you decide
              what to simplify, what to automate, and where to start.
            </p>
            <ButtonLink href="/contact" variant="outline">Start a conversation</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
