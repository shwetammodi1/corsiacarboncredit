// Monthly registry check for the project pages in src/data/corsia-projects.json.
// It reads each project's public record from the Verra registry and reports which
// CORSIA documents are listed. It only REPORTS: it never edits data or publishes a page.
//
//   node tools/check-registry.mjs            prints a report (Markdown)
//   node tools/check-registry.mjs --json     prints JSON
//
// Exit code is 0 unless the registry could not be read at all. The line
// "DRAFT_WITH_DEED: yes" appears when a draft project now lists a CORSIA deed,
// so the monthly GitHub workflow can open an issue for the owner to review.
import fs from "node:fs";

const API = "https://prod-us.api.platts.com/ci-raas-prod/br-reg/rest/public-report-manager/getProjectById";
const VCS_STANDARD_ID = "150000000000001"; // "Verified Carbon Standard" in the registry's standard list
const data = JSON.parse(fs.readFileSync(new URL("../src/data/corsia-projects.json", import.meta.url), "utf8"));

function docsOf(record) {
  const out = new Set();
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (o && typeof o === "object") {
      const name = o.public_document_name || o.project_document_name;
      const type = o.type_name || o.project_type_name;
      if (name) out.add(`${type || "Document"} | ${name}`);
      Object.values(o).forEach(walk);
    }
  };
  walk(record);
  return [...out];
}

const rows = [];
let readOk = 0;
for (const p of data.projects) {
  const num = String(p.id).replace(/\D/g, "");
  const row = { id: p.id, status: p.status, url: p.registryUrl };
  try {
    const r = await fetch(`${API}/${num}/Markit`, { headers: { standardId: VCS_STANDARD_ID, Origin: "https://registry.verra.org", Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    const docs = docsOf(j);
    row.registryStatus = j.state_name || null;
    row.deeds = docs.filter((d) => /CORSIA/i.test(d));
    row.loa = docs.filter((d) => /letter of authori[sz]ation|LoA/i.test(d));
    readOk++;
  } catch (e) {
    row.error = String(e.message || e);
  }
  rows.push(row);
}

const draftWithDeed = rows.filter((r) => r.status !== "published" && r.deeds?.length);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ checked: new Date().toISOString().slice(0, 10), rows, draftWithDeed: draftWithDeed.map((r) => r.id) }, null, 2));
} else {
  console.log(`# Registry check, ${new Date().toISOString().slice(0, 10)}\n`);
  console.log("| Project | Page | Registry status | CORSIA documents | LoA documents |\n|---|---|---|---|---|");
  for (const r of rows) console.log(`| [${r.id}](${r.url}) | ${r.status} | ${r.error ? "could not read: " + r.error : r.registryStatus || "—"} | ${r.deeds?.length ?? "—"} | ${r.loa?.length ?? "—"} |`);
  console.log("");
  if (draftWithDeed.length) {
    console.log("**Draft projects that now list a CORSIA document** (check the registry, then decide whether to publish; nothing was changed):\n");
    for (const r of draftWithDeed) console.log(`- ${r.id}: ${r.deeds.join("; ")}`);
  } else console.log("No draft project lists a CORSIA document yet.");
  console.log(`\nDRAFT_WITH_DEED: ${draftWithDeed.length ? "yes" : "no"}`);
}
if (!readOk) process.exit(1);
