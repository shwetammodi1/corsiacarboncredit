// CORSIA hub, data pages, country pages, question hub, questionnaires, downloads and /verify-us/.
// Each data page reads one file in src/data, shows "Last checked" and a source for every row, and
// publishes its data as JSON at /data/<name>.json (the Dataset distribution). A file that is missing
// or empty simply skips its page, so the build never fails on research still in progress.
import fs from "node:fs";
import path from "node:path";

const readOpt = (SRC, f) => {
  const p = path.join(SRC, "data", f);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { console.warn(`  ${f}: not valid JSON (${e.message}); page skipped`); return null; }
};

// Publish rule for country pages (copilot prompt, step 3): at least three of the five questions have a sourced answer.
const ANSWER_KEYS = [
  ["issued", "Has the country issued a letter?"],
  ["projects", "For which projects?"],
  ["registries", "Which registries?"],
  ["adjustment", "How is the adjustment covered?"],
  ["buyerChecks", "What should a buyer check?"],
];
const sourced = (a) => a && a.text && Array.isArray(a.sources) && a.sources.length > 0;
export const countryPublishable = (c) => c.loaStatus !== "none-found" && ANSWER_KEYS.filter(([k]) => sourced(c.answers?.[k])).length >= 3;

export function loadHubData(SRC) {
  return {
    loa: readOpt(SRC, "loa-countries.json"),
    programmes: readOpt(SRC, "corsia-programmes.json"),
    supply: readOpt(SRC, "corsia-supply.json"),
    deadlines: readOpt(SRC, "corsia-deadlines.json"),
    projects: readOpt(SRC, "corsia-projects.json"),
    questions: readOpt(SRC, "corsia-questions.json"),
  };
}

// Data pages and question groups, matched to articles by keywords for the "Related data" and
// "Related questions" blocks on every article.
const DATA_PAGES = [
  { href: "/corsia-letters-of-authorization/", label: "Letters of authorization tracker", key: "loa", re: /authori[sz]ation|\bloa\b|letter|host[- ]country|corresponding adjustment|article 6|double (claim|count)/i },
  { href: "/corsia-supply/", label: "CORSIA supply and demand tracker", key: "supply", re: /supply|demand|shortage|label|market|volume/i },
  { href: "/corsia-eligible-programmes/", label: "Eligible programmes, 2024–2026 and 2027–2029", key: "programmes", re: /eligib|programme|program|registr|standard|approved|verra|gold standard|phase/i },
  { href: "/corsia-deadlines/", label: "CORSIA deadlines and dates", key: "deadlines", re: /deadline|date|calendar|compliance|report|cancel|phase|2027|2028|airline|offset/i },
  { href: "/corsia-price/", label: "CORSIA Phase 1 price tracker", key: "price", re: /price|cost|worth|value|per ton/i },
];

export function makeHub(h) {
  const { page, phead, emit, esc, arrow, site, dateFull, shortDate, renderMarkdown, SRC, OUT, ctaBand, ORG_ID, PHOTOS } = h;
  const D = loadHubData(SRC);
  const has = {
    loa: !!D.loa?.countries?.length,
    programmes: !!D.programmes?.programmes?.length,
    supply: !!(D.supply?.supply?.length || D.supply?.demand?.length),
    deadlines: !!D.deadlines?.events?.length,
    questions: !!D.questions?.groups?.length,
    price: true,
  };
  const liveCountries = has.loa ? D.loa.countries.filter(countryPublishable).sort((a, b) => a.name.localeCompare(b.name)) : [];
  const liveProjects = (D.projects?.projects || []).filter((p) => p.status === "published");
  let downloads = [];
  try { const p = path.join(SRC, "data/downloads.json"); if (fs.existsSync(p)) downloads = JSON.parse(fs.readFileSync(p, "utf8")).downloads || []; } catch (e) {}
  downloads = downloads.filter((d) => fs.existsSync(path.join(SRC, "public", d.file)));

  const srcMap = (data) => new Map((data?.sources || []).map((s) => [s.id, s]));
  const srcLinks = (ids, map) => {
    const list = (ids || []).map((id) => map.get(id)).filter(Boolean);
    return list.length ? `<span class="srcs">${list.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.publisher || s.title)}</a>`).join(" · ")}</span>` : "";
  };
  const sourceList = (data) => data?.sources?.length ? `<section class="srclist" aria-labelledby="sources"><h2 class="h3" id="sources">Sources</h2><ol>${data.sources.map((s) => `<li id="src-${esc(s.id)}"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>${s.publisher ? `, ${esc(s.publisher)}` : ""}${s.published ? `, published ${shortDate(s.published)}` : ""}. Checked ${shortDate(s.checked || data.checked)}.</li>`).join("")}</ol></section>` : "";
  const checkedLine = (d) => `<p class="small muted lp__checked">Last checked ${dateFull(d)}. Every row links to its source. This is a record of public information, not advice and not an offer.</p>`;
  const disclaimer = `<p class="small muted">CORSIA is a scheme of the International Civil Aviation Organization. This website is independent and is not affiliated with or endorsed by ICAO.</p>`;
  const datasetLd = (urlPath, name, description, checked, file) => ({
    "@context": "https://schema.org", "@type": "Dataset", "@id": `${site.url}${urlPath}#dataset`, name, description, url: `${site.url}${urlPath}`,
    dateModified: checked, isAccessibleForFree: true, creator: { "@id": ORG_ID }, publisher: { "@id": ORG_ID },
    distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${site.url}/data/${file}` }],
  });
  const writeData = (file, data) => { fs.mkdirSync(path.join(OUT, "data"), { recursive: true }); fs.writeFileSync(path.join(OUT, "data", file), JSON.stringify(data, null, 1)); };
  const shell = ({ urlPath, title, fullTitle, description, eyebrow, heading, lede, img, inner, jsonld, crumbs }) => emit(urlPath, page({
    path: urlPath, title, fullTitle, description, jsonld,
    breadcrumbs: crumbs || [{ name: title, url: urlPath }],
    body: `${phead({ crumbs: (crumbs || [{ name: title }]).map((c, i, a) => (i === a.length - 1 ? { label: c.name } : { label: c.name, href: c.url })), img, eyebrow, title: heading, lede })}
