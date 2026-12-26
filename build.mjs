// Static site generator for corsiacarboncredit.in. Run: npm run build  → ./dist
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { site, categories, sdgs } from "./src/data/site.js";
import { authors } from "./src/data/authors.js";
import { page, esc, fmt, arrow, ctaBand, waLink, waIcon, searchIcon, mark, ORG_ID, CF_ANALYTICS_TOKEN } from "./src/lib/layout.mjs";
import { execFileSync } from "node:child_process";
import { renderMarkdown, inline, parseFrontmatter } from "./src/lib/markdown.mjs";
import { loadSanityContent, sanityEnabled, sanityConfig } from "./src/lib/sanity.mjs";
import { FORMS } from "./src/lib/enquiry-schema.mjs";
import { listingErrors, showDeveloper } from "./src/lib/listing-check.mjs";
// Turnstile loads only when a site key is set: the PUBLIC_TURNSTILE_SITE_KEY build variable, or turnstileSiteKey in
// src/data/site.js. With no key, no widget and no Cloudflare script are added to any page.
const TURNSTILE_KEY = (process.env.PUBLIC_TURNSTILE_SITE_KEY || site.turnstileSiteKey || "").trim();
import { ddChecks } from "./src/data/due-diligence.js";
import { topicHubs } from "./src/data/topic-hubs.js";
import { makeHub } from "./src/lib/hub-pages.mjs";
import { deskRoles } from "./src/data/desk-roles.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "dist");
const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(SRC, f), "utf8"));

const projects = readJSON("data/projects.json");
const service = readJSON("data/corsia-service.json");
const AVIATION_IMG = "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=2000&q=70";
const u = (id, w = 2000) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;

// Responsive Unsplash images: same photo at several widths.
const atW = (url, w) => url.replace(/([?&])w=\d+/, `$1w=${w}`);
const srcset = (url, widths) => widths.map((w) => `${atW(url, w)} ${w}w`).join(", ");
const PHOTOS = {
  impact: u("1473448912268-2022ce9509d8"),
  marketplace: u("1542273917363-3b1817f69a2d", 1400),
  services: u("1436491865332-7a61a109cc05", 1400),
  calculator: u("1436491865332-7a61a109cc05", 1400),
  kb: u("1501854140801-50d01698950b", 1400),
  insights: u("1469474968028-56623f02e42e", 1400),
  about: u("1470071459604-3b5ec3a7fe05", 1400),
  contact: u("1426604966848-d7adac402bff", 1400),
};
const asOf =new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" });

// Markdown articles. Files starting with "_" (like _template.md) and files with `status: "draft"` are skipped.
function loadDir(dir) {
  return fs.readdirSync(path.join(SRC, dir)).filter((f) => f.endsWith(".md") && !f.startsWith("_")).map((f) => {
    const { data, body } = parseFrontmatter(fs.readFileSync(path.join(SRC, dir, f), "utf8").replace(/\r\n/g, "\n"));
    return { slug: f.replace(/\.md$/, ""), ...data, body, file: `src/${dir}/${f}`, source: "markdown" };
  }).filter((a) => {
    // `status: "draft"` keeps a post off the site (no page, sitemap, feed or listing) until it is set to "published" or removed.
    if (String(a.status || "").toLowerCase() !== "draft") return true;
    console.log(`  ${a.file}: draft, not published${a.plannedPublish ? ` (planned ${a.plannedPublish})` : ""}`);
    return false;
  });
}

// Markdown and Sanity articles together. A Sanity document with the same slug as a
// markdown file replaces it, so an existing article can be moved into Sanity and edited there,
// unless the markdown file sets `sanityOverride: true` to take the article back from Sanity.
const INSIGHT_TOPICS = ["CORSIA Fundamentals", "Airline Compliance", "Carbon Market Guides", "Buying Credits", "Case Studies", "India Carbon Market"];
const DEFAULT_IMAGE = { insights: u("1469474968028-56623f02e42e", 1200), kb: u("1501854140801-50d01698950b", 1200) };
function merge(kind, local, remote) {
  // Blog posts without an image get the default photo; knowledge base articles get their topic's photo later.
  const bySlug = new Map(local.map((a) => [a.slug, kind === "insights" ? { ...a, image: a.image || DEFAULT_IMAGE.insights } : a]));
  for (const a of remote) {
    // URLs are built from the slug; anything other than lowercase letters, digits, - and _ is cleaned up.
    if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(a.slug)) {
      const clean = a.slug.toLowerCase().normalize("NFKD").replace(/[^a-z0-9_-]+/g, "-").replace(/^[-_]+|[-_]+$/g, "").replace(/-{2,}/g, "-");
      console.warn(`  Sanity ${kind} "${a.title}": slug "${a.slug}" changed to "${clean}" for the URL`);
      a.slug = clean;
    }
    if (!a.slug) { console.warn(`  Sanity ${kind} "${a.title}": no usable slug, skipped`); continue; }
    if (kind === "insights" && !INSIGHT_TOPICS.includes(a.topic)) {
      console.warn(`  Sanity post "${a.slug}": topic "${a.topic ?? ""}" is not one of ${INSIGHT_TOPICS.join(", ")} — filed under Carbon Market Guides`);
      a.topic = "Carbon Market Guides";
    }
    // A markdown copy with `sanityOverride: true` is the live version; edits to the Sanity document are ignored.
    if (bySlug.get(a.slug)?.sanityOverride) { console.log(`  ${kind}/${a.slug}.md replaces its Sanity document`); continue; }
    if (bySlug.has(a.slug)) console.log(`  Sanity replaces ${kind}/${a.slug}.md`);
    bySlug.set(a.slug, kind === "insights" ? { ...a, image: a.image || DEFAULT_IMAGE.insights } : a);
  }
  return [...bySlug.values()];
}
const fromSanity = await loadSanityContent();
if (sanityEnabled) console.log(`Sanity ${sanityConfig.projectId}/${sanityConfig.dataset}: ${fromSanity.blog.length} blog posts, ${fromSanity.kb.length} knowledge base articles`);
const kb = merge("kb", loadDir("content/knowledge-base"), fromSanity.kb).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
const insights = merge("insights", loadDir("content/insights"), fromSanity.blog).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

