import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { site } from "@/config/site";
import { Container, Eyebrow } from "@/components/site/ui";
import BookingWidget from "@/components/booking/BookingWidget";
import { crmConfigured } from "@/lib/booking/crm-api";

export const metadata: Metadata = {
  title: `Book a strategy session - ${site.name}`,
  description: "Book a one-hour 1:1 strategy session with Hamilton Pinto Jr. on technology, marketing, CRM or AI automation.",
  alternates: { canonical: `${site.url}/book` },
  // Not indexed until the native flow is tested and /card/book points here.
  robots: { index: false, follow: false },
};

/** Hamilton Pinto sub-account calendar page, used until the native flow is switched on. */
const FALLBACK_EMBED = "https://crm.sulus.ai/b/strategy-session1";

async function Booking() {
  // Read CRM_BOOKING_API_KEY at request time, not build time.
  await connection();
  if (crmConfigured()) return <BookingWidget cal="strategy" placement="book" />;
  return (
    <iframe
      title="Strategy session booking calendar"
      src={`${FALLBACK_EMBED}?embed=true`}
      className="site-panel h-[760px] w-full rounded-xl border border-border bg-white"
      referrerPolicy="no-referrer"
    />
  );
}

export default function BookPage() {
  return (
    <Container className="max-w-3xl py-14 sm:py-20">
      <Eyebrow>1:1 Strategy Session</Eyebrow>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Book a strategy session</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
        One hour together on technology, marketing, CRM or AI automation for your business, on Google Meet.
      </p>
      <div className="mt-10">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading open times…</p>}>
          <Booking />
        </Suspense>
      </div>
    </Container>
  );
}