<section class="section section--tight"><div class="wrap">${inner}</div></section>
${ctaBand()}`,
  }));
  const filterBox = (id, label, placeholder) => `<div class="dfilter"><label for="${id}" class="sr-only">${esc(label)}</label><input id="${id}" type="search" class="dfilter__in" placeholder="${esc(placeholder)}" autocomplete="off" data-filter="${id}"><span class="dfilter__n small muted" data-filter-count="${id}" aria-live="polite"></span></div>`;
  const hubBack = `<p class="small hub-back" style="margin-top:28px"><a href="/corsia-hub/">All CORSIA data, tools and questions ${arrow}</a> · <a href="/corsia-readiness-check/">Airline readiness check</a> · <a href="/corsia-seller-check/">Seller check</a> · <a href="/verify-us/">How to verify a seller</a></p>`;

  // ------------------------------------------------------------ letters of authorization
  function loaPages() {
    if (!has.loa) return;
    const d = D.loa, sm = srcMap(d);
    const STATUS = { issued: "Letter issued", announced: "Announced", "none-found": "None found" };
    const rows = [...d.countries].sort((a, b) => (a.loaStatus === "issued" ? 0 : a.loaStatus === "announced" ? 1 : 2) - (b.loaStatus === "issued" ? 0 : b.loaStatus === "announced" ? 1 : 2) || a.name.localeCompare(b.name));
    const allIds = (c) => [...new Set(ANSWER_KEYS.flatMap(([k]) => c.answers?.[k]?.sources || []))];
    const inner = `${checkedLine(d.checked)}
${d.note ? `<p>${esc(d.note)}</p>` : ""}
${filterBox("loa-f", "Search countries", "Search a country, registry or project type")}
<div class="table-scroll"><table class="dtable" data-filter-table="loa-f"><thead><tr><th scope="col">Country</th><th scope="col">Letter</th><th scope="col">Date</th><th scope="col">Projects or volume covered</th><th scope="col">Adjustment cover</th><th scope="col">Source</th></tr></thead><tbody>
${rows.map((c) => `<tr><th scope="row">${countryPublishable(c) ? `<a href="/corsia-credits/${esc(c.slug)}/">${esc(c.name)}</a>` : esc(c.name)}<br><span class="small muted">${esc(c.region || "")}</span></th><td><span class="pill pill--${c.loaStatus === "issued" ? "ok" : c.loaStatus === "announced" ? "warn" : "muted"}">${STATUS[c.loaStatus] || esc(c.loaStatus)}</span></td><td class="nowrap">${c.firstLetterDate ? esc(c.firstLetterDate) : "—"}</td><td>${esc(c.answers?.projects?.text || c.summary || "—")}</td><td>${esc(c.answers?.adjustment?.text || "Not confirmed")}</td><td>${srcLinks(allIds(c), sm) || "—"}</td></tr>`).join("\n")}
</tbody></table></div>
<p class="small muted">“None found” means we found no public record of a letter, not that none exists. Countries with a link have their own page.</p>
<div class="prose" style="margin-top:32px"><h2 id="what-a-letter-is">What a letter of authorization does</h2><p>For first-phase CORSIA units (2024–2026), the host country must authorise the units for use under CORSIA and account for them, so the same reduction is not also counted towards its own climate target. Programmes and registries check for this letter before they add the CORSIA label. Read more in <a href="/blog/corsia-eligible-carbon-credits/">CORSIA eligible credits</a> and <a href="/knowledge-base/corresponding-adjustments-made-simple/">corresponding adjustments made simple</a>.</p></div>
${sourceList(d)}${disclaimer}${hubBack}`;
    writeData("loa-countries.json", d);
    shell({ urlPath: "/corsia-letters-of-authorization/", title: "CORSIA letters of authorization tracker", fullTitle: "CORSIA Letters of Authorization by Country | Tracker",
      description: "Which host countries have issued letters of authorization for CORSIA units: date, projects covered, adjustment cover and a source for every row.",
      eyebrow: "Data", heading: "Letters of authorization, country by country.", lede: "Which host countries have authorised units for CORSIA, what the letters cover and how the adjustment is handled. Searchable, with a source on every row.", img: PHOTOS.kb, inner,
      jsonld: datasetLd("/corsia-letters-of-authorization/", "CORSIA letters of authorization by host country", "Host countries that have issued letters of authorization for CORSIA eligible emissions units, with dates, coverage, adjustment cover and sources.", d.checked, "loa-countries.json") });

    for (const c of liveCountries) {
      const ans = ANSWER_KEYS.filter(([k]) => sourced(c.answers?.[k]));
      const missing = ANSWER_KEYS.filter(([k]) => !sourced(c.answers?.[k]));
      const projs = c.projects?.length ? `<h2 id="projects-list">Projects with public registry records</h2><div class="table-scroll"><table class="dtable"><thead><tr><th scope="col">Project</th><th scope="col">Programme</th><th scope="col">ID</th><th scope="col">Source</th></tr></thead><tbody>${c.projects.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.programme || "")}</td><td class="mono">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.id || "")}</a>` : esc(p.id || "")}</td><td>${srcLinks(p.sources, sm)}</td></tr>`).join("")}</tbody></table></div><p class="small muted">Public information from the registry. DS Technoverse does not own these projects, and this page is not an offer to sell.</p>` : "";
      const inner = `${checkedLine(d.checked)}