// Blog cover images, the LCP element of every post. A local cover gets WebP copies at three widths,
// made with sharp the first time it is seen and kept next to the original in src/public/media, so
// they are committed and a build without sharp still serves them. The original JPG/PNG stays the
// fallback and the og:image. Sanity and Unsplash covers are resized by their own CDN.
const COVER_WIDTHS = [600, 900, 1200];
const COVER_SIZES = "(max-width: 768px) 100vw, 800px";
const covers = new Map();
{
  let sharp = null;
  try { sharp = (await import("sharp")).default; } catch { console.warn("  sharp not installed: covers without WebP files are served as they are"); }
  let made = 0;
  for (const image of new Set(insights.map((a) => a.image))) {
    if (/^https:\/\/(cdn\.sanity\.io|images\.unsplash\.com)\//.test(image)) {
      const at = (w) => { const url = new URL(image); url.searchParams.set("w", w); return url.toString(); };
      // Sanity file names end in -<width>x<height>.<ext>, which gives the aspect ratio.
      const [, w, h] = image.match(/-(\d+)x(\d+)\.\w+\?/) || [];
      covers.set(image, { srcset: COVER_WIDTHS.map((x) => `${at(x)} ${x}w`).join(", "), ...(w ? { width: 1200, height: Math.round((1200 * h) / w) } : {}) });
      continue;
    }
    if (!image.startsWith("/media/")) continue;
    const base = image.replace(/\.[a-z0-9]+$/i, "");
    const file = (w) => path.join(SRC, "public", `${base}-${w}.webp`);
    for (const w of COVER_WIDTHS) {
      if (!sharp || fs.existsSync(file(w))) continue;
      // Quality 75, stepped down for busy infographics until the file is under its size target.
      const target = { 600: 50, 900: 85, 1200: 120 }[w] * 1024;
      for (const quality of [75, 65, 55]) {
        const buf = await sharp(path.join(SRC, "public", image)).resize({ width: w }).webp({ quality }).toBuffer();
        if (buf.length <= target || quality === 55) { fs.writeFileSync(file(w), buf); break; }
      }
      made++;
    }
    // A cover whose original is WebP also gets a 1200w JPG copy for og:image.
    const ogJpg = path.join(SRC, "public", `${base}-og.jpg`);
    if (sharp && /\.webp$/i.test(image) && !fs.existsSync(ogJpg)) { await sharp(path.join(SRC, "public", image)).resize({ width: 1200 }).jpeg({ quality: 80 }).toFile(ogJpg); made++; }
    if (!COVER_WIDTHS.every((w) => fs.existsSync(file(w)))) continue;
    const meta = sharp ? await sharp(file(1200)).metadata() : {};
    covers.set(image, { type: "image/webp", srcset: COVER_WIDTHS.map((w) => `${base}-${w}.webp ${w}w`).join(", "), width: meta.width, height: meta.height });
  }
  if (made) console.log(`  Made ${made} cover image files`);
}
// og:image for an article: its own cover as an absolute JPG/PNG URL. Social platforms do not all read
// WebP, so a WebP cover uses its -og.jpg copy, or the site default if there is none. Sanity's
// auto=format is dropped for the same reason, so crawlers get the original file type.
const ogCover = (a) => {
  if (a.ogImage) return a.ogImage;
  if (!a.image) return undefined;
  if (/\.webp$/i.test(a.image)) { const jpg = a.image.replace(/\.webp$/i, "-og.jpg"); return a.image.startsWith("/media/") && fs.existsSync(path.join(SRC, "public", jpg)) ? absUrl(jpg) : undefined; }
  if (a.image.startsWith("https://cdn.sanity.io/")) { const url = new URL(a.image); url.searchParams.delete("auto"); return url.toString(); }
  return absUrl(a.image);
};
// A post whose canonical points at another URL is a duplicate kept for its links; it is left out of card lists.
const ownCanonical = (a) => !a.canonical || a.canonical === `${site.url}/blog/${a.slug}/`;
const cardInsights = insights.filter(ownCanonical);
// "Keep reading" cards: the three most related posts, scored on shared topic, tags and title words,
// newest first on a tie. Taking the newest three of a topic sent every link to the same few posts.
const STOP = new Set(["carbon", "credit", "credits", "corsia", "what", "how", "does", "the", "and", "for", "with", "from", "your", "their", "guide", "complete", "explained", "are", "is", "a", "of", "to", "in", "vs", "do", "you"]);
const words = (s = "") => new Set(s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
const relatedPosts = (a) => {
  const tags = new Set((a.tags || []).map((t) => t.toLowerCase()));
  const tw = words(a.title);
  return cardInsights
    .filter((x) => x.slug !== a.slug)
    .map((x) => ({ x, score: (x.topic === a.topic ? 3 : 0) + 2 * (x.tags || []).filter((t) => tags.has(t.toLowerCase())).length + [...words(x.title)].filter((w) => tw.has(w)).length }))
    .sort((p, q) => q.score - p.score || q.x.date.localeCompare(p.x.date))
    .slice(0, 3)
    .map((p) => p.x);
};
// A card thumbnail: the 600w WebP of a local cover (with the original as fallback), or the 600w CDN copy.
const cardImg = (a) => {
  const c = covers.get(a.image);
  const size = c?.width ? `width="600" height="${Math.round((600 * c.height) / c.width)}"` : `width="1200" height="630"`;
  const attrs = `alt="${esc(a.title)}" ${size} loading="lazy" decoding="async"`;
  const at600 = c?.srcset.split(", ")[0].split(" ")[0];
  if (c?.type) return `<picture><source type="${c.type}" srcset="${at600}"><img src="${a.image}" ${attrs}></picture>`;
  return `<img src="${at600 || a.image}" ${attrs}>`;
};
// The cover as a <picture>, and the matching preload for the page head. Both use the same srcset,
// so the browser reuses the preloaded file. The cover is above the fold, so it is never lazy.
const coverImg = (a) => {
  const c = covers.get(a.image);
  const img = (extra = "") => `<img src="${a.image}"${extra} alt="${esc(a.coverAlt || a.title)}" width="${c?.width || 1200}" height="${c?.height || 630}" fetchpriority="high" decoding="async">`;
  if (!c) return img();
  return c.type ? `<picture><source type="${c.type}" srcset="${c.srcset}" sizes="${COVER_SIZES}">${img()}</picture>` : img(` srcset="${c.srcset}" sizes="${COVER_SIZES}"`);
};
const coverPreload = (a) => {
  const c = covers.get(a.image);
  return c ? `<link rel="preload" as="image"${c.type ? ` type="${c.type}"` : ""} imagesrcset="${c.srcset}" imagesizes="${COVER_SIZES}" fetchpriority="high">` : `<link rel="preload" as="image" href="${a.image}" fetchpriority="high">`;
};
// First and last commit date of every content file, from one git call. Falls back to the build date.
const today = new Date().toISOString().slice(0, 10);
const gitDates = (() => {
  const map = new Map();
  try {
    const out = execFileSync("git", ["log", "--format=@%cs", "--name-only", "--", "src/content"], { cwd: ROOT, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
    let d = null;
    for (const line of out.split(/\r?\n/)) {
      if (line.startsWith("@")) { d = line.slice(1); continue; }
      if (!line.trim() || !d) continue;
      const e = map.get(line) || { first: d, last: d };
      if (d > e.last) e.last = d;
      if (d < e.first) e.first = d;
      map.set(line, e);
    }
  } catch { /* not a git checkout */ }
  return map;
})();
const datesOf = (a) => (a.source === "sanity" ? { first: a.date || a.updated, last: a.updated } : gitDates.get(a.file) || { first: today, last: today });
const absUrl = (u) => (u.startsWith("http") ? u : site.url + u);
// An article counts as modified only when its own lastUpdated (markdown) or updated (Sanity) field
// says so; commits and rebuilds alone do not change it. Without that field it is the publish date.
const publishedOf = (a) => a.date || datesOf(a).first;
const modifiedOf = (a) => [publishedOf(a), a.lastUpdated || a.updated, a.lastReviewed].filter(Boolean).sort().pop();
// Price pages carry lastReviewed (the date their prices were last checked) and a short priceTitle. The <title>
// becomes "<priceTitle> (Dec 2026)", built from lastReviewed, and a "Prices last reviewed" line sits under the H1.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const reviewedMonth = (d, short) => { const m = MONTHS[+d.slice(5, 7) - 1]; return `${short ? m.slice(0, 3) : m} ${d.slice(0, 4)}`; };
const priceFullTitle = (a) => {
  if (!a.lastReviewed) return undefined;
  const t = `${a.priceTitle || a.metaTitle || a.title} (${reviewedMonth(a.lastReviewed, true)})`;
  if (t.length > 60) console.warn(`  ${a.slug}: price title is ${t.length} characters (max 60); shorten priceTitle`);
  return t;
};

// ---------------------------------------------------------------- authors (src/data/authors.js)
// A person is shown on the site only when published and complete; otherwise posts keep the desk
// byline and Organization schema, and no author page is built.
const AUTHOR_REQUIRED = ["name", "jobTitle", "credentials", "bio_short", "photo", "linkedin"];
// The placeholder is the uppercase word "TODO" (ids such as "todo-author" are fine).
const filled = (v) => v != null && String(v).trim() !== "" && !/\bTODO\b/.test(String(v));
const authorById = new Map(authors.map((p) => [p.id, p]));
// `published: true|false` is the switch; older entries use `status: "published"`.
const isPublished = (p) => (typeof p.published === "boolean" ? p.published : p.status === "published");
const authorMissing = (p) => [
  ...AUTHOR_REQUIRED.filter((k) => !filled(p[k])),
  ...(filled(p.photo) && !fs.existsSync(path.join(SRC, "public", p.photo)) ? [`photo file src/public${p.photo}`] : []),
];
for (const p of authors) {
  const missing = isPublished(p) ? authorMissing(p) : [];
  if (missing.length) console.warn(`  Author "${p.id}" is published but incomplete (${missing.join(", ")}); the desk byline is used instead`);
}
const liveAuthor = (id) => { const p = authorById.get(id); return p && !p.dummy && isPublished(p) && !authorMissing(p).length ? p : null; };
const DEFAULT_AUTHOR = authors.find((p) => p.role === "author")?.id;
const postAuthor = (a) => liveAuthor(a.author || DEFAULT_AUTHOR);
// A reviewer shows only when the post names one in `reviewedBy` and that person is published and complete.
const postReviewer = (a) => (a.reviewedBy ? liveAuthor(a.reviewedBy) : null);
const authorPath = (p) => `/author/${p.id}/`;
const personLd = (p) => ({
  "@type": "Person",
  "@id": `${site.url}${authorPath(p)}#person`,
  name: p.name,
  url: site.url + authorPath(p),
  jobTitle: p.jobTitle,
  sameAs: [p.linkedin],
  worksFor: { "@id": ORG_ID },
});

// Article / TechArticle structured data for knowledge base and insights pages.
function articleLd(a, path, type, section) {
  const person = type === "BlogPosting" ? postAuthor(a) : null;
  const published = publishedOf(a);
  const modified = modifiedOf(a);
  return {
    "@context": "https://schema.org",
    "@type": type,
    headline: (a.metaTitle || a.title).slice(0, 110),
    description: a.metaDescription || a.excerpt,
    image: [absUrl(a.image)],
    datePublished: published,
    dateModified: modified,
    author: person ? personLd(person) : { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    mainEntityOfPage: { "@type": "WebPage", "@id": site.url + path },
    url: site.url + path,
    inLanguage: "en-IN",
    articleSection: section,
    ...(a.tags?.length ? { keywords: a.tags.join(", ") } : {}),
  };
}

// "On this page" for blog posts: section headings (h2), plus sub-headings when a post has
// fewer than three h2s (posts written in Sanity often use one h2 and several h3s).
function tocLinks(toc) {
  const h2 = toc.filter((t) => t.depth === 2);
  const items = h2.length >= 3 ? h2 : toc;
  return items.length ? `<p class="side-label">On this page</p>${items.map((t) => `<a href="#${t.id}"${t.depth === 3 && items !== h2 ? ' class="lvl3"' : ""}>${esc(t.text)}</a>`).join("")}` : "";
}

// FAQPage only for pages whose content is a list of questions and answers.
const FAQ_PAGES = new Set(["marketplace-faq"]);
function faqLd(md) {
  const qa = [...md.matchAll(/^::: ?accordion (.+\?)\s*\n([\s\S]*?)\n:::[ \t]*$/gm)].map((m) => ({
    "@type": "Question",
    name: m[1].replace(/\*\*/g, "").trim(),
    acceptedAnswer: { "@type": "Answer", text: m[2].replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`>#|]/g, "").replace(/\s+/g, " ").trim() },
  }));
  return qa.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa } : null;
}

const kbSections = [...new Set(kb.map((a) => a.section))];
const topics = [...new Set(insights.map((a) => a.topic))];

const pages = [];
function emit(urlPath, html) {
  // A class instead of body:has(.mbar) in CSS: :has() on <body> made every style recalculation check the whole page.
  if (html.includes('<div class="mbar">')) html = html.replace("<body ", '<body class="has-mbar" ');
  const file = urlPath.endsWith("/") ? path.join(OUT, urlPath, "index.html") : path.join(OUT, urlPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  // The sitemap lists indexable pages that are their own canonical.
  const canonical = html.match(/<link rel="canonical" href="([^"]*)">/)?.[1];
  if (urlPath.endsWith("/") && !html.includes('<meta name="robots" content="noindex">') && (!canonical || canonical === site.url + urlPath)) pages.push(urlPath);
  // Search results cut titles at about 60 characters; report any page that goes over.
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1]?.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  if (title && title.length > 60) console.warn(`  Title over 60 characters (${title.length}) on ${urlPath}: ${title}`);
}
const dateLong = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dateFull = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// ---------------------------------------------------------------- components
// SDG tiles keep the official UN colours; text switches to dark ink where white would fall below 4.5:1.
const luminance = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const sdgStyle = (n) => {
  const bg = sdgs[n][1];
  const onWhite = 1.05 / (luminance(bg) + 0.05);
  return `background:${bg};color:${onWhite >= 4.5 ? "#fff" : "#10261f"}`;
};
const sdgTiles = (list) => `<div class="sdgs" role="list" aria-label="Sustainable Development Goals">${list
  .map((n) => `<span class="sdg" role="listitem" style="${sdgStyle(n)}" title="SDG ${n}: ${esc(sdgs[n][0])}" aria-label="SDG ${n}: ${esc(sdgs[n][0])}">${n}</span>`).join("")}</div>`;

// `eager` is set only for the first cards of the marketplace grid; every other card image is lazy.
const projectCard = (p, i = 0, eager = false) => `<a class="pcard" href="/marketplace/${p.slug}/" data-i="${i}" data-cat="${esc(p.category)}" data-reg="${esc(p.registry)}" data-status="${p.status}" data-price="${p.price}" data-vol="${p.volume}" data-vintage="${p.vintage}" data-vintages="${lotsOf(p).map((l) => l.vintage).join(" ")}" data-corsia="${corsiaKey(p)}" data-loa="${loaKey(p)}" data-country="${esc(p.country)}" data-slug="${p.slug}" data-name="${esc(p.name)}" data-search="${searchText(p)}">
  <div class="pcard__img">
    <img src="${atW(p.image, 700)}" srcset="${srcset(p.image, [400, 700])}" sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 400px" alt="${esc(photoAlt(p))}"${eager ? ` fetchpriority="low"` : ` loading="lazy"`} decoding="async">
    <span class="pcard__cat">${esc(p.category)}</span>
    <span class="pcard__status pill pill--${p.status}">${p.status}</span>
  </div>
  <div class="pcard__body">
    <div class="pcard__meta"><span>${esc(p.country)}</span><span>${esc(p.registry)}</span></div>
    ${isSample(p) ? sampleBadge : ""}
    <h3>${esc(p.name)}</h3>
    <p class="pcard__dev">${showDeveloper(p) ? `${esc(p.developer)} · ` : ""}${esc(p.projectType)}</p>
    <p class="pcard__corsia">CORSIA Phase 1: <b>${CORSIA_LABEL[p.corsiaLabel] || NC}</b></p>
    ${sdgTiles(p.sdgs)}
    <div class="pcard__foot">
      <div><span class="kv__k">Volume</span><span class="kv__v">${fmt(p.volume)}</span></div>
      <div><span class="kv__k">Vintage</span><span class="kv__v">${p.vintage}</span></div>
      <div class="price"><b>$${p.price.toFixed(2)}</b><span>${isSample(p) ? "example price" : "per tCO₂e"}</span></div>
    </div>
  </div>
</a>`;

// noStock: on pages that carry no stock photos at all, a card whose image is a stock photo shows a plain panel instead.
const isStock = (img) => /^https:\/\/images\.unsplash\.com\//.test(img || "");
const articleCard = (a, base, { noStock = false } = {}) => `<a class="acard" href="/${base}/${a.slug}/" data-topic="${esc(a.topic || a.section)}">
  <div class="acard__img">${noStock && isStock(a.image) ? `<div class="acard__ph" aria-hidden="true">${esc(a.topic || a.section)}</div>` : base === "blog" ? cardImg(a) : `<img src="${a.image}" alt="${esc(a.title)}" loading="lazy" decoding="async" width="1200" height="630">`}</div>
  <div class="acard__meta"><span class="t">${esc(a.topic || a.section)}</span>${a.date ? `<span>${dateLong(a.date)}</span>` : ""}</div>
  <h3>${esc(a.title)}</h3>
  <p>${esc(a.excerpt)}</p>
</a>`;

const phead = ({ crumbs, eyebrow, title, lede, extra = "", img }) => `<section class="phead${img ? " phead--img" : ""}">${img ? `<div class="phead__img"><img src="${atW(img, 1400)}" srcset="${srcset(img, [600, 720, 900, 1400])}" sizes="(max-width: 900px) calc(100vw - 32px), 46vw" alt="" fetchpriority="high"></div>` : ""}<div class="wrap">
  ${crumbs ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${crumbs.map((c) => `<span>/</span>${c.href ? `<a href="${c.href}">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`}`).join("")}</nav>` : ""}
  ${eyebrow ? `<p class="eyebrow" style="margin-top:28px">${eyebrow}</p>` : ""}
  <h1 class="h1">${title}</h1>
  ${lede ? `<p class="lede">${lede}</p>` : ""}
  ${extra}
</div></section>`;

// Every listing is "sample" (shows our listing format; names, volumes and prices are illustrative),
// "verified" (availability confirmed) or "sold". Only verified listings count as stock in totals.
// A listing can be verified only once its registry record, availability check and price are filled in
// (src/lib/listing-check.mjs). The developer's name shows only with written permission (developerPermission).
for (const p of projects) {
  const errs = listingErrors(p);
  if (errs.length) throw new Error(`Listing "${p.slug}": ${errs.join("; ")}`);
}
// CORSIA and deal fields. Each takes one of a fixed set of values; an empty value shows "Not confirmed".
const NC = "Not confirmed";
const CORSIA_LABEL = { labelled: "Labelled", applied: "Applied", "not-labelled": "Not labelled" };
const LOA_STATUS = { received: "Received", pending: "Pending" };
const ADJ_COVER = { adjustment: "Adjustment made", insurance: "Insurance", guarantee: "Guarantee" };
const PRICE_TYPE = { firm: "Firm", indicative: "Indicative", "on-request": "On request" };
const DELIVERY_METHOD = { transfer: "Registry transfer", cancellation: "Cancellation on behalf of the buyer" };
const DOC_STATE = { available: "Available", "on-request": "On request" };
const DOC_NAMES = ["Project Design Document (PDD)", "Validation report", "Verification report", "Registry issuance record", "Letter of Authorization"];
for (const p of projects) {
  for (const [k, allowed] of [["corsiaLabel", CORSIA_LABEL], ["loaStatus", LOA_STATUS], ["adjustmentCover", ADJ_COVER], ["priceType", PRICE_TYPE], ["deliveryMethod", DELIVERY_METHOD]]) {
    if (p[k] && !allowed[p[k]]) throw new Error(`Listing "${p.slug}": ${k} "${p[k]}" must be one of ${Object.keys(allowed).join(", ")} or empty`);
  }
  for (const [d, v] of Object.entries(p.documents || {})) if (v && !DOC_STATE[v]) throw new Error(`Listing "${p.slug}": document "${d}" must be available or on-request`);
}
// One row per vintage; a listing without lots uses its single vintage and volume.
const lotsOf = (p) => (p.lots?.length ? p.lots : [{ vintage: p.vintage, volume: p.volume }]);
const dateText = (d) => (d ? dateFull(d) : "");
// The display value of every CORSIA and deal field, in the order the detail page and compare view show them.
const dealRows = (p) => {
  const sample = p.listing === "sample";
  const loa = LOA_STATUS[p.loaStatus] ? [LOA_STATUS[p.loaStatus], p.loaCountry, dateText(p.loaDate)].filter(Boolean).join(" · ") : NC;
  const registry = [p.registry, sample ? "" : p.registryId].filter(Boolean).join(" · ");
  const forward = p.delivery === "Forward";
  const price = p.priceType === "firm" ? `Firm${p.priceDate ? `, valid until ${dateText(p.priceDate)}` : ""}`
    : p.priceType === "indicative" ? `Indicative${p.priceDate ? `, as of ${dateText(p.priceDate)}` : ""}`
    : p.priceType === "on-request" ? "On request" : sample ? "Example price (sample listing)" : NC;
  return [
    ["CORSIA Phase 1 label", CORSIA_LABEL[p.corsiaLabel] || NC],
    ["Letter of Authorization", loa],
    ["Corresponding adjustment cover", ADJ_COVER[p.adjustmentCover] || NC],
    ["Registry", registry ? esc(registry) : NC],
    ["Registry record", p.registryUrl ? `<a href="${esc(p.registryUrl)}" target="_blank" rel="noopener">Public registry page</a>` : NC],
    ["Vintage and volume", lotsOf(p).map((l) => `${esc(String(l.vintage))}: ${fmt(l.volume)} tCO₂e${sample ? " (example)" : ""}`).join("<br>")],
    ["Minimum lot", p.minimumLot ? `${fmt(p.minimumLot)} units` : NC],
    ["Delivery", forward ? `Forward${p.expectedDelivery ? `, expected ${esc(p.expectedDelivery)}` : ", expected date not confirmed"}` : "Issued now"],
    ["Price", price],
    ["Delivery method", DELIVERY_METHOD[p.deliveryMethod] || NC],
    ["Last checked", p.checkedDate ? dateText(p.checkedDate) : NC],
  ];
};
// Values used by the marketplace filters.
const corsiaKey = (p) => p.corsiaLabel || "unconfirmed";
const loaKey = (p) => p.loaStatus || "unconfirmed";
// Listing photos are stock images unless photoIsProject is true (a photo of the actual project, supplied by the owner).
const photoAlt = (p) => (p.photoIsProject ? `${p.name}, ${p.category.toLowerCase()} project` : `Illustrative ${p.category.toLowerCase()} photo, not of this project`);
const isSample = (p) => p.listing === "sample";
const verifiedProjects = projects.filter((p) => p.listing === "verified");
const totalVolume = verifiedProjects.reduce((s, p) => s + p.volume, 0);
const registries = [...new Set(projects.map((p) => p.registry))];
const sampleBadge = `<span class="pill pill--sample">Sample listing</span>`;
// Search text for a card or table row; a hidden developer name is not searchable either.
const searchText = (p) => esc([p.name, showDeveloper(p) ? p.developer : "", p.country, p.registry, p.category, p.methodology, p.projectType].join(" ").toLowerCase());


// Topographic contour lines behind the hero (deterministic, generated at build time).
function contours() {
  const rings = [];
  for (let k = 0; k < 14; k++) {
    const r = 40 + k * 26, pts = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const w = 1 + 0.10 * Math.sin(3 * a + k * 0.45) + 0.06 * Math.sin(5 * a - k * 0.3) + 0.04 * Math.cos(7 * a + k);
      pts.push([(420 + Math.cos(a) * r * w * 1.25).toFixed(1), (300 + Math.sin(a) * r * w * 0.9).toFixed(1)]);
    }
    rings.push(`<path d="M${pts.map((p) => p.join(" ")).join("L")}Z"/>`);
  }
  return `<svg class="hero__topo" viewBox="0 0 840 600" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="currentColor" stroke-width="1">${rings.join("")}</g></svg>`;
}

const PROGRAMMES = ["Verra VCS", "Gold Standard", "Global Carbon Council", "American Carbon Registry", "ART TREES", "Isometric", "Puro.earth", "Article 6.4 PACM", "Article 6.2 ITMOs", "Indian CCTS", "ICAO CORSIA"];
const programmeStrip = () => `<section class="progs" aria-label="Programmes and registries we work with"><div class="wrap progs__in">
  <span class="progs__k">Programmes &amp; registries we work across</span>
  <div class="progs__track"><div class="progs__row">${[...PROGRAMMES, ...PROGRAMMES].map((p, i) => `<span${i >= PROGRAMMES.length ? ' aria-hidden="true"' : ""}>${p}</span>`).join("")}</div></div>
</div></section>`;

// Price range per category: one series (min–max bar, median tick), direct labels, hover tooltip.
function priceRanges() {
  const rows = Object.keys(categories).map((c) => {
    const ps = projects.filter((p) => p.category === c).map((p) => p.price).sort((a, b) => a - b);
    const mid = ps.length % 2 ? ps[(ps.length - 1) / 2] : (ps[ps.length / 2 - 1] + ps[ps.length / 2]) / 2;
    const vol = projects.filter((p) => p.category === c).reduce((s, p) => s + p.volume, 0);
    return { c, min: ps[0], max: ps[ps.length - 1], mid, n: ps.length, vol };
  });
  const top = Math.ceil(Math.max(...rows.map((r) => r.max)) / 5) * 5;
  const pct = (v) => ((v / top) * 100).toFixed(2);
  const ticks = [];
  for (let t = 0; t <= top; t += 5) ticks.push(t);
  return `<figure class="pr" aria-labelledby="pr-cap">
  <div class="pr__axis" aria-hidden="true"><span></span><div class="pr__scale">${ticks.map((t) => `<span style="left:${pct(t)}%">$${t}</span>`).join("")}</div></div>
  ${rows.map((r) => `<a class="pr__row" href="/marketplace/?category=${encodeURIComponent(r.c)}" data-tip="${esc(r.c)} · ${r.n} sample listings · ${r.min.toFixed(2)}–${r.max.toFixed(2)} · median ${r.mid.toFixed(2)}">
    <span class="pr__name">${esc(r.c)}<small>${r.n} samples</small></span>
    <span class="pr__track">
      ${ticks.map((t) => `<i class="pr__grid" style="left:${pct(t)}%"></i>`).join("")}
      <span class="pr__bar" style="left:${pct(r.min)}%;width:max(8px,${(pct(r.max) - pct(r.min)).toFixed(2)}%)"></span>
      <span class="pr__mid" style="left:${pct(r.mid)}%"></span>
      <span class="pr__lab pr__lab--min" style="left:${pct(r.min)}%">$${r.min.toFixed(2)}</span>
      <span class="pr__lab pr__lab--max" style="left:${pct(r.max)}%">$${r.max.toFixed(2)}</span>
    </span>
  </a>`).join("")}
  <figcaption id="pr-cap" class="pr__cap"><span class="pr__key"><i class="k-bar"></i>Price range</span><span class="pr__key"><i class="k-mid"></i>Median</span><span>USD per tCO₂e · example prices from sample listings, for illustration only</span></figcaption>
  <div class="pr__tip" role="tooltip" hidden></div>
</figure>`;
}

// ---------------------------------------------------------------- home
function home() {
  const featured = ["western-ghats-reforestation", "sundarbans-mangrove-blue-carbon", "rajasthan-solar-grid", "punjab-biogas-digesters", "indonesia-peatland-conservation", "cement-waste-heat-recovery"]
    .map((s) => projects.find((p) => p.slug === s)).filter(Boolean);
  const board = projects.slice(0, 7);
  const catCount = (c) => projects.filter((p) => p.category === c).length;
  const latest = cardInsights.slice(0, 3);

  const body = `
<section class="hero hero--photo">
<div class="hero__bg">
  <picture><source media="(max-width: 767px)" type="image/avif" srcset="/media/hero-forest-800.avif"><source media="(max-width: 767px)" srcset="/media/hero-forest-800.jpg"><source type="image/avif" srcset="/media/hero-forest.avif"><img src="/media/hero-forest.jpg" alt="" fetchpriority="high" width="1600" height="900"></picture>
  <video class="hero__video" muted loop playsinline preload="none" data-src="/media/hero-forest.mp4" aria-hidden="true"></video>
</div>
<button class="hero__pause" type="button" aria-label="Pause background video" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3" width="3" height="10" rx="1"/><rect x="9" y="3" width="3" height="10" rx="1"/></svg></button>
<div class="wrap hero__grid">
  <div>
    <p class="eyebrow"><span class="n">CORSIA</span> · Voluntary · Article 6</p>
    <h1 class="display">Carbon credits that <em>clear the bar</em> — not just the brochure.</h1>
    <p class="lede">A marketplace and advisory desk for aircraft operators, companies and project developers. Unit-level due diligence, sourcing on request, and cancellation handled in your name.</p>
    <div class="hero__actions">
      <a class="btn" href="/marketplace/">Browse the marketplace ${arrow}</a>
      <a class="btn btn--ghost" href="/services/">CORSIA compliance support</a>
    </div>
    <div class="hero__note"><span>Verra, Gold Standard &amp; GCC projects</span><span>Retirement certificate on every purchase</span><span>Based in Indore, India</span></div>
  </div>
  <div class="board" aria-label="Sample listings">
    <div class="board__head"><span class="board__title"><span class="board__dot"></span>Sample listings</span><span class="board__date">Illustrative</span></div>
    <table>
      <thead><tr><th>Project</th><th class="hide-xs">Registry</th><th>Vint.</th><th class="num">$/t</th></tr></thead>
      <tbody>${board.map((p) => `<tr data-href="/marketplace/${p.slug}/">
        <td><a href="/marketplace/${p.slug}/" class="board__name">${esc(p.name)}</a><span class="board__meta">${esc(p.country)} · ${esc(p.category)}</span></td>
        <td class="hide-xs board__meta">${esc(p.registry)}</td>
        <td class="mono">${p.vintage}</td>
        <td class="num">${p.price.toFixed(2)}</td></tr>`).join("")}</tbody>
    </table>
    <div class="board__foot"><span class="muted">${verifiedProjects.length ? `${verifiedProjects.length} verified · ${fmt(totalVolume)} tCO₂e` : "Example prices · not an offer to sell"}</span><a class="link" href="/marketplace/">Full list ${arrow}</a></div>
  </div>
</div></section>

<div class="wrap figures-wrap"><div class="figures">
${verifiedProjects.length ? `<div class="figure"><div class="figure__n"><span data-count="${verifiedProjects.length}">${verifiedProjects.length}</span></div><div class="figure__l">Verified listings</div></div>
  <div class="figure"><div class="figure__n"><span data-count="${Math.round(totalVolume / 1000)}">${fmt(Math.round(totalVolume / 1000))}</span>k<small>tCO₂e</small></div><div class="figure__l">Volume confirmed available</div></div>
  <div class="figure"><div class="figure__n"><span data-count="${kb.length + insights.length}">${kb.length + insights.length}</span></div><div class="figure__l">Guides in the knowledge base and blog</div></div>` : `<div class="figure"><div class="figure__n"><span data-count="${kb.length}">${kb.length}</span></div><div class="figure__l">Knowledge base articles</div></div>
  <div class="figure"><div class="figure__n"><span data-count="${insights.length}">${insights.length}</span></div><div class="figure__l">Blog guides on carbon markets</div></div>
  <div class="figure"><div class="figure__n"><span data-count="${Object.keys(categories).length}">${Object.keys(categories).length}</span></div><div class="figure__l">Project types explained</div></div>`}
  <div class="figure"><div class="figure__n"><span data-count="${new Date().getFullYear() - site.parent.founded}">${new Date().getFullYear() - site.parent.founded}</span>+<small>yrs</small></div><div class="figure__l">DSTechnoverse, environmental data &amp; analytics since ${site.parent.founded}</div></div>
</div></div>
${programmeStrip()}

<section class="section"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow"><span class="n">01</span> Who we work with</p><h2 class="h2">We work both sides of the market.</h2></div>
    <p class="lede" style="max-width:44ch">Airlines need units that will stand up to a verifier. Developers need buyers who will actually pay. We sit between the two.</p>
  </div>
  <div class="sides reveal">
    <div class="side">
      <p class="eyebrow">For buyers</p>
      <h3 class="h3">Airlines, operators and companies retiring credits</h3>
      <p>Tell us the volume, vintage window and programmes you can accept. We shortlist units that genuinely qualify, check them, and handle transfer and cancellation.</p>
      <ul class="ticks">
        <li>CORSIA offsetting requirement calculation</li>
        <li>Eligible unit sourcing and pre-purchase due diligence</li>
        <li>Registry transfer, cancellation and retirement certificate</li>
        <li>Emissions Monitoring Plan and annual report support</li>
      </ul>
      <div class="actions"><a class="btn" href="${site.intake.buy}" target="_blank" rel="noopener">Post a buy requirement ${arrow}</a><a class="btn btn--ghost" href="/marketplace/">See sample listings</a></div>
    </div>
    <div class="side">
      <p class="eyebrow">For sellers</p>
      <h3 class="h3">Project developers, aggregators and traders</h3>
      <p>Before you pay for validation or a registry listing, we check whether the host government will authorise your units. If it will, we help you get them issued and put them in front of buyers.</p>
      <ul class="ticks">
        <li>Eligibility screening against ICAO-approved programmes</li>
        <li>Host-State authorisation and corresponding adjustment check</li>
        <li>PDD, validation and verification coordination</li>
        <li>Buyer matching, offtake and pricing guidance</li>
      </ul>
      <div class="actions"><a class="btn" href="${site.intake.sell}" target="_blank" rel="noopener">List your inventory ${arrow}</a><a class="btn btn--ghost" href="/services/#sellers">Seller services</a></div>
    </div>
  </div>
</div></section>

<section class="section section--rule section--tight"><div class="wrap split" style="align-items:center">
  <div>
    <p class="eyebrow">Market snapshot</p>
    <h2 class="h2" style="margin-top:18px">How prices differ by project type.</h2>
    <p class="lede" style="margin-top:18px">Removals and blue carbon price well above renewable energy avoidance credits. The spread inside each category is driven by vintage, co-benefits and whether a unit can carry a corresponding adjustment.</p>
    <p style="margin-top:24px"><a class="link" href="/knowledge-base/how-carbon-credit-prices-are-quoted/">How carbon credit prices are quoted ${arrow}</a></p>
  </div>
  <div class="reveal">${priceRanges()}</div>
</div></section>
<section class="section section--rule section--paper2"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow"><span class="n">02</span> Marketplace</p><h2 class="h2">Sample listings</h2><p class="lede">These samples show how we present a project: registry, methodology and vintage up front. Names, volumes and prices are illustrative and not an offer to sell. Ask us for current availability.</p></div>
    <a class="btn btn--ghost" href="/marketplace/">All sample listings ${arrow}</a>
  </div>
  <div class="grid-cards">${featured.map((p, i) => projectCard(p, i)).join("")}</div>
</div></section>

<section class="section section--forest"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow"><span class="n">03</span> How a purchase works</p><h2 class="h2">From shortlist to certificate</h2></div>
    <p class="lede" style="max-width:40ch">The registry keeps the official record of every transfer and retirement. We take care of the paperwork around it.</p>
  </div>
  <div class="steps">
    <div class="step"><div class="step__n">01</div><h3>Choose &amp; reserve</h3><p>Tell us the lot and the quantity. We ask the seller to reserve it and to put availability, vintage and registry details in writing.</p></div>
    <div class="step"><div class="step__n">02</div><h3>Due diligence</h3><p>PDD, validation and verification reports and the issuance record are shared and checked against your requirement.</p></div>
    <div class="step"><div class="step__n">03</div><h3>Transfer or retire</h3><p>The seller transfers the units to your own registry account, or cancels them in the name of the beneficiary you choose. We check the registry record.</p></div>
    <div class="step"><div class="step__n">04</div><h3>Proof in hand</h3><p>The retirement certificate and serial numbers come to you with a file your auditors can check line by line.</p></div>
  </div>
</div></section>

<section class="section"><div class="wrap split">
  <div>
    <p class="eyebrow"><span class="n">04</span> Eligibility</p>
    <h2 class="h2" style="margin-top:18px">Most carbon credits can’t be used for CORSIA.</h2>
    <p class="lede" style="margin-top:18px">An airline can only cancel units that pass three tests. Plenty of well-run projects clear the first two and fall at the last one.</p>
    <ol class="conds">
      <li><span class="no">1</span><b>An ICAO-approved programme</b><p>Issued under a crediting programme the ICAO Council has approved for the relevant compliance period.</p></li>
      <li><span class="no">2</span><b>An eligible vintage</b><p>Reductions must fall inside the vintage window set for that compliance period.</p></li>
      <li><span class="no">3</span><b>A corresponding adjustment</b><p>The host government must authorise the unit and adjust its own inventory so the tonne is not counted twice.</p></li>
    </ol>
    <p style="margin-top:28px"><a class="link" href="/knowledge-base/corsia-eligible-units-checklist/">Read: our CORSIA-eligible units checklist ${arrow}</a></p>
  </div>
  <div class="reveal">
    <div class="figure-frame"><img src="${atW(PHOTOS.services, 900)}" srcset="${srcset(PHOTOS.services, [600, 900, 1400])}" sizes="(max-width: 900px) 100vw, 50vw" alt="Aircraft wing above the clouds" loading="lazy" width="900" height="600"></div>
    <p class="caption">For airlines: we check all three before a unit is offered for CORSIA.</p>
  </div>
</div></section>

<section class="section section--rule section--tight"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">05</span> Browse by type</p><h2 class="h2">Project categories</h2></div></div>
  <div class="cat-tiles">${Object.entries(categories).map(([c, v]) => `<a class="cat-tile reveal" href="/marketplace/?category=${encodeURIComponent(c)}">
    <img src="${atW(v.image, 900)}" srcset="${srcset(v.image, [500, 900, 1200])}" sizes="(max-width: 520px) 100vw, (max-width: 960px) 50vw, 40vw" alt="" loading="lazy">
    <span class="cat-tile__n">${catCount(c)} SAMPLES</span><span class="cat-tile__go" aria-hidden="true">→</span>
    <h3>${esc(c)}</h3><p>${esc(v.blurb)}</p></a>`).join("")}</div>
</div></section>

<section class="impact">
  <div class="impact__bg" data-parallax><img src="${PHOTOS.impact}" srcset="${srcset(PHOTOS.impact, [800, 1400, 2000])}" sizes="100vw" alt="" loading="lazy"></div>
  <div class="wrap">
    <p class="eyebrow" style="color:rgba(255,255,255,.7)">Why it matters</p>
    <blockquote style="margin-top:20px">We introduce buyers and sellers and <em>check every unit against its registry record</em>. We do not hold credits or client money.</blockquote>
    ${verifiedProjects.length ? `<div class="impact__nums">
      <div><b><span data-count="${Math.round(totalVolume / 1000)}">${Math.round(totalVolume / 1000)}</span>k</b><span>tonnes of CO₂e confirmed available</span></div>
      <div><b><span data-count="${new Set(verifiedProjects.flatMap((p) => p.sdgs)).size}">${new Set(verifiedProjects.flatMap((p) => p.sdgs)).size}</span> of 17</b><span>UN Sustainable Development Goals supported</span></div>
      <div><b><span data-count="${new Set(verifiedProjects.map((p) => p.country)).size}">${new Set(verifiedProjects.map((p) => p.country)).size}</span> countries</b><span>where verified projects operate</span></div>
    </div>` : ""}
  </div>
</section>

<section class="section section--rule section--paper2"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow"><span class="n">06</span> Knowledge base</p><h2 class="h2">Carbon credits, explained.</h2><p class="lede">${kb.length} practical articles for buyers, sellers and airlines — from reading a listing to retiring credits and meeting CORSIA.</p></div>
    <a class="btn btn--ghost" href="/knowledge-base/">Open the knowledge base ${arrow}</a>
  </div>
  <div class="kbt-grid">${KB_TOPICS.map((t, i) => topicCard(t, i)).join("")}</div>
</div></section>

${latest.length ? `<section class="section section--rule"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow"><span class="n">07</span> Blog</p><h2 class="h2">Latest from the blog</h2></div>
    <a class="btn btn--ghost" href="/blog/">All blog posts ${arrow}</a>
  </div>
  <div class="acards">${latest.map((a) => articleCard(a, "blog")).join("")}</div>
</div></section>` : ""}
${ctaBand()}`;

  emit("/", page({
    path: "/",
    body,
    preload: '<link rel="preload" as="image" type="image/avif" href="/media/hero-forest-800.avif" media="(max-width: 767px)">\n<link rel="preload" as="image" type="image/avif" href="/media/hero-forest.avif" media="(min-width: 768px)">',
  }));
}

// Knowledge base topics. `section` must match the `section` front matter of the articles.
const ICON = {
  store: '<path d="M3 9.5 4.5 4h15L21 9.5"/><path d="M3 9.5h18v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M5 13.5V20h14v-6.5"/><path d="M10 20v-4h4v4"/>',
  cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M2.5 3.5h2.6l2.4 11.5h10.6l2-8H6.3"/>',
  tag: '<path d="M3 12V3.5h8.5L21 13l-8.5 8.5L3 12Z"/><circle cx="7.8" cy="8.3" r="1.5"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15Z"/><path d="m5 19 8-8"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z"/>',
  shield: '<path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6l-8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  mark: '<path d="M6 2.5h12v19l-6-4-6 4v-19Z"/><path d="M9.5 7.5h5"/>',
  pen: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
};
// photo: used as the article image in structured data and when an article is shared.
// related: blog post slugs that match are listed on the topic page.
const KB_TOPICS = [
  { slug: "marketplace-basics", section: "Marketplace Basics", icon: "store", photo: u("1542273917363-3b1817f69a2d", 1200),
    blurb: "How the marketplace works: reading a listing, delivery types, how prices are quoted and the documents behind each project.",
    related: /marketplace|listing|price|document/ },
  { slug: "buying-credits", section: "Buying Credits", icon: "cart", photo: u("1441974231531-c6227db76b6e", 1200),
    blurb: "From first enquiry to retirement certificate: registry accounts, retiring credits, what you can claim, and choosing vintage and volume.",
    related: /buy|retire|claim|vintage|offset/ },
  { slug: "selling-and-listing", section: "Selling & Listing", icon: "tag", photo: u("1500382017468-9049fed747ef", 1200),
    blurb: "For developers, aggregators and traders: who can list, what we need, pricing your credits, forward sales and buyer due diligence.",
    related: /sell|list|offtake|forward|developer|supplier/ },
  { slug: "project-types", section: "Project Types", icon: "leaf", photo: u("1473448912268-2022ce9509d8", 1200),
    blurb: "The six kinds of projects on the marketplace — forestry, renewable, blue carbon, agriculture, waste and industrial — and what to check in each.",
    related: /forest|renewable|solar|wind|hydro|blue-carbon|mangrove|cookstove|biogas|waste|industrial|agri|biochar|redd/ },
  { slug: "corsia-for-airlines", section: "CORSIA for Airlines", icon: "plane", photo: u("1436491865332-7a61a109cc05", 1200),
    blurb: "What CORSIA asks of an airline, whether you are covered, how to check that units are eligible, and the yearly compliance rhythm.",
    related: /corsia|airline|aviation|saf|icao/ },
  { slug: "quality-and-registries", section: "Quality & Registries", icon: "shield", photo: u("1501854140801-50d01698950b", 1200),
    blurb: "How to judge a credit: registries and serial numbers, standards, additionality and permanence, corresponding adjustments and co-benefits.",
    related: /registry|standard|verra|gold-standard|additional|adjustment|article-6|sdg|quality|rating/ },
  { slug: "reference", section: "Reference", icon: "mark", photo: u("1469474968028-56623f02e42e", 1200),
    blurb: "A glossary of the terms used across the site and answers to the questions we are asked most often.",
    related: /glossary|faq/ },
];
for (const a of kb) if (!KB_TOPICS.find((t) => t.section === a.section)) {
  throw new Error(`Knowledge base article "${a.slug}" (${a.source}) has section "${a.section}", which is not one of: ${KB_TOPICS.map((t) => t.section).join(" · ")}`);
}
const topicOf = (section) => KB_TOPICS.find((t) => t.section === section);

// Topic page copy: search title, meta description and a short intro (markdown, one string per
// paragraph) that says who the topic is for, the reading order and the main blog guide.
const TOPIC_PAGES = {
  "marketplace-basics": {
    title: "Marketplace Basics: Read Listings and Prices | CORSIA KB",
    description: "Start here if you are new to our carbon credit marketplace: how to use it, read a listing, understand delivery labels and prices, and check documents.",
    intro: [
      "New to our marketplace? This topic explains what you see on the listing pages before you send any enquiry. It is written for first-time buyers, sustainability teams and anyone comparing projects, and it answers the practical questions: what each field on a listing means, what the delivery labels tell you, how a price is quoted and which documents sit behind a project.",
      "Start with [how to use the carbon credit marketplace](/knowledge-base/using-the-marketplace/), then learn [how to read a carbon credit listing](/knowledge-base/reading-a-carbon-credit-listing/) field by field. Next, [spot, issued and forward credits](/knowledge-base/spot-issued-and-forward-credits/) explains the delivery labels, and [how carbon credit prices are quoted](/knowledge-base/how-carbon-credit-prices-are-quoted/) covers the per-tonne figures. Finish with [the project documents buyers receive](/knowledge-base/project-documents-buyers-receive/). Each article can be read on its own, but this order follows the path from browsing to checking a project.",
      "For a wider look at how marketplaces fit into the carbon market, read our guide to the [carbon credit marketplace](/blog/what-is-a-carbon-credit-marketplace/).",
    ],
  },
  "buying-credits": {
    title: "Buying Carbon Credits: Enquiry to Retirement | CORSIA KB",
    description: "How buying carbon credits works, from first enquiry to a retirement certificate: registry accounts, retiring credits, public claims, vintage and volume.",
    intro: [
      "Buying carbon credits involves more steps than paying an invoice. This topic is for companies and other buyers who want to see the whole path, from a first enquiry to a retirement certificate in their name. It covers who holds the credits, what retiring them means, what you can say publicly afterwards and how much to buy.",
      "Begin with [buying carbon credits step by step](/knowledge-base/buying-carbon-credits-step-by-step/) for the overall process. Then decide between your own account and retirement on your behalf in [registry accounts for buyers](/knowledge-base/registry-accounts-for-buyers/). [Retirement certificates explained](/knowledge-base/retirement-certificates-explained/) shows what to check on the final document, and [claims after retiring credits](/knowledge-base/claims-after-retiring-credits/) covers the wording of public statements. [Choosing vintage and volume](/knowledge-base/choosing-vintage-and-volume/) helps you size a purchase for a voluntary goal or a CORSIA obligation.",
      "If you are sourcing units in India, our guide to [buying CORSIA carbon credits in India](/blog/corsia-carbon-credit-india-eligibility-sourcing-guide/) covers eligibility and sourcing.",
    ],
  },
  "selling-and-listing": {
    title: "Selling & Listing Carbon Credits: Seller Guides | CORSIA KB",
    description: "For project developers, aggregators and traders: who can list credits, what you need to list, pricing, forward sales and what buyers check before paying.",
    intro: [
      "Project developers, aggregators and traders use this topic to prepare credits for sale. It answers the questions sellers ask before listing: who is allowed to list, what information and documents are needed, how to set an asking price, how forward sales work and what buyers will check before they pay.",
      "Read [who can list carbon credits](/knowledge-base/who-can-list-credits/) first to see where you fit. [What information you need to list a project](/knowledge-base/information-needed-to-list-a-project/) works as your preparation checklist, and [how to price carbon credits for sale](/knowledge-base/pricing-credits-for-sale/) covers the factors behind an asking price. If your credits are not yet issued, continue with [forward sales and offtake agreements](/knowledge-base/forward-sales-and-offtake-agreements/). End with [what buyers check before buying](/knowledge-base/what-buyers-check-before-buying/), so that your data room is ready when a buyer asks.",
      "When you are ready to sell, our guide on [how you get paid for carbon credits](/blog/how-do-you-get-paid-for-carbon-credits/) explains the payment side.",
    ],
  },
  "project-types": {
    title: "Carbon Project Types: What to Check in Each | CORSIA KB",
    description: "The six kinds of carbon projects on our marketplace, from forestry and renewables to blue carbon, cookstoves, biogas and industry, and what to check in each.",
    intro: [
      "Every carbon credit comes from a project, and the type of project shapes how its credits are measured and what a buyer should ask. This topic suits buyers comparing listings and developers who want to see how their own project type is judged. It covers the six kinds of projects on the marketplace.",
      "The articles follow the marketplace categories: [forestry and agroforestry credits](/knowledge-base/forestry-and-agroforestry-credits/), [renewable energy credits](/knowledge-base/renewable-energy-credits/), [blue carbon credits](/knowledge-base/blue-carbon-credits/), [cookstove and agriculture credits](/knowledge-base/agriculture-and-cookstove-credits/), [waste and biogas credits](/knowledge-base/waste-and-biogas-credits/) and [industrial efficiency credits](/knowledge-base/industrial-efficiency-credits/). Read the one that matches the listing you are looking at, or go through them in order to see how the quality questions change from trees and coastal soils to stoves, methane and factories.",
      "For the steps every project goes through before its credits exist, see our guide to [how carbon credits are created](/blog/how-are-carbon-credits-created/).",
    ],
  },
  "corsia-for-airlines": {
    title: "CORSIA for Airlines: Coverage, Units, Calendar | CORSIA KB",
    description: "Practical CORSIA guides for airline teams: what the scheme asks of an operator, whether you are covered, checking eligible units and the yearly rhythm.",
    intro: [
      "Airline teams working on CORSIA will find the practical basics here. The topic is written for managers, fuel and emissions teams and anyone who buys units for an operator, and it answers four questions: what CORSIA asks of an airline, whether your operation is covered, how to check that units are eligible and how the work spreads across a year.",
      "Start with [CORSIA explained for airline management](/knowledge-base/corsia-explained-for-airlines/), a one-page brief for decision makers. Then run the five tests in [is your airline covered by CORSIA?](/knowledge-base/is-your-airline-covered-by-corsia/). Before paying for any units, work through [the eligible units checklist for airlines](/knowledge-base/corsia-eligible-units-checklist/). Finally, use [an airline's yearly compliance rhythm](/knowledge-base/corsia-compliance-calendar/) to plan who owns each step and when it falls.",
      "For the full picture of how airlines meet their obligations, read our guide to [CORSIA compliance](/blog/corsia-compliance/).",
    ],
  },
  "quality-and-registries": {
    title: "Carbon Credit Quality and Registries Explained | CORSIA KB",
    description: "How to judge a carbon credit yourself: registries and serial numbers, standards, additionality and permanence, corresponding adjustments and co-benefits.",
    intro: [
      "Two credits can look alike on a listing and still differ in quality. This topic is for buyers who want to judge a credit themselves rather than rely on a seller's word. It explains where credits are recorded, what standards do, the main quality tests and how the same tonne is kept from being counted twice.",
      "Start with [carbon registries and serial numbers](/knowledge-base/carbon-registries-and-serial-numbers/), because the registry record is the base for every other check. [Carbon standards compared](/knowledge-base/carbon-standards-compared/) explains how Verra, Gold Standard, GCC and others differ in practice. [Additionality, permanence and leakage](/knowledge-base/additionality-permanence-and-leakage/) covers the three quality tests in plain language, and [corresponding adjustments made simple](/knowledge-base/corresponding-adjustments-made-simple/) explains authorisation and claims. Finish with [SDGs and co-benefits](/knowledge-base/sdgs-and-co-benefits/), on how much weight to give the SDG tiles on a listing.",
      "For how the main programmes set their rules, see our guide to [carbon credit standards](/blog/carbon-credits-standards/).",
    ],
  },
  reference: {
    title: "Carbon Credit Glossary and FAQ | CORSIA Knowledge Base",
    description: "Plain definitions of the carbon credit and CORSIA terms used on this site, plus answers to the questions buyers, sellers and airlines ask the desk most.",
    intro: [
      "Keep this topic open while you read the rest of the site. It is for anyone who meets an unfamiliar term in a listing, a project document or CORSIA work, and for readers who want quick answers before they contact the desk. Both articles are short and easy to search.",
      "The [carbon credit glossary](/knowledge-base/carbon-credit-glossary/) gives short, plain definitions grouped by theme, with links to the longer articles that explain each idea in depth. The [marketplace FAQ](/knowledge-base/marketplace-faq/) answers the questions we hear most about browsing listings, indicative prices, project documents, retirement certificates, listing your own credits and CORSIA. Use the glossary when a word is unclear, and the FAQ when you want to know how something works on this desk.",
      "If you are starting from the very beginning, read [what is a carbon credit](/blog/what-is-carbon-credit-meaning-types-and-how-it-works/) first.",
    ],
    // Glossary entries have no anchors of their own, so each term links to its glossary section.
    terms: [
      ["Carbon credit", "the-basics"], ["tCO₂e", "the-basics"], ["Additionality", "quality-tests"], ["Permanence", "quality-tests"],
      ["Double counting", "quality-tests"], ["Serial number", "registries-and-transactions"], ["Retirement", "registries-and-transactions"], ["Vintage", "buying-and-selling"],
    ],
  },
};
const topicArticles = (t) => kb.filter((a) => a.section === t.section);
const topicRelated = (t) => cardInsights.filter((a) => t.related.test(a.slug)).slice(0, 6);
const readMins = (md) => Math.max(1, Math.round(md.replace(/[#*_>|`\-\[\]()!]/g, " ").split(/\s+/).filter(Boolean).length / 230));
const topicIcon = (t, cls = "kbt-ico") => `<span class="${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[t.icon]}</svg></span>`;

function topicCard(t, i) {
  const list = topicArticles(t);
  return `<a class="kbt-card reveal" href="/knowledge-base/topic/${t.slug}/">
  <div class="kbt-card__top">${topicIcon(t)}<span class="kbt-card__n">${String(i + 1).padStart(2, "0")}</span></div>
  <h3>${esc(t.section)}</h3>
  <p>${esc(t.blurb)}</p>
  <ul>${list.slice(0, 3).map((a) => `<li>${esc(a.title.split(":")[0])}</li>`).join("")}</ul>
  <span class="kbt-card__foot"><span>${list.length} article${list.length === 1 ? "" : "s"}</span><span class="kbt-card__go">View all <span aria-hidden="true">→</span></span></span>
</a>`;
}


// ---------------------------------------------------------------- marketplace
function marketplace() {
  const cats = ["All", ...Object.keys(categories)];
  const count = (c) => (c === "All" ? projects.length : projects.filter((p) => p.category === c).length);
  const countries = [...new Set(projects.map((p) => p.country))].sort();
  const vintages = [...new Set(projects.flatMap((p) => lotsOf(p).map((l) => String(l.vintage))))].sort().reverse();
  const verifiedCorsia = verifiedProjects.filter((p) => p.corsiaLabel === "labelled").length;
  // What the compare view shows for each listing; read by main.js.
  const compareData = Object.fromEntries(projects.map((p) => [p.slug, { name: p.name, url: `/marketplace/${p.slug}/`, sample: isSample(p), rows: [["Category", esc(p.category)], ["Host country", esc(p.country)], ["Methodology", esc(p.methodology)], ...dealRows(p)] }]));
  const body = `
${phead({
  crumbs: [{ label: "Marketplace" }],
  img: PHOTOS.marketplace,
  eyebrow: verifiedProjects.length ? `<span class="n">${verifiedProjects.length}</span> verified listings · ${fmt(totalVolume)} tCO₂e available` : "Sample listings · ask us for current availability",
  title: "Carbon credits you can <em class=\"it\">check before you buy.</em>",
  lede: "These sample listings show the format we use: registry, methodology and vintage up front. Names, volumes and prices are illustrative and are not an offer to sell. Ask us for similar credits and we confirm current availability and eligibility in writing.",
})}
<div id="market" data-view="grid">
  <div class="mk-bar"><div class="wrap">
    <div class="chips" role="group" aria-label="Category">${cats.map((c) => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === "All"}">${esc(c)} <span>${count(c)}</span></button>`).join("")}</div>
    <div class="mk-tools">
      <label class="search"><span class="sr-only">Search projects</span>${searchIcon}<input id="mk-q" class="field" type="search" placeholder="Search name, country, methodology"></label>
      <select id="mk-reg" class="field" aria-label="Registry"><option value="">All registries</option>${registries.map((r) => `<option>${esc(r)}</option>`).join("")}</select>
      <select id="mk-status" class="field" aria-label="Delivery"><option value="">Any delivery</option><option>Spot</option><option>Issued</option><option>Forward</option></select>
      <select id="mk-sort" class="field" aria-label="Sort">
        <option value="featured">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
        <option value="volume-desc">Volume: largest</option><option value="vintage">Vintage: newest</option><option value="name">Name A–Z</option>
      </select>
      <div class="viewtoggle" role="group" aria-label="View"><button data-view="grid" aria-pressed="true">Grid</button><button data-view="list" aria-pressed="false">Table</button></div>
    </div>
    <div class="mk-tools mk-tools--more">
      <select id="mk-corsia" class="field" aria-label="CORSIA Phase 1 label"><option value="">Any CORSIA status</option>${Object.entries(CORSIA_LABEL).map(([k, v]) => `<option value="${k}">CORSIA: ${v}</option>`).join("")}<option value="unconfirmed">CORSIA: ${NC}</option></select>
      <select id="mk-loa" class="field" aria-label="Letter of Authorization"><option value="">Any LoA status</option>${Object.entries(LOA_STATUS).map(([k, v]) => `<option value="${k}">LoA: ${v}</option>`).join("")}<option value="unconfirmed">LoA: ${NC}</option></select>
      <select id="mk-country" class="field" aria-label="Host country"><option value="">All host countries</option>${countries.map((c) => `<option>${esc(c)}</option>`).join("")}</select>
      <select id="mk-vintage" class="field" aria-label="Vintage"><option value="">Any vintage</option>${vintages.map((v) => `<option>${v}</option>`).join("")}</select>
      <label class="mk-minvol"><span>Min. volume</span><input id="mk-minvol" class="field" type="number" min="0" step="1000" inputmode="numeric" placeholder="tCO₂e"></label>
    </div>
  </div></div>
  <div class="wrap">
    <div class="mk-summary"><span>Showing <b id="mk-count">${projects.length}</b> listings</span><span>${verifiedProjects.length ? "Prices in USD per tCO₂e" : "Sample listings · example prices in USD per tCO₂e"}</span></div>
    ${verifiedCorsia ? "" : `<div class="mk-corsia-note"><p><b>We source CORSIA Phase 1 units on request.</b> ${verifiedProjects.length ? "None of the verified listings below is CORSIA labelled yet." : "Every listing below is a sample that shows our format, not stock."} Tell us the volume, first lot and date you need, and we confirm real, eligible lots in writing.</p><a class="btn btn--sm" href="/quote/">Get a CORSIA quote ${arrow}</a></div>`}
    <h2 class="sr-only">All projects</h2>
    <div class="grid-cards">${projects.map((p, i) => `<div class="pitem">${projectCard(p, i, i < 3)}<div class="pitem__act"><button type="button" class="cmp-toggle" data-slug="${p.slug}" aria-pressed="false">Compare</button><a class="pitem__quote" href="/quote/?listing=${p.slug}">Get a CORSIA quote</a></div></div>`).join("")}</div>
    <div class="table-scroll"><table class="mk-table">
      <thead><tr><th>Project</th><th>Category</th><th>Registry</th><th>Methodology</th><th>Vintage</th><th>Delivery</th><th>CORSIA label</th><th class="num">Volume</th><th class="num">$/tCO₂e</th><th><span class="sr-only">Compare</span></th></tr></thead>
      <tbody>${projects.map((p, i) => `<tr data-href="/marketplace/${p.slug}/" data-i="${i}" data-cat="${esc(p.category)}" data-reg="${esc(p.registry)}" data-status="${p.status}" data-price="${p.price}" data-vol="${p.volume}" data-vintage="${p.vintage}" data-vintages="${lotsOf(p).map((l) => l.vintage).join(" ")}" data-corsia="${corsiaKey(p)}" data-loa="${loaKey(p)}" data-country="${esc(p.country)}" data-slug="${p.slug}" data-name="${esc(p.name)}" data-search="${searchText(p)}">
        <td><a href="/marketplace/${p.slug}/">${esc(p.name)}</a><span class="sub">${isSample(p) ? "Sample listing" : showDeveloper(p) ? esc(p.developer) : "Verified listing"} · ${esc(p.country)}</span></td>
        <td>${esc(p.category)}</td><td>${esc(p.registry)}</td><td class="mono small">${esc(p.methodology)}</td><td class="mono">${p.vintage}</td>
        <td><span class="pill pill--${p.status}">${p.status}</span></td><td class="small">${CORSIA_LABEL[p.corsiaLabel] || NC}</td><td class="num">${fmt(p.volume)}</td><td class="num">${p.price.toFixed(2)}</td><td><button type="button" class="cmp-toggle cmp-toggle--sm" data-slug="${p.slug}" aria-pressed="false">Compare</button></td></tr>`).join("")}</tbody>
    </table></div>
    <div class="empty"><p class="h3">No listings match those filters</p><p>Try another filter, or <button id="mk-reset" class="link" style="background:none;border:0;cursor:pointer">clear all filters</button>.</p><p class="empty__corsia" hidden>We source CORSIA Phase 1 units on request. <a href="/quote/">Get a CORSIA quote</a>.</p></div>
  </div>
  <div class="cmp-bar" hidden><div class="wrap"><span><b id="cmp-n">0</b> of 3 selected</span><button type="button" class="btn btn--sm" id="cmp-open">Compare</button><button type="button" class="link" id="cmp-clear" style="background:none;border:0;cursor:pointer">Clear</button></div></div>
  <dialog class="cmp" id="cmp" aria-labelledby="cmp-title"><div class="cmp__head"><h2 class="h3" id="cmp-title">Compare listings</h2><button type="button" class="cmp__close" id="cmp-close" aria-label="Close">×</button></div><div class="cmp__body" id="cmp-body"></div></dialog>
  <script type="application/json" id="mk-data">${JSON.stringify(compareData).replace(/</g, "\\u003c")}</script>
</div>

<section class="section"><div class="wrap">
  <div class="sides">
    <div class="side">
      <p class="eyebrow">Can’t see what you need?</p>
      <h2 class="h3">Tell us what you’re looking for.</h2>
      <p>Share the volume, the programmes and vintages you accept, any CORSIA or Article 6 conditions, and anything you want to avoid. We check listed and unlisted supply and explain each match.</p>
      <div class="actions"><a class="btn" href="${site.intake.buy}" target="_blank" rel="noopener">Post a buy requirement ${arrow}</a></div>
    </div>
    <div class="side">
      <p class="eyebrow">Have credits to sell?</p>
      <h2 class="h3">List your project and lots.</h2>
      <p>Give us the project details once: registry ID, methodology, host country and where authorisation stands. Then add each lot with its vintage, quantity and asking price.</p>
      <div class="actions"><a class="btn" href="${site.intake.sell}" target="_blank" rel="noopener">List inventory ${arrow}</a><a class="btn btn--ghost" href="/contact/?topic=sell">Talk to us first</a></div>
    </div>
  </div>
</div></section>
${ctaBand()}`;
  emit("/marketplace/", page({ path: "/marketplace/", breadcrumbs: [{ name: "Marketplace", url: "/marketplace/" }], title: "Carbon Credit Marketplace", description: "Sample carbon credit listings showing how we present forestry, renewable, blue carbon, agriculture, waste and industrial projects. Ask us for current availability.", body }));

  projects.forEach((p) => projectPage(p));
}

function projectPage(p) {
  const similar = projects.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 3);
  const more = similar.length < 3 ? projects.filter((x) => x.slug !== p.slug && !similar.includes(x)).slice(0, 3 - similar.length) : [];
  // A sample listing hides its registry ID, listing ref., developer, issued-to-date figure and buy button.
  const sample = isSample(p);
  const facts = [
    ["Registry", p.registry], ...(sample ? [] : [["Registry ID", p.registryId]]), ["Methodology", p.methodology],
    ["Project type", p.projectType], ["Delivery", p.delivery], ...(sample ? [] : [["Listing ref.", p.projectId]]),
  ];
  const stats = sample
    ? [["Example volume", `${fmt(p.volume)} tCO₂e`], ["Est. annual reductions", `${fmt(p.estAnnual)} tCO₂e`]]
    : [["Available volume", `${fmt(p.volume)} tCO₂e`], ["Issued to date", `${fmt(p.issued)} tCO₂e`], ["Est. annual reductions", `${fmt(p.estAnnual)} tCO₂e`]];
  const similarHref = `/contact/?topic=buy&similar=${p.slug}`;
  const body = `
<div class="pd-hero"><img src="${atW(p.image, 1600)}" srcset="${srcset(p.image, [800, 1200, 1600, 2000])}" sizes="100vw" alt="${esc(photoAlt(p))}" fetchpriority="high">${p.photoIsProject ? "" : `<span class="pd-hero__note">Illustrative photo, not of this project</span>`}</div>
<div class="wrap pd-grid">
  <div>
    <div class="pd-head">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/marketplace/">Marketplace</a><span>/</span><a href="/marketplace/?category=${encodeURIComponent(p.category)}">${esc(p.category)}</a></nav>
      ${sample ? sampleBadge : ""}
      <h1 class="h1">${esc(p.name)}</h1>
      <div class="pd-tags"><span>${esc(p.country)}</span><span class="sep">/</span>${showDeveloper(p) ? `<span>${esc(p.developer)}</span><span class="sep">/</span>` : ""}<span>Vintage ${p.vintage}</span><span class="sep">/</span><span class="pill pill--${p.status}">${p.status}</span></div>
      ${sample ? `<p class="sample-note">This is a sample listing that shows how we present a project. The name, volume and price are illustrative and are not an offer to sell. <a href="${similarHref}">Ask us for similar credits</a> and we will confirm what is currently available.</p>` : ""}
    </div>
    <div class="pd-block">
      <h2>About this project</h2>
      <p>${esc(p.summary)}</p>
      <ol class="hl">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
    </div>
    <div class="pd-block">
      <h2>Verification &amp; standard</h2>
      <div class="facts">${facts.map(([k, v]) => `<div><span class="kv__k">${k}</span><span class="kv__v">${esc(v)}</span></div>`).join("")}</div>
    </div>
    <div class="pd-block">
      <h2>CORSIA and deal details</h2>
      <p class="small">${sample ? "Fields for a real lot. On a sample listing they stay “Not confirmed” until we confirm a specific lot with you in writing." : "Anything marked “Not confirmed” has not yet been checked for this lot."}</p>
      <dl class="deal">${dealRows(p).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
    </div>
    <div class="pd-block">
      <h2>Project statistics</h2>
      <div class="facts">${stats.map(([k, v]) => `<div><span class="kv__k">${k}</span><span class="kv__v">${v}</span></div>`).join("")}</div>
    </div>
    <div class="pd-block">
      <h2>Registry documentation</h2>
      <p>${sample ? "For a real lot, these documents are shared with qualified buyers before any contract is signed." : "Shared with qualified buyers before any contract is signed."} The ${esc(p.registry)} registry, not this desk, is the official record of issuance and retirement.</p>
      <ul class="docs">${DOC_NAMES.map((d) => `<li>${d}<span>${DOC_STATE[(p.documents || {})[d]] || NC}</span></li>`).join("")}</ul>
    </div>
    <div class="pd-block">
      <h2>CORSIA eligibility</h2>
      <p>Being issued by ${esc(p.registry)} is a necessary condition for CORSIA use, not a sufficient one. Eligibility for a given compliance period also depends on the vintage window and on whether the host State has authorised the units with a corresponding adjustment. We confirm the position for ${sample ? "any lot we offer" : "this lot"} in writing before you commit.</p>
      <p><a class="link" href="/knowledge-base/corresponding-adjustments-made-simple/">Corresponding adjustments, made simple ${arrow}</a></p>
    </div>
    <div class="pd-block">
      <h2>Sustainable Development Goals</h2>
      <div class="sdgs">${p.sdgs.map((n) => `<span class="sdg sdg--lg" style="${sdgStyle(n)}"><b>${n}</b>${esc(sdgs[n][0])}</span>`).join("")}</div>
    </div>
  </div>
  <aside id="buy">
    <div class="buybox" data-price="${p.price}" data-max="${p.volume}" data-name="${esc(p.name)}" data-slug="${p.slug}" data-registry="${esc(p.registry)}" data-vintage="${p.vintage}"${sample ? " data-sample" : ""}>
      <div class="buybox__top"><span class="kv__k">${sample ? "Example price" : "Indicative price"}</span><div class="buybox__price">$${p.price.toFixed(2)}<small>/ tCO₂e</small></div></div>
      <dl class="buybox__rows">
        <div><dt>${sample ? "Example volume" : "Available"}</dt><dd>${fmt(p.volume)} t</dd></div>
        <div><dt>Vintage</dt><dd>${p.vintage}</dd></div>
        <div><dt>Registry</dt><dd>${esc(p.registry)}</dd></div>
        <div><dt>Delivery</dt><dd>${esc(p.delivery)}</dd></div>
      </dl>
      ${sample ? "" : `<div class="buybox__calc">
        <label for="bb-qty">Quantity (tCO₂e)</label>
        <input id="bb-qty" class="field" type="number" min="1" max="${p.volume}" step="100" value="${Math.min(1000, p.volume)}">
        <div class="buybox__total"><span class="muted">Estimated total</span><b id="bb-total">—</b></div>
      </div>`}
      <div class="buybox__act">
        ${sample ? `<a id="bb-enquire" class="btn btn--block" href="${similarHref}">Ask for similar credits ${arrow}</a>` : `<a id="bb-enquire" class="btn btn--block" href="/contact/?topic=buy&project=${p.slug}">Request to buy ${arrow}</a>`}
        <a class="btn btn--ghost btn--block" href="/quote/?listing=${p.slug}">Get a CORSIA quote</a>
        <a id="bb-wa" class="btn btn--ghost btn--block" href="${waLink(sample ? `Hi, I'm looking for credits similar to the ${p.name} sample listing.` : `Hi, I'm interested in ${p.name}.`)}" target="_blank" rel="noopener"><span class="btn-wa-ico">${waIcon}</span>Ask on WhatsApp</a>
        <p class="buybox__note">No payment is taken on this site. We confirm availability and share documentation before any contract.</p>
      </div>
    </div>
  </aside>
</div>

<div class="mbar"><div><span class="kv__k">${esc(p.registry)} · ${p.vintage}</span><b class="mono">${p.price.toFixed(2)}</b><small class="muted"> / tCO₂e${sample ? " example" : ""}</small></div><a class="btn btn--sm" href="${sample ? similarHref : "#buy"}">${sample ? "Ask for similar credits" : "Request to buy"}</a></div>
<section class="section section--rule section--paper2"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow">Similar projects</p><h2 class="h2">Also in ${esc(p.category)}</h2></div><a class="btn btn--ghost" href="/marketplace/">Back to marketplace</a></div>
  <div class="grid-cards">${[...similar, ...more].map((x) => projectCard(x)).join("")}</div>
</div></section>
${ctaBand()}`;
  emit(`/marketplace/${p.slug}/`, page({
    path: `/marketplace/${p.slug}/`,
    // Long project names get a shorter pattern so the title stays within 60 characters.
    ...(`${p.name} — ${p.category} Carbon Credits`.length <= 60
      ? { title: `${p.name} — ${p.category} Carbon Credits` }
      : { fullTitle: [`${p.name} Carbon Credits | ${p.category}`, `${p.name} | CORSIA Carbon Credit`].find((t) => t.length <= 60) || p.name }),
    description: sample
      ? `Sample ${p.category.toLowerCase()} listing (${p.country}) showing how we present a project. Illustrative, not an offer to sell. Ask us for similar credits.`
      : `${p.name}${showDeveloper(p) ? ` by ${p.developer}` : ""}, ${p.country}. ${p.summary} ${p.registry}, vintage ${p.vintage}, ${p.price.toFixed(2)}/tCO₂e.`,
    // Sample listings stay live but are kept out of search results and the sitemap.
    noindex: sample,
    ogImage: p.image,
    breadcrumbs: [{ name: "Marketplace", url: "/marketplace/" }, { name: p.name, url: `/marketplace/${p.slug}/` }],
    body,
  }));
}

// ---------------------------------------------------------------- services
function services() {
  const sec = (k) => {
    const s = service.sections.find((x) => x.key === k);
    if (!s) throw new Error(`corsia-service.json: missing section "${k}"`);
    return s;
  };
  const intro = sec("intro");
  const req = sec("requires");
  const buyers = sec("buyers");
  const sellers = sec("sellers");
  const crit = sec("criteria");
  const progs = sec("programmes");
  const india = sec("india");
  const how = sec("how");
  const faq = sec("faq");
  const noLinks = (arr) => arr.filter((p) => !/^\[.*\]\(https:\/\/carboncredit/.test(p));
  const splitDash = (s) => { const i = s.indexOf(" — "); return i > 0 ? [s.slice(0, i), s.slice(i + 3)] : [s, ""]; };
  const phases = req.numbered.slice(0, 4).map((t) => {
    const [h, d] = splitDash(t);
    const m = h.match(/^(.*?),\s*(\d{4}.*)$/);
    return { name: m ? m[1] : h, yrs: m ? m[2].replace(" to ", "–") : "", d };
  });
  const CRITERIA = [
    ["Additional", "The reduction would not have happened without the revenue from the credit."],
    ["Real &amp; measurable", "Quantified conservatively under an approved methodology."],
    ["Permanent", "Reversal risk addressed through a buffer pool or an equivalent mechanism."],
    ["Independently verified", "Checked by an accredited third-party verification body."],
    ["Not double counted", "The host State applies a corresponding adjustment to its own inventory."],
    ["Eligible vintage", "Inside the vintage window the ICAO Council sets for the compliance period."],
    ["No net harm", "Does not contravene host-State law or social and environmental safeguards."],
    ["Traceable", "Held in a registry with unique serial numbers and a clear cancellation record."],
  ];
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const supporting = [
    ["socio-economic-baseline-surveys", "Socio-economic & baseline surveys", "Household, baseline and endline surveys — the field data cookstove, agriculture and community projects need for monitoring."],
    ["statistical-research-data-analysis", "Statistical data analysis", "Sampling design and statistical analysis for monitoring reports, usage surveys and verification queries."],
    ["air-quality-analysis", "Air quality analysis", "Ambient and stack monitoring data validation, NAAQS compliance statistics and trend analysis."],
    ["aermod-air-dispersion-modelling", "AERMOD dispersion modelling", "Regulatory air dispersion modelling for industrial sources and airport hubs, delivered white-label."],
    ["eia-data-analysis-outsourcing", "EIA data analysis", "Baseline air, water, noise, soil and ecology data turned into regulator-ready tables and interpretation."],
    ["water-effluent-dispersion-modelling", "Water & effluent modelling", "Mixing-zone, thermal plume and outfall studies for discharge consents and EIA."],
  ];

  const body = `
${phead({
  crumbs: [{ label: "CORSIA Services" }],
  img: PHOTOS.services,
  eyebrow: "Advisory for operators &amp; developers",
  title: "CORSIA carbon credit <em class=\"it\">services</em>",
  lede: esc(service.shortDescription),
  extra: `<div class="hero__actions"><a class="btn" href="${site.intake.home}" target="_blank" rel="noopener">Apply as a buyer or seller ${arrow}</a><a class="btn btn--ghost" href="/calculator/">Estimate your requirement</a></div>`,
})}

<section class="section"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">01</span> Overview</p><h2 class="h2">${esc(intro.heading)}</h2></div></div>
  <div class="two-col-text">${noLinks(intro.paragraphs).map((p) => `<p>${inline(p)}</p>`).join("")}</div>
</div></section>

<section class="section section--rule section--paper2"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">02</span> The scheme</p><h2 class="h2">${esc(req.heading)}</h2><p class="lede">${inline(req.paragraphs[0])}</p></div></div>
  <div class="timeline">${phases.map((ph) => `<div><span class="yr">${esc(ph.yrs)}</span><b>${esc(ph.name)}</b><p>${esc(cap(ph.d))}</p></div>`).join("")}</div>
  <p class="muted" style="margin-top:36px;max-width:70ch">${esc(req.numbered[4].replace(/^Throughout — /, "Throughout: "))}</p>
</div></section>

<section class="section section--rule"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">03</span> What we do</p><h2 class="h2">Services, by side of the market</h2></div></div>
  <div class="svc-cols">
    <div class="svc-col" id="buyers"><p class="eyebrow">Aircraft operators &amp; buyers</p><h3>Compliance, with the procurement problem solved</h3>${buyers.paragraphs.map((p) => `<p>${inline(p)}</p>`).join("")}<ol class="numlist">${buyers.bullets.map((b) => `<li><span>${inline(b)}</span></li>`).join("")}</ol>
      <p style="margin-top:24px"><a class="btn" href="${site.intake.buy}" target="_blank" rel="noopener">Post a buy requirement ${arrow}</a></p></div>
    <div class="svc-col" id="sellers"><p class="eyebrow">Project developers &amp; sellers</p><h3>Authorisation first, before you spend</h3>${sellers.paragraphs.map((p) => `<p>${inline(p)}</p>`).join("")}<ol class="numlist">${sellers.bullets.map((b) => `<li><span>${inline(b)}</span></li>`).join("")}</ol>
      <p style="margin-top:24px"><a class="btn" href="${site.intake.sell}" target="_blank" rel="noopener">List your project ${arrow}</a></p></div>
  </div>
</div></section>

<section class="section section--forest"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">04</span> Unit-level criteria</p><h2 class="h2">${esc(crit.heading)}</h2><p class="lede">${inline(crit.paragraphs[0])}</p></div></div>
  <div class="criteria">${CRITERIA.map(([h, d], i) => `<div><span class="n">${String(i + 1).padStart(2, "0")}</span><b>${h}</b><p>${d}</p></div>`).join("")}</div>
</div></section>

<section class="section"><div class="wrap split">
  <div><p class="eyebrow"><span class="n">05</span> Programmes</p><h2 class="h2" style="margin:18px 0 20px">${esc(progs.heading)}</h2><div class="prose">${progs.paragraphs.map((p) => `<p>${inline(p)}</p>`).join("")}</div></div>
  <div><p class="eyebrow"><span class="n">06</span> India</p><h2 class="h2" style="margin:18px 0 20px">${esc(india.heading)}</h2><div class="prose">${india.paragraphs.map((p) => `<p>${inline(p)}</p>`).join("")}</div></div>
</div></section>

<section class="section section--rule section--paper2"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">07</span> Approach</p><h2 class="h2">How we work</h2></div></div>
  <div class="two-col-text" style="margin-bottom:40px">${how.paragraphs.map((p) => `<p>${inline(p.replace(/DSTechnoverse/g, "we"))}</p>`).join("")}</div>
  <div class="values">${how.bullets.map((b) => { const [h, d] = splitDash(b); return `<div><b>${esc(h.replace(/,$/, ""))}</b><p>${esc(d || "")}</p></div>`; }).join("")}</div>
</div></section>

<section class="section section--rule"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">08</span> Supporting services</p><h2 class="h2">The data work carbon accounting depends on</h2><p class="lede">Delivered by the wider DSTechnoverse environmental analytics team.</p></div></div>
  <div class="support">${supporting.map(([slug, t, d]) => `<a href="https://dstechnoverse.com/services/${slug}" target="_blank" rel="noopener"><b>${t}</b><p>${d}</p><span class="ext">dstechnoverse.com ↗</span></a>`).join("")}</div>
</div></section>

<section class="section section--rule section--paper2"><div class="wrap split">
  <div><p class="eyebrow"><span class="n">09</span> FAQ</p><h2 class="h2" style="margin-top:18px">Questions operators and developers ask</h2><p class="lede" style="margin-top:18px">More in the <a href="/knowledge-base/marketplace-faq/">full CORSIA FAQ</a>.</p></div>
  <div class="faq">${faq.paragraphs.map((p) => { const i = p.indexOf("? "); return i < 0 ? "" : `<details><summary>${esc(p.slice(0, i + 1))}</summary><p>${inline(p.slice(i + 2))}</p></details>`; }).join("")}</div>
</div></section>
${ctaBand()}`;

  emit("/services/", page({
    breadcrumbs: [{ name: "CORSIA Services", url: "/services/" }],
    path: "/services/",
    title: "CORSIA Carbon Credit Services",
    description: service.shortDescription,
    ogImage: AVIATION_IMG,
    body,
    jsonld: {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: faq.paragraphs.filter((p) => p.includes("? ")).map((p) => {
        const i = p.indexOf("? ");
        return { "@type": "Question", name: p.slice(0, i + 1), acceptedAnswer: { "@type": "Answer", text: p.slice(i + 2).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") } };
      }),
    },
  }));
}

// ---------------------------------------------------------------- calculator
function calculator() {
  const body = `
${phead({
  crumbs: [{ label: "Calculator" }],
  img: PHOTOS.calculator,
  eyebrow: "CORSIA offsetting estimator",
  title: "Estimate your offsetting requirement",
  lede: "A first-pass estimate using the CORSIA fuel conversion factors and the growth factor you enter. It is not a compliance calculation — your verified Annual Emissions Report and ICAO’s published factors govern.",
})}
<section class="section section--tight"><div class="wrap">
  <div class="calc" id="calc">
    <div class="calc__in">
      <span class="flabel">Emissions input</span>
      <div class="seg" role="group" aria-label="Input method"><button data-mode="fuel" aria-pressed="true">From fuel burned</button><button data-mode="co2" aria-pressed="false">From CO₂ directly</button></div>
      <div id="c-fuel-wrap" class="frow">
        <div class="fgroup"><label for="c-fuel">Fuel on in-scope international routes (tonnes)</label><input id="c-fuel" class="field" type="number" min="0" step="100" value="120000"></div>
        <div class="fgroup"><label for="c-fueltype">Fuel type</label><select id="c-fueltype" class="field"><option value="jet">Jet-A / Jet-A1 (3.16 tCO₂/t)</option><option value="avgas">AvGas / Jet-B (3.10 tCO₂/t)</option></select></div>
      </div>
      <div id="c-co2-wrap" class="fgroup hidden"><label for="c-co2">CO₂ emissions on in-scope routes (tonnes)</label><input id="c-co2" class="field" type="number" min="0" step="1000" value="379200"></div>
      <div class="frow">
        <div class="fgroup"><label for="c-gf">Growth factor for the year (%)</label><input id="c-gf" class="field" type="number" min="0" max="100" step="0.01" value="5"><p class="hint">Illustrative. Use ICAO’s published sectoral growth factor for the compliance year.</p></div>
        <div class="fgroup"><label for="c-saf">Eligible-fuel reduction claimed (tCO₂)</label><input id="c-saf" class="field" type="number" min="0" step="100" value="0"><p class="hint">Emissions reductions from CORSIA Eligible Fuels, if any.</p></div>
      </div>
      <div class="frow">
        <div class="fgroup"><label for="c-price">Assumed unit price (USD / tCO₂e)</label><input id="c-price" class="field" type="number" min="0" step="0.5" value="18"><p class="hint">Eligible units trade at a premium to general voluntary credits.</p></div>
        <div class="fgroup"><label for="c-fx">USD → INR rate</label><input id="c-fx" class="field" type="number" min="0" step="0.1" value="84"></div>
      </div>
    </div>
    <div class="calc__out" aria-live="polite">
      <p class="eyebrow">Estimate</p>
      <div class="out-big"><div class="k">Units to cancel</div><div class="v" id="o-net">—</div></div>
      <div class="out-row"><span>In-scope CO₂ emissions</span><b id="o-em">—</b></div>
      <div class="out-row"><span>Requirement before fuel reductions</span><b id="o-gross">—</b></div>
      <div class="out-row"><span>Eligible-fuel reduction</span><b id="o-saf">—</b></div>
      <div class="out-row"><span>Indicative cost</span><b id="o-cost">—</b></div>
      <div class="out-row"><span></span><b id="o-cost-inr" style="color:var(--on-forest-2)">—</b></div>
      <p id="o-threshold" class="hidden" style="margin:18px 0 0;color:var(--brass-soft);font-size:.9rem">Below 10,000 tCO₂ a year from international flights, operators are outside CORSIA’s offsetting requirements. Check your position before relying on this.</p>
      <div class="formula">requirement = emissions × growth factor − eligible-fuel reductions<br>emissions = fuel (t) × fuel conversion factor</div>
      <p style="margin-top:24px;display:flex;gap:10px;flex-wrap:wrap"><a id="o-wa" class="btn btn--light" href="#" target="_blank" rel="noopener">Get a proper assessment ${arrow}</a><a class="btn btn--line-light" href="/knowledge-base/corsia-explained-for-airlines/">CORSIA explained for airlines</a></p>
    </div>
  </div>
</div></section>
<section class="section section--rule section--tight"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow">What this leaves out</p><h2 class="h2">Why the real number will differ</h2></div></div>
  <div class="values">
    <div><b>Route scope</b><p>Only flights between participating States count, and participation changes by year. Your emissions on covered routes may be well below total international emissions.</p></div>
    <div><b>Sectoral vs individual</b><p>From 2033, 15% of the requirement is calculated on your own growth and 85% on the sector’s. Until then it is all sectoral. This estimator uses a single factor.</p></div>
    <div><b>Verified data</b><p>The obligation is built on your verified Annual Emissions Report and the monitoring method in your approved Emissions Monitoring Plan.</p></div>
    <div><b>Unit eligibility</b><p>Only CORSIA Eligible Emissions Units with the right vintage and a corresponding adjustment discharge the obligation.</p></div>
  </div>
</div></section>
${ctaBand()}`;
  emit("/calculator/", page({ path: "/calculator/", breadcrumbs: [{ name: "Calculator", url: "/calculator/" }], title: "CORSIA Offsetting Requirement Calculator", description: "Estimate your CORSIA offsetting requirement from fuel burned or CO₂ emissions, growth factor and eligible-fuel reductions — with an indicative cost in USD and INR.", body }));
}

// ---------------------------------------------------------------- knowledge base
function knowledgeBase() {
  const body = `
${phead({
  crumbs: [{ label: "Knowledge Base" }],
  img: PHOTOS.kb,
  eyebrow: `<span class="n">${kb.length}</span> reference articles`,
  title: "The CORSIA <em class=\"it\">knowledge base</em>",
  lede: "Practical guides for buying and selling carbon credits on this marketplace, judging project quality, and meeting CORSIA as an airline.",
  extra: `<div class="kb-search"><label class="sr-only" for="kb-search">Search the knowledge base</label>${searchIcon}<input id="kb-search" type="search" placeholder="Search — e.g. corresponding adjustment, vintage, DGCA" autocomplete="off" data-index="/search-index.json"><ul id="kb-results" class="kb-results"></ul></div>`,
})}
<section class="section section--tight"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">${KB_TOPICS.length}</span> topics</p><h2 class="h2">Browse by topic</h2><p class="lede">Pick a part of the scheme. Each topic opens its own page with every article on it, in reading order.</p></div></div>
  <div class="kbt-grid">${KB_TOPICS.map((t, i) => topicCard(t, i)).join("")}</div>
</div></section>
<section class="section section--rule section--tight"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow">New to CORSIA?</p><h2 class="h2">Start here</h2><p class="lede">Three articles, read in this order, give you the whole scheme in about twenty minutes.</p></div></div>
  <ol class="kb-path">${["using-the-marketplace", "reading-a-carbon-credit-listing", "buying-carbon-credits-step-by-step"].map((s, i) => { const a = kb.find((x) => x.slug === s); return a ? `<li><a href="/knowledge-base/${a.slug}/"><span class="kb-path__n">Step ${i + 1}</span><b>${esc(a.title.split(":")[0])}</b><span class="kb-path__x">${esc(a.excerpt)}</span><span class="kb-path__m">${readMins(a.body)} min read →</span></a></li>` : ""; }).join("")}</ol>
</div></section>
<section class="section section--rule section--paper2"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow">Go further</p><h2 class="h2">Latest from the blog</h2><p class="lede">Longer pieces on buying, selling and compliance.</p></div><a class="btn btn--ghost" href="/blog/">Read the blog ${arrow}</a></div>
  <div class="acards">${cardInsights.slice(0, 3).map((a) => articleCard(a, "blog")).join("")}</div>
</div></section>
${ctaBand()}`;
  emit("/knowledge-base/", page({ path: "/knowledge-base/", breadcrumbs: [{ name: "Knowledge Base", url: "/knowledge-base/" }], title: "CORSIA Knowledge Base", description: `A ${kb.length}-article reference on CORSIA: scope, phases, growth factors, MRV, eligible emissions units, corresponding adjustments, registries, eligible fuels, pricing and India.`, body }));

  // One page per topic
  KB_TOPICS.forEach((t, ti) => {
    const list = topicArticles(t);
    const tp = TOPIC_PAGES[t.slug];
    const related = topicRelated(t);
    const prevT = KB_TOPICS[ti - 1], nextT = KB_TOPICS[ti + 1];
    const body = `
<section class="phead kbt-head"><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/knowledge-base/">Knowledge Base</a><span>/</span><span>${esc(t.section)}</span></nav>
  <div class="kbt-head__row">
    ${topicIcon(t, "kbt-ico kbt-ico--lg")}
    <div>
      <p class="eyebrow">Topic ${String(ti + 1).padStart(2, "0")} of ${KB_TOPICS.length} · ${list.length} articles</p>
      <h1 class="h1">${esc(t.section)}</h1>
      ${tp ? `<div class="kbt-intro">${tp.intro.map((p, i) => `<p${i === 0 ? ' class="lede"' : ""}>${inline(p)}</p>`).join("")}</div>` : `<p class="lede">${esc(t.blurb)}</p>`}
    </div>
  </div>
</div></section>
<section class="section section--tight"><div class="wrap kbt-layout">
  <aside class="kbt-side" aria-label="Knowledge base topics">
    <p class="side-label">All topics</p>
    ${KB_TOPICS.map((x) => `<a href="/knowledge-base/topic/${x.slug}/"${x.slug === t.slug ? ' aria-current="page"' : ""}>${topicIcon(x, "kbt-ico kbt-ico--sm")}<span>${esc(x.section)}</span><small>${topicArticles(x).length}</small></a>`).join("")}
    <a class="kbt-side__all" href="/knowledge-base/">← Knowledge base home</a>
  </aside>
  <div>
    ${tp?.terms ? `<div class="kbt-terms"><h2 class="h3">Most-searched terms</h2><div class="chips">${tp.terms.map(([term, anchor]) => `<a class="chip" href="/knowledge-base/carbon-credit-glossary/#${anchor}">${esc(term)}</a>`).join("")}</div></div>` : ""}
    <ol class="kbt-list">${list.map((a, i) => `<li><a href="/knowledge-base/${a.slug}/">
      <span class="kbt-list__n">${String(i + 1).padStart(2, "0")}</span>
      <span class="kbt-list__body"><b>${esc(a.title)}</b><span>${esc(a.excerpt)}</span><small>${readMins(a.body)} min read</small></span>
      <span class="kbt-list__go" aria-hidden="true">→</span>
    </a></li>`).join("")}</ol>
    ${t.slug === "project-types" ? `<div class="kbt-cats"><h2 class="h3">See these projects on the marketplace</h2><div class="chips">${Object.keys(categories).map((c) => `<a class="chip" href="/marketplace/?category=${encodeURIComponent(c)}">${esc(c)} <span>${projects.filter((p) => p.category === c).length}</span></a>`).join("")}</div></div>` : ""}
    ${related.length ? `<div class="kbt-related"><h2 class="h3">Related posts from the blog</h2><div class="kbt-related__grid">${related.map((a) => `<a href="/blog/${a.slug}/"><small>${esc(a.topic)}</small><b>${esc(a.title)}</b></a>`).join("")}</div></div>` : ""}
    <div class="pager">
      ${prevT ? `<a href="/knowledge-base/topic/${prevT.slug}/"><span>← Previous topic</span><b>${esc(prevT.section)}</b></a>` : "<div></div>"}
      ${nextT ? `<a class="next" href="/knowledge-base/topic/${nextT.slug}/"><span>Next topic →</span><b>${esc(nextT.section)}</b></a>` : ""}
    </div>
  </div>
</div></section>
${ctaBand()}`;
    emit(`/knowledge-base/topic/${t.slug}/`, page({
      path: `/knowledge-base/topic/${t.slug}/`,
      title: `${t.section} — CORSIA Knowledge Base`,
      fullTitle: tp?.title,
      description: tp?.description || t.blurb,
      body,
      breadcrumbs: [{ name: "Knowledge Base", url: "/knowledge-base/" }, { name: t.section, url: `/knowledge-base/topic/${t.slug}/` }],
      jsonld: { "@context": "https://schema.org", "@type": "CollectionPage", name: `${t.section} — CORSIA Knowledge Base`, description: tp?.description || t.blurb, url: `${site.url}/knowledge-base/topic/${t.slug}/`, isPartOf: { "@id": `${site.url}/#website` },
        hasPart: list.map((a) => ({ "@type": "TechArticle", headline: a.title, url: `${site.url}/knowledge-base/${a.slug}/` })),
        mainEntity: { "@type": "ItemList", numberOfItems: list.length, itemListElement: list.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.title, url: `${site.url}/knowledge-base/${a.slug}/` })) } },
    }));
  });

  kb.forEach((a, i) => {
    const r = renderMarkdown(a.body);
    const prev = kb[i - 1], next = kb[i + 1];
    const nav = KB_TOPICS.map((t) => `<p class="side-label"><a class="kbnav__topic" href="/knowledge-base/topic/${t.slug}/">${esc(t.section)}</a></p>${topicArticles(t).map((x) => `<a href="/knowledge-base/${x.slug}/"${x.slug === a.slug ? ' aria-current="page"' : ""}>${esc(x.title.split(":")[0])}</a>`).join("")}`).join("");
    const t = topicOf(a.section);
    if (!a.image) a.image = t.photo;
    const body = `
<div class="wrap"><div class="doc-grid" style="padding-top:clamp(28px,4vw,48px)">
  <aside class="kbnav" aria-label="Knowledge base">${nav}</aside>
  <article>
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/knowledge-base/">Knowledge Base</a><span>/</span><a href="/knowledge-base/topic/${t.slug}/">${esc(a.section)}</a></nav>
    <h1 class="h1" style="margin:18px 0 18px">${esc(a.title)}</h1>
    <p class="lede">${esc(a.excerpt)}</p>
    <div class="art-meta"><a class="art-meta__topic" href="/knowledge-base/topic/${t.slug}/">${topicIcon(t, "kbt-ico kbt-ico--xs")}${esc(a.section)}</a><span>${r.minutes} min read</span><span>Article ${String(a.order).padStart(2, "0")} of ${kb.length}</span></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:28px 0 36px">
    <div class="prose">${r.html}</div>
    ${HUB.related(a)}
    <div class="pager">
      ${prev ? `<a href="/knowledge-base/${prev.slug}/"><span>← Previous</span><b>${esc(prev.title)}</b></a>` : "<div></div>"}
      ${next ? `<a class="next" href="/knowledge-base/${next.slug}/"><span>Next →</span><b>${esc(next.title)}</b></a>` : ""}
    </div>
    <div class="callout"><div><h3>Need this applied to your position?</h3><p>We assess operators’ obligations and developers’ eligibility pathways directly.</p></div><a class="btn btn--light" href="/contact/?topic=corsia">Talk to the desk ${arrow}</a></div>
  </article>
  <aside class="toc" aria-label="On this page">${r.toc.length ? `<p class="side-label">On this page</p>${r.toc.map((t) => `<a href="#${t.id}" class="lvl${t.depth}">${esc(t.text)}</a>`).join("")}` : ""}</aside>
</div></div>
<div style="height:80px"></div>`;
    emit(`/knowledge-base/${a.slug}/`, page({
      path: `/knowledge-base/${a.slug}/`, title: a.metaTitle || a.title, description: a.metaDescription || a.excerpt, body, ogType: "article", ogImage: ogCover(a), ogImageAlt: a.title,
      breadcrumbs: [{ name: "Knowledge Base", url: "/knowledge-base/" }, { name: t.section, url: `/knowledge-base/topic/${t.slug}/` }, { name: a.title, url: `/knowledge-base/${a.slug}/` }],
      jsonld: [articleLd(a, `/knowledge-base/${a.slug}/`, "TechArticle", a.section), ...(FAQ_PAGES.has(a.slug) ? [faqLd(a.body)].filter(Boolean) : [])],
    }));
  });
}

// Topic hubs (src/data/topic-hubs.js): members link up to their hub; the hub lists its members.
const postBySlug = (slug) => insights.find((x) => x.slug === slug && !x.canonical);
const hubOf = (slug) => topicHubs.find((h) => h.members.includes(slug));
const hubNote = (a) => { const h = hubOf(a.slug); return h ? `<p class="hub-note">Main guide on this topic: <a href="${h.hub}">${esc(h.label)}</a></p>` : ""; };
const hubList = (a) => {
  const h = topicHubs.find((x) => x.hub === `/blog/${a.slug}/`);
  const items = h ? h.members.map(postBySlug).filter(Boolean) : [];
  return items.length ? `<nav class="hub-list" aria-label="More on ${esc(h.topic)}"><h2 class="h3">More guides on ${esc(h.topic.toLowerCase())}</h2><ul>${items.map((x) => `<li><a href="/blog/${x.slug}/">${esc(x.title)}</a></li>`).join("")}</ul></nav>` : "";
};
for (const h of topicHubs) {
  const hubSlug = h.hub.replace(/^\/blog\/|\/$/g, "");
  if (!insights.some((x) => x.slug === hubSlug)) console.warn(`  Topic hub ${h.hub} is not a blog post`);
  for (const m of h.members) if (!insights.some((x) => x.slug === m)) console.warn(`  Topic hub member ${m} is not a blog post`);
}

// ---------------------------------------------------------------- insights
// CORSIA hub, data pages, questions, questionnaires, downloads and /verify-us/ (src/lib/hub-pages.mjs).
const HUB = makeHub({ page, phead, emit, esc, arrow, site, dateFull, shortDate: (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }), renderMarkdown, SRC, OUT, ctaBand, ORG_ID, PHOTOS });

function insightsPages() {
  const tc = (t) => insights.filter((a) => a.topic === t).length;
  const body = `
${phead({
  crumbs: [{ label: "Blog" }],
  img: PHOTOS.insights,
  eyebrow: insights.length ? `<span class="n">${insights.length}</span> articles` : "New posts coming soon",
  title: "The carbon desk <em class=\"it\">blog</em>",
  lede: "Practical guides on CORSIA compliance, buying and selling credits, pricing, due diligence and India’s carbon market.",
})}
${insights.length ? "" : `<section class="section section--tight"><div class="wrap"><div class="blog-empty">
  ${topicIcon({ icon: "pen" }, "kbt-ico kbt-ico--lg")}
  <h2 class="h2">Our first posts are on their way.</h2>
  <p class="lede">We are writing new guides on buying and selling carbon credits and on CORSIA compliance. Until they are up, the knowledge base covers the essentials.</p>
  <div class="hero__actions"><a class="btn" href="/knowledge-base/">Open the knowledge base ${arrow}</a><a class="btn btn--ghost" href="/marketplace/">Browse the marketplace</a></div>
</div></div></section>`}
${insights.length ? `<section class="section section--tight" id="insights"><div class="wrap">
  <div class="lsearch"><label for="ins-q" class="sr-only">Search the blog</label><input id="ins-q" class="dfilter__in" type="search" placeholder="Search ${insights.length} articles, e.g. letter of authorization, price, India" autocomplete="off"><span id="ins-n" class="small muted" aria-live="polite"></span></div>
  <div class="chips" role="group" aria-label="Topic" style="margin-bottom:40px">
    <button class="chip" data-topic="All" aria-pressed="true">All <span>${insights.length}</span></button>
    ${topics.map((t) => `<button class="chip" data-topic="${esc(t)}" aria-pressed="false">${esc(t)} <span>${tc(t)}</span></button>`).join("")}
  </div>
  <h2 class="sr-only">All articles</h2>
  <div class="acards">${insights.map((a) => articleCard(a, "blog")).join("")}</div>
  <div class="more"><button id="ins-more" class="btn btn--ghost">Load more</button></div>
</div></section>` : ""}
${ctaBand()}`;
  emit("/blog/", page({ path: "/blog/", noindex: insights.length === 0, breadcrumbs: [{ name: "Blog", url: "/blog/" }], title: "Blog", description: "Guides and analysis on CORSIA compliance, carbon credit buying and selling, pricing, due diligence and the Indian carbon market.", body }));

  insights.forEach((a) => {
    const r = renderMarkdown(a.body);
    const related = relatedPosts(a);
    for (const [k, id] of [["author", a.author], ["reviewedBy", a.reviewedBy]]) if (id && !authorById.has(id)) console.warn(`  Post "${a.slug}": ${k} "${id}" is not in src/data/authors.js`);
    const person = postAuthor(a);
    const reviewer = postReviewer(a);
    const reviewLine = reviewer
      ? `<span class="byline-review">Reviewed by <a href="${authorPath(reviewer)}">${esc(reviewer.name)}</a>, ${esc(reviewer.credentials)}</span>${a.reviewedDate ? `<span>Reviewed on ${dateFull(a.reviewedDate)}</span>` : ""}`
      : "";
    const byline = person
      ? `<span class="byline"><img class="byline__photo" src="${person.photoSmall || person.photo}" alt="" width="32" height="32"><span>By <a href="${authorPath(person)}">${esc(person.name)}</a>, ${esc(person.jobTitle)}</span></span>`
      : `<span>By the CORSIA Carbon Credit desk</span>`;
    // "About the author" sits just above the Sources heading, or at the end of the article.
    let prose = r.html;
    if (person) {
      const box = `<aside class="author-box" aria-label="About the author">
  <img class="author-box__photo" src="${person.photo}" alt="${esc(person.name)}" width="88" height="88" loading="lazy">
  <div>
    <p class="author-box__label">About the author</p>
    <p class="author-box__name"><a href="${authorPath(person)}">${esc(person.name)}</a></p>
    <p class="author-box__cred">${esc(person.credentials)}</p>
    <p class="author-box__bio">${esc(person.bio_short)}</p>
    <p class="author-box__links"><a href="${person.linkedin}" rel="noopener" target="_blank">LinkedIn</a><a href="${authorPath(person)}">More articles by ${esc(person.name)}</a></p>
  </div>
</aside>`;
      const m = prose.match(/<h[2-4][^>]*>\s*(?:Sources|References)\b[^<]*<\/h[2-4]>/);
      prose = m ? prose.slice(0, m.index) + box + prose.slice(m.index) : prose + box;
    }
    const body = `
<div class="wrap">
  <header class="art-head" style="max-width:1040px">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/blog/">Blog</a><span>/</span><a href="/blog/?topic=${encodeURIComponent(a.topic)}">${esc(a.topic)}</a></nav>
    <h1 class="h1">${esc(a.title)}</h1>
    ${a.lastReviewed ? `<p class="price-reviewed">Prices last reviewed: <time datetime="${a.lastReviewed}">${reviewedMonth(a.lastReviewed)}</time></p>` : ""}
    <p class="lede">${esc(a.excerpt)}</p>
    <div class="art-meta"><span>${dateLong(a.date)}</span>${a.lastUpdated ? `<span>Last updated: ${dateFull(a.lastUpdated)}</span>` : ""}<span>${r.minutes} min read</span>${byline}${reviewLine}</div>
  </header>
  <div class="doc-grid doc-grid--2">
    <article>
      <div class="art-cover">${coverImg(a)}</div>
      ${hubNote(a)}
      <div class="prose">${prose}</div>
      ${hubList(a)}
      ${HUB.related(a)}
      ${a.tags?.length ? `<div class="tags">${a.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
    </article>
    <aside class="toc" aria-label="On this page">${tocLinks(r.toc)}</aside>
  </div>
</div>
${related.length ? `<section class="section section--rule section--paper2" style="margin-top:80px"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow">Keep reading</p><h2 class="h2">More on ${esc(a.topic)}</h2></div><a class="btn btn--ghost" href="/blog/?topic=${encodeURIComponent(a.topic)}">All ${esc(a.topic)} ${arrow}</a></div>
  <div class="acards">${related.map((x) => articleCard(x, "blog", { noStock: a.noStockPhotos })).join("")}</div>
</div></section>` : ""}
${ctaBand({ photo: !a.noStockPhotos })}`;
    emit(`/blog/${a.slug}/`, page({
      path: `/blog/${a.slug}/`, title: a.metaTitle || a.title, fullTitle: priceFullTitle(a), description: a.metaDescription || a.excerpt, body, ogType: "article", ogImage: ogCover(a), ogImageAlt: a.coverAlt || a.title, canonical: a.canonical, preload: coverPreload(a),
      breadcrumbs: [{ name: "Blog", url: "/blog/" }, { name: a.title, url: `/blog/${a.slug}/` }],
      jsonld: [
        articleLd(a, `/blog/${a.slug}/`, "BlogPosting", a.topic),
        // Posts with `faqSchema: true` get FAQPage built from their ::: accordion blocks.
        ...(a.faqSchema ? [faqLd(a.body)].filter(Boolean) : []),
        // BlogPosting has no reviewedBy, so the review goes on the WebPage node.
        ...(reviewer ? [{ "@context": "https://schema.org", "@type": "WebPage", "@id": `${site.url}/blog/${a.slug}/`, url: `${site.url}/blog/${a.slug}/`, name: a.metaTitle || a.title, reviewedBy: personLd(reviewer), ...(a.reviewedDate ? { lastReviewed: a.reviewedDate } : {}) }] : []),
      ],
    }));
  });
}

// ---------------------------------------------------------------- author pages
// Only published, complete authors get a page (and therefore a sitemap entry).
function authorPages() {
for (const p of authors) {
  if (!liveAuthor(p.id)) continue;
  const posts = insights.filter((a) => postAuthor(a)?.id === p.id).sort((x, y) => y.date.localeCompare(x.date));
  const reviewed = insights.filter((a) => postReviewer(a)?.id === p.id).sort((x, y) => y.date.localeCompare(x.date));
  const years = Number(p.yearsExperience);
  const facts = [p.credentials, Number.isFinite(years) && years > 0 ? `${years} years' experience` : ""].filter(Boolean);
  const body = `
<div class="wrap">
  <header class="art-head" style="max-width:1040px">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/about/">About</a><span>/</span><span>${esc(p.name)}</span></nav>
  </header>
  <section class="author-page">
    <img class="author-page__photo" src="${p.photo}" alt="${esc(p.name)}" width="180" height="180">
    <div>
      <h1 class="h1">${esc(p.name)}</h1>
      <p class="author-page__role">${esc(p.jobTitle)}</p>
      <ul class="author-page__facts">${facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      ${filled(p.bio_long) ? `<div class="prose author-page__bio"><p>${esc(p.bio_long)}</p></div>` : ""}
      ${Array.isArray(p.expertise) && p.expertise.some(filled) ? `<h2 class="author-page__h">Expertise</h2><ul class="tags author-page__tags">${p.expertise.filter(filled).map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
      <p class="author-page__links"><a href="${p.linkedin}" rel="noopener" target="_blank">LinkedIn</a><span>Works for <a href="/about/">${esc(filled(p.worksFor) ? p.worksFor : site.parent.name)}</a></span></p>
    </div>
  </section>
  ${posts.length ? `<section class="author-page__posts"><h2 class="author-page__h">Articles by ${esc(p.name)}</h2><ul>${posts.map((a) => `<li><a href="/blog/${a.slug}/">${esc(a.title)}</a><span>${dateLong(a.date)}</span></li>`).join("")}</ul></section>` : ""}
  ${reviewed.length ? `<section class="author-page__posts"><h2 class="author-page__h">Articles reviewed by ${esc(p.name)}</h2><ul>${reviewed.map((a) => `<li><a href="/blog/${a.slug}/">${esc(a.title)}</a><span>${dateLong(a.date)}</span></li>`).join("")}</ul></section>` : ""}
</div>
${ctaBand()}`;
  const titleFull = `${p.name} – ${p.jobTitle} | ${site.name}`;
  emit(authorPath(p), page({
    path: authorPath(p),
    title: p.name,
    fullTitle: titleFull.length <= 60 ? titleFull : `${p.name} – ${p.jobTitle}`.length <= 60 ? `${p.name} – ${p.jobTitle}` : `${p.name} | ${site.name}`,
    description: p.bio_short,
    body,
    ogType: "profile",
    ogImage: site.url + (p.photoOg || p.photo), // og:image stays JPG/PNG
    breadcrumbs: [{ name: "About", url: "/about/" }, { name: p.name, url: authorPath(p) }],
    jsonld: { "@context": "https://schema.org", "@type": "ProfilePage", url: site.url + authorPath(p), mainEntity: personLd(p) },
  }));
}
}

// ---------------------------------------------------------------- about
function about() {
  // Blog posts and knowledge base articles, counted at build time; pages that canonicalise to
  // another guide are not counted twice.
  const guideCount = kb.length + insights.filter((x) => !x.canonical).length;
  const body = `
${phead({
  crumbs: [{ label: "About" }],
  img: PHOTOS.about,
  eyebrow: `A DSTechnoverse desk · since ${site.parent.founded}`,
  title: "Carbon credits run on data. <em class=\"it\">We start there.</em>",
  lede: "Fuel records, growth factors, unit serial numbers and registry balances decide whether a compliance filing holds up. Getting those numbers right is most of our job.",
})}
<section class="section"><div class="wrap split">
  <div>
    <p class="eyebrow"><span class="n">01</span> Who we are</p>
    <h2 class="h2" style="margin-top:18px">Built inside an environmental data consultancy.</h2>
  </div>
  <div class="prose">
    <p>${esc(site.name)} is the carbon markets desk of <a href="${site.parent.url}" target="_blank" rel="noopener">DSTechnoverse</a>, founded in ${site.parent.founded} in Indore, Madhya Pradesh. Over the last decade DSTechnoverse has grown from a software and digital agency into an environmental data and analytics consultancy — air quality analysis, AERMOD dispersion modelling, EIA data work, socio-economic surveys and statistical analysis — serving ${site.clients} clients.</p>
    <p>That background shapes how we approach carbon credits. We work on both sides of the market: aircraft operators managing CORSIA compliance, companies retiring credits against their claims, and project developers trying to place units with buyers who will actually accept them.</p>
    <p>We are also open about what nobody knows yet. ICAO still revises programme approvals and vintage windows, host governments handle authorisation very differently, and the rules for the second phase are still being negotiated. We tell clients where the ground is firm and where it isn’t.</p>
  </div>
</div></section>

<section class="section section--rule"><div class="wrap split">
  <div>
    <p class="eyebrow"><span class="n">02</span> Experience</p>
    <h2 class="h2" style="margin-top:18px">Carbon markets experience</h2>
  </div>
  <div>
    <div class="prose"><p>Our carbon desk works with environmental science and carbon market specialists on each lot, and draws on the data skills of the wider DSTechnoverse team. We support developers preparing projects for programmes such as Verra and Gold Standard, and we help buyers check whether specific units can be used for CORSIA, which depends on ICAO's list of eligible programmes and on each unit's label and authorisation.</p></div>
    <ul class="xp-cards">
      <li><span class="xp-cards__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON.leaf}</svg></span>Verra (VCS) registration support</li>
      <li><span class="xp-cards__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON.mark}</svg></span>Gold Standard registration support</li>
      <li><span class="xp-cards__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON.plane}</svg></span>CORSIA eligibility and compliance</li>
    </ul>
  </div>
</div></section>

<div class="wrap"><div class="figures figures--${3 + (site.carbonMarketsYears ? 1 : 0) + (verifiedProjects.length ? 1 : 0)}" style="border-top:1px solid var(--line)">
  <div class="figure"><div class="figure__n">${site.parent.founded}</div><div class="figure__l">DSTechnoverse founded, Indore</div></div>
  ${site.carbonMarketsYears ? `<div class="figure"><div class="figure__n">${site.carbonMarketsYears}</div><div class="figure__l">Years in carbon markets</div></div>` : ""}
  <div class="figure"><div class="figure__n">${site.clients}</div><div class="figure__l">Clients across the wider firm</div></div>
  ${verifiedProjects.length ? `<div class="figure"><div class="figure__n">${verifiedProjects.length}</div><div class="figure__l">Verified listings on the marketplace</div></div>` : ""}
  <div class="figure"><div class="figure__n">${guideCount}</div><div class="figure__l">Published guides on carbon markets</div></div>
</div></div>

<section class="section"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">03</span> Principles</p><h2 class="h2">How we work</h2></div></div>
  <div class="values">
    <div><b>Will it work? First.</b><p>Our first answer tells you whether the route you have in mind can work at all, before you pay anyone to pursue it.</p></div>
    <div><b>A written trail</b><p>Every recommendation is written down with its reasons, so it still makes sense to a verifier or auditor years later.</p></div>
    <div><b>Buyers and sellers</b><p>Working with both tells us what supply really exists and what buyers will accept.</p></div>
    <div><b>Risks spelled out</b><p>Vintage, authorisation, approval and price risk are set out in writing, not buried in a footnote.</p></div>
  </div>
</div></section>

<section class="section section--rule section--paper2"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">04</span> People</p><h2 class="h2">The team</h2></div><a class="btn btn--ghost" href="${site.parent.url}/team" target="_blank" rel="noopener">Full DSTechnoverse team ↗</a></div>
  <p class="lede team-intro">Carbon desk profiles, each with qualification, role and LinkedIn link, are added here once the person's details are confirmed.</p>
  <div class="team">${authors.filter((p) => liveAuthor(p.id)).map((p) => `<div class="member"><img src="${p.photo}" alt="${esc(p.name)}" loading="lazy"><div><h3>${esc(p.name)}</h3><p class="role">${esc(p.jobTitle)}</p><p>${esc(p.credentials)}</p><div class="links"><a class="link" href="${p.linkedin}" target="_blank" rel="noopener">LinkedIn</a><a class="link" href="${authorPath(p)}">Articles</a></div></div></div>`).join("")}${site.team.map((m) => `<div class="member"><img src="${m.image}" alt="${esc(m.name)}" loading="lazy"><div><h3>${esc(m.name)}</h3><p class="role">${esc(m.role)}</p><p>${esc(m.bio)}</p><div class="links">${m.links.map((l) => `<a class="link" href="${l.url}" target="_blank" rel="noopener">${l.name}</a>`).join("")}</div></div></div>`).join("")}</div>

  <h3 class="h3 roles-head">Roles on the carbon desk</h3>
  <p class="roles-intro">Each enquiry is handled through these roles. Names, qualifications and photos are added once each person's profile is confirmed.</p>
  <div class="team roles">${deskRoles.filter((r) => !(r.filledBy && liveAuthor(r.filledBy))).map((r) => `<div class="member member--role"><div class="member__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICON[r.icon] || ICON.leaf}</svg></div><div><h3>${esc(r.title)}</h3><p class="role">Profile coming soon</p><p>${esc(r.work)}</p></div></div>`).join("")}</div>
</div></section>

<section class="section section--rule"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">05</span> Offices</p><h2 class="h2">Offices</h2></div></div>
  <p class="lede">We work with aircraft operators, buyers and project developers across India, the Gulf and internationally.</p>
  <div class="offices">${site.offices.map((o) => `
    <div class="office">
      <h3>${esc(o.label)}</h3>
      <ul class="cinfo">
        <li><span class="k">Address</span><span class="v">${o.lines.map(esc).join("<br>")}</span></li>
        <li><span class="k">Phone</span><a href="${o.phoneHref}">${esc(o.phone)}</a></li>
        ${o.email ? `<li><span class="k">Email</span><a href="mailto:${o.email}">${esc(o.email)}</a></li>` : ""}
      </ul>
      <a class="link office__map" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`${o.street}, ${o.city}${o.region ? `, ${o.region}` : ""}${o.postcode ? ` ${o.postcode}` : ""}, ${o.countryName}`)}" target="_blank" rel="noopener">Get directions ↗</a>
    </div>`).join("")}
  </div>
</div></section>
<section class="section section--rule section--paper2" id="company-details"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow"><span class="n">06</span> Company details</p><h2 class="h2">Company details</h2></div><a class="btn btn--ghost" href="/verify-us/">How to verify us ${arrow}</a></div>
  <dl class="kv kv--wide">
    <div><dt>Business</dt><dd>DS Technoverse (DSTechnoverse)</dd></div>
    <div><dt>Legal form</dt><dd>Sole proprietorship</dd></div>
    <div><dt>Proprietor</dt><dd>Shwetam Modi</dd></div>
    ${site.offices.map((o) => `<div><dt>${esc(o.label)}</dt><dd>${o.lines.map(esc).join(", ")}</dd></div>`).join("")}
    <div><dt>Phone</dt><dd><a href="${site.phoneHref}">${esc(site.phone)}</a></dd></div>
    <div><dt>Email</dt><dd><a href="mailto:${site.email}">${esc(site.email)}</a></dd></div>
  </dl>
  <p class="small muted" style="margin-top:16px">We introduce buyers and sellers and check units against public registry records. We do not hold carbon credits or client money.</p>
</div></section>
${ctaBand()}`;
  emit("/about/", page({
    path: "/about/", breadcrumbs: [{ name: "About", url: "/about/" }], title: "About", body,
    description: `${site.name} is the carbon markets desk of DSTechnoverse, an environmental data and analytics consultancy in Indore founded in ${site.parent.founded}.`,
    jsonld: { "@context": "https://schema.org", "@type": "AboutPage", "@id": `${site.url}/about/#webpage`, url: `${site.url}/about/`, name: `About ${site.name}`, mainEntity: { "@id": ORG_ID } },
  }));
}

// ---------------------------------------------------------------- contact
function contact() {
  const projMap = Object.fromEntries(projects.map((p) => [p.slug, p.name]));
  const hq = site.offices[0];
  const wa = waLink("Hi, I'm contacting you from corsiacarboncredit.in about CORSIA / carbon credits.");
  const directions = (o) => `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`${o.street}, ${o.city}${o.region ? `, ${o.region}` : ""}${o.postcode ? ` ${o.postcode}` : ""}, ${o.countryName}`)}`;
  const body = `
${phead({
  crumbs: [{ label: "Contact" }],
  img: PHOTOS.contact,
  eyebrow: "Contact the desk",
  title: "Tell us what you need.",
  lede: "Buying, selling, or working out a CORSIA obligation — describe your position and we’ll respond with an assessment rather than a brochure.",
})}
<section class="section section--tight"><div class="wrap">
  <h2 class="h2">How to reach us</h2>
  <ul class="reach">
    <li><span class="k">Call</span><a href="${hq.phoneHref}">Call ${esc(hq.phone)}</a><p>To talk a requirement through with the desk.</p></li>
    <li><span class="k">WhatsApp</span><a href="${wa}" target="_blank" rel="noopener">WhatsApp ${esc(hq.phone)}</a><p>Quick questions and documents.</p></li>
    <li><span class="k">Email</span><a href="mailto:${hq.email}">${esc(hq.email)}</a><p>Detailed requirements, files and anything you want on record.</p></li>
  </ul>
</div></section>

<section class="section section--tight section--rule"><div class="wrap contact-grid">
  <div>
    <h2 class="h2">Send us your requirement</h2>
    <ul class="cinfo" style="margin-top:24px">
      <li><span class="k">CORSIA units</span><a href="/quote/">Get a CORSIA quote</a><br><a href="/offer-units/">Offer CORSIA units</a></li>
      <li><span class="k">Structured intake</span><a href="${site.intake.buy}" target="_blank" rel="noopener">Post a buy requirement ↗</a><br><a href="${site.intake.sell}" target="_blank" rel="noopener">List inventory ↗</a></li>
    </ul>
  </div>
  <form class="form" id="enquiry" data-email="${site.email}" data-projects="${esc(JSON.stringify(projMap))}" novalidate>
    <div class="fgroup"><label for="f-topic">I want to</label>
      <select id="f-topic" name="topic" class="field">
        <option value="buy">Buy carbon credits</option>
        <option value="corsia">Meet a CORSIA obligation (aircraft operator)</option>
        <option value="sell">Sell credits / list a project</option>
        <option value="develop">Develop a new carbon project</option>
        <option value="question">Ask a question</option>
      </select></div>
    <div class="frow">
      <div class="fgroup"><label for="f-name">Name</label><input id="f-name" name="name" class="field" required autocomplete="name"></div>
      <div class="fgroup"><label for="f-company">Organisation</label><input id="f-company" name="company" class="field" autocomplete="organization"></div>
    </div>
    <div class="frow">
      <div class="fgroup"><label for="f-email">Email</label><input id="f-email" name="email" type="email" class="field" required autocomplete="email"></div>
      <div class="fgroup"><label for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" class="field" autocomplete="tel"></div>
    </div>
    <div class="fgroup"><label for="f-volume">Indicative volume (tCO₂e, optional)</label><input id="f-volume" name="volume" class="field" inputmode="numeric"></div>
    <div class="fgroup"><label for="f-message">Your requirement</label><textarea id="f-message" name="message" class="field" required placeholder="Programmes and vintages you can accept, timing, CORSIA or Article 6 conditions…"></textarea></div>
    <div class="form__actions">
      <button class="btn" type="submit" value="whatsapp"><span class="btn-wa-ico">${waIcon}</span>Send via WhatsApp</button>
      <button class="btn btn--ghost" type="submit" value="email">Send by email</button>
    </div>
    <p class="form__ok">Your message is ready in WhatsApp or your email app — press send there and we’ll reply within one working day.</p>
    <p class="small muted" style="margin:16px 0 0">This form is not stored on this website: it opens WhatsApp or your email app. The <a href="/quote/">quote</a> and <a href="/offer-units/">offer</a> forms are saved and give you a reference number. See our <a href="/privacy/">privacy note</a>.</p>
  </form>
</div></section>

<section class="section section--tight section--rule"><div class="wrap">
  <h2 class="h2">Offices</h2>
  <div class="offices">${site.offices.map((o) => `
    <div class="office">
      <h3>${esc(o.label)}</h3>
      <ul class="cinfo">
        <li><span class="k">Address</span><span class="v">${o.lines.map(esc).join("<br>")}</span></li>
        <li><span class="k">Phone</span><a href="${o.phoneHref}">Call ${esc(o.phone)}</a>${o.whatsapp ? `<br><a href="${wa}" target="_blank" rel="noopener">WhatsApp ${esc(o.phone)}</a>` : ""}</li>
        ${o.email ? `<li><span class="k">Email</span><a href="mailto:${o.email}">${esc(o.email)}</a></li>` : ""}
        ${o.hours ? `<li><span class="k">Hours</span><span class="v">${esc(o.hours.label)}</span></li>` : ""}
      </ul>
      <a class="link office__map" href="${directions(o)}" target="_blank" rel="noopener">Get directions ↗</a>
    </div>`).join("")}
  </div>
</div></section>

<section class="section section--tight section--rule"><div class="wrap">
  <h2 class="h2">What happens next</h2>
  <ol class="next-steps">
    <li>We read your requirement and check whether the route can work.</li>
    <li>We reply with an assessment and any questions.</li>
    <li>If it makes sense, we schedule a call.</li>
  </ol>
</div></section>`;
  emit("/contact/", page({
    path: "/contact/", breadcrumbs: [{ name: "Contact", url: "/contact/" }], title: "Contact", body,
    description: `Contact the ${site.name} desk in Indore — ${site.phone}, ${site.email}.`,
    jsonld: { "@context": "https://schema.org", "@type": "ContactPage", "@id": `${site.url}/contact/#webpage`, url: `${site.url}/contact/`, name: `Contact ${site.name}`, mainEntity: { "@id": ORG_ID } },
  }));
}

// ---------------------------------------------------------------- enquiry forms (quote + offer)
// Fields come from src/lib/enquiry-schema.mjs, which functions/api/enquiry.js also validates against.
function enquiryField(f) {
  if (f.type === "hidden") return `<input type="hidden" name="${f.name}" id="q-${f.name}">`;
  const id = `q-${f.name}`, req = f.required ? " required" : "";
  const hint = f.hint ? `<p class="hint" id="${id}-hint">${esc(f.hint)}</p>` : "";
  const desc = ` aria-describedby="${f.hint ? `${id}-hint ` : ""}${id}-err"`;
  let input;
  if (f.type === "select") input = `<select id="${id}" name="${f.name}" class="field"${req}${desc}><option value="">Choose…</option>${Object.entries(f.options).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>`;
  else if (f.type === "textarea") input = `<textarea id="${id}" name="${f.name}" class="field" maxlength="${f.max}"${req}${desc}></textarea>`;
  else {
    const t = { int: "number", money: "number", date: "date" }[f.type] || f.type;
    const extra = f.type === "int" ? ` min="${f.min}" max="${f.max}" step="1" inputmode="numeric"` : f.type === "money" ? ` min="${f.min}" max="${f.max}" step="0.01" inputmode="decimal"` : f.max ? ` maxlength="${f.max}"` : "";
    input = `<input id="${id}" name="${f.name}" type="${t}" class="field"${extra}${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ""}${req}${desc}>`;
  }
  const wide = f.type === "textarea" || f.name === "signer" ? " fgroup--wide" : "";
  return `<div class="fgroup${wide}"><label for="${id}">${esc(f.label)}${f.required ? "" : ' <span class="muted">(optional)</span>'}</label>${input}${hint}<p class="ferr" id="${id}-err"></p></div>`;
}

function enquiryForm(kind, { submit, second }) {
  const form = FORMS[kind];
  const projMap = Object.fromEntries(projects.map((p) => [p.slug, p.name]));
  return `<form class="form qform" id="qform" data-kind="${kind}" data-wa="${site.whatsapp}" data-email="${site.email}" data-projects="${esc(JSON.stringify(projMap))}" novalidate>
    <p class="qform__about" hidden></p>
    <div class="qform__grid">${form.fields.map((f) => enquiryField({ ...f, hint: f.required ? f.hint : (f.hint || "").replace(/^Optional\.\s*/, "") || undefined })).join("")}</div>
    <div class="hp" aria-hidden="true"><label for="q-website">Leave this empty</label><input id="q-website" name="website" tabindex="-1" autocomplete="off"></div>
    ${TURNSTILE_KEY ? `<div class="cf-turnstile" data-sitekey="${esc(TURNSTILE_KEY)}" data-size="flexible"></div>` : ""}
    <div class="fgroup qform__consent"><label class="check"><input type="checkbox" name="consent" id="q-consent" required aria-describedby="q-consent-err"> <span>I agree that DSTechnoverse may store these details and contact me about this ${kind === "quote" ? "request" : "offer"}, as set out in the <a href="/privacy/#forms">privacy note</a>.</span></label><p class="ferr" id="q-consent-err"></p></div>
    <p class="qform__err" role="alert" hidden></p>
    <div class="form__actions"><button class="btn" type="submit">${submit} ${arrow}</button></div>
    <p class="small muted" style="margin:14px 0 0">No payment is taken on this site.${kind === "quote" ? " A quote is not a contract; we confirm units, documents and terms in writing first." : ""}</p>
  </form>
  <div class="qdone" id="qdone" hidden tabindex="-1">
    <p class="eyebrow">Thank you</p>
    <h2 class="h2">Thank you. Your reference is <span class="mono" id="qdone-ref"></span>.</h2>
    <p id="qdone-ok">We have received your ${kind === "quote" ? "request" : "offer"} and will reply by email within one working day. Quote this reference in any message to us.</p>
    <p id="qdone-send" hidden><b>One more step, please.</b> We could not send the form online just now. Send it to us with one of the buttons below: your details and this reference are already filled in. We reply within one working day.</p>
    <div class="form__actions"><a class="btn" id="qdone-wa" href="#" target="_blank" rel="noopener"><span class="btn-wa-ico">${waIcon}</span><span id="qdone-wa-l">Continue on WhatsApp</span></a><a class="btn btn--ghost" id="qdone-mail" href="#">Send by email</a></div>
    <p class="small muted" style="margin-top:14px">WhatsApp and email open with your details and reference filled in, so you can add documents or questions.</p>
    <div class="qdone__next"><h3 class="h3">Next step</h3><p>${second}</p></div>
  </div>`;
}

function enquiryPages() {
  const turnstile = TURNSTILE_KEY ? `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>` : "";
  const pages = [
    {
      kind: "quote", path: "/quote/", title: "Get a CORSIA quote",
      fullTitle: "Get a CORSIA Quote | CORSIA Carbon Credit",
      description: "Ask for a CORSIA Phase 1 quote: units, first lot, date, registry and delivery. We save your request, give you a reference and reply within one working day.",
      eyebrow: "CORSIA quote", heading: "Get a CORSIA quote.",
      lede: "Tell us how many units you need, the size of the first lot and the date. We check what we can source and reply by email within one working day.",
      submit: "Send quote request",
      second: `For a firm offer we need more detail about your account, KYC and contract terms. When you are ready, <a href="${site.intake.buy}" target="_blank" rel="noopener">complete the full buyer form ↗</a>. It takes longer, so do it after we have spoken.`,
      aside: `<h2 class="h3">What happens next</h2>
      <ol class="next-steps"><li>You get a reference number as soon as you send the form.</li><li>We check CORSIA label, Letter of Authorization and adjustment cover for units that match.</li><li>We reply with what we can source, the documents behind it and the next step.</li></ol>
      <p class="small"><a class="link" href="/offer-units/">Selling units? Offer CORSIA units ${arrow}</a></p>`,
    },
    {
      kind: "offer", path: "/offer-units/", title: "Offer CORSIA units",
      fullTitle: "Offer CORSIA Units for Sale | CORSIA Carbon Credit",
      description: "Offer CORSIA units to our desk: project ID, registry, vintage, volume, label and authorization status, price and validity. You get a reference straight away.",
      eyebrow: "For sellers", heading: "Offer CORSIA units.",
      lede: "Owners and brokers can send us units for buyers who need CORSIA Phase 1 supply. Give us the registry details and your price; we check the public record before we reply.",
      submit: "Send offer",
      second: `To list a full project with documents, <a href="${site.intake.sell}" target="_blank" rel="noopener">use the full seller form ↗</a> after we have reviewed your offer.`,
      aside: `<h2 class="h3">What we check</h2>
      <ol class="next-steps"><li>The project and units on the public registry.</li><li>CORSIA Phase 1 label and Letter of Authorization status.</li><li>That you own the units, or act for the owner.</li></ol>
      <p class="small"><a class="link" href="/quote/">Buying instead? Get a CORSIA quote ${arrow}</a></p>`,
    },
  ];
  for (const pg of pages) {
    const body = `
${phead({ crumbs: [{ label: pg.title }], img: PHOTOS.contact, eyebrow: pg.eyebrow, title: pg.heading, lede: pg.lede })}
<section class="section section--tight"><div class="wrap contact-grid qpage">
  <div>${enquiryForm(pg.kind, pg)}</div>
  <aside class="qaside">${pg.aside}
    <p class="small muted" style="margin-top:22px">Prefer to talk? <a href="${waLink(`Hi, I'm contacting you from corsiacarboncredit.in about ${pg.kind === "quote" ? "a CORSIA quote" : "selling CORSIA units"}.`)}" target="_blank" rel="noopener">WhatsApp ${esc(site.phone)}</a> or <a href="mailto:${site.email}">${esc(site.email)}</a>.</p>
  </aside>
</div></section>
${turnstile}`;
    emit(pg.path, page({
      path: pg.path, breadcrumbs: [{ name: pg.title, url: pg.path }], title: pg.title, fullTitle: pg.fullTitle, description: pg.description, body,
      jsonld: { "@context": "https://schema.org", "@type": "ContactPage", "@id": `${site.url}${pg.path}#webpage`, url: `${site.url}${pg.path}`, name: pg.title, mainEntity: { "@id": ORG_ID } },
    }));
  }
}

