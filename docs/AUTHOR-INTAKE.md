# Author intake: Shwetam Modi

Fill in `docs/author-intake.json` (same fields as below), put the photo file in `docs/`, then run:

```
npm run author:publish
```

The script checks every field. If one is empty, or still contains the word EXAMPLE or TODO, it stops and lists what is missing. It never fills anything in by itself. When everything is there it:

- makes the photo square and saves it as WebP at 400 × 400 and 96 × 96, plus a 400 × 400 JPG for social sharing (`og:image` must be JPG/PNG), in `src/public/images/authors/`;
- writes the details into the `shwetam-modi` entry in `src/data/authors.js` and sets `published: true`.

After that, the next build shows the byline "By Shwetam Modi, Founder, DS Technoverse" on posts, the "About the author" box, the page /author/shwetam-modi/ and the Person schema. Commit and push to put it live. To undo, set `published: false` again.

Name, role and city are already set: **Shwetam Modi, Founder, DS Technoverse, Indore, India.**

---

## Fields

### 1. Photo
- Square, at least **400 × 400** pixels. JPG, PNG or WebP. A clear face photo, plain background.
- In the JSON: the file path, e.g. `"photo": "docs/shwetam-modi.jpg"`.
- **EXAMPLE:** `docs/shwetam-modi.jpg`, 800 × 800 JPG, head and shoulders.

Your answer: ______________________

### 2. Short bio (2–3 lines, 60–400 characters)
Shown under every post in "About the author" and on the author page.
- **EXAMPLE:** "EXAMPLE – Founder of DS Technoverse in Indore. Works on CORSIA unit sourcing and registry checks for airlines and project owners."

Your answer: ______________________

### 3. Qualification
Degree or certificate exactly as on the document.
- **EXAMPLE:** "EXAMPLE – MSc, Environmental Science, <University name>"

Your answer: ______________________

### 4. Carbon / environment experience
- **Years:** a whole number. **EXAMPLE:** `EXAMPLE – 8`
- **Work:** 1–3 sentences on what that experience was. **EXAMPLE:** "EXAMPLE – Supported Verra and Gold Standard project registration and registry account work for project owners."

Years: ______  Work: ______________________

### 5. LinkedIn URL
Full profile address starting with `https://www.linkedin.com/in/`.
- **EXAMPLE:** `https://www.linkedin.com/in/EXAMPLE-profile/`

Your answer: ______________________

### Optional
- **Long bio** (100–150 words) for the author page. If you leave it empty, the page uses the short bio and the experience text.
- **Topics** (expertise), e.g. `["CORSIA eligible units", "Verra registry"]`.

All the EXAMPLE text above is a sample only. Do not copy it into the JSON: the script refuses any value that contains "EXAMPLE".
