// The two enquiry forms: "Get a CORSIA quote" (buyers) and "Offer CORSIA units" (sellers).
// build.mjs renders the fields from this list and functions/api/enquiry.js validates against it,
// so the browser and the server always agree on what is required.

const contact = [
  { name: "name", label: "Name", type: "text", required: true, max: 120, autocomplete: "name" },
  { name: "company", label: "Company", type: "text", required: true, max: 160, autocomplete: "organization" },
  { name: "email", label: "Work email", type: "email", required: true, max: 160, autocomplete: "email" },
  { name: "whatsapp", label: "WhatsApp number", type: "tel", required: false, max: 24, autocomplete: "tel", hint: "Optional. With country code, e.g. +44 7700 900123." },
];

export const FORMS = {
  quote: {
    prefix: "CQ",
    title: "CORSIA quote request",
    fields: [
      ...contact,
      { name: "role", label: "You are", type: "select", required: true, options: { airline: "An airline (aircraft operator)", trader: "A trader or broker", company: "A company", developer: "A project developer" } },
      { name: "units", label: "Units needed (tCO₂e)", type: "int", required: true, min: 1, max: 100000000 },
      { name: "firstLot", label: "Size of the first lot (tCO₂e)", type: "int", required: true, min: 1, max: 100000000 },
      { name: "neededBy", label: "Needed by", type: "date", required: true, future: true },
      { name: "registry", label: "Registry", type: "select", required: true, options: { verra: "Verra", "gold-standard": "Gold Standard", any: "No preference" } },
      { name: "delivery", label: "Delivery", type: "select", required: true, options: { transfer: "Transfer to our registry account", cancellation: "Cancellation on our behalf" } },
      { name: "signer", label: "Who will sign the contract and complete KYC?", type: "select", required: true, options: { us: "We will", client: "Our client will", undecided: "Not decided yet" } },
      { name: "targetPrice", label: "Target price (USD per tCO₂e)", type: "money", required: false, min: 0, max: 10000, hint: "Optional." },
      { name: "notes", label: "Anything else we should know", type: "textarea", required: false, max: 2000, hint: "Optional. Vintages you can accept, host countries, deadlines." },
      { name: "listing", type: "hidden", required: false, max: 120 },
    ],
    check: (v) => (v.units && v.firstLot && v.firstLot > v.units ? { firstLot: "The first lot cannot be larger than the total units." } : {}),
  },
  offer: {
    prefix: "CO",
    title: "CORSIA units offer",
    fields: [
      ...contact,
      { name: "sellerType", label: "You are", type: "select", required: true, options: { owner: "The owner of the units", broker: "A broker or agent for the owner" } },
      { name: "projectId", label: "Registry project ID", type: "text", required: true, max: 60, hint: "As shown on the public registry, e.g. VCS 1234 or GS 5678." },
      { name: "registry", label: "Registry", type: "select", required: true, options: { verra: "Verra", "gold-standard": "Gold Standard", other: "Another registry" } },
      { name: "vintage", label: "Vintage", type: "int", required: true, min: 2000, max: 2100 },
      { name: "volume", label: "Volume (tCO₂e)", type: "int", required: true, min: 1, max: 100000000 },
      { name: "corsiaLabel", label: "CORSIA Phase 1 label", type: "select", required: true, options: { labelled: "Labelled", applied: "Applied for", "not-labelled": "Not labelled", unknown: "Not sure" } },
      { name: "loaStatus", label: "Letter of Authorization", type: "select", required: true, options: { received: "Received", pending: "Requested, pending", none: "Not requested", unknown: "Not sure" } },
      { name: "price", label: "Asking price (USD per tCO₂e)", type: "money", required: true, min: 0, max: 10000 },
      { name: "priceValidUntil", label: "Price valid until", type: "date", required: true, future: true },
      { name: "notes", label: "Anything else we should know", type: "textarea", required: false, max: 2000, hint: "Optional. Issuance dates, documents you can share, delivery terms." },
    ],
    check: () => ({}),
  },
};

// Reference numbers look like CQ-20261224-7KQ4: form prefix, date (UTC) and 4 characters that cannot be misread.
// main.js makes the same shape in the browser when the server cannot be reached.
export const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function makeRef(prefix, now, bytes) {
  const tail = [...bytes].slice(0, 4).map((b) => REF_CHARS[b % REF_CHARS.length]).join("");
  return `${prefix}-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${tail}`;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{7,24}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Returns { values, errors }. values holds only known fields, trimmed and typed; errors maps field name to a message.
// today is "YYYY-MM-DD" (passed in so tests can fix the date).
export function validate(kind, input, today = new Date().toISOString().slice(0, 10)) {
  const form = FORMS[kind];
  if (!form) return { values: {}, errors: { form: "Unknown form." } };
  const values = {}, errors = {};
  for (const f of form.fields) {
    const raw = input?.[f.name];
    const s = typeof raw === "string" ? raw.trim() : raw == null ? "" : String(raw).trim();
    if (!s) {
      if (f.required) errors[f.name] = f.type === "select" ? `Choose an answer for “${f.label}”.` : `Fill in “${f.label}”.`;
      continue;
    }
    if (f.max && s.length > f.max) { errors[f.name] = `${f.label || f.name} is too long.`; continue; }
    if (f.type === "email" && !EMAIL.test(s)) { errors[f.name] = "Enter a valid email address."; continue; }
    if (f.type === "tel" && !PHONE.test(s)) { errors[f.name] = "Enter a phone number with digits only, and the country code."; continue; }
    if (f.type === "select" && !Object.hasOwn(f.options, s)) { errors[f.name] = `Choose an option for ${f.label}.`; continue; }
    if (f.type === "int" || f.type === "money") {
      const n = Number(s.replace(/,/g, ""));
      const ok = Number.isFinite(n) && (f.type === "money" || Number.isInteger(n)) && n >= f.min && n <= f.max;
      if (!ok) { errors[f.name] = `${f.label} must be a ${f.type === "int" ? "whole " : ""}number between ${f.min} and ${f.max.toLocaleString("en-US")}.`; continue; }
      values[f.name] = f.type === "money" ? Math.round(n * 100) / 100 : n;
      continue;
    }
    if (f.type === "date") {
      if (!DATE.test(s) || Number.isNaN(Date.parse(s))) { errors[f.name] = `${f.label} must be a date.`; continue; }
      if (f.future && s < today) { errors[f.name] = `${f.label} cannot be in the past.`; continue; }
    }
    values[f.name] = s;
  }
  Object.assign(errors, Object.fromEntries(Object.entries(form.check(values)).filter(([k]) => !errors[k])));
  return { values, errors };
}

// Field label and display value pairs, for the email alert and the WhatsApp message.
export function summary(kind, values) {
  return FORMS[kind].fields
    .filter((f) => f.label && values[f.name] !== undefined && values[f.name] !== "")
    .map((f) => [f.label, f.type === "select" ? f.options[values[f.name]] : f.type === "int" ? values[f.name].toLocaleString("en-US") : String(values[f.name])]);
}