<div class="prose">
<p>${esc(c.summary || "")}</p>
${ans.map(([k, q]) => `<h2 id="${k}">${esc(q)}</h2><p>${esc(c.answers[k].text)}</p><p class="small">Source: ${srcLinks(c.answers[k].sources, sm)}</p>`).join("\n")}
${missing.length ? `<h2 id="not-confirmed">Not confirmed yet</h2><p>We could not find a public source for: ${missing.map(([, q]) => esc(q.replace(/\?$/, "").toLowerCase())).join("; ")}. Ask the seller for documents, and check the registry record yourself.</p>` : ""}
${projs}
${liveCountries.length > 1 ? `<h2 id="other-countries">Other country pages</h2><p class="hub-chips">${liveCountries.filter((x) => x.slug !== c.slug).map((x) => `<a class="chip" href="/corsia-credits/${x.slug}/">${esc(x.name)}</a>`).join("")}</p>` : ""}
<h2 id="next">Next step</h2><p>See every country in the <a href="/corsia-letters-of-authorization/">letters of authorization tracker</a>, check a lot with our <a href="/due-diligence/">due diligence checklist</a>, or <a href="/quote/">ask for a quote</a> for units from ${esc(c.name)}.</p>
</div>
${sourceList({ ...d, sources: d.sources.filter((s) => new Set([...ANSWER_KEYS.flatMap(([k]) => c.answers?.[k]?.sources || []), ...(c.projects || []).flatMap((p) => p.sources || [])]).has(s.id)) })}${disclaimer}${hubBack}`;
      shell({ urlPath: `/corsia-credits/${c.slug}/`, title: `CORSIA credits from ${c.name}`, fullTitle: `CORSIA Credits from ${c.name}: Letter and Adjustment`.length <= 60 ? `CORSIA Credits from ${c.name}: Letter and Adjustment` : `CORSIA Credits from ${c.name}`,
        description: `${c.name} and CORSIA: has it issued a letter of authorization, which projects and registries are covered, how the adjustment is handled and what buyers should check.`,
        eyebrow: "Country", heading: `CORSIA credits from ${c.name}.`, lede: `The letter of authorization, the projects and registries it covers, and what a buyer should check. Sources on every answer.`, inner,
        crumbs: [{ name: "Letters of authorization", url: "/corsia-letters-of-authorization/" }, { name: c.name, url: `/corsia-credits/${c.slug}/` }],
        jsonld: { "@context": "https://schema.org", "@type": "WebPage", "@id": `${site.url}/corsia-credits/${c.slug}/#webpage`, url: `${site.url}/corsia-credits/${c.slug}/`, name: `CORSIA credits from ${c.name}`, dateModified: d.checked, isPartOf: { "@id": `${site.url}/corsia-letters-of-authorization/#dataset` } } });
    }
  }

  // ------------------------------------------------------------ eligible programmes
  function programmesPage() {
    if (!has.programmes) return;
    const d = D.programmes, sm = srcMap(d);
    const ST = { approved: "Approved", "not-approved": "Not approved", pending: "Pending", conditional: "Conditional", recommended: "Recommended by TAB, not listed" };
    const pill = (s) => `<span class="pill pill--${s === "approved" ? "ok" : s === "pending" || s === "conditional" || s === "recommended" ? "warn" : "muted"}">${ST[s] || esc(s || "—")}</span>`;
    const inner = `${checkedLine(d.checked)}
${d.document ? `<p>Taken from ICAO’s document <a href="${esc(d.document.url)}" target="_blank" rel="noopener"><i>${esc(d.document.title)}</i></a>${d.document.edition ? `, ${esc(d.document.edition)}` : ""}${d.document.date ? ` (${shortDate(d.document.date)})` : ""}, and ICAO’s later announcements listed under Sources.</p>` : ""}
${filterBox("prog-f", "Search programmes", "Search a programme or condition")}
<div class="table-scroll"><table class="dtable" data-filter-table="prog-f"><thead><tr><th scope="col">Programme</th><th scope="col">2024–2026</th><th scope="col">2027–2029</th><th scope="col">Main conditions</th><th scope="col">Source</th></tr></thead><tbody>
${d.programmes.map((p) => `<tr><th scope="row">${esc(p.name)}<br><span class="small muted">${esc(p.registry || "")}</span></th><td>${pill(p.phase1)}</td><td>${pill(p.phase2)}${p.phase2Since ? `<br><span class="small muted">since ${esc(p.phase2Since)}</span>` : ""}</td><td>${p.conditions?.length ? `<ul class="dlist">${p.conditions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "—"}</td><td>${srcLinks(p.sources, sm)}${p.pages ? `<br><span class="small muted">${esc(p.pages)}</span>` : ""}</td></tr>`).join("\n")}
</tbody></table></div>
${d.pending?.length ? `<h2 class="h3" style="margin-top:36px" id="pending">Pending and conditional</h2><ul class="dlist">${d.pending.map((p) => `<li><b>${esc(p.name)}:</b> ${esc(p.status)} ${srcLinks(p.sources, sm)}</li>`).join("")}</ul>` : ""}
<p class="small muted" style="margin-top:20px">Conditions are short summaries in our words. Always read the full scope in ICAO’s current document before you rely on it.</p>
${sourceList(d)}${disclaimer}${hubBack}`;
    writeData("corsia-programmes.json", d);
    shell({ urlPath: "/corsia-eligible-programmes/", title: "CORSIA eligible programmes", fullTitle: "CORSIA Eligible Programmes 2024–2026 and 2027–2029",
      description: "Which carbon crediting programmes ICAO has approved for CORSIA in 2024–2026 and 2027–2029, the main conditions, and what is still pending. Sourced from ICAO.",
      eyebrow: "Data", heading: "Eligible programmes, both periods.", lede: "Which programmes ICAO approves for 2024–2026 and for 2027–2029, the main conditions on their units, and what is still pending.", img: PHOTOS.kb, inner,
      jsonld: datasetLd("/corsia-eligible-programmes/", "CORSIA eligible emissions unit programmes", "Programmes approved by ICAO for CORSIA for the 2024–2026 and 2027–2029 compliance periods, with conditions and sources.", d.checked, "corsia-programmes.json") });
  }

  // ------------------------------------------------------------ supply and demand
  function supplyPage() {
    if (!has.supply) return;
    const d = D.supply, sm = srcMap(d);
    const n = (v) => (v == null ? "—" : Number(v).toLocaleString("en-US"));
    const sup = [...(d.supply || [])].sort((a, b) => b.date.localeCompare(a.date));
    const all = (d.supply || []).filter((r) => /^all$/i.test(r.programme || "") && /label|tagged/i.test(r.what || "") && !/authori[sz]ation/i.test(r.what || "")).sort((a, b) => a.date.localeCompare(b.date));
    let chart = "";
    if (all.length >= 2) {
      const W = 720, H = 280, L = 70, R = 24, T = 24, B = 40;
      const t0 = Date.parse(all[0].date), t1 = Date.parse(all.at(-1).date);
      const yMax = Math.ceil(Math.max(...all.map((r) => r.value)) / 1e7) * 1e7;
      const x = (dd) => L + ((Date.parse(dd) - t0) / (t1 - t0 || 1)) * (W - L - R);
      const y = (v) => T + (1 - v / yMax) * (H - T - B);
      const ticks = [0, yMax / 2, yMax];
      chart = `<figure class="pchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="sup-t"><title id="sup-t">Units labelled CORSIA eligible, all programmes: ${all.map((r) => `${shortDate(r.date)} ${n(r.value)}`).join("; ")}</title>
