// The checks on /due-diligence/. The same list builds the table on the page and the downloadable
// checklist at /downloads/corsia-due-diligence-checklist.csv.
export const ddChecks = [
  {
    group: "Registry record",
    items: [
      ["The project is on the public registry", "Open the record from the registry's own website, not from a link in a seller's file."],
      ["Project status is active", "A project on hold, under review or withdrawn cannot deliver reliably."],
      ["The units exist and match the offer", "Serial number range, vintage and quantity on the registry match what is offered."],
      ["The units are not retired, cancelled or already promised", "Check the account holder and status of the exact serial numbers."],
    ],
  },
  {
    group: "CORSIA eligibility",
    items: [
      ["The programme is eligible for the first phase", "Check ICAO's current CORSIA Eligible Emissions Units list for the programme and its date limits."],
      ["The vintage is inside the eligible window", "Compare the vintage with the dates ICAO gives for that programme."],
      ["The units carry the CORSIA label or tag", "The label is shown on the registry record for the units, not only for the project."],
    ],
  },
  {
    group: "Authorisation and adjustment",
    items: [
      ["Letter of Authorization from the host country", "Note the country, the date and what the letter covers."],
      ["Corresponding adjustment cover", "Adjustment already made, insurance, or a guarantee. Note which, and who provides it."],
      ["No other claim on the same tonnes", "The units are not also counted towards a national target or sold for another claim."],
    ],
  },
  {
    group: "Project documents",
    items: [
      ["Project Design Document", "Matches the methodology and the project shown on the registry."],
      ["Validation and verification reports", "The latest reports cover the vintage being sold."],
      ["Methodology and safeguards", "The methodology is current and there are no open issues with the auditor or the programme."],
    ],
  },
  {
    group: "Seller and deal",
    items: [
      ["The seller owns the units or acts for the owner", "Ask for a mandate letter if the seller is a broker."],
      ["Seller KYC", "Company registration, ownership and signatories."],
      ["Delivery method and date", "Transfer, or cancellation on behalf of the buyer; issued now or forward."],
      ["Price basis and expiry", "Firm with an expiry date, or indicative with a date."],
    ],
  },
  {
    group: "After delivery",
    items: [
      ["Transfer record or cancellation statement", "Serial numbers, volume and vintage match the contract."],
      ["The cancellation names the right party and purpose", "For CORSIA use, the airline and the compliance period."],
    ],
  },
];
