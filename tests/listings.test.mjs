import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const projects = JSON.parse(fs.readFileSync(new URL("../src/data/projects.json", import.meta.url), "utf8"));
const VERIFIED_FIELDS = ["registry", "registryId", "registryUrl", "vintage", "volume", "checkedDate", "confirmedBy"];

test("every listing is sample, verified or sold", () => {
  for (const p of projects) assert.ok(["sample", "verified", "sold"].includes(p.listing), `${p.slug}: listing is "${p.listing}"`);
});

test("a verified listing has its registry record and availability check filled in", () => {
  for (const p of projects.filter((x) => x.listing === "verified")) {
    for (const k of VERIFIED_FIELDS) assert.ok(p[k] !== undefined && p[k] !== "", `${p.slug}: ${k} is empty`);
  }
});

test("CORSIA and deal fields use only the allowed values, or stay empty", () => {
  const allowed = {
    corsiaLabel: ["labelled", "applied", "not-labelled"],
    loaStatus: ["received", "pending"],
    adjustmentCover: ["adjustment", "insurance", "guarantee"],
    priceType: ["firm", "indicative", "on-request"],
    deliveryMethod: ["transfer", "cancellation"],
  };
  for (const p of projects) {
    for (const [k, vals] of Object.entries(allowed)) assert.ok(!p[k] || vals.includes(p[k]), `${p.slug}: ${k} is "${p[k]}"`);
    for (const [d, v] of Object.entries(p.documents || {})) assert.ok(!v || ["available", "on-request"].includes(v), `${p.slug}: document "${d}" is "${v}"`);
    for (const l of p.lots || []) assert.ok(l.vintage && l.volume > 0, `${p.slug}: each lot needs a vintage and a volume`);
  }
});

test("a sample listing claims no CORSIA label, LoA or adjustment cover", () => {
  for (const p of projects.filter((x) => x.listing === "sample")) {
    for (const k of ["corsiaLabel", "loaStatus", "adjustmentCover"]) assert.ok(!p[k], `${p.slug}: sample listing has ${k} set`);
  }
});

import { listingErrors, showDeveloper } from "../src/lib/listing-check.mjs";

// DUMMY – test fixture only, never published.
const realLot = {
  slug: "x", listing: "verified", developer: "Dev Co", registry: "Verra (VCS)", registryId: "VCS 1234",
  registryUrl: "https://registry.verra.org/app/projectDetail/VCS/1234", vintage: "2022", volume: 10000,
  checkedDate: "2026-12-20", confirmedBy: "Seller email, 20 Dec 2026", price: 14, priceType: "indicative", priceDate: "2026-12-20",
};

test("every listing in projects.json passes the publish check", () => {
  for (const p of projects) assert.deepEqual(listingErrors(p), [], p.slug);
});

test("a complete verified listing passes; gaps and bad values are refused", () => {
  assert.deepEqual(listingErrors(realLot, "2026-12-24"), []);
  assert.match(listingErrors({ ...realLot, registryId: "", confirmedBy: "" }, "2026-12-24")[0], /missing: registryId, confirmedBy/);
  assert.ok(listingErrors({ ...realLot, registryUrl: "registry.verra.org/1234" }, "2026-12-24").some((e) => /registryUrl/.test(e)));
  assert.ok(listingErrors({ ...realLot, volume: 0 }, "2026-12-24").some((e) => /volume/.test(e)));
  assert.ok(listingErrors({ ...realLot, checkedDate: "2027-01-05" }, "2026-12-24").some((e) => /future/.test(e)));
  assert.ok(listingErrors({ ...realLot, vintage: "22" }, "2026-12-24").some((e) => /vintage/.test(e)));
  assert.ok(listingErrors({ ...realLot, listing: "live" }).length);
});

test("a developer name is shown only on a real listing with written permission", () => {
  assert.equal(showDeveloper(realLot), false);
  assert.equal(showDeveloper({ ...realLot, developerPermission: true }), true);
  assert.equal(showDeveloper({ ...realLot, listing: "sample", developerPermission: true }), false);
  assert.ok(listingErrors({ ...realLot, listing: "sample", developerPermission: true }).length);
});

test("dummy data stays sample: a sample needs dummy: true, a verified lot must not have it", () => {
  assert.ok(listingErrors({ ...realLot, dummy: true }, "2026-12-24").some((e) => /cannot be dummy/.test(e)));
  assert.ok(listingErrors({ slug: "s", listing: "sample" }).some((e) => /must carry/.test(e)));
  assert.deepEqual(listingErrors({ slug: "s", listing: "sample", dummy: true }), []);
});
