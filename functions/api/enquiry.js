// POST /api/enquiry: takes a "Get a CORSIA quote" or "Offer CORSIA units" submission, saves it and
// forwards it to the Google Apps Script that adds a Sheet row and emails the desk.
//
// Bindings, variables and secrets (see docs/ENQUIRY-FORMS.md). All are optional; the form never breaks:
//   ENQUIRIES               KV namespace (wrangler.jsonc). Each enquiry is stored under enquiry:<ISO time>:<ref>
//                           for 12 months;
//                           rate:<ip hash>:<hour> keys count submissions and expire after an hour.
//   PUBLIC_ENQUIRY_ENDPOINT The Apps Script web app URL (ends in /exec). Set it as a Pages secret. It is read
//                           here on the server only and never sent to the browser. ALERT_WEBHOOK_URL is the
//                           older name and still works.
//   ALERT_WEBHOOK_TOKEN     Shared secret the Apps Script checks (its TOKEN script property).
//   TURNSTILE_SECRET        Cloudflare Turnstile secret key. When set, every submission must pass Turnstile,
//                           so set it together with PUBLIC_TURNSTILE_SITE_KEY (the build reads that one).
//
// The answer is { ok: true, ref, delivered }. delivered is true only when the Apps Script confirmed the row
// and email. When it is false (no endpoint yet, or the script failed), the page asks the visitor to send the
// same details by WhatsApp or email, so no enquiry depends on one service.
import { FORMS, validate, summary, makeRef } from "../../src/lib/enquiry-schema.mjs";

const MAX_BODY = 20000;
const PER_HOUR = 5; // submissions per visitor (hashed IP) per hour
const MIN_MS = 3000; // a form sent sooner than this after the page loaded is treated as a script
const ALERT_TIMEOUT_MS = 9000;
const KEEP_SECONDS = 365 * 24 * 3600; // enquiries are kept 12 months, then KV deletes them (privacy note)

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const newRef = (prefix, now) => makeRef(prefix, now, crypto.getRandomValues(new Uint8Array(4)));

async function verifyTurnstile(secret, token, ip) {
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const out = await res.json().catch(() => ({}));
  return out.success === true;
}

// Posts the enquiry to the Apps Script. Returns "sent", "not-configured" or "failed: <reason>".
async function sendAlert(env, row) {
  const endpoint = env.PUBLIC_ENQUIRY_ENDPOINT || env.ALERT_WEBHOOK_URL;
  if (!endpoint) return "not-configured";
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: env.ALERT_WEBHOOK_TOKEN || "", ...row }),
      signal: AbortSignal.timeout(ALERT_TIMEOUT_MS),
    });
    const text = await res.text();
    if (res.ok && /"ok"\s*:\s*true/.test(text)) return "sent";
    const why = (text.match(/"error"\s*:\s*"([^"]{1,80})"/) || [])[1];
    return `failed: HTTP ${res.status}${why ? ` ${why}` : ""}`;
  } catch (e) {
    return `failed: ${String(e).slice(0, 120)}`;
  }
}

export async function onRequestPost({ request, env }) {
  if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ ok: false, error: "Send the form as JSON." }, 415);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ ok: false, error: "The form is too large." }, 413);
  let input;
  try { input = JSON.parse(raw); } catch { return json({ ok: false, error: "The form could not be read." }, 400); }

  const kind = input.kind;
  if (!FORMS[kind]) return json({ ok: false, error: "Unknown form." }, 400);
  // Honeypot: a field people never see. Anything typed in it is a bot; answer as if it worked.
  if (input.website) return json({ ok: true, ref: newRef(FORMS[kind].prefix, new Date()), delivered: true });
  if (!input.consent) return json({ ok: false, errors: { consent: "Please confirm that we may store your details." } }, 400);

  // People take more than a few seconds to fill in the form; scripts usually do not.
  if (!(+input.elapsed >= MIN_MS)) return json({ ok: false, error: "That was very quick. Please check your details and send again." }, 400);

  const ip = request.headers.get("cf-connecting-ip") || "";
  if (env.TURNSTILE_SECRET && (!input.turnstile || !(await verifyTurnstile(env.TURNSTILE_SECRET, String(input.turnstile), ip)))) {
    return json({ ok: false, error: "The spam check did not pass. Please reload the page and try again." }, 400);
  }

  const { values, errors } = validate(kind, input);
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  const kv = env.ENQUIRIES;
  const endpoint = env.PUBLIC_ENQUIRY_ENDPOINT || env.ALERT_WEBHOOK_URL;
  if (!kv && !endpoint) return json({ ok: false, error: "The form is not available right now." }, 503);

  const now = new Date();
  if (kv && ip) {
    const ipHash = (await sha256(`corsia-enquiry:${ip}`)).slice(0, 32);
    const rateKey = `rate:${ipHash}:${now.toISOString().slice(0, 13)}`;
    const recent = +(await kv.get(rateKey)) || 0;
    if (recent >= PER_HOUR) return json({ ok: false, error: "Too many enquiries from this connection. Please try again in an hour, or message us on WhatsApp." }, 429);
    await kv.put(rateKey, String(recent + 1), { expirationTtl: 3700 });
  }

  const ref = newRef(FORMS[kind].prefix, now);
  const key = `enquiry:${now.toISOString()}:${ref}`;
  const record = { ref, kind, created_at: now.toISOString(), data: values, page: String(input.page || "").slice(0, 200), alert_status: "pending" };
  // Save first, so a failed email never loses an enquiry.
  if (kv) await kv.put(key, JSON.stringify(record), { expirationTtl: KEEP_SECONDS }).catch(() => {});

  const row = { ref, kind, form: FORMS[kind].title, created: now.toISOString(), fields: summary(kind, values), data: values, email: values.email, name: values.name, elapsed: +input.elapsed };
  const status = await sendAlert(env, row);
  if (kv) await kv.put(key, JSON.stringify({ ...record, alert_status: status }), { expirationTtl: KEEP_SECONDS }).catch(() => {});
  return json({ ok: true, ref, delivered: status === "sent" });
}

export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