// ---------------------------------------------------------------- business pages (Phase 4)
// Body text lives in src/content/pages/<slug>.md. A paragraph that is only {{form:quote}}, {{form:offer}},
// {{checklist}}, {{prices}} or {{requirements}} is replaced with that block.
const BUSINESS_PAGES = [
  { slug: "corsia-phase-1-credits", title: "CORSIA Phase 1 credits", fullTitle: "Buy CORSIA Phase 1 Credits | CORSIA Carbon Credit",
    description: "Buy CORSIA Phase 1 eligible units with the label, Letter of Authorization and adjustment cover checked for each lot. See how a deal runs, then ask for a quote.",
    eyebrow: "For airlines and buyers", heading: "CORSIA Phase 1 credits, checked lot by lot.",
    lede: "What a Phase 1 unit is, what we check before we quote, how a deal runs and which documents you receive.", checked: "2026-12-24", img: PHOTOS.services },
  { slug: "sell-corsia-credits", title: "Sell CORSIA credits", fullTitle: "Sell CORSIA Credits to Airline Buyers | CORSIA Carbon Credit",
    description: "Sell CORSIA eligible units through our desk: what we need, how we match lots to buyer requirements and how we keep your details confidential.",
    eyebrow: "For project owners and brokers", heading: "Sell CORSIA credits to buyers who need them.",
    lede: "Tell us the registry, vintage, volume, label and authorisation status. We match lots to real requirements and share your details only under NDA.", img: PHOTOS.marketplace },
  { slug: "buy-requirements", title: "Open buy requirements", fullTitle: "Open CORSIA Buy Requirements | CORSIA Carbon Credit",
    description: "Open requirements from buyers of CORSIA eligible units: volume, first lot, date and registry preference. Buyer names are never shown.",
    eyebrow: "For sellers", heading: "Open buy requirements.", lede: "What buyers are looking for right now, without their names. Each requirement comes down on its expiry date.", img: PHOTOS.marketplace },
  { slug: "corsia-price", title: "CORSIA price tracker", fullTitle: "CORSIA Phase 1 Price Tracker | CORSIA Carbon Credit",
    description: "Published CORSIA Phase 1 price assessments with dates and source links, and a simple chart. A record of published figures, not an offer.",
    eyebrow: "Prices", heading: "CORSIA Phase 1 price tracker.", lede: "Published assessments for first-phase units, each with its date and a link to the source.", checked: "2026-12-24", img: PHOTOS.calculator },
  { slug: "how-a-deal-works", title: "How a deal works", fullTitle: "How a CORSIA Credit Deal Works | CORSIA Carbon Credit",
    description: "The nine steps of a CORSIA credit deal, from enquiry and NDA to KYC, contract, payment, registry transfer or cancellation and proof, with who does each.",
    eyebrow: "Process", heading: "How a deal works.", lede: "Nine steps from first enquiry to proof of cancellation, and who is responsible for each one.", img: PHOTOS.services },
  { slug: "due-diligence", title: "Due diligence", fullTitle: "CORSIA Unit Due Diligence Checklist | CORSIA Carbon Credit",
    description: "The checks we run on every lot of CORSIA units: registry record, label, Letter of Authorization, adjustment cover, documents and seller. Download the checklist.",
    eyebrow: "Checks", heading: "The checks we run on every lot.", lede: "Registry record, eligibility, authorisation, documents, seller and delivery. Download the checklist and use it yourself.", img: PHOTOS.kb },
  { slug: "biochar-carbon-credits", title: "Biochar carbon credits", fullTitle: "Biochar Carbon Removal Credits | CORSIA Carbon Credit",
    description: "Biochar carbon removal credits, not physical biochar: the standards that issue them, artisanal biochar, CORSIA eligibility, prices and a quote form.",
    eyebrow: "Carbon removal", heading: "Biochar carbon removal credits.", lede: "The standards behind biochar credits, artisanal production, when they count for CORSIA, and what they cost. Credits only: we do not sell physical biochar.", checked: "2026-12-24", img: PHOTOS.impact },
];

