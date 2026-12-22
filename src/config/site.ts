/**
 * Central site configuration for hamiltonpinto.com.
 */
export type PressItem = {
  outlet: string;
  title: string;
  url: string;
  date: string; // YYYY-MM-DD
};

export type Venture = {
  name: string;
  url: string;
  role: string;
  category: string;
  image: string;
  blurb: string;
  linkLabel?: string;
  instagram?: string;
  disclosure?: string;
  /** Extra link shown on its own line under the main link. */
  secondaryLink?: { href: string; label: string };
  /** Card is left off the Home and About grids (still on UGC if it has a disclosure). */
  hideOnHome?: boolean;
  /** Card shows only on the UGC & partnerships page. */
  ugcOnly?: boolean;
};

export const site = {
  name: "Hamilton Pinto Jr.",
  shortName: "Hamilton Pinto",
  url: "https://hamiltonpinto.com",
  headshot: "/hamilton-pinto-jr.jpg",
  ogImage: {
    url: "/og-image.jpg",
    width: 1200,
    height: 630,
    alt: "Hamilton Pinto Jr., portrait",
  },
  title: "Technology Advisor, Marketing Strategist, Creative Director",
  location: "Riverside, California",
  birthDate: "1983",
  birthDateDisplay: "1983",
  // Where "book a call" buttons go: the 1:1 Strategy Call application, which
  // qualifies the visitor and then shows the calendar (src/app/strategy-call).
  bookingUrl: "/strategy-call" as string | null,
  // Articles and features. The Press section appears once this has entries.
  press: [] as PressItem[],
  // Off since Dec 22, 2026 at Hamilton's request ("only my personal Instagram for the time being").
  // The branded UGC account is now https://www.instagram.com/bpcrew.fi/ (was bpcrew.falseidols) — set it here to bring it back to the footer, contact page and UGC button.
  ugcInstagram: null as string | null,
  social: {
    instagram: "https://www.instagram.com/hpintojr",
    facebook: "https://www.facebook.com/hpintojr419",
    linkedin: "https://www.linkedin.com/in/hamilton-pinto-jr",
    x: "https://x.com/hpintojr",
  },
  ventures: [
    {
      name: "Benny & Penny",
      url: "https://www.bennyandpenny.com",
      role: "Founder, CEO and Developer",
      category: "Technology",
      image: "/ventures/benny-and-penny-20261013.jpg",
      blurb:
        "Technology company (formerly Pinto Design Group): software architecture, branding, design, and marketing for enterprise and regional clients.",
    },
    {
      name: "Mercury CRM",
      url: "https://getmercurycrm.com",
      role: "Founder",
      category: "Communications",
      image: "/ventures/mercury-crm.webp",
      blurb:
        "CRM, dialer, and AI phone assistants that answer, call, book, and follow up for local businesses, 24/7.",
    },
    {
      name: "American Colonial Capital",
      url: "https://acc.capital",
      role: "Technology Advisor",
      category: "Capital & Finance",
      image: "/ventures/american-colonial-capital.jpg",
      blurb:
        "Technology advisory bridging software architecture, go-to-market strategy, and business execution.",
    },
    {
      name: "X-Beton",
      url: "https://www.xbeton.com",
      role: "Technology Advisor",
      category: "Construction Technology",
      image: "/ventures/xbeton.jpg",
      blurb:
        "Technology advisory for a nano-graphene AAC building-systems company: commerce platform, integrations, and go-to-market systems.",
    },
    {
      name: "Free and Clear",
      url: "https://www.freeclearfinance.com/",
      role: "Marketing",
      category: "Financial Services",
      image: "/ventures/advantage-first-financial.jpg",
      blurb:
        "Marketing for a debt resolution firm, backed by lead-capture, compliance, and sales-performance systems.",
    },
    {
      name: "MasterClass Executive",
      url: "https://mstr.cl/Pinto",
      role: "Referral partner",
      category: "Executive Education",
      image: "/ventures/masterclass-executive.jpg",
      blurb:
        "Executive education with Chicago Booth. I'm in the Fall 2026 Cohort 2, and my AI Labs portfolio shows the hands-on work the program involves.",
      linkLabel: "Join with my referral link",
      secondaryLink: { href: "/masterclass", label: "View my portfolio" },
      disclosure:
        "MasterClass Executive gave me this referral link. Signing up through it may credit my account.",
      ugcOnly: true,
    },
    {
      name: "False Idols",
      url: "https://www.falseidols.us/discount/bpcrew",
      role: "Brand Ambassador",
      category: "Apparel & UGC",
      image: "/ventures/false-idols.jpg",
      blurb:
        "Freestyle athletics apparel. I create UGC for the brand on Instagram, and code BPCREW takes a discount off your order.",
      linkLabel: "Shop with code BPCREW",
      instagram: "https://www.instagram.com/bpcrew.fi/",
      disclosure:
        "I'm a False Idols brand ambassador. This link applies my discount code.",
      hideOnHome: true,
    },
    {
      name: "MasterClass Executive AI Labs",
      url: "/masterclass",
      role: "Cohort 2 · Pod 3 Leader",
      category: "Executive Education",
      image: "/ventures/masterclass-executive.jpg",
      blurb:
        "My MasterClass Executive portfolio with Chicago Booth: hands-on AI Labs built on my own businesses, plus my thesis on running AI like a company.",
      linkLabel: "View my portfolio",
    },
  ] as Venture[],
} as const;
