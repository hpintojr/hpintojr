import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Container, Eyebrow } from "@/components/site/ui";
import FeedbackForm from "@/components/feedback/FeedbackForm";
import * as crm from "@/lib/booking/crm-api";
import { feedbackEnabled, verifyFeedbackToken } from "@/lib/feedback/token";

export const metadata: Metadata = {
  title: "Share your feedback",
  description: "A 3-minute survey for people who joined Hamilton's Monday Strategy Sessions or had a 1:1 strategy session.",
  robots: { index: false, follow: false },
};

async function Form({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  await connection();
  if (!feedbackEnabled()) {
    return <p className="rounded-xl border border-border bg-muted p-6 text-muted-foreground">The survey is closed for now. Thank you for your interest.</p>;
  }
  const { t } = await searchParams;
  const contactId = verifyFeedbackToken(t);
  let firstName = "";
  if (contactId && crm.crmConfigured()) {
    const c = await crm.getContact(contactId).catch(() => null);
    firstName = c?.firstName?.trim() ?? "";
  }
  return <FeedbackForm token={contactId ? t! : ""} firstName={firstName} />;
}

export default function FeedbackPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return (
    <Container className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
      <div>
        <Eyebrow>Feedback</Eyebrow>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">How did it go?</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          Three minutes, eight questions. Honest answers help most, including what didn&apos;t land. Your answers come straight to Hamilton.
        </p>
        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          A review is only shared on hamiltonpinto.com if you say yes below, and only the way you choose. To change your mind later, reply to the survey email or use the{" "}
          <a href="/contact" className="font-semibold text-brand underline underline-offset-4">contact page</a>, and it comes down within 48 hours.
        </p>
      </div>
      <div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading the survey…</p>}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </Container>
  );
}
