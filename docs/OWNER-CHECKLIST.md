# Needed from the owner

Everything the site is waiting for. Nothing below has been invented or filled in with a guess.
Each item says what to send and where it goes. Last updated 24 December 2026.

## Listings

- [ ] Which of the 24 sample listings are real. For each real one, send: registry, registry ID and link, vintage and volume per vintage, date checked, and who confirmed availability. Without these the listing stays "sample" (`src/data/projects.json`).
- [ ] For real listings, also send: CORSIA label, Letter of Authorization (status, country, date), adjustment cover, minimum lot, price type and date, delivery method, and the status of each document.
- [ ] Are the developer names on the listings real, and do you have permission to show them?
- [ ] Photos of the actual projects, if you have them. All listing photos are stock images and are now labelled "Illustrative photo, not of this project". Set `photoIsProject: true` only for a real photo.

## Forms and alerts (docs/ENQUIRY-FORMS.md)

- [ ] Set up the Google Apps Script email alert and save its URL as the `ALERT_WEBHOOK_URL` secret. Until then enquiries are saved but no email is sent.
- [ ] Create the Turnstile widget in the Cloudflare dashboard and send the site key and secret key.
- [ ] Confirm that alerts should go to dstechnoverse@gmail.com.
- [ ] How long to keep enquiries. The privacy note currently says "while we need them … and we delete them sooner if you ask".

## Buy requirements and prices

- [ ] Real buy requirements you approve for /buy-requirements/, each with an expiry date. The page is noindex while it is empty (`src/data/buy-requirements.json`).
- [ ] New price rows for /corsia-price/ as you see published, linkable assessments (`src/data/corsia-prices.json`). Not used because they could not be verified: the S&P Global Platts US$9.45 low on 1 July 2026 (the source page returns 403).

## Facts that could not be checked

- [x] ICAO programme list, checked 24 Dec 2026 through secondary sources (ICAO's own PDFs return 403): Climate Decode (15 Nov 2026), decarbonisation.expert (28 Nov 2026), The Planet Brief (18 Dec 2026) and ICE's eligible-registries list (25 Nov 2026) agree.
  - First phase: 10 programmes. The site was already correct.
  - 2027–2029: now **8** programmes (ACR, ART, Gold Standard and VCS, plus ISFL, FCPF, Isometric and Premium T-VER from November 2026). Five posts that still said "four" were updated.
  - [ ] Still worth a 2-minute check in a browser: ICAO's November 2026 PDF, to confirm the eight names and the biochar scope wording.
  - Not resolved by any source: Global Carbon Council and Climate Action Reserve for 2027–2029 (probably pending); Puro and Global C-Sink outcomes.
- [ ] Conflicting figures in the sources: IATA about 200 million units (Aviation Week) vs 192 million (Renewable Matter); 43 million tagged vs 62,703,054 issued (an ICAO page dated 30.11.2026, quoted second-hand).
- [ ] Older conflicts on the site: the IATA estimate date (September vs 13 October 2026), and "4 programmes 2027–29".
- [ ] Artisanal biochar: the site quotes the Global Artisan C-Sink v1.0 guidelines. Projects now use v2.1. Send the current guidelines if you want version-specific detail.

## People and claims (About page)

- [ ] Profiles for the carbon team: name, qualification, role, LinkedIn link and a square photo (`src/data/authors.js`). Until then the About page no longer says "PhD holders who studied in Germany" or "led by environmental scientists".
  - Checked dstechnoverse.com/team on 24 Dec 2026. It lists Shwetam Modi, Satyam Modi (Senior Software Developer), Mohit Patidar (Developer), Abhishek Patidar (SEO Manager) and Manish Rathor (SEO Executive). None of them is described as working on carbon, environment or CORSIA, and none has a PhD or a Germany link. So the carbon team's details have to come from you.
- [ ] Shwetam Modi's title. dstechnoverse.com/team uses **both**: "Senior Project Manager" on the team card and "Founder & Lead Developer" in the Founder Spotlight on the same page. Pick one for both sites.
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
- [ ] **Best practices is stuck at 82** (the wrangler login cannot even read this setting) because Cloudflare injects `/cdn-cgi/challenge-platform/scripts/jsd/main.js` (Bot Fight Mode / JavaScript detections), which uses deprecated browser APIs. It also adds main-thread work. This is a Cloudflare dashboard setting (Security → Bots). It was not changed, because the brief says not to touch deployment settings. If you turn it off, best practices should reach 100.
- [ ] Cloudflare Web Analytics also injects a beacon script. Keep it if you use the analytics.
- [ ] Performance has not reached the 90 target on mobile. The biggest fix found (removing `body:has()` selectors) is live. What remains is mostly style and layout work on the large home page and image download time on slow mobile connections.

## Email links

Cloudflare email protection is on. Checked live: mailto links are rewritten and decoded by Cloudflare's script, the contact form's `data-email` is untouched, the JSON-LD email is intact, and `tel:` links work. Without JavaScript, visitors see "[email protected]" instead of the address. That is how the feature works.
