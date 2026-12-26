// Automatic review for weekly-update/* pull requests. Report only: it never merges anything.
//
//   node tools/check-weekly-pr.mjs [--base origin/main] [--out report.md] [--now 2027-01-04]
//
// Environment (set by .github/workflows/weekly-pr-check.yml):
//   BUILD_OUTCOME, TEST_OUTCOME   "success" or "failure" from the workflow steps
// Exit code 1 when any check fails (❌). Warnings (⚠️) do not fail.
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("--base", "origin/main");
const OUT = arg("--out", "");
const NOW = arg("--now") ? new Date(arg("--now")) : new Date();

// Pages that carry backlinks: a weekly PR must never touch them.
const PROTECTED = [
  "src/content/insights/corsia-approved-carbon-credits-eligible-programmes-rules.md",
  "src/content/insights/corsia-carbon-credits-demand.md",
];
const BANNED = ["guaranteed", "best price", "available now", "verified supplier", "bhoojal"];
// Names of our buyers or sellers that must never appear. They come from the repository secret
// BLOCKED_NAMES (one name per line), so the names themselves are never stored in the repo.
const NAMES = (process.env.BLOCKED_NAMES || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const changed = git("diff", "--name-only", "--diff-filter=ACMR", `${BASE}...HEAD`).split("\n").filter(Boolean);
const added = new Set(git("diff", "--name-only", "--diff-filter=A", `${BASE}...HEAD`).split("\n").filter(Boolean));
const touchedAll = git("diff", "--name-only", `${BASE}...HEAD`).split("\n").filter(Boolean);
const mdFiles = changed.filter((f) => /^(src\/content\/insights|docs\/weekly)\/.*\.md$/.test(f) && !f.split("/").pop().startsWith("_"));

const results = []; // { status: "ok"|"warn"|"fail", title, details: [] }
const add = (status, title, details = []) => results.push({ status, title, details });

// 1. Build and tests
const outcome = (v) => (v === "success" ? "ok" : v ? "fail" : "warn");
add(outcome(process.env.BUILD_OUTCOME), "Build (`node build.mjs`)", process.env.BUILD_OUTCOME ? [] : ["not run in this environment"]);
add(outcome(process.env.TEST_OUTCOME), "Tests (`npm test`)", process.env.TEST_OUTCOME ? [] : ["not run in this environment"]);

// 2. Protected backlink pages
const hitProtected = touchedAll.filter((f) => PROTECTED.includes(f));
add(hitProtected.length ? "fail" : "ok", "Backlink pages not touched", hitProtected.map((f) => `\`${f}\` was changed`));

// Parse a markdown file into body lines with their line numbers, and its Sources section.
function parse(file) {
  const raw = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const lines = raw.split("\n");
  let i = 0;
  if (lines[0] === "---") { i = 1; while (i < lines.length && lines[i] !== "---") i++; i++; }
  const body = [], sources = [];
  let inSources = false, inComment = false;
  for (let n = i; n < lines.length; n++) {
    const l = lines[n];
    if (l.includes("<!--")) inComment = true;
    if (inComment) { if (l.includes("-->")) inComment = false; continue; }
    if (/^#{1,6}\s/.test(l)) { inSources = /^#{1,6}\s+sources\b/i.test(l); continue; }
    (inSources ? sources : body).push({ n: n + 1, l });
  }
  return { raw, body, sources };
}

const NUM = /(\d[\d,.]*\s?%|[$€£₹]\s?\d|\b\d{1,3}(,\d{3})+\b|\b\d+(\.\d+)?\s?(million|billion|m|bn|tonnes?|t|tco2e?|usd|eur|units?)\b|\b(19|20)\d{2}\b|\b\d{1,2}\s(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b\d+(\.\d+)?\b)/i;
const LINK = /\]\(https?:\/\/[^)\s]+\)/;
const unsourced = [], banned = [], words = [], urls = new Map(), stale = [];
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const datesIn = (s) => {
  const out = [];
  for (const m of s.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) out.push(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
  for (const m of s.matchAll(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{4})\b/gi)) out.push(new Date(Date.UTC(+m[3], MONTHS[m[2].toLowerCase()], +m[1])));
  return out;
};

for (const f of mdFiles) {
  const { raw, body, sources } = parse(f);
  // 3. Every line with a number, price, % or date needs a source link on the same line.
  for (const { n, l } of body) {
    const t = l.trim().replace(/^(\d+\.|[-*+])\s+/, "");
    if (!t || /^\|?\s*:?-{3,}/.test(t) || /^:::/.test(t) || /^\*?\*?(by|last updated)\b/i.test(t)) continue;
    if (NUM.test(t.replace(/\]\([^)]*\)/g, "")) && !LINK.test(t)) unsourced.push(`\`${f}:${n}\` ${t.slice(0, 140)}`);
  }
  // 4. Banned words and blocked names (whole file, front matter included).
  for (const w of [...BANNED, ...NAMES]) {
    const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    raw.split("\n").forEach((l, k) => { if (re.test(l)) banned.push(`\`${f}:${k + 1}\` contains "${w}"`); });
  }
  // 5. Length of a new post: 300–900 words (body only).
  if (added.has(f) && f.startsWith("src/content/insights/")) {
    const count = body.map((x) => x.l).join(" ").replace(/\]\([^)]*\)/g, "]").split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length;
    words.push({ f, count });
  }
  // Collect external links.
  for (const m of raw.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) urls.set(m[1], f);
  // 6. Source dates: warn when a source is older than 30 days.
  for (const { n, l } of sources) {
    const ds = datesIn(l);
    if (!ds.length) continue;
    const newest = new Date(Math.max(...ds));
    const age = Math.floor((NOW - newest) / 86400000);
    if (age > 30) stale.push(`\`${f}:${n}\` newest date ${newest.toISOString().slice(0, 10)} is ${age} days old`);
  }
}

