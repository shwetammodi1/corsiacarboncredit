// Blog authors and reviewers.
//
// A person appears on the site only when `status` is "published" AND name, jobTitle, credentials,
// bio_short, photo and linkedin are all filled in (no "TODO") and the photo file exists. Until then
// posts keep the "By the CORSIA Carbon Credit desk" byline and Organization schema, and no
// /author/<id>/ page is built. The build warns about a "published" person with missing details.
//
// Fields
//   id               URL slug for /author/<id>/, e.g. "firstname-lastname". Posts refer to it in their
//                    front matter (`author: "<id>"`, `reviewedBy: "<id>"`), so change it there too.
//   role             "author" or "reviewer". Posts without an `author` field use the first "author".
//   name, jobTitle   Shown in the byline and on the author page.
//   credentials      Qualification as the person confirms it, e.g. "MSc, Environmental Science, <University>"
//   yearsExperience  Number of years, e.g. 12.
//   bio_short        1–2 sentences, shown in the "About the author" box under each post.
//   bio_long         100–150 words, shown on the author page.
//   expertise        List of topics, e.g. ["CORSIA eligible units", "Verra", "Gold Standard"].
//   photo            Square image in src/public/images/authors/, written as "/images/authors/<id>.jpg".
//   linkedin         Full profile URL.
//   email            Optional.
//   worksFor         Employer name.
//   published        true or false. The switch: false keeps the desk byline everywhere.
//   status           Older switch, "draft" or "published"; used only when `published` is missing.
//   dummy            true on placeholder entries; the build never publishes an entry with dummy: true.
export const authors = [
  {
    // Real person. Name, role and city are confirmed by the owner. Qualification, years of
    // experience, photo and LinkedIn come from the owner later: leave them empty, never invent them.
    // To go live: fill credentials, yearsExperience, bio_short, bio_long, photo, linkedin, then set
    // published: true. The byline, /author/shwetam-modi/ and Person schema then appear.
    id: "shwetam-modi",
    role: "author",
    name: "Shwetam Modi",
    jobTitle: "Founder, DS Technoverse",
    city: "Indore, India",
    credentials: "",
    yearsExperience: "",
    bio_short: "",
    bio_long: "",
    expertise: [],
    photo: "",
    linkedin: "",
    worksFor: "DS Technoverse",
    published: false,
  },
  {
    id: "todo-author",
    role: "author",
    name: "TODO",
    jobTitle: "TODO",
    credentials: "TODO",
    yearsExperience: "TODO",
    bio_short: "TODO",
    bio_long: "TODO",
    expertise: ["TODO"],
    photo: "TODO",
    linkedin: "TODO",
    email: "TODO",
    worksFor: "DS Technoverse",
    status: "draft",
    dummy: true, // DUMMY – replace with real data (a dummy entry is never published)
  },
  {
    id: "todo-reviewer",
    role: "reviewer",
    name: "TODO",
    jobTitle: "TODO",
    credentials: "TODO",
    yearsExperience: "TODO",
    bio_short: "TODO",
    bio_long: "TODO",
    expertise: ["TODO"],
    photo: "TODO",
    linkedin: "TODO",
    email: "TODO",
    worksFor: "DS Technoverse",
    status: "draft",
    dummy: true, // DUMMY – replace with real data (a dummy entry is never published)
  },
];
