import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMS, validate, summary } from "../src/lib/enquiry-schema.mjs";

const TODAY = "2026-12-24";
// DUMMY – test fixture only, never published.
const quote = {
  name: "A Buyer", company: "Example Air", email: "ops@example.com", role: "airline",
  units: "50,000", firstLot: "10000", neededBy: "2027-03-31", registry: "verra", delivery: "cancellation", signer: "us",
};
// DUMMY – test fixture only, never published.
const offer = {
  name: "A Seller", company: "Example Projects", email: "desk@example.com", sellerType: "owner", projectId: "VCS 1234",
  registry: "verra", vintage: "2021", volume: "20000", corsiaLabel: "applied", loaStatus: "pending", price: "18.5", priceValidUntil: "2027-01-31",
};

test("a complete quote request passes, with numbers typed as numbers", () => {
  const { values, errors } = validate("quote", quote, TODAY);
  assert.deepEqual(errors, {});
  assert.equal(values.units, 50000);
  assert.equal(values.firstLot, 10000);
});

test("a complete offer passes", () => {
  assert.deepEqual(validate("offer", offer, TODAY).errors, {});
});

test("every required field is checked on the server", () => {
  for (const kind of Object.keys(FORMS)) {
    const { errors } = validate(kind, {}, TODAY);
    for (const f of FORMS[kind].fields.filter((x) => x.required)) assert.ok(errors[f.name], `${kind}: ${f.name} should be required`);
  }
});

test("bad values are rejected", () => {
  const { errors } = validate("quote", { ...quote, email: "not-an-email", role: "pilot", units: "-5", neededBy: "2020-01-01", whatsapp: "call me" }, TODAY);
  assert.ok(errors.email && errors.role && errors.units && errors.neededBy && errors.whatsapp);
});

test("the first lot cannot be larger than the total", () => {
  assert.ok(validate("quote", { ...quote, firstLot: "60000" }, TODAY).errors.firstLot);
});

test("unknown fields are dropped and long text is refused", () => {
  const { values, errors } = validate("quote", { ...quote, admin: "yes", notes: "x".repeat(2001) }, TODAY);
  assert.equal(values.admin, undefined);
  assert.ok(errors.notes);
});

test("summary shows option labels, not codes", () => {
  const { values } = validate("quote", quote, TODAY);
  const s = Object.fromEntries(summary("quote", values));
  assert.equal(s["You are"], "An airline (aircraft operator)");
  assert.equal(s["Units needed (tCO₂e)"], "50,000");
});

import { makeRef } from "../src/lib/enquiry-schema.mjs";

test("reference numbers look like CQ-20261224-XXXX", () => {
  const ref = makeRef("CQ", new Date("2026-12-24T10:00:00Z"), [0, 1, 31, 255]);
  assert.match(ref, /^CQ-20261224-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(ref, "CQ-20261224-AB9" + "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[255 % 32]);
});
