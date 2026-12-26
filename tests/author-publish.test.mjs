// DUMMY – test fixture only. The intake below is invented test data and never reaches the site:
// the test works on a temporary copy of authors.js in the OS temp folder.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { publishAuthor } from "../tools/author-publish.mjs";

const REPO = path.resolve(import.meta.dirname, "..");
const dummy = {
  dummy: true, // DUMMY – replace with real data
  id: "shwetam-modi",
  photo: "photo.png",
  bio_short: "Dummy test bio for the publish script. It is long enough to pass the sixty character minimum.",
  qualification: "Dummy qualification for tests",
  experience_years: "3",
  experience_work: "Dummy experience sentence used only in the automated test.",
  linkedin: "https://www.linkedin.com/in/dummy-test-profile/",
  expertise: ["Dummy topic"],
};

async function sandbox(intake, size = 800) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "author-"));
  fs.mkdirSync(path.join(dir, "src/data"), { recursive: true });
  fs.mkdirSync(path.join(dir, "src/public"), { recursive: true });
  fs.copyFileSync(path.join(REPO, "src/data/authors.js"), path.join(dir, "src/data/authors.js"));
  await sharp({ create: { width: size, height: Math.round(size * 0.8), channels: 3, background: "#3a6b4f" } }).png().toFile(path.join(dir, "photo.png"));
  fs.writeFileSync(path.join(dir, "intake.json"), JSON.stringify(intake));
  return dir;
}

test("publishes a complete intake: images, authors.js filled, published: true", async () => {
  const dir = await sandbox(dummy);
  await publishAuthor({ root: dir, intake: "intake.json" });
  const img = path.join(dir, "src/public/images/authors");
  for (const [f, w] of [["shwetam-modi.webp", 400], ["shwetam-modi-96.webp", 96], ["shwetam-modi.jpg", 400]]) {
    const m = await sharp(path.join(img, f)).metadata();
    assert.equal(m.width, w, f); assert.equal(m.height, w, f);
  }
  const { authors } = await import("file://" + path.join(dir, "src/data/authors.js").replace(/\\/g, "/"));
  const a = authors.find((x) => x.id === "shwetam-modi");
  assert.equal(a.published, true);
  assert.equal(a.name, "Shwetam Modi");
  assert.equal(a.jobTitle, "Founder, DS Technoverse");
  assert.equal(a.photo, "/images/authors/shwetam-modi.webp");
  assert.equal(a.photoOg, "/images/authors/shwetam-modi.jpg");
  assert.equal(a.yearsExperience, 3);
  assert.equal(authors.filter((x) => x.id === "shwetam-modi").length, 1);
  assert.ok(authors.find((x) => x.id === "todo-author"), "other entries kept");
});

test("stops and lists what is missing; nothing is written", async () => {
  const dir = await sandbox({ ...dummy, qualification: "", linkedin: "EXAMPLE", experience_years: "many" });
  const before = fs.readFileSync(path.join(dir, "src/data/authors.js"), "utf8");
  await assert.rejects(publishAuthor({ root: dir, intake: "intake.json" }), (e) => {
    assert.ok(e.missing.some((m) => m.startsWith("qualification")));
    assert.ok(e.missing.some((m) => m.startsWith("linkedin")));
    assert.ok(e.missing.some((m) => m.startsWith("experience_years")));
    return true;
  });
  assert.equal(fs.readFileSync(path.join(dir, "src/data/authors.js"), "utf8"), before);
  assert.ok(!fs.existsSync(path.join(dir, "src/public/images/authors")));
});

test("refuses a photo smaller than 400 × 400", async () => {
  const dir = await sandbox(dummy, 300);
  await assert.rejects(publishAuthor({ root: dir, intake: "intake.json" }), /at least 400/);
});

test("the live author entry is published only after a full intake", async () => {
  const d = JSON.parse(fs.readFileSync(path.join(REPO, "docs/author-intake.json"), "utf8"));
  const { authors } = await import("../src/data/authors.js");
  const a = authors.find((x) => x.id === d.id);
  if (a.published) assert.ok(a.photo && a.linkedin && a.credentials && a.bio_short, "published entry is complete");
  else assert.ok(true);
});