const shortDate = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function priceBlock() {
  const { rows } = JSON.parse(fs.readFileSync(path.join(SRC, "data/corsia-prices.json"), "utf8"));
  const data = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const table = `<div class="table-scroll"><table class="ptrack"><thead><tr><th scope="col">Date</th><th scope="col" class="num">US$ per tCO₂e</th><th scope="col">Assessor</th><th scope="col">What</th><th scope="col">Source</th></tr></thead><tbody>${[...data].reverse().map((r) => `<tr><td>${shortDate(r.date)}</td><td class="num mono">${r.price.toFixed(2)}</td><td>${esc(r.assessor)}</td><td>${esc(r.what)}</td><td><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)}</a><br><span class="small muted">Published ${shortDate(r.published)} · checked ${shortDate(r.checked)}</span></td></tr>`).join("")}</tbody></table></div>`;
  if (data.length < 2) return table;
  // Line chart: time on x, price on y from 0, one series, so no legend; first and last points labelled.
  const W = 720, H = 300, L = 48, R = 24, T = 24, B = 40;
  const t0 = Date.parse(data[0].date), t1 = Date.parse(data[data.length - 1].date);
  const yMax = Math.ceil(Math.max(...data.map((r) => r.price)) / 5) * 5 + 5;
  const x = (d) => L + ((Date.parse(d) - t0) / (t1 - t0 || 1)) * (W - L - R);
  const y = (v) => T + (1 - v / yMax) * (H - T - B);
  const ticks = []; for (let v = 0; v <= yMax; v += 5) ticks.push(v);
  const months = []; for (let d = new Date(t0); d <= new Date(t1); d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) months.push(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)));
  const pts = data.map((r) => [x(r.date), y(r.price), r]);
  const svg = `<figure class="pchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="pchart-t"><title id="pchart-t">CORSIA Phase 1 published assessments, US$ per tCO₂e: ${data.map((r) => `${shortDate(r.date)} ${r.price.toFixed(2)}`).join("; ")}</title>
  ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="pchart__grid"/><text x="${L - 8}" y="${y(v) + 4}" class="pchart__ax" text-anchor="end">${v}</text>`).join("")}
  ${months.filter((m) => m.getTime() >= t0 - 31 * 864e5).filter((_, i, a) => a.length <= 7 || i % 2 === 0).map((m) => { const mx = Math.max(L, x(m.toISOString().slice(0, 10))); return `<text x="${mx}" y="${H - B + 20}" class="pchart__ax" text-anchor="middle">${m.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}${m.getUTCMonth() === 0 ? ` ${m.getUTCFullYear()}` : ""}</text>`; }).join("")}
  <polyline points="${pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ")}" class="pchart__line"/>
  ${pts.map(([px, py, r], i) => `<g class="pchart__pt"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="16" class="pchart__hit"><title>${shortDate(r.date)}: US${r.price.toFixed(2)} (${esc(r.assessor)})</title></circle>${i === 0 || i === pts.length - 1 ? `<text x="${px.toFixed(1)}" y="${(py - 12).toFixed(1)}" text-anchor="${i === 0 ? "start" : "end"}" class="pchart__lbl">${r.price.toFixed(2)}</text>` : ""}</g>`).join("")}
