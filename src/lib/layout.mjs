import { site, nav } from "../data/site.js";
import { seo } from "../data/seo.js";

export const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const fmt = (n, d = 0) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

export const arrow = `<span class="arrow" aria-hidden="true">→</span>`;

export const mark = (cls = "brand__mark") => `<svg class="${cls}" viewBox="0 0 34 34" aria-hidden="true">
  <circle cx="17" cy="17" r="15.6" fill="none" stroke="currentColor" stroke-width="1.4"/>
  <path d="M22.6 11.2a8.2 8.2 0 1 0 0 11.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M13.5 17H28" stroke="currentColor" stroke-width="1.4"/>
  <circle cx="28.4" cy="17" r="2" fill="currentColor"/>
</svg>`;

const brand = () => `<a class="brand" href="/" aria-label="${esc(site.name)} — home">
  ${mark()}
  <span class="brand__text"><span class="brand__top">CORSIA</span><span class="brand__main">Carbon Credit</span></span>
</a>`;

const searchIcon = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6"/><path d="m13 13 5 5"/></svg>`;
export { searchIcon };


export const waIcon = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.02 3C8.84 3 3 8.83 3 16c0 2.3.6 4.54 1.75 6.52L3 29l6.65-1.72A12.98 12.98 0 0 0 16.02 29C23.2 29 29 23.17 29 16S23.2 3 16.02 3Zm0 23.76c-1.95 0-3.86-.52-5.53-1.51l-.4-.24-3.95 1.02 1.05-3.84-.26-.4A10.7 10.7 0 0 1 5.28 16c0-5.93 4.82-10.75 10.74-10.75 5.93 0 10.74 4.82 10.74 10.75 0 5.92-4.81 10.76-10.74 10.76Zm5.9-8.05c-.32-.16-1.91-.94-2.2-1.05-.3-.11-.51-.16-.73.16-.21.32-.83 1.05-1.02 1.26-.19.22-.37.24-.7.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.9-1.8-2.23-.18-.32-.02-.5.15-.66.14-.14.32-.37.48-.56.16-.19.21-.32.32-.54.11-.21.05-.4-.03-.56-.08-.16-.72-1.74-.99-2.38-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.29.32-1.12 1.1-1.12 2.68s1.15 3.11 1.31 3.32c.16.22 2.26 3.45 5.48 4.84.77.33 1.37.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.91-.78 2.18-1.53.27-.75.27-1.4.19-1.53-.08-.13-.29-.21-.62-.37Z"/></svg>`;

export const waLink = (text) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;

function header(path) {
  const cur = (href) => (path.startsWith(href) ? ' aria-current="page"' : "");
  return `<a class="skip" href="#main">Skip to content</a>
<div class="strip"><div class="wrap">
  <div class="strip__l"><a class="strip__parent" href="${site.parent.url}" target="_blank" rel="noopener" >A <img src="/brand/dstechnoverse-mark-white.webp" alt="" width="11" height="18"><b>DSTechnoverse</b> company</a><span class="hide-sm">Indore, India · since ${site.parent.founded}</span></div>
  <div class="strip__r"><a href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener">WhatsApp</a><a href="${site.phoneHref}">${site.phone}</a><a href="mailto:${site.email}">${site.email}</a></div>
</div></div>
<header class="header"><div class="wrap">
  ${brand()}
  <nav class="nav" aria-label="Main">${nav.map((n) => `<a href="${n.href}"${cur(n.href)}>${n.label}</a>`).join("")}</nav>
  <div class="header__cta"><a class="header__link" href="/contact/"${cur("/contact/")}>Contact</a><a class="btn btn--sm" href="/quote/">Get a CORSIA quote</a></div>
  <button class="menu-btn" aria-expanded="false" aria-controls="mnav">Menu</button>
</div>
<nav class="mobile-nav" id="mnav" data-open="false" aria-label="Mobile">
  ${nav.map((n) => `<a href="${n.href}">${n.label}</a>`).join("")}
  <a href="/contact/">Contact</a>
  <a href="/quote/">Get a CORSIA quote</a>
  <a href="/contact/">Contact</a>
  <div class="mobile-nav__cta"><a class="btn" href="/marketplace/">Browse credits</a><a class="btn btn--ghost" href="${site.phoneHref}">Call</a></div>
</nav>
</header>`;
}

