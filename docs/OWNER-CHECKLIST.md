# Needed from the owner

Everything the site is waiting for. Nothing below has been invented or filled in with a guess.
Each item says what to send and where it goes. Last updated 24 December 2026 (after the owner's answers).

## Listings

Owner decision, 24 Dec 2026: no listing is verified yet. All 24 stay "sample", no developer names are shown, sample pages stay noindex and out of the sitemap, and the marketplace banner says "We source CORSIA Phase 1 units on request" with a link to the quote form.

- [ ] When a lot is real, send for it: registry, registry ID and https link, vintage and volume, date checked, who confirmed availability, price, price type (firm / indicative / on request) and price date. Then in `src/data/projects.json` set `"listing": "verified"` and fill those fields. The build refuses a verified listing with any of them missing or invalid (`src/lib/listing-check.mjs`).
- [ ] Optional for a real lot: CORSIA label, Letter of Authorization (status, country, date), adjustment cover, minimum lot, delivery method, document status. Empty fields show "Not confirmed".
- [ ] Developer name: shown only if you have written permission. Then set `"developerPermission": true` on that listing.
- [ ] Photos of the actual projects, if you have them. All listing photos are stock images labelled "Illustrative photo, not of this project". Set `photoIsProject: true` only for a real photo.

## Forms and alerts (docs/ENQUIRY-FORMS.md)

Alert address confirmed: dstechnoverse@gmail.com. Until the step below is done, every form still works: the visitor gets a reference number and WhatsApp + email buttons with all details filled in.

- [ ] Deploy the Google Apps Script (5 steps in Hinglish in `docs/ENQUIRY-FORMS.md`) and save its URL as the Pages secret `PUBLIC_ENQUIRY_ENDPOINT`. The `TOKEN` script property is the same value as the `ALERT_WEBHOOK_TOKEN` secret that is already set.
- [x] Turnstile: not used for now (owner decision). Honeypot, 3-second time trap, server-side validation and rate limits are on. The Turnstile code loads only if `PUBLIC_TURNSTILE_SITE_KEY` is set.
- [ ] How long to keep enquiries. The privacy note currently says "while we need them … and we delete them sooner if you ask".

## Buy requirements and prices

- [ ] Real buy requirements you approve for /buy-requirements/, each with an expiry date. The page is noindex while it is empty (`src/data/buy-requirements.json`).
- [ ] New price rows for /corsia-price/ as you see published, linkable assessments (`src/data/corsia-prices.json`). Not used because they could not be verified: the S&P Global Platts US$9.45 low on 1 July 2026 (the source page returns 403).

## Facts that could not be checked

- [x] ICAO 2027–2029 programmes, verified by the owner on 24 Dec 2026: eight (ACR, ART TREES, Gold Standard, Verra VCS including JNR, approved Nov 2025; ISFL, FCPF, Isometric, Premium T-VER, added Nov 2026). PACM conditionally approved for 2024–2026 and 2027–2029, registry not yet operating. Updated on 14 posts with "as of November 2026" and ICAO links.
  - [ ] The two Sanity-only backlink pages were not touched and still say **four** programmes for 2027–2029: `/blog/corsia-approved-carbon-credits-eligible-programmes-rules/` ("ten programmes are approved for the first phase … and four of them are also approved for 2027–2029"; "Four are approved for 2027–2029: ACR, ART, Gold Standard and Verra VCS") and `/blog/corsia-carbon-credits-demand/` ("ICAO has approved four programmes for 2027–2029 units"). Decide whether to update them in Sanity.
  - [ ] First phase (2024–2026) was only checked, not changed. No wrong statement found: the site says ten programmes (April 2026 edition) with PACM conditional. One sentence in `/blog/corsia-eligible-carbon-credits/` says the November 2026 edition "still lists ten First Phase programmes"; that came from secondary sources. Worth a glance in the November 2026 PDF.
  - Not resolved by any source: Global Carbon Council and Climate Action Reserve for 2027–2029 (probably pending); Puro and Global C-Sink outcomes.
- [ ] Conflicting figures in the sources: IATA about 200 million units (Aviation Week) vs 192 million (Renewable Matter); 43 million tagged vs 62,703,054 issued (an ICAO page dated 30.11.2026, quoted second-hand).
- [ ] Older conflict on the site: the IATA estimate date (September vs 13 October 2026).
- [ ] Artisanal biochar: the site quotes the Global Artisan C-Sink v1.0 guidelines. Projects now use v2.1. Send the current guidelines if you want version-specific detail.

## People and claims (About page)

- [ ] Profiles for the carbon team: name, qualification, role, LinkedIn link and a square photo (`src/data/authors.js`). Until then no carbon-team card is published (the template stays in code as "draft"), and the About page says "Our carbon desk works with environmental science and carbon market specialists on each lot." No page uses the word "PhD".
  - Checked dstechnoverse.com/team on 24 Dec 2026. It lists Shwetam Modi, Satyam Modi (Senior Software Developer), Mohit Patidar (Developer), Abhishek Patidar (SEO Manager) and Manish Rathor (SEO Executive). None of them is described as working on carbon, environment or CORSIA, and none has a PhD or a Germany link. So the carbon team's details have to come from you.
- [ ] Confirm or correct each experience claim:
  - "10+ years in carbon markets". dstechnoverse.com says "10+ Years of Excellence, Since 2015" about the firm, not about carbon markets. Now hidden, because the firm was founded in 2015 as a software and digital agency. Set `carbonMarketsYears` in `src/data/site.js` once confirmed.
  - "1,200+ clients across the wider firm". dstechnoverse.com also says "1200+ Companies Trusting DSTechnoverse".
  - "DSTechnoverse founded in 2015".
  - "Over the last decade DSTechnoverse has grown from a software and digital agency into an environmental data and analytics consultancy".
  - Support for Verra and Gold Standard registration (About page service cards).
- [ ] Blog authors and reviewers, so posts can show a named author and reviewer (`src/data/authors.js`).

## Legal

- [ ] Have a lawyer review `docs/drafts/our-role-terms-draft.md` ("our role in a deal") and confirm the points marked [CONFIRM]. It is not published.
- [ ] A real case study, with written permission from every party named (template: `docs/templates/case-study-template.md`). Not published.

## Other

- [ ] The intake portal at carboncredit.dstechnoverse.com shows the name "Verdex" and, on its sell page, "VPA India · SOW 52 · Intake workbook v1.1". It is not in this project, so it has not been changed. Who owns it, and should the text change?
- [ ] The Search Console "Not found (404)" list from 24 December 2026. A check of all internal links and the sitemap found no broken URLs. The only links that do not resolve locally are the two Sanity-only pages that work live.
- [ ] The photographer's name for the CCP post cover.
- [ ] Blog merges suggested in `docs/SEO-OVERLAP.md` (six pairs). Nothing has been merged, redirected or re-canonicalised.

## Speed (Phase 7)

Lighthouse mobile, live site, 24 December 2026 (performance / accessibility / best practices / SEO):

| Page | Before | After |
|---|---|---|
| Home | 61 / 100 / 82 / 100 | 64 / 100 / 82 / 100 |
| Marketplace | 57 / 100 / 82 / 100 | 81 / 100 / 82 / 100 |
| Listing | 72 / 100 / 82 / 69 | 70 / 100 / 82 / 69 |
| Article | 73 / 100 / 82 / 100 | 60–62 / 100 / 82 / 100 (cover image took 5.9 s on a cold Cloudflare cache right after deploy; same file size as before) |
| Contact | 86 / 100 / 82 / 100 | 76 / 100 / 82 / 100 |

- Accessibility is 100 everywhere. SEO is 100 except sample listings, which are noindex on purpose.
- [x] **Best practices 82 is accepted** (owner decision, 24 Dec 2026): Bot Fight Mode stays on for security. Cloudflare's injected `/cdn-cgi/challenge-platform/` script causes the 82. The site's own code logs no console errors or warnings (checked on 13 pages).
- [ ] Cloudflare Web Analytics also injects a beacon script. Keep it if you use the analytics.
- [ ] Performance has not reached the 90 target on mobile. The biggest fix found (removing `body:has()` selectors) is live. What remains is mostly style and layout work on the large home page and image download time on slow mobile connections.

## Email links

Cloudflare email protection is on. Checked live: mailto links are rewritten and decoded by Cloudflare's script, the contact form's `data-email` is untouched, the JSON-LD email is intact, and `tel:` links work. Without JavaScript, visitors see "[email protected]" instead of the address. That is how the feature works.
