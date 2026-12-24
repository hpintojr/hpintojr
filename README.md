# Hamilton Pinto Jr. website

Next.js and Tailwind consultant site with signature branding and the existing licensed CodedVisuals components.

## Development and checks

Run `npm ci`, then `npm run dev`. Before release, run `npm test`, `npm run lint`, and `npm run build`.

## Search and AI discovery

The canonical production domain is `https://hamiltonpinto.com`.

- `src/app/sitemap.xml` is served by Next.js at `https://hamiltonpinto.com/sitemap.xml` and lists all public pages. Update it whenever a public page is added, removed, or renamed. Only add `lastmod` when the actual significant content-change date is known; do not use deployment or request timestamps.
- `src/app/robots.ts` serves `/robots.txt`, allows all search and AI crawlers through the wildcard rule, and advertises the sitemap.
- The root metadata explicitly allows indexing and following links. Each page has a canonical URL.
- `public/llms.txt` serves an optional plain-text page directory for AI tools. Support varies; it is not a universal AI registration mechanism or a replacement for the sitemap.

After deployment, confirm the sitemap and robots URLs return HTTP 200, then:

1. Add and verify `hamiltonpinto.com` in [Google Search Console](https://search.google.com/search-console). In **Sitemaps**, submit `https://hamiltonpinto.com/sitemap.xml`. Use **URL inspection** to request indexing of the homepage and important pages.
2. Add and verify the site in [Bing Webmaster Tools](https://www.bing.com/webmasters/), or import the verified site from Google Search Console. In **Sitemaps**, submit the same sitemap URL.
3. Monitor the indexing reports for crawl errors. If a CDN or firewall is introduced, ensure it permits legitimate crawlers without authentication or browser challenges.

Account verification and submission are owner actions and are not performed by this repository. Crawl permission and sitemap submission do not guarantee indexing or inclusion in an AI answer.

References: [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Bing sitemap guidance](https://www.bing.com/webmasters/help/sitemaps-3b5cf6ed), and [Next.js sitemap conventions](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap).

## CRM intake (Hamilton Pinto sub-account)

hamiltonpinto.com uses the Hamilton Pinto Jr. sub-account on crm.sulus.ai; getmercurycrm.com uses the separate Mercury CRM sub-account. The only thing on this site that still points at Mercury is the Strategy Session registration form (`sulusFormId` in `scripts/strategy/sessions.json`), which stays on Mercury through the Dec 21, 2026 session and moves to the Hamilton Pinto sub-account after it.

The Contact, Consulting, and UGC forms share the server action in `src/app/actions/lead.ts`. Configure `CRM_WEBHOOK_URL` and `CRM_WEBHOOK_SECRET` as private Vercel environment variables for production and preview. For local use, put them in the gitignored `.env.local`; never commit their values.

Use the Hamilton Pinto sub-account on crm.sulus.ai (moved from the Mercury Call Desk location on 2026-12-13) and its published **Website Contact Form -> New Lead** workflow. It creates or updates the contact by email/phone, creates a New Lead opportunity, and saves the inquiry as a contact note. The server signs the exact JSON body using HMAC-SHA256 in `X-Webhook-Signature`.

The payload includes first/last name, email, optional phone/company, inquiry topic, full message, source page, timestamp, `tags`, and the workflow-compatible `tagsCsv`. Sources distinguish `hamiltonpinto.com/contact`, `/consulting`, and `/ugc`. No SMS consent or AI callback is implied by a form submission.

Missing CRM configuration, webhook rejection, or a timeout shows an error instead of reporting successful delivery. `LEADS_WEBHOOK_URL` remains a compatibility option for a legacy unsigned intake. A CRM acknowledgement confirms intake acceptance; use the CRM execution log to verify contact, opportunity, and note creation.

## Native booking (/book), staged

`/book` is the native 1:1 Strategy Session booking page for the Hamilton Pinto Jr. CRM sub-account, ported from the getmercurycrm.com booking widget and rebranded. It is off until the sub-account's API key is in Vercel: without `CRM_BOOKING_API_KEY` the page shows the sub-account's hosted calendar (`crm.sulus.ai/b/strategy-session1`) in an iframe, so nothing changes for visitors. `/card/book` (the QR code) is not switched yet.

Vercel environment variables (project `hamiltonpinto`, production + preview, type Sensitive):

- `CRM_BOOKING_API_KEY`: location API key from the **Hamilton Pinto** sub-account (never the Mercury CRM key) with contacts, calendars and conversations scopes. Setting it turns the native widget on.
- `BOOKING_LINK_SECRET`: optional random string that signs the reschedule/cancel links. Falls back to the API key.
- `HP_BOOKING_CALENDAR_ID`, `HP_BOOKING_APPOINTMENT_TYPE_ID`: optional overrides for the IDs in `src/lib/booking/config.ts`.

Routes: `/api/booking/slots`, `/api/booking/book`, `/api/booking/manage` (reschedule/cancel), `/api/booking/ics`, `/api/booking/reminders` (sends due reminder emails; needs a scheduler calling it every 10 minutes, not set up yet), and `/book/manage` for guests. Emails go out through the sub-account's conversation email, so their sender is whatever the sub-account's sending domain is.

Before switching `/card/book` to `/book`: turn off the calendar's built-in guest emails in the sub-account (or guests get two), book and cancel one test appointment, and check the confirmation email's sender, Meet link and reschedule/cancel links.

## Business card QR pages (/card)

Static HTML in `public/card`, served through rewrites in `next.config.ts` (no site header or nav, `noindex`).

- `/card`: swipeable carousel of three QR codes (`public/card/qr-join|book|saved.png/.svg`). `/card#book` and `/card#contact` open on the second and third code.
- The three codes are tracked: they encode the Hamilton Pinto sub-account's QR codes (**Hamilton Card - Join / Book / Saved**, under QR Codes in the CRM), which count each scan and redirect to `/card/join`, `/book` and `/card/saved`. To change where a code leads, edit it in the CRM; the image stays the same. Codes made before 2026-12-24 (plain links, and the ones in Mercury CRM) keep working because the pages keep their addresses.
- `/card/join`: "Share your info" form (name, phone and email; address optional). It posts to `/api/card/join`, which saves the contact, opens a New Lead deal and emails Hamilton. Until 2026-12-24 it redirected to the CRM form `z17f2cp0q9pcb0ny1hhp8trgkd8m1kje`, whose submissions stopped starting workflows.
- `/card/book`: redirects to the native booking page, `/book`.
- `/card/saved`: phone, email, socials, False Idols (code BPCREW) and `public/hamilton.vcf` (with photo).

## Pipeline automations (src/lib/pipeline)

The CRM's form and appointment triggers stopped starting workflows in December 2026, so the site does this work itself through the sub-account API. It sets no deal value and never emails or texts the lead.

- Card sign-up: deal in New Lead when the person has no open deal, email to Hamilton.
- Booking on `/book`: a New Lead or Qualified deal moves to Discovery Call Booked, or one is created there. The calendar's own host copy is the alert, so the site only emails Hamilton if the deal could not be updated.
- Session marked Completed or No-show in the CRM: picked up within 10 minutes by `/api/booking/reminders`. Completed moves the deal to Discovery Call Completed; No-show adds the `discovery-no-show` tag. Email to Hamilton either way. Only sessions from 2026-12-24 on.
- Website note (`submitLead`): email to Hamilton with the message. When the CRM turns the webhook away, as it has since late December 2026, the site saves the contact, note and New Lead deal itself (`save-note-lead.ts`). The workflow's thank-you email is not sent in that case.

Alerts go to `HOST_ALERT_EMAIL`, then `STRATEGY_CALL_ALERT_EMAIL`, then hpintojr@gmail.com.

## Event page (/ama)

Static HTML in `public/ama`, served through a rewrite in `next.config.ts` (own dark design, `noindex`, not in the sitemap).

- `/ama`: registration page for the Nov 9, 2026 member-hosted live AMA room (3:00 to 4:00 PM PT), with the MasterClass Executive and Chicago Booth context logos, the cohort question carousel and links to the official AMA space and Slido.
- The form is the Mercury CRM (pre-split, legacy) **AMA Live Room - Nov 9 Registration** form (`z1767vsapssd27bdzkd5xhya8s8m1rbc`) embedded from `crm.sulus.ai`; its dark styling lives in the form's theme CSS in the CRM.
- The **AMA Nov 9: Registration to Meet Link (90 seats)** workflow counts seats in the custom value `ama_seat_count`, tags `ama-nov9-registered` and emails the Meet link stored in `ama_meet_link`. Past 90 seats it tags `ama-nov9-waitlist` and sends the waitlist email.

## MCX AI Labs portfolio (/MCX-AI-Labs)

Static HTML in `public/MCX-AI-Labs`, generated from `scripts/mcx-ai-labs/labs.json` by `npm run labs` and served through rewrites in `next.config.ts`. It uses the /ama dark theme and is indexed (listed in the sitemap and `llms.txt`).

- `/MCX-AI-Labs`: hub listing all 12 labs with status and progress.
- `/MCX-AI-Labs/<slug>`: one page per completed lab: summary, recording, approach, deliverable, and proof-of-work files.
- Lab pages load videos, slides, decks and Markdown files from `assetBase` in `labs.json`. That is either the lab's own Vercel deployment (Lab 02: button-bear-ai-lab.vercel.app) or `public/MCX-AI-Labs/files/<slug>` in this repo (Lab 01). `npm run labs` never deletes `files/` or `brand/`.
- `.md` files under `/MCX-AI-Labs/files` are served as plain text so they open in the browser.

To publish a new lab: build it in its own repo with the same `public/media`, `public/files` and `public/docs` layout, deploy it on Vercel, add its entry (status `completed`, `assetBase`, video, approach, proof groups) to `labs.json`, run `npm run labs`, then add its URL to the sitemap. To update an upcoming lab's date, edit its `when` field and rebuild. Do not edit the generated HTML by hand.