export function ctaBand({ title = `Tell us where you stand.<br><em class="it">We’ll tell you what’s achievable.</em>`, text, photo = true } = {}) {
  return `<section class="cta-band">${photo ? `<div class="cta-band__bg"><img src="https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=70" srcset="https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=70 800w, https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=70 1400w, https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2000&q=70 2000w" sizes="100vw" alt="" width="1400" height="933" loading="lazy" decoding="async"></div>` : ""}<div class="wrap">
  <div>
    <p class="eyebrow" style="color:var(--on-forest-2)">Start a conversation</p>
    <h2 style="margin-top:18px">${title}</h2>
    <p>${text || "Whether you are an operator with an offsetting obligation, a company retiring credits, or a developer with units to place — the first call is an honest assessment, not a sales pitch."}</p>
  </div>
  <div class="cta-band__act">
    <div class="row">
      <a class="btn btn--light" href="/contact/">Send an enquiry ${arrow}</a>
      <a class="btn btn--line-light" href="${waLink("Hi, I'd like to discuss carbon credits.")}" target="_blank" rel="noopener"><span class="btn-wa-ico">${waIcon}</span>WhatsApp us</a>
    </div>
    <div class="cta-band__phone">or call <a href="${site.phoneHref}">${site.phone}</a> · ${site.hours}</div>
  </div>
</div></section>`;
}

function footer() {
  const a = site.address;
  return `<footer class="footer"><div class="wrap">
  <div class="footer__grid">
    <div>
      ${brand()}
      <p class="footer__about">A carbon credit marketplace and CORSIA advisory desk operated by <a href="${site.parent.url}" target="_blank" rel="noopener">DSTechnoverse</a>, an environmental data and analytics consultancy in Indore.</p>
      <p style="margin-top:18px">${a.line1}, ${a.line2}<br>${a.city}, ${a.region} ${a.postcode}</p>
      <a class="footer__parent" href="${site.parent.url}" target="_blank" rel="noopener">
        <span>A company of</span>
        <img src="/brand/dstechnoverse-white.webp" alt="DSTechnoverse" width="139" height="52" loading="lazy">
      </a>
    </div>
    <div><h2 class="footer__h">Market</h2><ul>
      <li><a href="/marketplace/">All listings</a></li>
      <li><a href="/marketplace/?category=Forestry">Forestry</a></li>
      <li><a href="/marketplace/?category=Renewable">Renewable</a></li>
      <li><a href="/marketplace/?category=Blue%20Carbon">Blue carbon</a></li>
      <li><a href="/sell-corsia-credits/">Sell CORSIA credits</a></li>
      <li><a href="/buy-requirements/">Buy requirements</a></li>
      <li><a href="/corsia-price/">Price tracker</a></li>
      <li><a href="/biochar-carbon-credits/">Biochar credits</a></li>
    </ul></div>
    <div><h2 class="footer__h">CORSIA</h2><ul>
      <li><a href="/corsia-phase-1-credits/">Phase 1 credits</a></li>
      <li><a href="/how-a-deal-works/">How a deal works</a></li>
      <li><a href="/due-diligence/">Due diligence</a></li>
      <li><a href="/services/">Advisory services</a></li>
      <li><a href="/calculator/">Offsetting estimator</a></li>
      <li><a href="/knowledge-base/corsia-explained-for-airlines/">CORSIA for airlines</a></li>
      <li><a href="/knowledge-base/corsia-eligible-units-checklist/">Eligible units checklist</a></li>
      <li><a href="/knowledge-base/is-your-airline-covered-by-corsia/">Is your airline covered?</a></li>
    </ul></div>
    <div><h2 class="footer__h">Learn</h2><ul>
      <li><a href="/knowledge-base/">Knowledge base</a></li>
      <li><a href="/blog/">Blog</a></li>
      <li><a href="/knowledge-base/carbon-credit-glossary/">Glossary</a></li>
      <li><a href="/knowledge-base/marketplace-faq/">FAQ</a></li>
    </ul></div>
    <div><h2 class="footer__h">Company</h2><ul>
      <li><a href="/about/">About</a></li>
      <li><a href="/contact/">Contact</a></li>
      <li><a href="${site.parent.url}" target="_blank" rel="noopener">DSTechnoverse</a></li>
      ${site.social.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.name}</a></li>`).join("")}
    </ul></div>
  </div>
  <div class="footer__bottom">
    <p class="footer__legal">© ${new Date().getFullYear()} DSTechnoverse. CORSIA is a scheme of the International Civil Aviation Organization (ICAO); this site is independent and not affiliated with or endorsed by ICAO. Listings are indicative and subject to confirmation of availability, eligibility and registry status before contract.</p>
    <p><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a></p>
  </div>