add(unsourced.length ? "fail" : "ok", "Every number, price, % and date has a source link on the same line", unsourced);
add(banned.length ? "fail" : "ok", `No banned words (${BANNED.join(", ")}) or blocked names (${NAMES.length} in the BLOCKED_NAMES secret)`, banned);
if (words.length) {
  const bad = words.filter((w) => w.count < 300 || w.count > 900);
  add(bad.length ? "fail" : "ok", "New post is 300–900 words", words.map((w) => `\`${w.f}\`: ${w.count} words`));
} else add("ok", "New post is 300–900 words", ["no new post in this PR (a \"No update this week\" PR is fine)"]);

// 7. External links answer 200.
const dead = [], blocked = [];
await Promise.all([...urls.keys()].map(async (u) => {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    let r = await fetch(u, { method: "HEAD", redirect: "follow", signal: ctl.signal, headers: { "User-Agent": "Mozilla/5.0 (link check)" } });
    if (r.status === 405 || r.status === 403 || r.status === 404) r = await fetch(u, { method: "GET", redirect: "follow", signal: ctl.signal, headers: { "User-Agent": "Mozilla/5.0 (link check)" } });
    if (r.status >= 200 && r.status < 300) return;
    if ([401, 403, 429].includes(r.status)) blocked.push(`${u} → ${r.status} (site may block automated checks; open it by hand)`);
    else dead.push(`${u} → ${r.status}`);
  } catch (e) {
    dead.push(`${u} → ${e.name === "AbortError" ? "timeout" : "error " + (e.cause?.code || e.message)}`);
  } finally { clearTimeout(t); }
}));
add(dead.length ? "fail" : blocked.length ? "warn" : "ok", `External links answer 200 (${urls.size} checked)`, [...dead, ...blocked]);
add(stale.length ? "warn" : "ok", "Sources are no older than 30 days", stale);

// Report
const icon = { ok: "✅", warn: "⚠️", fail: "❌" };
const fails = results.filter((r) => r.status === "fail");
const warns = results.filter((r) => r.status === "warn");
let md = `<!-- weekly-pr-check -->\n## Weekly update check\n\nFiles checked: ${mdFiles.length ? mdFiles.map((f) => `\`${f}\``).join(", ") : "none (no post or note in this PR)"}\n\n`;
for (const r of results) {
  md += `- ${icon[r.status]} ${r.title}\n`;
  for (const d of r.details.slice(0, 25)) md += `  - ${d}\n`;
  if (r.details.length > 25) md += `  - …and ${r.details.length - 25} more\n`;
}
md += `\n${fails.length ? `**Ye theek karo:** ${fails.map((r) => r.title).join("; ")}.` : warns.length ? "**Merge karna safe hai**, par ⚠️ wali lines ek baar dekh lo." : "**Merge karna safe hai.**"}\n\n<sub>Automatic check (tools/check-weekly-pr.mjs). It never merges; the owner merges.</sub>\n`;
if (OUT) fs.writeFileSync(OUT, md);
console.log(md);
process.exit(fails.length ? 1 : 0);
