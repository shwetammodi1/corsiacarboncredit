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
