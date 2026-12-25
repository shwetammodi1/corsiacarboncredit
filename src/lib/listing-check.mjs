// Checks a marketplace listing (src/data/projects.json) before the build publishes it.
// build.mjs stops with these messages, so a listing cannot go live as "verified" with gaps.
//
// To publish a real lot, change "listing" from "sample" to "verified" and fill in every field below.
// The developer's name is shown only when "developerPermission" is true (written permission received).

export const LISTING_STATES = ["sample", "verified", "sold"];
export const VERIFIED_FIELDS = ["registry", "registryId", "registryUrl", "vintage", "volume", "checkedDate", "confirmedBy", "price", "priceType", "priceDate"];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const YEAR = /^(19|20)\d{2}$/;
const empty = (v) => v === undefined || v === null || v === "";

// Returns a list of problems; an empty list means the listing can be published.
// today is "YYYY-MM-DD" (passed in so tests can fix the date).
export function listingErrors(p, today = new Date().toISOString().slice(0, 10)) {
  const errs = [];
  if (!LISTING_STATES.includes(p.listing)) return [`"listing" must be one of ${LISTING_STATES.join(", ")}`];
  if (p.developerPermission !== undefined && typeof p.developerPermission !== "boolean") errs.push(`"developerPermission" must be true or false`);
  // Sample listings carry "dummy": true (names, volumes and prices are illustrative). A real lot never does.
  if (p.listing !== "sample" && p.dummy) errs.push(`a "${p.listing}" listing cannot be dummy data; remove "dummy": true only after replacing every field with real data`);
  if (p.listing === "sample" && p.dummy !== true) errs.push('a sample listing must carry "dummy": true');
  if (p.listing === "sample") {
    if (p.developerPermission) errs.push("a sample listing never shows a developer name; remove developerPermission");
    return errs;
  }
  if (p.listing !== "verified") return errs;

  const missing = VERIFIED_FIELDS.filter((k) => empty(p[k]));
  if (missing.length) errs.push(`marked verified but missing: ${missing.join(", ")}`);
  if (!empty(p.registryUrl) && !/^https:\/\/\S+$/.test(p.registryUrl)) errs.push(`"registryUrl" must be the full https:// link to the public registry record`);
  if (!empty(p.volume) && !(Number.isInteger(p.volume) && p.volume > 0)) errs.push(`"volume" must be a whole number above 0`);
  if (!empty(p.price) && !(typeof p.price === "number" && p.price > 0)) errs.push(`"price" must be a number above 0`);
  if (!empty(p.vintage) && !YEAR.test(String(p.vintage))) errs.push(`"vintage" must be a year, e.g. "2023"`);
  for (const k of ["checkedDate", "priceDate"]) {
    if (empty(p[k])) continue;
    if (!DATE.test(p[k]) || Number.isNaN(Date.parse(p[k]))) errs.push(`"${k}" must be a date written YYYY-MM-DD`);
    else if (p[k] > today) errs.push(`"${k}" cannot be in the future`);
  }
  for (const l of p.lots || []) {
    if (!YEAR.test(String(l.vintage ?? "")) || !(Number.isInteger(l.volume) && l.volume > 0)) errs.push("each lot needs a vintage year and a whole-number volume above 0");
  }
  return errs;
}

// The developer's name may appear only on a real listing with written permission.
export const showDeveloper = (p) => p.listing !== "sample" && p.developerPermission === true && !empty(p.developer);
