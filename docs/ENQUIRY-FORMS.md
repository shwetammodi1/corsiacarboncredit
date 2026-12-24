# Quote and offer forms

Two forms take enquiries on the site:

| Page | Form | Reference looks like |
|---|---|---|
| `/quote/` | Get a CORSIA quote (buyers) | `CQ-20261224-7KQ4` |
| `/offer-units/` | Offer CORSIA units (sellers) | `CO-20261224-M3RT` |

The `/contact/` form is unchanged. It only opens WhatsApp or an email app and stores nothing.

## How it works

1. The browser checks the fields and the time trap: a form sent within 3 seconds of the page loading is stopped.
2. It sends the form to `POST /api/enquiry` (`functions/api/enquiry.js`). The server checks:
   - the hidden honeypot field `website` is empty (if not, it answers "ok" and drops the form)
   - the form was not sent within 3 seconds of the page loading
   - Turnstile passes, only if Turnstile is switched on (see below)
   - every field, again, with the same rules as the page (`src/lib/enquiry-schema.mjs`)
   - no more than 5 forms came from the same connection in the last hour
3. The enquiry is saved in Cloudflare KV (`corsia-enquiries`, binding `ENQUIRIES`).
4. The server forwards it to the Google Apps Script at `PUBLIC_ENQUIRY_ENDPOINT`. The script checks it again (required fields, email format, length limits, at most 3 forms from the same email in 10 minutes), adds a row to the Google Sheet and emails dstechnoverse@gmail.com.
5. The visitor sees a **Thank you** screen with the reference number, and two buttons, **WhatsApp** (wa.me/918085778977) and **Send by email** (dstechnoverse@gmail.com). Both open with every field and the reference filled in.
   - If the Apps Script confirmed the row and email, the screen says "We have received your request".
   - If `PUBLIC_ENQUIRY_ENDPOINT` is not set yet, or the script failed, or the server could not be reached at all, the screen says "One more step, please" and asks the visitor to send the details with one of the buttons. When the server cannot be reached, the browser makes the reference number itself, in the same format.

So the form never breaks: in the worst case the visitor sends the same details by WhatsApp or email.

## Set up email alerts: 5 steps (Hinglish)

Ye kaam ek baar karna hai, business Google account (dstechnoverse@gmail.com) se. Koi DNS change nahi, sab free.

**Step 1. Google Sheet banao.**
dstechnoverse@gmail.com se login karke browser mein `sheets.new` kholo. Upar left mein naam likho: `corsiacarboncredit.in enquiries`. ("Quotes" aur "Offers" tabs script khud bana dega.)

**Step 2. Script paste karo.**
Usi Sheet mein menu **Extensions → Apps Script** kholo. `Code.gs` mein jo code pehle se hai, sab delete karo aur neeche wala poora code paste karo. Upar **Save project** icon dabao (ya Ctrl+S). Project ka naam `Enquiry alerts` rakh do.

**Step 3. Token daalo.**
Apps Script mein left side **Project Settings** (gear icon) kholo → neeche **Script Properties** → **Add script property**.
- Property: `TOKEN`
- Value: alert token. Ye wahi value hai jo Cloudflare Pages secret `ALERT_WEBHOOK_TOKEN` mein already set hai (developer se lo).

Phir **Save script properties** dabao. Token se sirf hamari website hi is script ko chala sakti hai.

**Step 4. Web app deploy karo.**
Upar right **Deploy → New deployment** → "Select type" ke saamne gear icon → **Web app**.
- Description: `enquiries v1`
- Execute as: **Me (dstechnoverse@gmail.com)**
- Who has access: **Anyone**

**Deploy** dabao → **Authorize access** → apna account chuno → "Google hasn't verified this app" aaye to **Advanced → Go to Enquiry alerts (unsafe)** → **Allow**. (Ye aapka khud ka script hai, isliye ye warning normal hai.) Ab jo **Web app URL** dikhe (end mein `/exec`), use **Copy** karo.

**Step 5. URL Cloudflare mein daalo.**
dash.cloudflare.com → **Workers & Pages** → **corsiacarboncredit** → **Settings** → **Variables and Secrets** → **Add**:
- Type: **Secret**
- Variable name: `PUBLIC_ENQUIRY_ENDPOINT`
- Value: Step 4 wala URL

**Save** karo. Phir **Deployments** tab → sabse upar wali Production deployment ke **⋯ → Retry deployment** (ya agla git push). Test: `/quote/` par ek test form bhejo. Sheet ke "Quotes" tab mein row aani chahiye, Gmail mein email aana chahiye, aur Thank you screen par "We have received your request" dikhna chahiye. Test row baad mein delete kar do.

