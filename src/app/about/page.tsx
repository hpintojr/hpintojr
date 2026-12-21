import type { Metadata } from "next";
import Image from "next/image";
import headshot from "../../../public/hamilton-pinto-jr.jpg";
import { site } from "@/config/site";
import { bioParagraphs, education, personJsonLd } from "@/content/person";
import { Card, Container, Eyebrow } from "@/components/site/ui";
import { VentureCard } from "@/components/site/venture-card";
import { PressSection } from "@/components/site/press-section";
import { SocialIcon, socialLinks } from "@/components/site/social-icons";

export const metadata: Metadata = {
  title: `About ${site.name}`,
  description: `About ${site.name}: technology advisor to American Colonial Capital and X-Beton, Founder and CEO of Benny & Penny, founder of Mercury CRM.`,
  alternates: {
    canonical: `${site.url}/about`,
  },
  openGraph: {
    type: "website",
    images: [site.ogImage],
    url: `${site.url}/about`,
    siteName: site.name,
    title: `About ${site.name}`,
    description: `Technology advisor, marketing strategist, and creative director based in ${site.location}.`,
  },
};

const facts = [
  { label: "Full name", value: site.name },
  { label: "Title", value: site.title },
  { label: "Location", value: site.location },
  { label: "Born", value: site.birthDateDisplay },
  { label: "Education", value: education },
  {
    label: "Roles",
    value:
      "Technology Advisor, American Colonial Capital; Technology Advisor, X-Beton; Founder, CEO and Developer, Benny & Penny (formerly Pinto Design Group); Founder, Mercury CRM; Marketing, Free and Clear; Pod 3 Leader, MasterClass Executive AI Labs",
  },
];

export default function About() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()) }}
      />
      <Container className="max-w-4xl py-16 sm:py-24">
        <div className="flex flex-col-reverse gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow>About</Eyebrow>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              About {site.name}
            </h1>
          </div>
          <Image
            src={headshot}
            alt={`${site.name}, portrait`}
            priority
            placeholder="blur"
            sizes="160px"
            className="size-32 shrink-0 rounded-2xl border object-cover site-panel sm:size-40"
          />
        </div>
        <div className="mt-8 space-y-5 text-lg leading-relaxed text-muted-foreground">
          {bioParagraphs.map((p, i) => (
            <p key={i} className={i === 0 ? "text-foreground" : undefined}>
              {p}
            </p>
          ))}
        </div>

        <section aria-labelledby="facts" className="mt-16">
          <h2 id="facts" className="text-2xl font-bold tracking-tight">
            Facts
          </h2>
          <Card className="mt-6">
            <dl className="divide-y">
              {facts.map((f) => (
                <div
                  key={f.label}
                  className="grid gap-1 px-6 py-4 sm:grid-cols-[150px_1fr] sm:gap-6"
                >
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {f.label}
                  </dt>
                  <dd className="text-sm leading-relaxed">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>

        <section aria-labelledby="ventures" className="mt-16">
          <h2 id="ventures" className="text-2xl font-bold tracking-tight">
            Ventures
          </h2>
          <div className="mt-6 grid gap-[22px] sm:grid-cols-2">
            {site.ventures.filter((v) => !v.hideOnHome && !v.ugcOnly).map((v, index) => (
              <VentureCard key={v.name} venture={v} number={index + 1} />
            ))}
          </div>
        </section>

        <section aria-labelledby="connect" className="mt-16">
          <h2 id="connect" className="text-2xl font-bold tracking-tight">
            Connect
          </h2>
          <ul className="mt-6 flex flex-wrap items-center gap-3">
            {socialLinks().map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer me"
                  aria-label={l.label}
                  title={l.label}
                  className="site-social inline-flex size-12 items-center justify-center rounded-xl border bg-card text-foreground transition-colors hover:bg-muted"
                >
                  <SocialIcon label={l.label} className="size-6" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </Container>
      <PressSection />
    </>
  );
}
