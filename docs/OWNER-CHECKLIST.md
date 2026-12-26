# Needed from the owner

Only what the owner alone can give. Nothing on the live site is invented: dummy data exists only as clearly labelled samples or unpublished drafts (search the repo for `dummy: true` and `DUMMY`). Last updated 25 December 2026.

## Still needed

- [ ] **Real listings**, when a lot is confirmed: registry, registry ID and https link, vintage and volume, date checked, who confirmed availability, price, price type and price date (optional: CORSIA label, LoA, adjustment cover, minimum lot, delivery method, documents). Then in `src/data/projects.json` set `"listing": "verified"`, fill the fields and remove `"dummy": true`. The build refuses a verified lot with gaps (`src/lib/listing-check.mjs`). Developer names only with written permission (`"developerPermission": true`). Real project photos, if any (`photoIsProject: true`).
- [ ] **Carbon team profiles** (real people only): name, qualification, role, LinkedIn link, square photo, in `src/data/authors.js`. Replace a placeholder, set `status: "published"` and remove `dummy: true`. Until then the About page shows three role cards with "Profile coming soon" (`src/data/desk-roles.js`); set a role's `filledBy` to the author id and its card is replaced by the person.
- [ ] **Search Console 404 list.** The site's own internal links and sitemap have 0 broken URLs (checked 25 Dec 2026, with Sanity content). `/cdn-cgi/l/email-protection` is Cloudflare's and is ignored.

## Needed from Shwetam (copilot prompt, 26 Dec 2026)

- [ ] **A real author** for articles: name, qualification, square photo, LinkedIn (`src/data/authors.js`). New posts show "By the CORSIA Carbon Credit desk" until then.
- [ ] **About page role cards:** names and roles for the three "Profile coming soon" boxes, or say "hide them".
- [ ] **Registration number** (GST, Udyam or other), only if you want it shown in Company details and on /verify-us/. None is shown now.
- [ ] **Yes / no to the weekly market update** (`docs/WEEKLY-UPDATE.md`). It is ready and not switched on.
- [ ] **Analytics tool for events.** Only Cloudflare Web Analytics is installed, and it cannot record custom events. The site already sends quote_sent, units_offered, questionnaire_finished, download, whatsapp_click, call_click and email_click to Zaraz, Google Analytics or Umami when one is present. Free options: Cloudflare Zaraz (free tier, set up in the Cloudflare dashboard), Google Analytics 4, or Umami Cloud (free hobby plan). Pick one.
- [ ] **Newsletter sign-up:** say if you want one, and which free tool (e.g. Buttondown free plan, MailerLite free plan).
- [ ] **ICAO pages could not be opened by our tools** (icao.int blocks automated access). Please check by hand:
  - whether ICAO's *CORSIA Eligible Emissions Units* has a 15th edition (November 2026). /corsia-eligible-programmes/ cites the 14th edition (April 2026);
  - the programmes TAB assessed in 2026 for 2027–2029. Search results named BioCarbon Standard, Cercarbono, Climate Action Reserve, COLCX, Puro, PV Climate and Rainbow; not published until confirmed;
  - ~~whether ICAO lifted the first-phase exclusion of VMR0006 / AMS-II.G~~ **Done 26 Dec 2026:** Verra notice of 20 Nov 2025 says both are now eligible for the first and second phase; for 2027–2029, cookstove units using CDM TOOL 30 for fNRB are not. 12 posts corrected with that source. Confirm against the ICAO document when you can open it;
  - exact letter dates on the UNFCCC CARP list for the LoA tracker (most rows show no date).
- [x] **Project pages** checked on the official Verra registry data (26 Dec 2026). Published: VCS 3699, 4531, 2984 (registry lists the LoA, Verra LoA assessment and CORSIA accounting representation deeds). Kept as draft: 2749, 2794, 3654 (no CORSIA deed on the registry yet). Per-vintage labels are not shown on the project record, so the pages tell buyers to check each unit.
- [ ] **/verify-us/:** check the lines on what the MCA, GST and Udyam searches show against the live portals.
- [ ] **Articles 4–20** of the list: two or three a week, as the prompt says. Three are published now.

## Owner decisions on record (24–25 Dec 2026)

- All 24 listings stay "sample" (`"dummy": true`), noindex and out of the sitemap; marketplace banner "We source CORSIA Phase 1 units on request".
- Turnstile is off; honeypot, 3-second time trap, server-side validation and rate limits are on. Turnstile loads only if `PUBLIC_TURNSTILE_SITE_KEY` is set.
- Alerts go to dstechnoverse@gmail.com. Live since 25 Dec 2026: Apps Script web app bound to the "CORSIA Enquiries" Sheet, endpoint in the Pages secret `PUBLIC_ENQUIRY_ENDPOINT`; owner confirmed both test alert emails arrived (test rows deleted). Enquiries are kept 12 months, then deleted automatically (KV expiry; monthly Sheet cleanup).
- Bot Fight Mode stays on; best practices 82 is accepted. The site's own code logs no console errors or warnings.
- ICAO 2027–2029: eight programmes as of November 2026 (owner-verified), on 14 posts plus one sentence on each of the two backlink pages. First Phase: ten programmes (ICAO newsletter Aug–Sep 2026, ICAO webinar 21 Oct 2026); PACM conditional, registry not yet operating.
- Buy requirements: none published; the page stays noindex with its empty state.
- "Our role" terms: `docs/drafts/our-role-terms-draft.md`, draft for legal review, not on the site. Case study: template only (`docs/templates/case-study-template.md`).
- Blog merges (`docs/SEO-OVERLAP.md`): no merge, redirect or canonical change until after 6 Jan 2027; the six pairs are interlinked.
- Shwetam Modi's title: no change.

## Left open, not blocking

- The intake portal at carboncredit.dstechnoverse.com shows "Verdex" and "VPA India · SOW 52 · Intake workbook v1.1". Its code is not on this computer (searched this workspace and the sibling folders), so it was not changed.
- Backlink page `/blog/corsia-approved-carbon-credits-eligible-programmes-rules/`: the FAQ answer and the two list headings now say eight programmes for 2027–2029 (owner approved, 25 Dec 2026).
- Conflicting source figures: IATA about 200 million units (Aviation Week) vs 192 million (Renewable Matter); 43 million tagged vs 62,703,054 issued (an ICAO page dated 30.11.2026, quoted second-hand). Artisanal biochar guidelines: the site quotes v1.0; projects now use v2.1.
- Experience claims on the About page that only the owner can confirm: "1,200+ clients across the wider firm", "founded in 2015", the decade of growth into environmental data work, Verra and Gold Standard registration support. `carbonMarketsYears` stays hidden until confirmed.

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
- [ ] Performance has not reached the 90 target on mobile. The biggest fix found (removing `body:has()` selectors) is live. 25 Dec 2026: fonts trimmed to the weights used (about 95 KB less on first load), a 720 px header image size, and `content-visibility` below the fold on the home page. Local Lighthouse on this computer is unreliable (benchmark index 441, scores swing 35–85 on the same page); check pagespeed.web.dev for the real figure. What remains is mostly style and layout work on the large home page and image download time on slow mobile connections.

## Email links

Cloudflare email protection is on. Checked live: mailto links are rewritten and decoded by Cloudflare's script, the contact form's `data-email` is untouched, the JSON-LD email is intact, and `tel:` links work. Without JavaScript, visitors see "[email protected]" instead of the address. That is how the feature works.