Command line se bhi Step 5 ho sakta hai: `npx wrangler pages secret put PUBLIC_ENQUIRY_ENDPOINT --project-name corsiacarboncredit`.

Script ka code baad mein badla to: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. URL wahi rehta hai.

"Anyone" ka matlab sirf itna hai ki URL Google login ke bina call ho sakta hai. Script bina sahi token wali request ko mana kar deta hai, aur URL sirf Cloudflare secret mein hai, website ke code ya page mein kahin nahi.

### Apps Script code

```js
// corsiacarboncredit.in: quote / offer enquiries → Google Sheet row + email alert to the desk.
// Called only by the website's server (functions/api/enquiry.js), which sends the TOKEN script property.
const TO = "dstechnoverse@gmail.com";
const MAX_PER_EMAIL = 3;     // forms from the same email address ...
const WINDOW_SECONDS = 600;  // ... within 10 minutes
const MIN_ELAPSED_MS = 3000; // a form filled in faster than this is a script

const REQUIRED = {
  quote: ["name", "company", "email", "role", "units", "firstLot", "neededBy", "registry", "delivery", "signer"],
  offer: ["name", "company", "email", "sellerType", "projectId", "registry", "vintage", "volume", "corsiaLabel", "loaStatus", "price", "priceValidUntil"],
};
const MAX_LENGTH = { name: 120, company: 160, email: 160, whatsapp: 24, projectId: 60, listing: 120, notes: 2000 };
const DEFAULT_MAX_LENGTH = 200;
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REF_FORMAT = /^C[QO]-\d{8}-[A-Z0-9]{4,5}$/;

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "bad json" });
  }
  const token = PropertiesService.getScriptProperties().getProperty("TOKEN");
  if (!token || body.token !== token) return reply({ ok: false, error: "bad token" });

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

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
```

Limits of a free Gmail account: about 100 alert emails a day, which is far more than the forms receive.

## Spam protection

Without Turnstile, three checks run:

- **Honeypot:** a hidden `website` field that people never see. If it is filled in, the form is dropped quietly.
- **Time trap:** a form sent within 3 seconds of the page loading is refused, in the browser and on the server.
- **Server-side validation and rate limits:** 5 forms per connection per hour on the website's server, and 3 forms per email address in 10 minutes in the Apps Script.

### Turnstile (switched off; ready behind a flag)

No Turnstile code or script is on any page until a site key is set, so nothing loads and nothing shows in the console. To switch it on later (free):

1. Cloudflare dashboard → **Turnstile → Add widget**. Hostnames: `corsiacarboncredit.in`, `www.corsiacarboncredit.in`, `corsiacarboncredit.pages.dev`. Widget mode: Managed.
2. Give the **site key** to the build: add the variable `PUBLIC_TURNSTILE_SITE_KEY` to the Pages build, or put it in `turnstileSiteKey` in `src/data/site.js`.
3. Save the **secret key** as the Pages secret `TURNSTILE_SECRET`.
4. Deploy. Do steps 2 and 3 together: once the secret is set, a form sent without a Turnstile token is refused.

## Reading enquiries

The email alerts and the Google Sheet are the everyday view. Every enquiry is also kept in KV, with `alert_status` set to `sent`, `not-configured` or `failed: ...`:

```sh
# list enquiries, oldest first
npx wrangler kv key list --namespace-id a7733ee51b4d4801bb2e946257811c25 --remote --prefix enquiry:
# read one
npx wrangler kv key get --namespace-id a7733ee51b4d4801bb2e946257811c25 --remote "enquiry:<time>:<ref>"
```

You can also see them in the Cloudflare dashboard: Storage & Databases → KV → corsia-enquiries. To delete someone's data on request, delete their `enquiry:` key and their row in the Google Sheet.

Why KV and not D1: the account already has the 10 D1 databases the free plan allows. KV is free up to 1,000 writes a day, and one enquiry uses at most 3 writes.

## Variables, secrets and bindings

| Name | Kind | Needed | What it is |
|---|---|---|---|
| `ENQUIRIES` | KV binding (`wrangler.jsonc`) | recommended | Where enquiries are stored |
| `PUBLIC_ENQUIRY_ENDPOINT` | Pages secret | for email alerts | The Apps Script web app URL. Read by the server only. (`ALERT_WEBHOOK_URL` is the older name and still works.) |
| `ALERT_WEBHOOK_TOKEN` | Pages secret (already set) | for email alerts | Shared token; the same value goes in the script's `TOKEN` property |
| `PUBLIC_TURNSTILE_SITE_KEY` | build variable | only for Turnstile | Turnstile site key; without it no Turnstile code loads |
| `TURNSTILE_SECRET` | Pages secret | only for Turnstile | Turnstile secret key |
