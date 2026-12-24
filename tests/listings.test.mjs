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
