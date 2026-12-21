import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { site } from "@/config/site";
import { Container, Eyebrow } from "@/components/site/ui";
import StrategyCallForm from "@/components/strategy-call/StrategyCallForm";
import { crmConfigured } from "@/lib/booking/crm-api";

const description =
  "Apply for a 1:1 Strategy Call with Hamilton Pinto Jr. Answer a few questions about your business and bottleneck. If it's a fit, pick a time right here.";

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

const fit = [
  "You own or lead a business with a team, usually 10 to 100 people.",
  "One bottleneck is costing real hours or missed revenue every week.",
  "The person who signs off will be on the call.",
  "You want a working system installed, not another AI course.",
];

export default function StrategyCallPage() {
  return (
    <Container className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
      <div>
        <Eyebrow>1:1 Strategy Call</Eyebrow>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Let&apos;s make sure you&apos;re in the right place.</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          Answer a few quick questions. If it&apos;s a fit, you&apos;ll pick a time right here, and we&apos;ll spend the hour on your bottleneck instead of introductions.
        </p>
        <h2 className="mt-10 text-lg font-semibold">This call is for you if</h2>
        <ul className="mt-3 space-y-2 text-muted-foreground">
          {fit.map((f) => (
            <li key={f} className="flex gap-3"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />{f}</li>
          ))}
        </ul>
        <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
          Not there yet? The free <a href="/strategy" className="font-semibold text-brand underline underline-offset-4">Monday Strategy Sessions</a> and{" "}
          <a href="/masterclass" className="font-semibold text-brand underline underline-offset-4">MasterClass write-ups</a> are a great place to start.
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
