import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Container, Monogram } from "@/components/site/ui";
import { SiteNav } from "@/components/site/site-nav";
import "./globals.css";
import { site } from "@/config/site";
import { SocialIcon, socialLinks } from "@/components/site/social-icons";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 } },
  // Search-engine ownership tags, set in Vercel env vars (not needed when the domain is verified by DNS).
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
  title: {
    default: `${site.name} | ${site.title}`,
    template: `%s | ${site.name}`,
  },
  description:
    "Hamilton Pinto Jr. is a Southern California-based technology advisor, marketing strategist, and creative director serving American Colonial Capital and X-Beton, Founder and CEO of Benny & Penny, and founder of Mercury CRM.",
  alternates: {
    canonical: site.url,
  },
  twitter: {
    card: "summary_large_image",
    images: [site.ogImage.url],
  },
  openGraph: {
    type: "website",
    images: [site.ogImage],
    url: site.url,
    siteName: site.name,
    title: `${site.name} | ${site.title}`,
    description:
      "Technology advisor, marketing strategist, and creative director based in Riverside, California.",
  },
};

const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/consulting", label: "Consulting" },
  { href: "/ugc", label: "UGC" },
  { href: "/masterclass", label: "MasterClass" },
  { href: "/contact", label: "Contact" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "@id": `${site.url}/#website`,
              url: site.url,
              name: site.name,
              alternateName: ["Hamilton Pinto", "hamiltonpinto.com"],
              inLanguage: "en-US",
              publisher: { "@id": `${site.url}/#person` },
              about: { "@id": `${site.url}/#person` },
            }),
          }}
        />
        <a href="#main-content" className="skip-link">Skip to content</a>
        <header className="site-header sticky top-0 z-50 border-b">
          <Container className="header-inner flex items-center justify-between gap-4">
            <Link
              href="/"
              className="signature-link"
              aria-label={`${site.name}, home`}
            >
              <Image src="/hamilton-signature-black.svg" alt={`${site.name}, Consultant`} width={1793} height={625} priority className="signature-logo" />
            </Link>
            <SiteNav />
          </Container>
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
        <footer className="site-footer mt-24 border-t">
          <Container className="flex flex-col items-start justify-between gap-6 py-10 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Monogram />
              <p className="text-sm text-muted-foreground">
                &copy; 2026 {site.name} <span className="whitespace-nowrap">{site.location}.</span>
              </p>
            </div>
            <div className="flex flex-col items-start gap-4 sm:items-end">
              <nav aria-label="Footer">
                <ul className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
                  {nav.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <nav aria-label="Social">
                <ul className="flex flex-wrap items-center gap-2">
                  {socialLinks().map((l) => (
                    <li key={l.label}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="me noopener"
                        aria-label={l.label}
                        title={l.label}
                        className="inline-flex size-10 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <SocialIcon label={l.label} />
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </Container>
          <Container className="pb-8">
            <p className="text-xs text-muted-foreground">
              {site.name} &middot; Pod 3 Leader &middot;
              MasterClass Executive AI Labs, Fall 2026 Cohort 2 &middot;
              Member-Led
            </p>
          </Container>
        </footer>
      </body>
    </html>
  );
}
