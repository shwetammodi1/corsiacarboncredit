// Page titles and meta descriptions you can edit without touching the page code.
//
// Keys are page paths. Set `title` (the site name is added when it fits) and/or
// `description` (trimmed to 158 characters). Use `fullTitle` to set the exact <title>.
//
// Articles take theirs from front matter instead: add `metaTitle` and `metaDescription`
// to a file in src/content/knowledge-base/ or src/content/insights/ to override the
// article's own title and excerpt in search results.
export const seo = {
  "/": {
    fullTitle: "CORSIA Carbon Credits India — Marketplace & Compliance Desk",
    description: "Buy CORSIA-eligible and voluntary carbon credits, list your project, or get CORSIA compliance support for airlines. Registry-issued projects, from Indore, India.",
  },
  "/marketplace/": {
    title: "Carbon Credit Marketplace",
    description: "Browse registry-issued carbon credit projects: forestry, renewable, blue carbon, agriculture, waste and industrial. Per-tonne prices, vintages and registry details.",
  },
  "/services/": {
    title: "CORSIA Compliance & Carbon Credit Services",
    description: "CORSIA support for airlines and project developers: monitoring plans, offsetting calculations, eligible unit sourcing, corresponding adjustments and cancellation.",
  },
  "/calculator/": {
    title: "CORSIA Offsetting Requirement Calculator",
    description: "Estimate your CORSIA offsetting requirement from fuel burned or CO₂, the growth factor and eligible-fuel claims, with an indicative cost in USD and INR.",
  },
  "/knowledge-base/": {
    title: "Carbon Credit Knowledge Base",
    description: "Guides to buying and selling carbon credits, reading a listing, project types, credit quality and registries, and CORSIA compliance for airlines.",
  },
  "/blog/": {
    title: "Carbon Credit & CORSIA Blog",
    description: "Practical guides on CORSIA compliance, buying and selling carbon credits, pricing, due diligence, case studies and India's carbon market.",
  },
  "/about/": {
    title: "About Us",
    description: "CORSIA Carbon Credit is the carbon markets desk of DSTechnoverse, an environmental data and analytics firm in Indore, India, founded in 2015.",
  },
  "/contact/": {
    title: "Contact Us",
    description: "Talk to the CORSIA Carbon Credit desk in Indore about buying credits, listing a project or CORSIA compliance. Call or WhatsApp +91 80857 78977.",
  },
  "/privacy/": {
    title: "Privacy Policy",
    description: "How the CORSIA Carbon Credit website handles enquiries, third-party services and browser storage.",
  },
  "/terms/": {
    title: "Terms of Use",
    description: "Terms for using the CORSIA Carbon Credit website: indicative listings, no on-site payments, information not advice, and no ICAO affiliation.",
  },

  // Blog posts that live in Sanity. These win over the post's Meta title / Meta description
  // in Sanity, so edit them here (or remove the entry before editing them in the studio).
  "/blog/corsia-full-form-meaning-purpose-and-working-in-aviation/": {
    title: "CORSIA Full Form: Meaning, Phases & How It Works (2026)",
    description: "CORSIA full form is Carbon Offsetting and Reduction Scheme for International Aviation. See what it means, its phases and how airlines comply.",
  },
  "/blog/what-is-corsia-carbon-credit-a-guide-for-aviation/": {
    title: "What Is a CORSIA Carbon Credit? Simple Guide for Airlines",
    description: "A CORSIA carbon credit is an ICAO-eligible emissions unit airlines use to offset emissions growth. Learn which units qualify and how to check them.",
  },
  "/blog/corsia-carbon-credits-price-costs-and-pricing-factors/": {
    title: "CORSIA Carbon Credit Price 2026: Costs & Price Drivers",
    description: "CORSIA eligible carbon credit prices explained: dated price signals, why eligible units often cost more and how airlines budget for compliance.",
  },
  "/blog/corsia-carbon-credit-requirements-eligibility-guide/": {
    title: "CORSIA Carbon Credit Requirements: Eligibility Checklist",
    description: "Check CORSIA carbon credit requirements step by step: ICAO-approved programmes, Phase 1 vintage rules and the documents to ask for before buying.",
  },
  "/blog/what-is-carbon-credit-meaning-types-and-how-it-works/": {
    title: "What Is a Carbon Credit? Meaning, Types & How It Works",
    description: "A carbon credit equals one tonne of CO2e reduced or removed. Learn the main types of carbon credits, how they are created and how to judge quality.",
  },
};
