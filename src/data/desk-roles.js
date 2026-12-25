// Roles on the carbon desk, shown on /about/ without names or photos.
// These describe functions, not people: no name, photo, qualification or LinkedIn link is shown until a real
// person's profile is confirmed. When it is, add the person to src/data/authors.js (status "published") and
// set `filledBy` to their author id; the card then shows the real profile instead.
export const deskRoles = [
  {
    id: "desk-lead",
    title: "Carbon Desk Lead",
    icon: "plane",
    work: "Reviews each CORSIA quote or offer, confirms whether the route can work for the buyer or seller, and signs off the written position on eligibility before anything is agreed.",
    filledBy: "",
  },
  {
    id: "due-diligence",
    title: "Registry & Due Diligence Analyst",
    icon: "shield",
    work: "Checks each unit against the public registry record, the programme's approval for the compliance period, the vintage window, the CORSIA label and the host-country Letter of Authorization.",
    filledBy: "",
  },
  {
    id: "client-coordination",
    title: "Client & Deal Coordination",
    icon: "pen",
    work: "Answers enquiries by email and WhatsApp, collects documents, tracks each reference number and coordinates transfer or cancellation in the buyer's name.",
    filledBy: "",
  },
];
