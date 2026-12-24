# Quote and offer forms

Two forms save enquiries on the site itself:

| Page | Form | Reference starts with |
|---|---|---|
| `/quote/` | Get a CORSIA quote (buyers) | `CQ-` |
| `/offer-units/` | Offer CORSIA units (sellers) | `CO-` |

The `/contact/` form is unchanged. It still only opens WhatsApp or an email app and stores nothing.

## How it works

1. The browser sends the form to `POST /api/enquiry` (`functions/api/enquiry.js`).
2. The function checks four things before it saves anything:
   - the hidden honeypot field is empty
   - the form was not sent within 4 seconds of the page loading
   - Turnstile passes, if it is switched on
   - no more than 5 forms came from the same connection in the last hour
3. Every field is validated again on the server, using the same rules as the page (`src/lib/enquiry-schema.mjs`).
4. The enquiry is saved in the Cloudflare KV namespace `corsia-enquiries`, under the binding `ENQUIRIES` in `wrangler.jsonc`.
5. Only after the enquiry is saved does the function send an email alert through Google Apps Script. If the alert fails, the enquiry is still kept, and its `alert_status` records what happened.
6. The visitor sees a reference number and a "Continue on WhatsApp" button with their details filled in.

Why KV and not D1: the account already has the 10 D1 databases the free plan allows. KV is free up to 1,000 writes a day, and one enquiry uses at most 3 writes.

## Reading enquiries

The email alerts and the Google Sheet are the everyday view. The full record lives in KV:

```sh
# list enquiries, oldest first
npx wrangler kv key list --namespace-id a7733ee51b4d4801bb2e946257811c25 --remote --prefix enquiry:
# read one
npx wrangler kv key get --namespace-id a7733ee51b4d4801bb2e946257811c25 --remote "enquiry:<time>:<ref>"
```

You can also see them in the Cloudflare dashboard: Storage & Databases → KV → corsia-enquiries.

To delete someone's data on request, delete their `enquiry:` key and their row in the Google Sheet.

## Set up the email alert (Google Apps Script, free)

This sends each enquiry to the business Gmail and adds a row to a Google Sheet. No DNS change is needed.

1. Sign in to Google with the business account (dstechnoverse@gmail.com).
2. Create a new Google Sheet, for example "corsiacarboncredit.in enquiries".
3. In the Sheet, open Extensions → Apps Script. Delete the sample code and paste the script below. Save.
4. Open Project Settings (the gear icon). Under Script properties, add a property named `TOKEN`. Its value is the alert token you were given, the same value as the `ALERT_WEBHOOK_TOKEN` secret.
5. Click Deploy → New deployment → Select type: Web app.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click Deploy and allow the permissions it asks for. They let the script send mail as you and edit this Sheet.
6. Copy the Web app URL. It ends in `/exec`.
7. Save it as a secret of the Pages project:
   ```sh
   npx wrangler pages secret put ALERT_WEBHOOK_URL --project-name corsiacarboncredit
   ```
   Paste the URL when asked. The next deployment picks it up.

"Anyone" only means the URL can be called without a Google login. The script ignores any request that does not carry the token.

```js
// corsiacarboncredit.in: email alert + Google Sheet row for each quote / offer enquiry.
const TO = "dstechnoverse@gmail.com";

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const token = PropertiesService.getScriptProperties().getProperty("TOKEN");
  if (!token || body.token !== token) return reply({ ok: false, error: "bad token" });

  // One tab per form. New fields get a new column at the end.
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tabName = body.kind === "offer" ? "Offers" : "Quotes";
  const sheet = ss.getSheetByName(tabName) || ss.insertSheet(tabName);
  const fields = body.fields || [];
  let header = sheet.getLastRow() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : [];
  if (!header.length) header = ["Received (UTC)", "Reference"];
  fields.forEach(([label]) => { if (header.indexOf(label) < 0) header.push(label); });
  sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight("bold");
  const byLabel = Object.fromEntries(fields);
  sheet.appendRow(header.map((h) => (h === "Received (UTC)" ? body.created : h === "Reference" ? body.ref : byLabel[h] || "")));

  MailApp.sendEmail({
    to: TO,
    replyTo: body.email,
    subject: `${body.form} ${body.ref} from ${body.name}`,
    body: [`${body.form}`, `Reference: ${body.ref}`, `Received: ${body.created} (UTC)`, "", ...fields.map(([k, v]) => `${k}: ${v}`)].join("\n"),
  });
  return reply({ ok: true });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
```

Until `ALERT_WEBHOOK_URL` is set, enquiries are still saved and their `alert_status` is `not-configured`.

## Switch on Turnstile (free)

The wrangler login on this computer cannot create Turnstile widgets, so this step is done in the dashboard:

1. Cloudflare dashboard → Turnstile → Add widget.
2. Name: `corsiacarboncredit.in enquiry forms`. Hostnames: `corsiacarboncredit.in`, `www.corsiacarboncredit.in`, `corsiacarboncredit.pages.dev`. Widget mode: Managed.
3. Put the **site key** in `turnstileSiteKey` in `src/data/site.js`.
4. Save the **secret key** as a Pages secret:
   ```sh
   npx wrangler pages secret put TURNSTILE_SECRET --project-name corsiacarboncredit
   ```
5. Commit and push. Change both at the same time: once the secret is set, a form sent without a Turnstile token is refused.

## Secrets and bindings

| Name | Kind | Needed | What it is |
|---|---|---|---|
| `ENQUIRIES` | KV binding (`wrangler.jsonc`) | yes | Where enquiries are stored |
| `ALERT_WEBHOOK_TOKEN` | secret | for email | Shared token the Apps Script checks |
| `ALERT_WEBHOOK_URL` | secret | for email | The Apps Script web app URL |
| `TURNSTILE_SECRET` | secret | for Turnstile | Turnstile secret key |
