import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { site } from "@/config/site";
import { Container, Eyebrow } from "@/components/site/ui";
import StrategyCallForm from "@/components/strategy-call/StrategyCallForm";
import { crmConfigured } from "@/lib/booking/crm-api";

const description =
  "Request a 1:1 Strategy Call with Hamilton Pinto Jr. Answer a few quick questions about your business and one task you want to hand to AI.";

export const metadata: Metadata = {
  title: "Request a 1:1 Strategy Call",
  description,
  alternates: { canonical: `${site.url}/strategy-call` },
  openGraph: {
    type: "website",
    images: [site.ogImage],
    url: `${site.url}/strategy-call`,
    siteName: site.name,
    title: `Request a 1:1 Strategy Call with ${site.name}`,
    description,
  },
};

async function Form() {
  // Read CRM_BOOKING_API_KEY at request time, not build time.
  await connection();
  return <StrategyCallForm bookingEnabled={crmConfigured()} />;
}

const expect = [
  "We focus on one task you want AI to take off your team\u2019s plate.",
  "You leave knowing which system to install first and what it takes.",
  "Bring whoever signs off, so we can map next steps together.",
  "No pitch deck, no AI hype. Just your business and a clear plan.",
];

export default function StrategyCallPage() {
  return (
    <Container className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
      <div>
        <Eyebrow>1:1 Strategy Call</Eyebrow>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Request a 1:1 Strategy Call.</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          What&apos;s one task you&apos;d like to hand off to AI? Tell me how much time it takes and when you&apos;d like to tackle it, so we can spend the hour on it instead of introductions.
        </p>
        <h2 className="mt-10 text-lg font-semibold">What to expect</h2>
        <ul className="mt-3 space-y-2 text-muted-foreground">
          {expect.map((f) => (
            <li key={f} className="flex gap-3"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />{f}</li>
          ))}
        </ul>
        <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
          Also free: the <a href="/strategy" className="font-semibold text-brand underline underline-offset-4">Monday Strategy Sessions</a> and{" "}
          <a href="/masterclass" className="font-semibold text-brand underline underline-offset-4">MasterClass write-ups</a>.
        </p>
      </div>
      <div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading the application…</p>}>
          <Form />
        </Suspense>
      </div>
    </Container>
  );
}
