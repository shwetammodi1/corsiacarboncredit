import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), "utf8"));
const DATE = /^\d{4}-\d{2}-\d{2}$/;

test("every price row has a date, a price, an assessor and a source anyone can open", () => {
  const { rows } = read("corsia-prices.json");
  assert.ok(rows.length > 0);
  for (const r of rows) {
    assert.match(r.date, DATE, `date ${r.date}`);
    assert.ok(typeof r.price === "number" && r.price > 0, `${r.date}: price`);
    for (const k of ["assessor", "what", "source"]) assert.ok(r[k], `${r.date}: ${k} is empty`);
    assert.match(r.url, /^https:\/\//, `${r.date}: url`);
    assert.match(r.published, DATE); assert.match(r.checked, DATE);
  }
});

test("buy requirements carry an approval flag and an expiry date, and no buyer names", () => {
  const { rows } = read("buy-requirements.json");
  for (const r of rows) {
    assert.equal(typeof r.approved, "boolean", `${r.id}: approved must be true or false`);
    assert.match(r.expires, DATE, `${r.id}: expires`);
    assert.equal(r.buyer, undefined, `${r.id}: do not store the buyer's name`);
  }
});

test("every business page has its markdown file and only known placeholders", () => {
  const dir = new URL("../src/content/pages/", import.meta.url);
  for (const f of fs.readdirSync(dir)) {
    const md = fs.readFileSync(new URL(f, dir), "utf8");
    for (const m of md.matchAll(/\{\{([^}]+)\}\}/g)) assert.ok(["form:quote", "form:offer", "checklist", "prices", "requirements"].includes(m[1]), `${f}: unknown {{${m[1]}}}`);
  }
});
