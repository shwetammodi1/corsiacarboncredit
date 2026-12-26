// One main page per topic. Blog posts listed in `members` show a "Main guide on this topic" link to the hub
// near the top of the post, so related articles point search engines and readers to one strong page.
// docs/SEO-OVERLAP.md has the reasoning and the suggested action for each article.
export const topicHubs = [
  {
    topic: "CORSIA eligibility", hub: "/blog/corsia-eligible-carbon-credits/", label: "CORSIA eligible credits: the complete guide",
    members: ["corsia-carbon-credit-eligibility-criteria", "corsia-carbon-credit-requirements-eligibility-guide", "corsia-eligible-credits-vs-regular-carbon-credits", "corsia-eligible-emissions-units", "what-makes-a-carbon-credit-corsia-eligible", "how-to-identify-corsia-eligible-carbon-credits-buyers-guide", "how-to-choose-corsia-eligible-carbon-credits", "corsia-approved-carbon-credit-programs-and-registries", "corsia-carbon-credit-verification", "corsia-carbon-credits-aviation-sustainability", "corsia-approved-carbon-credits-eligible-programmes-rules"],
  },
  {
    topic: "CORSIA prices", hub: "/blog/corsia-carbon-credit-price-2026/", label: "CORSIA carbon credit price trend",
    members: ["carbon-credit-costs-of-corsia-icao", "corsia-carbon-credits-price-costs-and-pricing-factors", "corsia-carbon-credits-price-rates-and-pricing-factors", "corsia-carbon-pulse"],
  },
  {
    topic: "Airline compliance", hub: "/blog/corsia-phase-1-requirements/", label: "CORSIA Phase 1 requirements for airlines",
    members: ["corsia-requirements", "corsia-compliance", "corsia-compliance-requirements-and-airline-obligations", "corsia-monitoring-and-reporting", "corsia-phase-1-vs-phase-2", "benefits-of-corsia-compliance"],
  },
  // Added 26 Dec 2026 (docs/SEO-OVERLAP.md, priority group e): the "what is CORSIA" posts, moved out of
  // Airline compliance and CORSIA eligibility.
  {
    topic: "What is CORSIA", hub: "/blog/corsia-full-form-meaning-purpose-and-working-in-aviation/", label: "CORSIA full form: meaning, phases and how it works",
    members: ["corsia-carbon-offsetting-and-reduction-scheme", "icao-corsia", "corsia-aviation", "what-is-corsia-carbon-credit-a-guide-for-aviation"],
  },
  // Added 26 Dec 2026 (docs/SEO-OVERLAP.md, priority group b): both posts answer how the offsetting requirement is worked out.
  {
    topic: "How offsetting is calculated", hub: "/blog/how-airlines-calculate-corsia-offset-requirements/", label: "How airlines calculate their CORSIA offset requirements",
    members: ["how-does-corsia-work"],
  },
  {
    topic: "Buying CORSIA units", hub: "/blog/how-to-buy-corsia-eligible-carbon-credits/", label: "How to buy CORSIA eligible carbon credits",
    members: ["how-airlines-source-corsia-eligible-emissions-units", "corsia-carbon-market", "corsia-carbon-credit-market", "carbon-offset-providers-registry-management-corsia-eligible-credits", "corsia-carbon-credit-registries", "corsia-carbon-credits-trading-in-india", "corsia-carbon-credit-india-eligibility-sourcing-guide", "corsia-carbon-credit-supply-shortage", "corsia-carbon-credits-demand", "corsia-carbon-credits-insurance", "carbon-credit-near-me-how-to-find-and-evaluate-providers"],
  },
  {
    topic: "Carbon credit prices", hub: "/blog/carbon-credit-price-per-ton/", label: "Carbon credit price per tonne: the pricing guide",
    members: ["carbon-credit-price-chart", "carbon-credit-price-history", "carbon-credit-price-now", "current-value-of-carbon-credits", "value-of-carbon-credits", "value-of-one-carbon-credit-in-india", "current-price-of-carbon-credits-uk", "carbon-credit-price-australia-chart", "how-much-is-a-carbon-credit-worth-in-australia"],
  },
  {
    topic: "India's carbon market", hub: "/blog/carbon-credit-trading-scheme-in-india-how-it-works/", label: "India's Carbon Credit Trading Scheme: how it works",
    members: ["carbon-credits-regulations-in-india", "carbon-credits-law-in-india", "carbon-market-policy-in-india", "carbon-trading-regulations-in-india", "difference-between-green-credit-and-carbon-credit"],
  },
  {
    topic: "Carbon credit basics", hub: "/blog/what-is-carbon-credit-meaning-types-and-how-it-works/", label: "What is a carbon credit? Meaning, types and how it works",
    members: ["carbon-credit-explained", "what-are-carbon-credits-and-how-do-they-work", "what-are-carbon-credits-meaning-types-and-benefits", "types-of-carbon-credit-categories-uses-and-differences", "difference-between-carbon-credit-and-carbon-offset", "what-is-carbon-trading-and-carbon-credit", "how-are-carbon-credits-used-applications-and-benefits", "carbon-credit-use-cases-by-industry", "how-are-carbon-credits-created", "what-is-a-carbon-credit-marketplace", "carbon-credit-vs-rec-differences-uses-and-benefits", "how-to-offset-carbon-emissions-methods-and-best-practices"],
  },
  {
    topic: "Earning from carbon credits", hub: "/blog/how-do-you-get-paid-for-carbon-credits/", label: "How do you get paid for carbon credits?",
    members: ["how-are-carbon-credits-earned", "how-much-can-you-earn-from-carbon-credits", "how-do-you-calculate-carbon-credits", "how-do-you-calculate-carbon-credits-from-solar", "how-to-measure-carbon-credits"],
  },
  {
    topic: "Standards and quality", hub: "/blog/carbon-credits-standards/", label: "Carbon credit standards: the complete guide",
    members: ["carbon-credit-certification-process", "carbon-credits-criteria", "ccp-label-core-carbon-principles", "carbon-credits-regulations"],
  },
  {
    topic: "Sustainable aviation fuel", hub: "/blog/corsia-eligible-fuels-sustainable-aviation-fuel/", label: "CORSIA eligible fuels and SAF",
    // Life cycle emissions values stay here rather than in their own hub: the second life cycle post is
    // already canonicalised to this member (docs/SEO-OVERLAP.md, priority group a).
    members: ["corsia-methodology-actual-life-cycle-emissions-values"],
  },
  {
    topic: "Singapore", hub: "/blog/singapore-carbon-credit-eligibility-list/", label: "Singapore eligible carbon credits list",
    members: ["singapore-eligibility-criteria-carbon-credits"],
  },
];
