// POST /api/enquiry: stores a "Get a CORSIA quote" or "Offer CORSIA units" submission and sends an email alert.
//
// Bindings and secrets (see docs/ENQUIRY-FORMS.md):
//   ENQUIRIES            KV namespace (wrangler.jsonc). Each enquiry is stored under enquiry:<ISO time>:<ref>;
//                        rate:<ip hash>:<hour> keys count submissions and expire after an hour.
//   TURNSTILE_SECRET     Cloudflare Turnstile secret key (optional; when set, every submission must pass Turnstile,
//                        so set it together with turnstileSiteKey in src/data/site.js)
//   ALERT_WEBHOOK_URL    Google Apps Script web app that emails the desk and adds a row to a Google Sheet (optional)
//   ALERT_WEBHOOK_TOKEN  shared secret the Apps Script checks (optional, required if the URL is set)
//
// The enquiry is saved before the alert is sent, so a failed email never loses an enquiry.
import { FORMS, validate, summary } from "../../src/lib/enquiry-schema.mjs";

const MAX_BODY = 20000;
const PER_HOUR = 5; // submissions per visitor (hashed IP) per hour
const MIN_MS = 4000; // a form sent sooner than this after the page loaded is treated as a script
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newRef(prefix, now) {
  const rnd = crypto.getRandomValues(new Uint8Array(5));
  const tail = [...rnd].map((b) => REF_CHARS[b % REF_CHARS.length]).join("");
  return `${prefix}-${now.toISOString().slice(2, 10).replace(/-/g, "")}-${tail}`;
}

async function verifyTurnstile(secret, token, ip) {
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const out = await res.json().catch(() => ({}));
  return out.success === true;
}

async function sendAlert(env, kv, key, record, row) {
  let status = "not-configured";
  if (env.ALERT_WEBHOOK_URL && env.ALERT_WEBHOOK_TOKEN) {
    try {
      const res = await fetch(env.ALERT_WEBHOOK_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: env.ALERT_WEBHOOK_TOKEN, ...row }),
      });
      const text = await res.text();
      status = res.ok && /"ok"\s*:\s*true/.test(text) ? "sent" : `failed: HTTP ${res.status}`;
    } catch (e) {
      status = `failed: ${String(e).slice(0, 120)}`;
    }
  }
  await kv.put(key, JSON.stringify({ ...record, alert_status: status }));
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!(request.headers.get("content-type") || "").includes("application/json")) return json({ ok: false, error: "Send the form as JSON." }, 415);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ ok: false, error: "The form is too large." }, 413);
  let input;
  try { input = JSON.parse(raw); } catch { return json({ ok: false, error: "The form could not be read." }, 400); }

  const kind = input.kind;
  if (!FORMS[kind]) return json({ ok: false, error: "Unknown form." }, 400);
  // Honeypot: a field people never see. Anything typed in it is a bot; answer as if it worked.
  if (input.website) return json({ ok: true, ref: newRef(FORMS[kind].prefix, new Date()) });
  if (!input.consent) return json({ ok: false, errors: { consent: "Please confirm that we may store your details." } }, 400);

  if (!env.ENQUIRIES) return json({ ok: false, error: "The form is not available right now." }, 503);
  // People take more than a few seconds to fill in the form; scripts usually do not.
  if (!(+input.elapsed >= MIN_MS)) return json({ ok: false, error: "That was very quick. Please check your details and send again." }, 400);

  const ip = request.headers.get("cf-connecting-ip") || "";
  if (env.TURNSTILE_SECRET && (!input.turnstile || !(await verifyTurnstile(env.TURNSTILE_SECRET, String(input.turnstile), ip)))) {
    return json({ ok: false, error: "The spam check did not pass. Please reload the page and try again." }, 400);
  }

  const { values, errors } = validate(kind, input);
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  const kv = env.ENQUIRIES;
  const now = new Date();
  if (ip) {
    const ipHash = (await sha256(`corsia-enquiry:${ip}`)).slice(0, 32);
    const rateKey = `rate:${ipHash}:${now.toISOString().slice(0, 13)}`;
    const recent = +(await kv.get(rateKey)) || 0;
    if (recent >= PER_HOUR) return json({ ok: false, error: "Too many enquiries from this connection. Please try again in an hour, or message us on WhatsApp." }, 429);
    await kv.put(rateKey, String(recent + 1), { expirationTtl: 3700 });
  }

  const ref = newRef(FORMS[kind].prefix, now);
  const key = `enquiry:${now.toISOString()}:${ref}`;
  const record = { ref, kind, created_at: now.toISOString(), data: values, page: String(input.page || "").slice(0, 200), alert_status: "pending" };
  try {
    await kv.put(key, JSON.stringify(record));
  } catch {
    return json({ ok: false, error: "The enquiry could not be saved. Please try again." }, 500);
  }

  const row = { ref, kind, form: FORMS[kind].title, created: now.toISOString(), fields: summary(kind, values), email: values.email, name: values.name };
  waitUntil(sendAlert(env, kv, key, record, row).catch(() => {}));
  return json({ ok: true, ref });
}

export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
