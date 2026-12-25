// corsiacarboncredit.in: quote / offer enquiries → Google Sheet row + email alert to the desk.
// Bound to the Google Sheet "CORSIA Enquiries". Called only by the website's server (functions/api/enquiry.js),
// which sends the shared token. Deploy: see docs/ENQUIRY-FORMS.md.
//
// The token is read from the TOKEN script property, or from SECRET_TOKEN in Secrets.gs (a file that is pushed
// with clasp but never committed to git).
const TO = "dstechnoverse@gmail.com";
const MAX_PER_EMAIL = 3;     // forms from the same email address ...
const WINDOW_SECONDS = 600;  // ... within 10 minutes
const MIN_ELAPSED_MS = 3000; // a form filled in faster than this is a script
const KEEP_MONTHS = 12;      // rows older than this are deleted by the monthly cleanup
const TABS = ["Quotes", "Offers"];

const REQUIRED = {
  quote: ["name", "company", "email", "role", "units", "firstLot", "neededBy", "registry", "delivery", "signer"],
  offer: ["name", "company", "email", "sellerType", "projectId", "registry", "vintage", "volume", "corsiaLabel", "loaStatus", "price", "priceValidUntil"],
};
const MAX_LENGTH = { name: 120, company: 160, email: 160, whatsapp: 24, projectId: 60, listing: 120, notes: 2000 };
const DEFAULT_MAX_LENGTH = 200;
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REF_FORMAT = /^C[QO]-\d{8}-[A-Z0-9]{4,5}$/;

function expectedToken() {
  const fromProps = PropertiesService.getScriptProperties().getProperty("TOKEN");
  if (fromProps) return fromProps;
  return typeof SECRET_TOKEN !== "undefined" ? SECRET_TOKEN : "";
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "bad json" });
  }
  const token = expectedToken();
  if (!token || body.token !== token) return reply({ ok: false, error: "bad token" });

  // Admin action: delete a test enquiry's row by its reference.
  if (body.action === "delete") {
    if (!REF_FORMAT.test(String(body.ref || ""))) return reply({ ok: false, error: "bad reference" });
    return reply({ ok: true, deleted: deleteRows((ref) => ref === body.ref) });
  }

  const problem = checkEnquiry(body);
  if (problem) return reply({ ok: false, error: problem });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!underRateLimit(body.data.email)) return reply({ ok: false, error: "rate limit" });
    addRow(body);
  } finally {
    lock.releaseLock();
  }

  const fields = body.fields || [];
  MailApp.sendEmail({
    to: TO,
    replyTo: body.data.email,
    subject: `${body.form} ${body.ref} from ${body.data.name}`,
    body: [body.form, `Reference: ${body.ref}`, `Received: ${body.created} (UTC)`, "", ...fields.map(([k, v]) => `${k}: ${v}`)].join("\n"),
  });
  return reply({ ok: true, ref: body.ref });
}

// A health check that shows no data.
function doGet() {
  return reply({ ok: true, service: "corsia-enquiries" });
}

// Server-side validation: required fields, email format and length limits. Returns "" when the enquiry is fine.
function checkEnquiry(b) {
  const required = REQUIRED[b.kind];
  if (!required) return "unknown form";
  if (!REF_FORMAT.test(String(b.ref || ""))) return "bad reference";
  if (typeof b.elapsed === "number" && b.elapsed < MIN_ELAPSED_MS) return "too fast";
  const d = b.data || {};
  for (const k of required) if (d[k] === undefined || String(d[k]).trim() === "") return `missing ${k}`;
  if (!EMAIL_FORMAT.test(String(d.email))) return "bad email";
  for (const k in d) if (String(d[k]).length > (MAX_LENGTH[k] || DEFAULT_MAX_LENGTH)) return `too long: ${k}`;
  const fields = b.fields || [];
  if (fields.length > 30) return "too many fields";
  for (const [label, value] of fields) if (String(label).length > 120 || String(value).length > 2000) return "field too long";
  return "";
}

// At most MAX_PER_EMAIL forms per email address in WINDOW_SECONDS.
function underRateLimit(email) {
  const cache = CacheService.getScriptCache();
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(email).trim().toLowerCase());
  const key = "rl:" + Utilities.base64EncodeWebSafe(digest);
  const now = Date.now();
  const recent = JSON.parse(cache.get(key) || "[]").filter((t) => now - t < WINDOW_SECONDS * 1000);
  if (recent.length >= MAX_PER_EMAIL) return false;
  recent.push(now);
  cache.put(key, JSON.stringify(recent), WINDOW_SECONDS);
  return true;
}

// One tab per form ("Quotes", "Offers"). A new field gets a new column at the end.
function addRow(b) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tabName = b.kind === "offer" ? "Offers" : "Quotes";
  const sheet = ss.getSheetByName(tabName) || ss.insertSheet(tabName);
  const fields = b.fields || [];
  let header = sheet.getLastRow() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : [];
  if (!header.length) header = ["Received (UTC)", "Reference"];
  fields.forEach(([label]) => { if (header.indexOf(label) < 0) header.push(label); });
  sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight("bold");
  const byLabel = Object.fromEntries(fields);
  const cell = (v) => (/^[=+\-@]/.test(String(v)) ? "'" + v : v); // never let a visitor's text run as a formula
  sheet.appendRow(header.map((h) => cell(h === "Received (UTC)" ? b.created : h === "Reference" ? b.ref : byLabel[h] || "")));
}

// Deletes rows whose test(reference, receivedDate) is true, in both tabs. Returns how many were deleted.
function deleteRows(test) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let deleted = 0;
  for (const name of TABS) {
    const sheet = ss.getSheetByName(name);
    if (!sheet || sheet.getLastRow() < 2) continue;
    const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
    for (let i = values.length - 1; i >= 0; i--) {
      if (test(String(values[i][1]), new Date(values[i][0]))) { sheet.deleteRow(i + 2); deleted++; }
    }
  }
  return deleted;
}

// Monthly: delete enquiries older than KEEP_MONTHS (the privacy note promises 12 months).
function cleanupOld() {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - KEEP_MONTHS);
  return deleteRows((ref, received) => !isNaN(received) && received < cutoff);
}

// Run once from the editor (Run → setup): grants the permissions and creates the monthly cleanup trigger.
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  TABS.forEach((name) => ss.getSheetByName(name) || ss.insertSheet(name));
  const sheet1 = ss.getSheetByName("Sheet1");
  if (sheet1 && ss.getSheets().length > 1 && sheet1.getLastRow() === 0) ss.deleteSheet(sheet1);
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === "cleanupOld").forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("cleanupOld").timeBased().onMonthDay(1).atHour(3).create();
  MailApp.getRemainingDailyQuota();
  return "ready";
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