</svg><figcaption>US$ per tCO₂e, published assessments only. Points are joined for readability; prices between them were not assessed here.</figcaption></figure>`;
  return svg + table;
}

function checklistBlock() {
  return `<div class="ddl">${ddChecks.map((g) => `<h3>${esc(g.group)}</h3><ul class="ddl__list">${g.items.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join("")}</ul>`).join("")}</div>
<div class="form__actions ddl__act"><a class="btn" href="/downloads/corsia-due-diligence-checklist.csv" download>Download the checklist (CSV) ${arrow}</a><button type="button" class="btn btn--ghost" onclick="window.print()">Print this page</button></div>`;
}

function requirementsBlock(live) {
  if (!live.length) return `<div class="mk-corsia-note"><p><b>No open requirements are published right now.</b> Sellers can still send units through the offer form, and we match them against requirements we cannot publish.</p><a class="btn btn--sm" href="/offer-units/">Offer CORSIA units ${arrow}</a></div>`;
  return `<div class="table-scroll"><table class="breq"><thead><tr><th scope="col">ID</th><th scope="col" class="num">Units</th><th scope="col" class="num">First lot</th><th scope="col">Needed by</th><th scope="col">Registry</th><th scope="col">CORSIA label</th><th scope="col">Delivery</th><th scope="col">Expires</th></tr></thead><tbody>${live.map((r) => `<tr data-expires="${esc(r.expires)}"><td class="mono">${esc(r.id)}</td><td class="num">${fmt(r.units)}</td><td class="num">${fmt(r.firstLot)}</td><td>${shortDate(r.neededBy)}</td><td>${esc(r.registry || "No preference")}</td><td>${esc(r.corsiaLabel || "")}</td><td>${esc(r.delivery || "")}${r.notes ? `<br><span class="small muted">${esc(r.notes)}</span>` : ""}</td><td>${shortDate(r.expires)}</td></tr>`).join("")}</tbody></table></div>
