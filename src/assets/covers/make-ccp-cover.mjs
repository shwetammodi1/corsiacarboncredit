// Renders the branded CCP cover (1600x900) and og image (1200x630) from SVG with the site's own fonts.
import fs from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module"; const sharp = createRequire("C:/corsiacarboncredit/package.json")("sharp");
const OUT = process.argv[2];
const svg = (W, H) => {
  const s = W / 1600; // scale
  const k = (n) => Math.round(n * s);
  const titleY = H === 900 ? 380 : 260;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10261f"/><stop offset="1" stop-color="#1f4a39"/></linearGradient>
    <pattern id="grid" width="${k(48)}" height="${k(48)}" patternUnits="userSpaceOnUse"><path d="M ${k(48)} 0 L 0 0 0 ${k(48)}" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="1"/></pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <rect x="${k(80)}" y="${k(80)}" width="${k(8)}" height="${k(56)}" fill="#e7d3a8"/>
  <text x="${k(108)}" y="${k(120)}" font-family="IBM Plex Mono" font-weight="500" font-size="${k(26)}" letter-spacing="${k(3)}" fill="#e7d3a8">BUYING CREDITS · GUIDE</text>
  <text font-family="Newsreader" font-size="${k(H === 900 ? 112 : 104)}" fill="#ffffff" letter-spacing="-1">
    <tspan x="${k(80)}" y="${k(titleY)}">What is the</tspan>
    <tspan x="${k(80)}" y="${k(titleY + (H === 900 ? 124 : 116))}" fill="#e7d3a8" font-style="italic">CCP label?</tspan>
  </text>
  <text x="${k(84)}" y="${k(titleY + (H === 900 ? 214 : 196))}" font-family="IBM Plex Sans" font-size="${k(36)}" fill="#cfe0d6">ICVCM's Core Carbon Principles, explained</text>
  <g transform="translate(${k(1080)} ${k(H === 900 ? 250 : 180)})">
    <circle cx="${k(210)}" cy="${k(210)}" r="${k(200)}" fill="none" stroke="#e7d3a8" stroke-width="${k(6)}"/>
    <circle cx="${k(210)}" cy="${k(210)}" r="${k(168)}" fill="#e7d3a8" fill-opacity="0.08" stroke="#e7d3a8" stroke-opacity="0.45" stroke-width="${k(2)}" stroke-dasharray="${k(6)} ${k(10)}"/>
    <text x="${k(210)}" y="${k(232)}" text-anchor="middle" font-family="Newsreader" font-size="${k(96)}" fill="#ffffff">CCP</text>
    <g font-family="IBM Plex Mono" font-size="${k(24)}" fill="#e7d3a8">
      <path d="M ${k(96)} ${k(292)} l ${k(14)} ${k(14)} l ${k(26)} ${k(-28)}" fill="none" stroke="#9fe0b5" stroke-width="${k(6)}" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="${k(146)}" y="${k(304)}">Programme</text>
      <path d="M ${k(96)} ${k(338)} l ${k(14)} ${k(14)} l ${k(26)} ${k(-28)}" fill="none" stroke="#9fe0b5" stroke-width="${k(6)}" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="${k(146)}" y="${k(350)}">Methodology</text>
    </g>
  </g>
  <line x1="${k(80)}" y1="${H - k(110)}" x2="${W - k(80)}" y2="${H - k(110)}" stroke="#ffffff" stroke-opacity="0.18"/>
  <text x="${k(80)}" y="${H - k(62)}" font-family="IBM Plex Mono" font-size="${k(26)}" fill="#cfe0d6">corsiacarboncredit.in</text>
  <text x="${W - k(80)}" y="${H - k(62)}" text-anchor="end" font-family="IBM Plex Mono" font-size="${k(26)}" fill="#cfe0d6">Two-tick test · 10 principles</text>
</svg>`;
};
const F = "file:///C:/corsiacarboncredit/src/public/fonts/";
const fonts = `@font-face{font-family:"IBM Plex Mono";font-weight:500;src:url(${F}ibm-plex-mono-500-latin.woff2)}@font-face{font-family:"IBM Plex Sans";src:url(${F}ibm-plex-sans-latin.woff2)}@font-face{font-family:"Newsreader";src:url(${F}newsreader-latin.woff2)}@font-face{font-family:"Newsreader";font-style:italic;src:url(${F}newsreader-italic-400-latin.woff2)}`;
const edge = spawn("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", "--remote-debugging-port=9337", "--allow-file-access-from-files", `--user-data-dir=${process.env.TEMP}/edge-ccp-${Date.now()}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list; for (let i = 0; i < 40 && !list; i++) { await sleep(500); list = await fetch("http://127.0.0.1:9337/json/list").then((r) => r.json()).catch(() => null); }
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); ws.addEventListener("message", (m) => { const d = JSON.parse(m.data); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Page.enable");
for (const [W, H, name] of [[1600, 900, "cover"], [1200, 630, "og"]]) {
  const s = svg(W, H);
  if (name === "cover") fs.writeFileSync(`${OUT}/ccp-label-core-carbon-principles.svg`, s);
  const html = `${OUT}/${name}.html`;
  fs.writeFileSync(html, `<!doctype html><style>${fonts}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}</style>${s}`);
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "file:///" + html.replace(/^\/c\//, "C:/") }); await sleep(2500);
  const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, "base64"));
}
edge.kill();
const M = "C:/corsiacarboncredit/src/public/media/";
await sharp(`${OUT}/cover.png`).jpeg({ quality: 86, mozjpeg: true }).toFile(M + "ccp-label-core-carbon-principles.jpg");
await sharp(`${OUT}/cover.png`).webp({ quality: 82 }).toFile(M + "ccp-label-core-carbon-principles.webp");
await sharp(`${OUT}/og.png`).jpeg({ quality: 86, mozjpeg: true }).toFile(M + "ccp-label-core-carbon-principles-og.jpg");
for (const f of ["ccp-label-core-carbon-principles.jpg", "ccp-label-core-carbon-principles.webp", "ccp-label-core-carbon-principles-og.jpg"]) { const m = await sharp(M + f).metadata(); console.log(f, m.width + "x" + m.height, fs.statSync(M + f).size); }
process.exit(0);
