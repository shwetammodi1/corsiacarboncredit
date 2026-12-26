// npm run author:publish
//
// Reads docs/author-intake.json and the photo it names, checks that every field is filled
// (nothing is invented), converts the photo, writes the details into src/data/authors.js and
// sets `published: true`. The build then shows the byline, author box, /author/<id>/ and Person schema.
//
// Options (used by the tests):  --intake <file>  --authors <file>  --images <dir>  --root <dir>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BAD = /\b(EXAMPLE|TODO)\b/i;

export function checkIntake(d, root) {
  const missing = [];
  const need = (k, label, ok = (v) => typeof v === "string" && v.trim() !== "") => {
    const v = d[k];
    if (!ok(v)) missing.push(`${k}: ${label}`);
    else if (BAD.test(String(v))) missing.push(`${k}: still contains EXAMPLE/TODO text`);
  };
  need("id", "author id, e.g. shwetam-modi");
  need("photo", "path to the photo file");
  need("bio_short", "short bio, 2–3 lines");
  need("qualification", "qualification");
  need("experience_years", "years of carbon/environment experience (a number)", (v) => /^\d{1,2}$/.test(String(v ?? "").trim()));
  need("experience_work", "what that experience was, 1–3 sentences");
  need("linkedin", "LinkedIn URL starting https://www.linkedin.com/in/", (v) => /^https:\/\/(www\.)?linkedin\.com\/in\/[^/\s]+\/?$/.test(String(v ?? "").trim()));
  if (d.bio_short && (d.bio_short.trim().length < 60 || d.bio_short.trim().length > 400)) missing.push("bio_short: must be 60–400 characters");
  if (d.bio_long && BAD.test(d.bio_long)) missing.push("bio_long: still contains EXAMPLE/TODO text");
  if (d.photo && !BAD.test(d.photo) && !fs.existsSync(path.resolve(root, d.photo))) missing.push(`photo: file not found (${d.photo})`);
  return missing;
}

const js = (v) => JSON.stringify(v);

export async function publishAuthor({ intake = "docs/author-intake.json", authors = "src/data/authors.js", images = "src/public/images/authors", root = ROOT } = {}) {
  const intakePath = path.resolve(root, intake);
  const d = JSON.parse(fs.readFileSync(intakePath, "utf8"));
  const missing = checkIntake(d, root);

  let meta;
  if (!missing.some((m) => m.startsWith("photo"))) {
    meta = await sharp(path.resolve(root, d.photo)).metadata();
    if ((meta.width || 0) < 400 || (meta.height || 0) < 400) missing.push(`photo: must be at least 400 × 400 (it is ${meta.width} × ${meta.height})`);
  }
  if (missing.length) {
    const err = new Error(`Author not published. Missing or invalid:\n- ${missing.join("\n- ")}`);
    err.missing = missing;
    throw err;
  }

  // Photo: centre-cropped square, WebP 400 and 96, JPG 400 for og:image.
  const imgDir = path.resolve(root, images);
  fs.mkdirSync(imgDir, { recursive: true });
  const src = sharp(path.resolve(root, d.photo)).rotate();
  await src.clone().resize(400, 400, { fit: "cover", position: "attention" }).webp({ quality: 82 }).toFile(path.join(imgDir, `${d.id}.webp`));
  await src.clone().resize(96, 96, { fit: "cover", position: "attention" }).webp({ quality: 80 }).toFile(path.join(imgDir, `${d.id}-96.webp`));
  await src.clone().resize(400, 400, { fit: "cover", position: "attention" }).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(imgDir, `${d.id}.jpg`));
  const web = "/" + path.relative(path.resolve(root, "src/public"), imgDir).split(path.sep).join("/");

  // authors.js: replace the entry whose id matches.
  const authorsPath = path.resolve(root, authors);
  let s = fs.readFileSync(authorsPath, "utf8");
  const idAt = s.indexOf(`id: ${js(d.id)}`);
  if (idAt < 0) throw new Error(`No entry with id "${d.id}" in ${authors}`);
  const start = s.lastIndexOf("\n  {", idAt);
  const end = s.indexOf("\n  },", idAt);
  if (start < 0 || end < 0) throw new Error(`Could not find the "${d.id}" entry boundaries in ${authors}`);
  const old = s.slice(start, end + 5);
  const get = (k) => (old.match(new RegExp(`\\n\\s*${k}: ("(?:[^"\\\\]|\\\\.)*")`)) || [])[1];
  const name = get("name") ? JSON.parse(get("name")) : "";
  const jobTitle = get("jobTitle") ? JSON.parse(get("jobTitle")) : "";
  const city = get("city") ? JSON.parse(get("city")) : "";
  const worksFor = get("worksFor") ? JSON.parse(get("worksFor")) : "DS Technoverse";
  const role = get("role") ? JSON.parse(get("role")) : "author";
  const bioLong = (d.bio_long || "").trim() || `${d.bio_short.trim()} ${d.experience_work.trim()}`;
  const entry = `
  {
    // Real person. Details from ${intake} (owner-supplied), published by tools/author-publish.mjs on ${new Date().toISOString().slice(0, 10)}.
    id: ${js(d.id)},
    role: ${js(role)},
    name: ${js(name)},
    jobTitle: ${js(jobTitle)},
    city: ${js(city)},
    credentials: ${js(d.qualification.trim())},
    yearsExperience: ${Number(d.experience_years)},
    experience: ${js(d.experience_work.trim())},
    bio_short: ${js(d.bio_short.trim())},
    bio_long: ${js(bioLong)},
    expertise: ${js(Array.isArray(d.expertise) ? d.expertise.filter((x) => x && !BAD.test(x)) : [])},
    photo: ${js(`${web}/${d.id}.webp`)},
    photoSmall: ${js(`${web}/${d.id}-96.webp`)},
    photoOg: ${js(`${web}/${d.id}.jpg`)},
    linkedin: ${js(d.linkedin.trim())},
    worksFor: ${js(worksFor)},
    published: true,
  },`;
  if (!name || !jobTitle) throw new Error(`The "${d.id}" entry in ${authors} has no name or jobTitle`);
  s = s.slice(0, start) + entry + s.slice(end + 5);
  fs.writeFileSync(authorsPath, s);
  return { id: d.id, photo: `${web}/${d.id}.webp`, width: meta.width, height: meta.height };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  try {
    const r = await publishAuthor({ intake: arg("--intake"), authors: arg("--authors"), images: arg("--images"), root: arg("--root") ? path.resolve(arg("--root")) : undefined });
    console.log(`Published author "${r.id}". Photo: ${r.photo}. Run the build, check /author/${r.id}/, then commit and push.`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