<p class="breq__none" hidden>All published requirements have expired. Sellers can still send units through the <a href="/offer-units/">offer form</a>.</p>`;
}

function businessPages() {
  const today = new Date().toISOString().slice(0, 10);
  const { rows: reqs } = JSON.parse(fs.readFileSync(path.join(SRC, "data/buy-requirements.json"), "utf8"));
  for (const r of reqs) for (const k of ["id", "units", "firstLot", "neededBy", "expires"]) if (!r[k]) throw new Error(`buy-requirements.json: ${r.id || "a row"} is missing ${k}`);
  const liveReqs = reqs.filter((r) => r.approved === true && r.expires >= today);

  // Downloadable checklist.
  const csvCell = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const csv = [["Group", "Check", "What to look for", "Result (yes / no / open)", "Source link", "Date checked"], ...ddChecks.flatMap((g) => g.items.map(([k, v]) => [g.group, k, v, "", "", ""]))].map((r) => r.map(csvCell).join(",")).join("\r\n");
  fs.mkdirSync(path.join(OUT, "downloads"), { recursive: true });
  fs.writeFileSync(path.join(OUT, "downloads/corsia-due-diligence-checklist.csv"), "\uFEFF" + csv);

  for (const pg of BUSINESS_PAGES) {
    const md = fs.readFileSync(path.join(SRC, "content/pages", `${pg.slug}.md`), "utf8");
    const r = renderMarkdown(md);
    let hasForm = false;
    const html = r.html.replace(/<p>\{\{(form:quote|form:offer|checklist|prices|requirements)\}\}<\/p>/g, (_, k) => {
      if (k.startsWith("form:")) {
        hasForm = true;
        const kind = k.slice(5);
        return `</div>${enquiryForm(kind, kind === "quote"
          ? { submit: "Send quote request", second: `For a firm offer we need more detail about your account, KYC and contract terms. When you are ready, <a href="${site.intake.buy}" target="_blank" rel="noopener">complete the full buyer form ↗</a>.` }
          : { submit: "Send offer", second: `To list a full project with documents, <a href="${site.intake.sell}" target="_blank" rel="noopener">use the full seller form ↗</a> after we have reviewed your offer.` })}<div class="prose">`;
      }
      return `</div>${{ checklist: checklistBlock, prices: priceBlock, requirements: () => requirementsBlock(liveReqs) }[k]()}<div class="prose">`;
    });
    const body = `
