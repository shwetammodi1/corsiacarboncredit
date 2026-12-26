// Project pages are public registry information, never offers: no price, volume for sale or availability.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const d = JSON.parse(fs.readFileSync(new URL("../src/data/corsia-projects.json", import.meta.url), "utf8"));

test("project data carries no sale fields or sale wording", () => {
  for (const p of d.projects) {
    for (const k of ["price", "pricePerTonne", "available", "availableVolume", "forSale", "volumeForSale"]) assert.ok(!(k in p), `${p.id} has ${k}`);
    const text = JSON.stringify(p);
    assert.ok(!/\b(available (now|for sale)|for sale|in stock|buy now)\b/i.test(text), `${p.id} has sale wording`);
  }
});

test("published projects have a registry link and a registry check date", () => {
  for (const p of d.projects.filter((x) => x.status === "published")) {
    assert.match(p.registryUrl, /^https:\/\/registry\.verra\.org\//);
    assert.match(p.registryChecked || d.checked, /^\d{4}-\d{2}-\d{2}$/);
  }
});