</div></footer>`;
}

// Trim to a word boundary so meta descriptions stay within what search results display.
const clip = (s, n) => {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.\u2014-]+$/, "") + "…";
};

// Organization and WebSite nodes, emitted on every page so search engines tie each page to the business.
const ORG_ID = `${site.url}/#organization`;
const postalAddress = (o) => ({
  "@type": "PostalAddress",
  streetAddress: o.street,
  addressLocality: o.city,
  ...(o.region ? { addressRegion: o.region } : {}),
  ...(o.postcode ? { postalCode: o.postcode } : {}),
  addressCountry: o.country,
});
const siteGraph = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "ProfessionalService"],
      "@id": ORG_ID,
      name: site.name,
      url: `${site.url}/`,
      logo: { "@type": "ImageObject", url: `${site.url}/brand/logo-512.png`, width: 512, height: 512 },
      image: `${site.url}/brand/logo-512.png`,
      description: site.description,
      foundingDate: String(site.parent.founded),
      email: site.email,
      telephone: site.offices[0].phoneSchema,
      address: postalAddress(site.offices[0]),
      // Head office and branches, each with its own address and phone.
      location: site.offices.map((o) => ({
        "@type": "Place", name: `${site.name} – ${o.label}`, address: postalAddress(o), telephone: o.phoneSchema,
        ...(o.hours ? { openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: o.hours.days, opens: o.hours.opens, closes: o.hours.closes } } : {}),
      })),
      contactPoint: site.offices.filter((o) => o.contactPoint).map((o) => ({
        "@type": "ContactPoint", contactType: "customer service", telephone: o.phoneSchema, ...(o.email ? { email: o.email } : {}), ...o.contactPoint,
      })),
      areaServed: ["IN", "Worldwide"],
      sameAs: site.social.map((s) => s.url),
      parentOrganization: { "@type": "Organization", name: site.parent.name, url: site.parent.url, logo: `${site.url}/brand/dstechnoverse.png` },
    },
    { "@type": "WebSite", "@id": `${site.url}/#website`, url: `${site.url}/`, name: site.name, inLanguage: "en-IN", publisher: { "@id": ORG_ID } },
  ],
});
export { ORG_ID };

const breadcrumbGraph = (crumbs) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", url: "/" }, ...crumbs].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: site.url + c.url })),
});

const ldScript = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

// Cloudflare Web Analytics (cookie-less), manual route. Loads only when the build has PUBLIC_CF_ANALYTICS_TOKEN.
// If Web Analytics is switched on in the Pages project (Metrics → Web Analytics), Cloudflare injects the
// beacon itself: leave this variable unset then, or visits are counted twice.
export const CF_ANALYTICS_TOKEN = (process.env.PUBLIC_CF_ANALYTICS_TOKEN || "").trim().replace(/[^A-Za-z0-9]/g, "");

export function page({ path, title, fullTitle: exactTitle, description, body, jsonld, ogImage, ogImageAlt, ogType = "website", noindex, preload = "", breadcrumbs, canonical }) {
  // Per-page overrides in src/data/seo.js win over the defaults passed in by the builder.
  const o = seo[path] || {};
  title = o.title ?? title;
  description = o.description ?? description;
  // Keep titles near the ~60 characters search results show; long titles drop the site name.
  const suffix = ` · ${site.name}`;
  const fullTitle = o.fullTitle ?? exactTitle ?? (!title ?`${site.name} — CORSIA-eligible & voluntary carbon credits` : title.length + suffix.length <= 64 ? title + suffix : title);
  // A page can point its canonical (and og:url) at another page that covers the same topic.
  const url = canonical || site.url + path;
  const desc = clip(description || site.description, 158);
  const og = ogImage && ogImage.startsWith("http") && !ogImage.endsWith(".svg")
    ? ogImage
    : "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&h=630&q=70";
  const ld = [siteGraph(), ...(breadcrumbs?.length ? [breadcrumbGraph(breadcrumbs)] : []), ...[].concat(jsonld || [])];
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="en_IN">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
${og === ogImage && ogImageAlt ? `<meta property="og:image:alt" content="${esc(ogImageAlt)}">
` : ""}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${og}">
${og === ogImage && ogImageAlt ? `<meta name="twitter:image:alt" content="${esc(ogImageAlt)}">
` : ""}<meta name="theme-color" content="#10261f">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/brand/logo-512.png">
${body.includes("https://images.unsplash.com/") ? '<link rel="preconnect" href="https://images.unsplash.com">\n' : ""}${preload}
<link rel="preload" as="font" type="font/woff2" href="/fonts/ibm-plex-sans-latin.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/fonts/newsreader-latin.woff2" crossorigin>
<link rel="stylesheet" href="/assets/main.css?v=${BUILD_ID}">
${ld.map(ldScript).join("\n")}
</head>
<body data-wa="${site.whatsapp}">
${header(path)}
<main id="main">
${body}
</main>
${footer()}
<a class="wa-float" href="${waLink(`Hi, I found you on ${site.name}${title ? ` (${title})` : ""}. I have a question about carbon credits.`)}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">${waIcon}<span class="wa-float__label">Chat on WhatsApp</span></a>
<script src="/assets/main.js?v=${BUILD_ID}" defer></script>${CF_ANALYTICS_TOKEN ? `
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(CF_ANALYTICS_TOKEN)}"}'></script>` : ""}
</body>
</html>
`;
}

const BUILD_ID = Date.now().toString(36);