${phead({ crumbs: [{ label: pg.title }], img: pg.img, eyebrow: pg.eyebrow, title: pg.heading, lede: pg.lede })}
<section class="section section--tight"><div class="wrap"><div class="doc-grid doc-grid--2 lp">
  <article>
    ${pg.checked ? `<p class="small muted lp__checked">Facts and sources checked ${dateFull(pg.checked)}.</p>` : ""}
    <div class="prose">${html}</div>
  </article>
  <aside class="toc" aria-label="On this page">${r.toc.length ? `<p class="side-label">On this page</p>${r.toc.filter((t) => t.depth === 2).map((t) => `<a href="#${t.id}" class="lvl2">${esc(t.text)}</a>`).join("")}` : ""}</aside>
</div></div></section>
${hasForm && TURNSTILE_KEY ? `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>` : ""}`;
    emit(`/${pg.slug}/`, page({
      path: `/${pg.slug}/`, breadcrumbs: [{ name: pg.title, url: `/${pg.slug}/` }], title: pg.title, fullTitle: pg.fullTitle, description: pg.description, body,
      noindex: pg.slug === "buy-requirements" && !liveReqs.length,
    }));
  }
}

// ---------------------------------------------------------------- legal + 404
function legal() {
  const privacy = `
${phead({ crumbs: [{ label: "Privacy" }], title: "Privacy note" })}
<section class="section section--tight"><div class="wrap"><div class="prose legal">
<p>This website is operated by DSTechnoverse, ${site.address.line1}, ${site.address.line2}, ${site.address.city} ${site.address.postcode}, India.</p>
<h2 id="forms">Enquiry forms</h2><p>The contact form does not send data to our servers. When you press send, it opens WhatsApp or your email app with your message pre-filled; nothing is transmitted until you send it there.</p>
<p>The <a href="/quote/">Get a CORSIA quote</a> and <a href="/offer-units/">Offer CORSIA units</a> forms are different: when you send one, we store what you entered (your name, company, email, optional WhatsApp number and the details of your request or offer) together with the time and the page you sent it from. It is stored in a database run for us by Cloudflare, and a copy is emailed to our business inbox through Google (Gmail and Google Sheets). We use a one-way code made from your IP address, not the address itself, to limit how many forms one connection can send in an hour; that code is deleted after about an hour. In the same way, a one-way code made from your email address limits how many forms one address can send in ten minutes, and is deleted after ten minutes.</p>
<p>We use these details only to answer you and to carry out any work you ask for. We do not sell them or use them for advertising. We keep quote and offer enquiries for 12 months from the day you send them; after that they are deleted automatically, from our database and from the Google Sheet. We delete them sooner if you ask.</p>
<h2 id="third-parties">Third-party services</h2><p>Fonts are served from this website. Pages load project photographs from Unsplash, which receives your IP address when your browser requests them.${TURNSTILE_KEY ? " The quote and offer forms use Cloudflare Turnstile, a check that tells people from automated spam; Cloudflare processes your IP address and basic browser information for it." : ""}${CF_ANALYTICS_TOKEN ? " We count visits with Cloudflare Web Analytics, which is cookie-less: it sets no cookies, does not track you across sites and does not build a profile of you." : ""} Links to directions open Google Maps only when you click them. The buyer and seller intake forms run on a separate platform at ${site.intake.home.replace(/^https:\/\//, "").replace(/\/$/, "")}, which has its own terms.</p>
<h2 id="storage">Browser storage</h2><p>The marketplace remembers whether you prefer grid or table view in your browser’s local storage. No tracking cookies are set by this site.</p>
<h2 id="contact">Contact</h2><p>For any request about your data, email <a href="mailto:${site.email}">${site.email}</a>.</p>
</div></div></section>`;
  emit("/privacy/", page({ path: "/privacy/", breadcrumbs: [{ name: "Privacy", url: "/privacy/" }], title: "Privacy", body: privacy }));

  const terms = `
${phead({ crumbs: [{ label: "Terms" }], title: "Terms of use" })}
<section class="section section--tight"><div class="wrap"><div class="prose legal">
<h2 id="listings">Listings are indicative</h2><p>Prices, volumes, vintages and delivery terms shown on the marketplace are indicative. No listing is an offer capable of acceptance. Availability, registry status and — for CORSIA use — programme approval, vintage eligibility and host-State authorisation are confirmed in writing before any contract.</p>
<h2 id="no-payment">No payments on this site</h2><p>This website does not take payments. Transactions are documented and executed separately, with transfer and retirement recorded on the relevant registry.</p>
<h2 id="information">Information, not advice</h2><p>The knowledge base, blog and calculator are general information. CORSIA rules are set by ICAO and implemented by national authorities, and they change. Check the official documents and take advice on your specific position before relying on anything here.</p>
<h2 id="icao">No affiliation</h2><p>CORSIA is a scheme of the International Civil Aviation Organization. This website is independent and is not affiliated with or endorsed by ICAO, any registry or any crediting programme named on it.</p>
<h2 id="law">Governing law</h2><p>These terms are governed by the laws of India, with courts at Indore, Madhya Pradesh having jurisdiction.</p>
</div></div></section>`;
  emit("/terms/", page({ path: "/terms/", breadcrumbs: [{ name: "Terms", url: "/terms/" }], title: "Terms", body: terms }));

  const nf = `
<section class="phead" style="border:0;padding-bottom:120px"><div class="wrap">
  <p class="eyebrow"><span class="n">404</span> Not found</p>
  <h1 class="display" style="margin:22px 0">This page has been <em class="it">retired.</em></h1>
  <p class="lede">The link may be old, or the listing may have sold out.</p>
  <div class="hero__actions"><a class="btn" href="/">Home ${arrow}</a><a class="btn btn--ghost" href="/marketplace/">Marketplace</a><a class="btn btn--ghost" href="/knowledge-base/">Knowledge base</a></div>
</div></section>`;
  const html = page({ path: "/404.html", title: "Page not found", body: nf, noindex: true });
  fs.writeFileSync(path.join(OUT, "404.html"), html);
}

// ---------------------------------------------------------------- assets, index, sitemap
function assets() {
  fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });
  const css = fs.readFileSync(path.join(SRC, "assets/css/main.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};])\s*/g, "$1")
    .trim();
  fs.writeFileSync(path.join(OUT, "assets/main.css"), css);
  fs.copyFileSync(path.join(SRC, "assets/js/main.js"), path.join(OUT, "assets/main.js"));
  fs.cpSync(path.join(SRC, "public"), OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "favicon.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34"><rect width="34" height="34" rx="7" fill="#10261f"/><g color="#ece6d6" transform="translate(3 3) scale(.824)">${mark("").replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></svg>`);

  const strip = (md) => md.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[#*_>|:`-]+/g, " ");
  const idx = [
    ...kb.map((a) => ({ title: a.title, url: `/knowledge-base/${a.slug}/`, group: `Knowledge base · ${a.section}`, text: (a.excerpt + " " + strip((a.body.match(/^#{2,3} .+$/gm) || []).join(" "))).toLowerCase() })),
    ...insights.map((a) => ({ title: a.title, url: `/blog/${a.slug}/`, group: `Blog · ${a.topic}`, text: (a.excerpt + " " + (a.tags || []).join(" ") + " " + strip((a.body.match(/^#{2,3} .+$/gm) || []).join(" "))).toLowerCase() })),
    ...projects.map((p) => ({ title: p.name, url: `/marketplace/${p.slug}/`, group: `Marketplace · ${p.category}`, text: [p.summary, p.country, p.registry, p.methodology].join(" ").toLowerCase() })),
  ];
  fs.writeFileSync(path.join(OUT, "search-index.json"), JSON.stringify(idx));

  // Articles report the date their content last changed. The blog and knowledge base lists, and the
  // home page that shows the latest posts, report their newest article. Other pages have no reliable
  // content date, so they carry no lastmod rather than the build date, which search engines learn to ignore.
  const newest = (list) => list.map(modifiedOf).sort().at(-1);
  const articleOf = (p) => {
    const m = p.match(/^\/(knowledge-base|blog)\/([^/]+)\/$/);
    return m && (m[1] === "blog" ? insights : kb).find((x) => x.slug === m[2]);
  };
  const lastmodOf = (p) => {
    const a = articleOf(p);
    if (a) return modifiedOf(a);
    if (p === "/" || p === "/blog/") return newest(insights);
    if (p.startsWith("/knowledge-base/")) return newest(kb);
    return null;
  };
  const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const imageOf = (p) => { const a = articleOf(p); return a?.image ? `<image:image><image:loc>${xml(absUrl(a.image))}</image:loc></image:image>` : ""; };
  fs.writeFileSync(path.join(OUT, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.map((p) => { const lm = lastmodOf(p); return `  <url><loc>${site.url}${p}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}${imageOf(p)}</url>`; }).join("\n")}\n</urlset>\n`);
  fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
}

// ---------------------------------------------------------------- run
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
home();
marketplace();
services();
calculator();
knowledgeBase();
insightsPages();
authorPages();
about();
contact();
enquiryPages();
businessPages();
HUB.build(topicHubs);
legal();
assets();
console.log(`Built ${pages.length} pages → dist/`);