${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="pchart__grid"/><text x="${L - 8}" y="${y(v) + 4}" class="pchart__ax" text-anchor="end">${v / 1e6}m</text>`).join("")}
<polyline points="${all.map((r) => `${x(r.date).toFixed(1)},${y(r.value).toFixed(1)}`).join(" ")}" class="pchart__line"/>
${all.map((r, i) => `<g class="pchart__pt"><circle cx="${x(r.date).toFixed(1)}" cy="${y(r.value).toFixed(1)}" r="5"/><circle cx="${x(r.date).toFixed(1)}" cy="${y(r.value).toFixed(1)}" r="16" class="pchart__hit"><title>${shortDate(r.date)}: ${n(r.value)}</title></circle>${i === 0 || i === all.length - 1 ? `<text x="${x(r.date).toFixed(1)}" y="${(H - B + 20)}" class="pchart__ax" text-anchor="${i === 0 ? "start" : "end"}">${shortDate(r.date)}</text>` : ""}</g>`).join("")}
</svg><figcaption>Units labelled CORSIA eligible for the first phase, all programmes, as published. Points are joined for readability.</figcaption></figure>`;
    }
    const inner = `${checkedLine(d.checked)}
<h2 class="h3" id="supply">Supply: units labelled CORSIA eligible</h2>
${chart}
<div class="table-scroll"><table class="dtable"><thead><tr><th scope="col">Date</th><th scope="col">What</th><th scope="col">Programme</th><th scope="col" class="num">Units</th><th scope="col">Source</th></tr></thead><tbody>
${sup.map((r) => `<tr><td class="nowrap">${shortDate(r.date)}</td><td>${esc(r.what)}${r.note ? `<br><span class="small muted">${esc(r.note)}</span>` : ""}</td><td>${esc(r.programme || "")}</td><td class="num mono">${n(r.value)}</td><td>${srcLinks(r.sources, sm)}</td></tr>`).join("\n")}
</tbody></table></div>
${d.demand?.length ? `<h2 class="h3" id="demand" style="margin-top:40px">Demand: published estimates</h2><p>Estimates differ because they assume different traffic growth, fuel use and State participation. Each one is shown with its own source.</p>
<div class="table-scroll"><table class="dtable"><thead><tr><th scope="col">Period</th><th scope="col">Estimate</th><th scope="col">By</th><th scope="col">Published</th><th scope="col">Assumes</th><th scope="col">Source</th></tr></thead><tbody>
${d.demand.map((r) => `<tr><td class="nowrap">${esc(r.period)}</td><td class="mono">${esc(r.estimate)}</td><td>${esc(r.by)}</td><td class="nowrap">${r.published ? shortDate(r.published) : "—"}</td><td>${esc(r.note || "")}</td><td>${srcLinks(r.sources, sm)}</td></tr>`).join("\n")}
</tbody></table></div>` : ""}
<div class="prose" style="margin-top:32px"><p>Why supply is short, and what it means for prices: <a href="/blog/corsia-carbon-credit-supply-shortage/">CORSIA supply shortage</a> and the <a href="/corsia-price/">price tracker</a>.</p></div>
${sourceList(d)}${disclaimer}${hubBack}`;
    writeData("corsia-supply.json", d);
    shell({ urlPath: "/corsia-supply/", title: "CORSIA supply and demand tracker", fullTitle: "CORSIA Supply and Demand Tracker | Labelled Units",
      description: "Units labelled CORSIA eligible so far, by programme and date, next to published demand estimates. Every figure dated and sourced.",
      eyebrow: "Data", heading: "CORSIA supply and demand.", lede: "Units labelled CORSIA eligible so far, next to published estimates of what airlines will need. Every figure with its date and source.", img: PHOTOS.calculator, inner,
      jsonld: datasetLd("/corsia-supply/", "CORSIA eligible unit supply and demand estimates", "Units labelled CORSIA eligible by date and programme, and published demand estimates for CORSIA compliance periods, with sources.", d.checked, "corsia-supply.json") });
  }

  // ------------------------------------------------------------ deadlines with calendar files
  function deadlinesPage() {
    if (!has.deadlines) return;
    const d = D.deadlines, sm = srcMap(d);
    const today = new Date().toISOString().slice(0, 10);
    const ev = [...d.events].sort((a, b) => a.date.localeCompare(b.date));
    const icsEsc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const ymd = (s) => s.replace(/-/g, "");
    const next = (s) => { const t = new Date(s + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
    const vevent = (e) => [
      "BEGIN:VEVENT", `UID:${e.id}@corsiacarboncredit.in`, `DTSTAMP:${ymd(d.checked)}T000000Z`, `DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(next(e.endDate || e.date))}`,
      ...(e.recurring === "yearly" ? ["RRULE:FREQ=YEARLY"] : []),
      `SUMMARY:${icsEsc(e.title)}`, `DESCRIPTION:${icsEsc(`${e.detail} Source and details: ${site.url}/corsia-deadlines/`)}`, `URL:${site.url}/corsia-deadlines/#${e.id}`, "END:VEVENT",
    ].join("\r\n");
    const cal = (list) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//corsiacarboncredit.in//CORSIA deadlines//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:CORSIA deadlines", ...list.map(vevent), "END:VCALENDAR"].join("\r\n") + "\r\n";
    const dir = path.join(OUT, "downloads", "ics"); fs.mkdirSync(dir, { recursive: true });
    const upcoming = ev.filter((e) => e.kind !== "milestone");
    fs.writeFileSync(path.join(OUT, "downloads", "corsia-deadlines.ics"), cal(upcoming));
    for (const e of upcoming) fs.writeFileSync(path.join(dir, `${e.id}.ics`), cal([e]));
    const KIND = { deadline: "Deadline", meeting: "Meeting", event: "Event", milestone: "Milestone" };
    const row = (e) => `<li class="dl-ev dl-ev--${esc(e.kind)}" id="${esc(e.id)}"><div class="dl-ev__date"><time datetime="${e.date}">${shortDate(e.date)}</time>${e.endDate ? `<span class="small muted"> to ${shortDate(e.endDate)}</span>` : ""}${e.recurring === "yearly" ? `<span class="small muted">Every year</span>` : ""}</div><div><p class="dl-ev__t"><b>${esc(e.title)}</b> <span class="pill pill--muted">${esc(e.who)}</span> <span class="pill pill--muted">${KIND[e.kind] || esc(e.kind)}</span></p><p>${esc(e.detail)}</p><p class="small">${srcLinks(e.sources, sm)}${e.kind !== "milestone" ? ` · <a href="/downloads/ics/${esc(e.id)}.ics" download>Add to calendar</a>` : ""}</p></div></li>`;
    const inner = `${checkedLine(d.checked)}
<p><a class="btn btn--sm" href="/downloads/corsia-deadlines.ics" download>Add all dates to your calendar (.ics) ${arrow}</a></p>
<ul class="dl-evs">${upcoming.map(row).join("\n")}</ul>
${ev.some((e) => e.kind === "milestone") ? `<h2 class="h3" id="milestones" style="margin-top:40px">Milestones</h2><ul class="dl-evs">${ev.filter((e) => e.kind === "milestone").map(row).join("\n")}</ul>` : ""}
<div class="prose" style="margin-top:28px"><p>The full yearly cycle is explained in the <a href="/knowledge-base/corsia-compliance-calendar/">CORSIA compliance calendar</a>. Airlines can check their position with the <a href="/corsia-readiness-check/">January 2028 readiness check</a>.</p></div>
${sourceList(d)}${disclaimer}${hubBack}`;
    writeData("corsia-deadlines.json", d);
    shell({ urlPath: "/corsia-deadlines/", title: "CORSIA deadlines and dates", fullTitle: "CORSIA Deadlines and Key Dates | Add to Calendar",
      description: "CORSIA reporting, notification and cancellation deadlines, ICAO meetings and industry events, each with a source and an add-to-calendar file.",
      eyebrow: "Data", heading: "CORSIA deadlines and dates.", lede: "Reporting, notification and cancellation dates, ICAO meetings and industry events. Each date has a source and a calendar file.", img: PHOTOS.services, inner,
      jsonld: { "@context": "https://schema.org", "@type": "ItemList", name: "CORSIA deadlines and dates", itemListElement: upcoming.filter((e) => e.date >= today).slice(0, 20).map((e, i) => ({ "@type": "ListItem", position: i + 1, name: `${e.title} (${e.date})`, url: `${site.url}/corsia-deadlines/#${e.id}` })) } });
  }

  // ------------------------------------------------------------ project information pages (published only when status is "published")
  function projectPages() {
    if (!liveProjects.length) return;
    const d = D.projects, sm = srcMap(d);
    const note = `<p class="notebox"><b>Public information from the registry.</b> DS Technoverse does not own this project, and this page is not an offer to sell.</p><p class="small">Project details are taken from the public Verra registry. DS Technoverse is not affiliated with these project owners and does not hold these units unless stated.</p>`;
    for (const p of liveProjects) {
      const kv = [["Registry ID", p.id], ["Country", p.country], ["Type", p.type], ["Methodology", p.methodology], ["Registry owner", p.proponent], ["Registry status", p.registryStatus], ["CORSIA-labelled vintages", p.corsiaLabelledVintages?.length ? p.corsiaLabelledVintages.join(", ") : null], ["Label and authorisation", p.labelNote]].filter(([, v]) => v);
      shell({ urlPath: `/corsia-projects/${p.slug}/`, title: `${p.shortName || p.name} (${p.id})`, description: `Public registry information on ${p.name} (${p.id}): country, type, registry owner and CORSIA documents on the registry. Not an offer to sell.`,
        eyebrow: "Project information", heading: `${p.name}`, lede: `${p.id}. Public registry information, checked ${dateFull(d.checked)}.`,
        crumbs: [{ name: "CORSIA projects", url: "/corsia-projects/" }, { name: p.id, url: `/corsia-projects/${p.slug}/` }],
        inner: `${note}<dl class="kv">${kv.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl><p class="small"><b>Last checked on registry:</b> ${dateFull(p.registryChecked || d.checked)}. <a href="${esc(p.registryUrl)}" target="_blank" rel="noopener">Open the registry record ${arrow}</a></p><p class="small">Source: ${srcLinks(p.sources, sm)}</p>${disclaimer}${hubBack}` });
    }
    shell({ urlPath: "/corsia-projects/", title: "CORSIA projects on the registry", description: "Public registry information on projects whose registry record lists CORSIA documents: letter of authorization and CORSIA deeds. Not offers to sell.", eyebrow: "Data", heading: "CORSIA projects on the registry.", lede: "Projects whose public registry record lists a letter of authorization and CORSIA accounting documents. Always check the label on each unit.",
      inner: `<p class="notebox"><b>Public information from the registry.</b> DS Technoverse does not own these projects, and these pages are not offers to sell.</p><p class="small">Project details are taken from the public Verra registry. DS Technoverse is not affiliated with these project owners and does not hold these units unless stated.</p><ul class="dlist">${liveProjects.map((p) => `<li><a href="/corsia-projects/${p.slug}/">${esc(p.name)}</a> <span class="mono small">${esc(p.id)}</span>, ${esc(p.country || "")}</li>`).join("")}</ul>${hubBack}` });
  }

  // ------------------------------------------------------------ question hub
  function questionsPage() {
    if (!has.questions) return;
    const d = D.questions, sm = srcMap(d);
    const inner = `${checkedLine(d.checked)}
${filterBox("q-f", "Search questions", "Search the questions, e.g. letter, escrow, deadline")}
<nav class="chips" aria-label="Question groups" style="margin:8px 0 32px">${d.groups.map((g) => `<a class="chip" href="#${esc(g.id)}">${esc(g.title)} <span>${g.questions.length}</span></a>`).join("")}</nav>
${d.groups.map((g) => `<section class="qgroup" aria-labelledby="${esc(g.id)}"><h2 class="h3" id="${esc(g.id)}">${esc(g.title)}</h2>
${g.questions.map((q) => `<div class="qa" id="${esc(q.id)}" data-filter-item="q-f"><h3 class="qa__q">${esc(q.q)}</h3><p>${esc(q.a)}</p><p class="small">${q.link ? `<a href="${esc(q.link.href)}">${esc(q.link.label)} ${arrow}</a>` : ""}${q.link && q.sources?.length ? " · " : ""}${q.sources?.length ? `Source: ${srcLinks(q.sources, sm)}` : ""}</p></div>`).join("\n")}
</section>`).join("\n")}
<p class="small muted" data-filter-empty="q-f" hidden>No question matches. <a href="/contact/">Ask us directly</a>.</p>
${sourceList(d)}
<p class="small muted">General guidance, not legal advice. Rules are set by ICAO and applied by each State; check with your State authority or adviser before you act.</p>${disclaimer}${hubBack}`;
    shell({ urlPath: "/corsia-questions/", title: "CORSIA questions answered", fullTitle: "CORSIA Questions Answered: Airlines, Buyers, Sellers",
      description: "Short answers to the CORSIA questions airlines, buyers and sellers ask: deadlines, letters of authorization, insurance, escrow, KYC and fake offers.",
      eyebrow: "Questions", heading: "CORSIA questions, answered short.", lede: "Answers in under 80 words for airlines, buyers and sellers, each with a link to the full page and its source.", img: PHOTOS.kb, inner,
      jsonld: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: d.groups.flatMap((g) => g.questions.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } }))) } });
  }

  // ------------------------------------------------------------ questionnaires
  const QUIZZES = [
    { slug: "corsia-readiness-check", kind: "quote", role: "airline", title: "Airline readiness check for January 2028", fullTitle: "CORSIA Readiness Check for Airlines (January 2028)",
      description: "Ten questions to see if your airline is ready to cancel CORSIA units for 2024–2026 by the January 2028 deadline. Instant result, no email needed.",
      heading: "Is your airline ready for January 2028?", lede: "Ten questions. You see the result on this page at once, without giving an email.",
      intro: "For the first phase (2024–2026), airlines must cancel eligible emissions units by the deadline their State applies, set by ICAO for 31 January 2028. Answer for your own airline.",
      qs: [
        ["Do you have an approved Emissions Monitoring Plan?", "Ask your State authority to confirm your plan is approved and current."],
        ["Are your 2024 and 2025 emissions reports verified?", "Book an accredited verification body for any year not yet verified."],
        ["Has your State told you your offsetting requirement?", "Ask your State when it will notify your requirement for 2024–2026."],
        ["Have you estimated your 2026 requirement?", "Run an estimate with our offsetting calculator so you can budget before the State notifies you."],
        ["Do you have a budget and a price limit?", "Set a budget and a maximum price; see published prices on our price tracker."],
        ["Have you decided between units and eligible fuels, or a mix?", "Compare the cost of eligible fuels with units for your volume."],
        ["Do you have a registry account, or will the seller cancel for you?", "Open a registry account, or agree that the seller cancels in your name and sends proof."],
        ["Do you know which programmes and vintages you can accept?", "Check the eligible programmes and vintage rules for 2024–2026."],
        ["Do you know how you will cover the risk that a country does not make its adjustment?", "Ask each seller for the letter of authorization and how the adjustment is covered (made, insured or guaranteed)."],
        ["Who signs the contract, and is KYC ready?", "Name the signer and gather KYC papers now, so a deal is not delayed."],
      ] },
    { slug: "corsia-seller-check", kind: "offer", role: "owner", title: "Can your credits be sold for CORSIA?", fullTitle: "Can Your Carbon Credits Be Sold for CORSIA? Seller Check",
      description: "Ten questions for project owners and brokers to see if their units can be sold for CORSIA, and what is missing. Instant result, no email needed.",
      heading: "Can your credits be sold for CORSIA?", lede: "Ten questions for project owners and brokers. You see the result at once, without giving an email.",
      intro: "Answer for one project or lot. Answer “yes” only if you can show a document or a public registry record for it.",
      qs: [
        ["Do you know the registry and the project ID?", "Find the project ID on the public registry; buyers check it first."],
        ["Is the programme eligible for the period you want to sell into?", "Check the programme against ICAO’s list for 2024–2026 and 2027–2029."],
        ["Do you know when the first crediting period started?", "Find the crediting period start date in the registry documents; ICAO rules depend on it."],
        ["Do you know which vintages you have?", "List the vintages and volumes from the issuance record."],
        ["Are the units issued (not still to be issued)?", "Forward units can be sold only under a forward or offtake contract; say so clearly."],
        ["Have you confirmed the methodology is not excluded by ICAO?", "Check the programme’s scope of eligibility in ICAO’s document for excluded methodologies."],
        ["Do you have a letter of authorization that names CORSIA?", "Ask the host country’s authority for a letter that authorises the units for CORSIA."],
        ["Is the corresponding adjustment made, insured or guaranteed?", "Find out how the adjustment is covered and get it in writing."],
        ["Do the units carry the CORSIA label on the registry?", "Apply to the programme for the CORSIA label once the letter is in place."],
        ["Do you own the units, or hold a mandate from the owner?", "Brokers need a signed mandate from the registry account holder."],
      ] },
  ];
  function quizPages() {
    for (const z of QUIZZES) {
      const inner = `<div class="quiz-wrap"><p>${esc(z.intro)}</p>
<form class="quiz" data-quiz="${z.slug}" data-kind="${z.kind}" data-role="${z.role}" data-title="${esc(z.title)}" novalidate>
${z.qs.map(([q, next], i) => `<fieldset class="quiz__q" data-next="${esc(next)}" data-q="${esc(q)}"><legend><span class="quiz__n">${i + 1}</span> ${esc(q)}</legend><div class="quiz__opts">${[["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]].map(([v, l]) => `<label><input type="radio" name="q${i + 1}" value="${v}"> ${l}</label>`).join("")}</div></fieldset>`).join("\n")}
<div class="form__actions"><button class="btn" type="submit">See my result ${arrow}</button><span class="small muted quiz__err" role="alert" hidden>Answer all ten questions to see the result.</span></div>
</form>
<section class="quiz-res" aria-live="polite" hidden>
  <h2 class="h3">Your result</h2>
  <p class="quiz-res__sum"></p>
  <div class="quiz-res__grid">
    <div><h3 class="quiz-res__h quiz-res__h--ok">Ready</h3><ul class="quiz-res__ok"></ul></div>
    <div><h3 class="quiz-res__h quiz-res__h--miss">Missing or not sure</h3><ul class="quiz-res__miss"></ul></div>
  </div>
  <h3 class="h3" style="margin-top:28px">Next steps</h3><ol class="quiz-res__next"></ol>
  <p class="small muted">This is guidance, not an official decision. Your State authority and the crediting programme decide.</p>
  <div class="form__actions"><a class="btn quiz-res__send" href="/${z.kind === "quote" ? "quote" : "offer-units"}/">Send this to our desk ${arrow}</a><button class="btn btn--ghost" type="button" data-quiz-reset>Start again</button></div>
</section></div>
<div class="prose" style="margin-top:40px"><p>Useful next: <a href="/corsia-deadlines/">CORSIA deadlines</a>, <a href="/corsia-eligible-programmes/">eligible programmes</a>, <a href="/corsia-letters-of-authorization/">letters of authorization</a>, <a href="/due-diligence/">due diligence checklist</a> and <a href="/corsia-questions/">CORSIA questions</a>.</p></div>${disclaimer}${hubBack}`;
      shell({ urlPath: `/${z.slug}/`, title: z.title, fullTitle: z.fullTitle, description: z.description, eyebrow: "Tool", heading: z.heading, lede: z.lede, inner,
        jsonld: { "@context": "https://schema.org", "@type": "WebApplication", name: z.title, url: `${site.url}/${z.slug}/`, applicationCategory: "BusinessApplication", operatingSystem: "Any", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, provider: { "@id": ORG_ID } } });
    }
  }

  // ------------------------------------------------------------ downloads
  function downloadPages() {
    if (!downloads.length) return;
    const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
    const meta = (x) => `${esc(x.format)}${x.pages ? `, ${x.pages} pages` : ""}${x.sheets ? `, ${x.sheets} sheets` : ""}, ${size(fs.statSync(path.join(SRC, "public", x.file)).size)}`;
    for (const x of downloads) {
      shell({ urlPath: `/downloads/${x.slug}/`, title: x.title, description: `${x.description} Free download, no email needed.`.slice(0, 158),
        eyebrow: "Free download", heading: x.title, lede: x.description,
        crumbs: [{ name: "Free downloads", url: "/downloads/" }, { name: x.title, url: `/downloads/${x.slug}/` }],
        inner: `<p><a class="btn" href="${esc(x.file)}" download>Download (${meta(x)}) ${arrow}</a></p><p class="small muted">Free, no email needed. Checked ${dateFull(x.checked)}. Guidance only, not legal advice.</p>${x.contents?.length ? `<div class="prose"><h2 id="inside">What is inside</h2><ul>${x.contents.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>` : ""}${downloads.length > 1 ? `<h2 class="h3" style="margin-top:36px">Other free downloads</h2><ul class="dlist">${downloads.filter((o) => o.slug !== x.slug).map((o) => `<li><a href="/downloads/${esc(o.slug)}/">${esc(o.title)}</a></li>`).join("")}</ul>` : ""}<p class="small" style="margin-top:28px"><a href="/downloads/">All free downloads ${arrow}</a></p>${hubBack}` });
    }
    shell({ urlPath: "/downloads/", title: "Free CORSIA downloads", fullTitle: "Free CORSIA Guides, Templates and Workbooks",
      description: "Free CORSIA quick guide, request for proposal template, due diligence workbook, seller checklist and offsetting worksheet. No email needed.",
      eyebrow: "Free downloads", heading: "Free CORSIA guides and templates.", lede: "PDF and Excel files you can use straight away. No email needed.", img: PHOTOS.kb,
      inner: `<div class="dl-cards">${downloads.map((x) => `<article class="dl-card"><p class="eyebrow">${meta(x)}</p><h2 class="h3"><a href="/downloads/${esc(x.slug)}/">${esc(x.title)}</a></h2><p>${esc(x.description)}</p><p><a class="btn btn--sm" href="${esc(x.file)}" download>Download ${arrow}</a></p></article>`).join("")}</div>
<p class="small muted" style="margin-top:24px">Also: the <a href="/downloads/corsia-due-diligence-checklist.csv" download>due diligence checklist (CSV)</a>${has.deadlines ? ` and <a href="/downloads/corsia-deadlines.ics" download>CORSIA deadlines calendar (.ics)</a>` : ""}.</p>${hubBack}` });
  }

  // ------------------------------------------------------------ /verify-us/
  function verifyPage() {
    const f = path.join(SRC, "content/pages/verify-us.md");
    if (!fs.existsSync(f)) return;
    const r = renderMarkdown(fs.readFileSync(f, "utf8"));
    const o = site.offices[0];
    const details = `<aside class="notebox" aria-label="Our details"><p class="side-label">Our details, to check against any paper we send</p><dl class="kv">
<div><dt>Trading name</dt><dd>DS Technoverse (DSTechnoverse)</dd></div><div><dt>Legal form</dt><dd>Sole proprietorship</dd></div><div><dt>Proprietor</dt><dd>Shwetam Modi</dd></div>
<div><dt>Head office</dt><dd>${o.lines.map(esc).join(", ")}</dd></div><div><dt>Phone</dt><dd><a href="${site.phoneHref}">${esc(site.phone)}</a></dd></div><div><dt>Email</dt><dd><a href="mailto:${site.email}">${esc(site.email)}</a></dd></div>
</dl><p class="small muted">We introduce buyers and sellers and check units. We do not hold carbon credits or client money.</p></aside>`;
    emit("/verify-us/", page({ path: "/verify-us/", title: "How to verify us and any seller", fullTitle: "How to Verify Us and Any Carbon Credit Seller",
      description: "How to check our business and any carbon credit seller: company register, legal name, mandate letter, public registry record, serial numbers. Never pay on a screenshot.",
      breadcrumbs: [{ name: "Verify us", url: "/verify-us/" }],
      body: `${phead({ crumbs: [{ label: "Verify us" }], eyebrow: "Trust", title: "How to check us, and any seller.", lede: "The checks we would run ourselves before paying anyone for carbon credits." })}
<section class="section section--tight"><div class="wrap"><div class="doc-grid doc-grid--2 lp"><article>${details}<div class="prose">${r.html}</div>${hubBack}</article><aside class="toc" aria-label="On this page">${r.toc.length ? `<p class="side-label">On this page</p>${r.toc.filter((t) => t.depth === 2).map((t) => `<a href="#${t.id}" class="lvl2">${esc(t.text)}</a>`).join("")}` : ""}</aside></div></div></section>${ctaBand()}` }));
  }

  // ------------------------------------------------------------ the hub
  function hubPage(topicHubs) {
    const card = (href, title, text, tag) => `<a class="hub-card" href="${href}"><span class="eyebrow">${esc(tag)}</span><span class="hub-card__t">${esc(title)}</span><span class="hub-card__d">${esc(text)}</span></a>`;
    const data = [
      has.loa && card("/corsia-letters-of-authorization/", "Letters of authorization", "Which host countries have authorised units for CORSIA, with sources.", "Data"),
      has.supply && card("/corsia-supply/", "Supply and demand", "Units labelled so far next to published demand estimates.", "Data"),
      has.programmes && card("/corsia-eligible-programmes/", "Eligible programmes", "Approved programmes for 2024–2026 and 2027–2029, with conditions.", "Data"),
      has.deadlines && card("/corsia-deadlines/", "Deadlines and dates", "Reporting, notification and cancellation dates, with calendar files.", "Data"),
      card("/corsia-price/", "Price tracker", "Published CORSIA Phase 1 price assessments, dated and sourced.", "Data"),
      liveProjects.length && card("/corsia-projects/", "CORSIA projects", "Public registry information on projects with CORSIA documents.", "Data"),
    ].filter(Boolean);
    const tools = [
      card("/corsia-readiness-check/", "Airline readiness check", "Ten questions on the January 2028 deadline. Instant result.", "Tool"),
      card("/corsia-seller-check/", "Seller check", "Can your credits be sold for CORSIA? Ten questions.", "Tool"),
      card("/calculator/", "Offsetting estimator", "Estimate an offsetting requirement and its cost.", "Tool"),
      card("/due-diligence/", "Due diligence checklist", "The checks we run on every lot. Download and use it.", "Tool"),
      card("/how-a-deal-works/", "How a deal works", "Nine steps from enquiry to proof of cancellation.", "Guide"),
      card("/verify-us/", "Verify us and any seller", "How to check who you are dealing with.", "Guide"),
    ];
    const qs = has.questions ? D.questions.groups.map((g) => card(`/corsia-questions/#${g.id}`, `${g.title}: ${g.questions.length} questions`, g.questions.slice(0, 2).map((q) => q.q).join(" "), "Questions")) : [];
    const countries = liveCountries.length ? `<h2 class="h3 hub-h" id="countries">Country pages</h2><p class="hub-chips">${liveCountries.map((c) => `<a class="chip" href="/corsia-credits/${c.slug}/">${esc(c.name)}</a>`).join("")}</p>` : "";
    const dls = downloads.length ? downloads.map((x) => card(`/downloads/${x.slug}/`, x.title, x.description, `Free ${x.format}`)) : [];
    const guides = topicHubs.map((t) => card(t.hub, t.label, `Main guide on ${t.topic.toLowerCase()}.`, "Guide"));
    const sec = (id, t, list) => list.length ? `<h2 class="h3 hub-h" id="${id}">${t}</h2><div class="hub-cards">${list.join("")}</div>` : "";
    const inner = `${sec("data", "Data pages", data)}${sec("tools", "Tools and checks", tools)}${sec("questions", "Questions", qs)}${countries}${sec("downloads", "Free downloads", dls)}${sec("guides", "Main guides", guides)}${disclaimer}`;
    shell({ urlPath: "/corsia-hub/", title: "CORSIA Hub", fullTitle: "CORSIA Hub: Data, Tools, Questions and Guides",
      description: "Every CORSIA data page, tool, question and guide in one place: letters of authorization, supply, eligible programmes, deadlines, prices and checklists.",
      eyebrow: "CORSIA Hub", heading: "Everything on CORSIA, in one place.", lede: "Data pages, tools, short answers, country pages, free downloads and our main guides.", img: PHOTOS.services, inner,
      jsonld: { "@context": "https://schema.org", "@type": "CollectionPage", "@id": `${site.url}/corsia-hub/#webpage`, url: `${site.url}/corsia-hub/`, name: "CORSIA Hub" } });
  }

  // ------------------------------------------------------------ related blocks for articles
  const allQs = has.questions ? D.questions.groups.flatMap((g) => g.questions) : [];
  const STOPW = new Set(["what", "does", "the", "and", "for", "with", "from", "your", "can", "how", "who", "when", "should", "into", "have", "this", "that", "are", "will", "need", "corsia", "carbon", "credit", "credits", "units", "unit", "airline", "airlines"]);
  const wordsOf = (s) => new Set(String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 3 && !STOPW.has(w)));
  function related(a) {
    const text = `${a.title} ${a.excerpt || ""} ${(a.tags || []).join(" ")}`;
    const aw = wordsOf(`${text} ${(a.body || "").match(/^#{2,3} .+$/gm)?.join(" ") || ""}`);
    const qs = allQs.map((q) => ({ q, s: [...wordsOf(`${q.q} ${q.a}`)].filter((w) => aw.has(w)).length })).filter((x) => x.s >= 2).sort((x, y) => y.s - x.s).slice(0, 4).map((x) => x.q);
    const dp = DATA_PAGES.filter((p) => has[p.key] && p.re.test(`${text} ${a.body || ""}`.slice(0, 20000))).slice(0, 3);
    if (!dp.length) dp.push(...DATA_PAGES.filter((p) => has[p.key]).slice(0, 2));
    if (!qs.length && !dp.length) return "";
    return `<aside class="relx" aria-label="Related questions and data">
${qs.length ? `<div><p class="side-label">Related questions</p><ul>${qs.map((q) => `<li><a href="/corsia-questions/#${esc(q.id)}">${esc(q.q)}</a></li>`).join("")}</ul></div>` : ""}
${dp.length ? `<div><p class="side-label">Related data</p><ul>${dp.map((p) => `<li><a href="${p.href}">${esc(p.label)}</a></li>`).join("")}</ul></div>` : ""}
</aside>`;
  }

  return {
    related,
    build(topicHubs) { loaPages(); programmesPage(); supplyPage(); deadlinesPage(); projectPages(); questionsPage(); quizPages(); downloadPages(); verifyPage(); hubPage(topicHubs); },
    counts: () => ({ countries: liveCountries.length, draftCountries: has.loa ? D.loa.countries.length - liveCountries.length : 0, downloads: downloads.length }),
  };
}
