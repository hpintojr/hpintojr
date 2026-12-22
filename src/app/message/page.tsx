import type { Metadata } from "next";
import { site } from "@/config/site";
import { Container, Eyebrow } from "@/components/site/ui";
import { ContactForm } from "@/components/site/contact-form";

export const metadata: Metadata = {
  title: `Send a note to ${site.name}`,
  description: `UGC and brand partnerships, press, or a project you want a second opinion on. Send ${site.name} a note.`,
  alternates: { canonical: `${site.url}/message` },
  openGraph: {
    type: "website",
    images: [site.ogImage],
    url: `${site.url}/message`,
    siteName: site.name,
    title: `Send a note to ${site.name}`,
    description: "UGC and brand partnerships, press, or a project you want a second opinion on.",
  },
};

/** The general note form. It moved here from /contact on Dec 21, 2026, when /contact became the Strategy Call application. */
export default function Message() {
  return (
    <Container className="grid gap-12 py-16 sm:py-24 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <Eyebrow>Send a note</Eyebrow>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Something else?</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          UGC and brand partnerships, press, or a project you want a second opinion on. Send a note and I&apos;ll get back to you directly.
        </p>
        <p className="mt-4 text-muted-foreground">
          Want help putting AI to work in your business?{" "}
          <a href="/contact" className="font-semibold text-brand underline underline-offset-4">Request a 1:1 strategy call</a>.
        </p>
      </div>
      <ContactForm page="contact" />
    </Container>
  );
}
