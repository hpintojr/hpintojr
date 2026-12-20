// Adds JSON-LD structured data (schema.org) to the static MasterClass and MCX AI Labs pages,
// so answer engines (ChatGPT, Perplexity, Google AI Overviews) can tell who wrote each page,
// which program it belongs to and what each lab is.
// Run: node scripts/aeo/schema.mjs   (idempotent: replaces its own <script id="aeo-schema"> block)
// It only touches pages that already exist, so it is safe to run after `npm run labs`.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const SITE = 'https://hamiltonpinto.com';
const data = JSON.parse(readFileSync(join(root, 'scripts', 'mcx-ai-labs', 'labs.json'), 'utf8'));
const BASE = data.basePath;

const txt = (s = '') => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const metaDescription = (html) => (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
const pageTitle = (html) => txt((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');

const PERSON_ID = `${SITE}/#person`;
const PROGRAM_ID = `${SITE}${BASE}#program`;

const person = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Hamilton Pinto Jr.',
  url: SITE,
  jobTitle: 'Consultant',
  address: { '@type': 'PostalAddress', addressLocality: 'Riverside', addressRegion: 'CA', addressCountry: 'US' },
  sameAs: [
    'https://www.linkedin.com/in/hamilton-pinto-jr',
    'https://x.com/hpintojr',
    'https://www.instagram.com/hpintojr',
    'https://github.com/hpintojr',
  ],
};

const program = {
  '@type': 'EducationalOccupationalProgram',
  '@id': PROGRAM_ID,
  name: 'MasterClass Executive AI Labs',
  description: 'Hands-on applied AI labs in the MasterClass Executive program, Fall 2026, Cohort 2.',
  provider: [
    { '@type': 'Organization', name: 'MasterClass Executive', url: 'https://www.masterclass.com/executive' },
    { '@type': 'CollegeOrUniversity', name: 'The University of Chicago Booth School of Business', url: 'https://www.chicagobooth.edu' },
  ],
};

const labUrl = (l) => `${SITE}${BASE}/${l.slug}`;
const pageFile = (l) => join(root, 'public', BASE.slice(1), l.slug, 'index.html');
const published = data.labs.filter((l) => existsSync(pageFile(l)));

function labNode(l, html) {
  const description = txt(l.lede) || metaDescription(html) || txt(l.cardSummary);
  const node = {
    '@type': 'CreativeWork',
    '@id': `${labUrl(l)}#lab`,
    name: `Lab ${l.number}: ${txt(l.title)}`,
    headline: txt(l.title),
    description,
    abstract: txt(l.cardSummary),
    url: labUrl(l),
    image: `${SITE}${BASE}/brand/labs/${l.number}.${l.number === '07' ? 'jpg' : 'svg'}`,
    author: { '@id': PERSON_ID },
    creator: { '@id': PERSON_ID },
    isPartOf: { '@id': PROGRAM_ID },
    educationalLevel: 'Executive education',
    inLanguage: 'en',
    keywords: ['MasterClass Executive', 'AI Labs', 'applied AI', txt(l.title)],
  };
  if (l.when) node.temporalCoverage = l.when;
  if (l.repo && !l.repo.private) node.sameAs = [`https://github.com/${l.repo.name}`];
  return node;
}

function breadcrumbs(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })),
  };
}

function inject(file, graph) {
  const html = readFileSync(file, 'utf8');
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
  const block = `<script type="application/ld+json" id="aeo-schema">\n${json}\n</script>\n`;
  const cleaned = html.replace(/<script type="application\/ld\+json" id="aeo-schema">[\s\S]*?<\/script>\n?/, '');
  if (!cleaned.includes('</head>')) throw new Error(`No </head> in ${file}`);
  writeFileSync(file, cleaned.replace('</head>', `${block}</head>`));
  return file.replace(root + '/', '');
}

const written = [];

// Each published lab page.
for (const l of published) {
  const file = pageFile(l);
  const html = readFileSync(file, 'utf8');
  const lab = labNode(l, html);
  written.push(inject(file, [
    {
      '@type': 'WebPage',
      '@id': labUrl(l),
      url: labUrl(l),
      name: pageTitle(html),
      description: metaDescription(html),
      mainEntity: { '@id': lab['@id'] },
      author: { '@id': PERSON_ID },
      isPartOf: { '@id': `${SITE}${BASE}` },
    },
    lab,
    person,
    program,
    breadcrumbs([['Home', SITE], ['MasterClass Executive Portfolio', `${SITE}/masterclass`], ['MCX AI Labs', `${SITE}${BASE}`], [txt(l.title), labUrl(l)]]),
  ]));
}

// Labs hub and /masterclass portfolio: collection pages that list the labs.
const itemList = {
  '@type': 'ItemList',
  name: 'MasterClass Executive AI Labs by Hamilton Pinto Jr.',
  itemListElement: published.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: labUrl(l), name: `Lab ${l.number}: ${txt(l.title)}` })),
};

const hub = join(root, 'public', BASE.slice(1), 'index.html');
if (existsSync(hub)) {
  const html = readFileSync(hub, 'utf8');
  written.push(inject(hub, [
    { '@type': 'CollectionPage', '@id': `${SITE}${BASE}`, url: `${SITE}${BASE}`, name: pageTitle(html), description: metaDescription(html), author: { '@id': PERSON_ID }, about: { '@id': PROGRAM_ID }, mainEntity: itemList },
    person,
    program,
    breadcrumbs([['Home', SITE], ['MasterClass Executive Portfolio', `${SITE}/masterclass`], ['MCX AI Labs', `${SITE}${BASE}`]]),
  ]));
}

const mc = join(root, 'public', 'masterclass', 'index.html');
if (existsSync(mc)) {
  const html = readFileSync(mc, 'utf8');
  const articles = [
    ['the-18-percent-problem-running-ai-like-a-company-not-a-chatbot', 'The 18% problem: running AI like a company, not a chatbot', '2026-11-20'],
    ['the-rubiks-board-nine-seats-one-face', "The Rubik's Board: How I Make Decisions With Nine Seats", '2026-11-26'],
    ['the-continuance-what-the-labs-taught-me', 'The Continuance: What the Labs Taught Me About Running AI Like a Company', '2026-12-19'],
  ];
  written.push(inject(mc, [
    {
      '@type': 'ProfilePage',
      '@id': `${SITE}/masterclass`,
      url: `${SITE}/masterclass`,
      name: pageTitle(html),
      description: metaDescription(html),
      mainEntity: { '@id': PERSON_ID },
      about: { '@id': PROGRAM_ID },
      hasPart: [
        { '@id': `${SITE}${BASE}` },
        ...articles.map(([slug, headline, date]) => ({ '@type': 'Article', '@id': `${SITE}/masterclass/${slug}`, url: `${SITE}/masterclass/${slug}`, headline, datePublished: date, author: { '@id': PERSON_ID } })),
      ],
    },
    { ...itemList, '@id': `${SITE}/masterclass#labs` },
    { ...person, alumniOf: { '@id': PROGRAM_ID } },
    program,
    breadcrumbs([['Home', SITE], ['MasterClass Executive Portfolio', `${SITE}/masterclass`]]),
  ]));
}

console.log(`AEO schema written to ${written.length} pages:\n  ${written.join('\n  ')}`);
