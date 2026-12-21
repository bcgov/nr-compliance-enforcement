jest.mock("src/external_api/shared_data", () => ({
  get: jest.fn(),
  post: jest.fn(),
  getCosGeoOrgUnitCommunities: jest.fn(),
}));

import { get, getCosGeoOrgUnitCommunities, post } from "src/external_api/shared_data";
import { getInvestigationReportData } from "src/external_api/investigation/investigation_report_data";

const mockGet = get as jest.Mock;
const mockPost = post as jest.Mock;
const mockGetCommunities = getCosGeoOrgUnitCommunities as jest.Mock;

const TOKEN = "token";
// Regina is UTC-6 all year, so the expected local dates and times don't depend on the tzdata version or the season
const TZ = "America/Regina";
// 2026-11-28 05:30 UTC is still 2026-11-27 in Regina, so dates that use the server time zone would be a day off
const NOW = new Date("2026-11-28T05:30:00Z");

const codeTables = {
  approximateAgeCodes: [{ approximateAgeCode: "19TO30", shortDescription: "19 to 30" }],
  countries: [{ countryCode: "CA", longDescription: "Canada" }],
  countrySubdivisions: [{ countrySubdivisionCode: "BC", shortDescription: "British Columbia" }],
  partyAssociationRoles: [
    { partyAssociationRole: "PTYOFINTRST", caseActivityTypeCode: "INVSTGTN", shortDescription: "Party of interest" },
    { partyAssociationRole: "WITNESS", caseActivityTypeCode: "INVSTGTN", shortDescription: "Witness" },
    // Same role code for inspections, with a different description: must not be used for an investigation
    { partyAssociationRole: "WITNESS", caseActivityTypeCode: "INSPECTION", shortDescription: "Inspection witness" },
  ],
};

const contraventionCodeTables = {
  enforcementActionCodes: [
    { enforcementActionCode: "FDVT", shortDescription: "Violation ticket" },
    { enforcementActionCode: "ORDR", shortDescription: "Order" },
    { enforcementActionCode: "WARN", shortDescription: "Warning" },
  ],
  ticketOutcomeCodes: [{ ticketOutcomeCode: "PAID", shortDescription: "Paid" }],
  sanctionStatusCodes: [],
  orderStatusCodes: [{ orderStatusCode: "ISSUED", shortDescription: "Issued" }],
  courtProsecutionStatusCodes: [],
  administrativePenaltyStatusCodes: [],
};

// Ancestors are nearest-first, as the legislation query returns them
const legislations: Record<string, unknown> = {
  // A paragraph of an act: the subsection has no citation, so it is numbered (1)
  "LEG-1": {
    legislationTypeCode: "PAR",
    fullCitation: "s. 9(1)(a)",
    citation: "a",
    legislationText: "at a time not within the open season",
    ancestors: [
      {
        legislationTypeCode: "SUBSEC",
        citation: null,
        legislationText: "A person must not hunt wildlife<br/>out of season",
      },
      {
        legislationTypeCode: "SEC",
        sectionTitle: "Hunting out of season",
        legislationText: "Applies to all wildlife.",
      },
      { legislationTypeCode: "PART", citation: "2", sectionTitle: "Hunting" },
      { legislationTypeCode: "ACT", sectionTitle: "Wildlife Act" },
    ],
  },
  // A section of a regulation: the citation gets the act in front, and the section's alternate text is used
  "LEG-2": {
    legislationTypeCode: "SEC",
    fullCitation: "Hunting Regulation, s. 33",
    alternateText: "Open seasons",
    legislationText: "Original text",
    ancestors: [{ legislationTypeCode: "REG" }, { legislationTypeCode: "ACT", sectionTitle: "Wildlife Act" }],
  },
};

const publishedPerson = {
  partyIdentifier: "PARTY-1",
  partyReference: "SHARED-1",
  partyAssociationRole: "PTYOFINTRST",
  aliases: [{ name: "JS" }, { name: "Johnny" }],
  contactMethods: [
    { typeCode: "PHONE", value: "2505550000", isPrimary: false },
    { typeCode: "EMAILADDR", value: "john@example.com", isPrimary: true },
    { typeCode: "PHONE", value: "2505551234", isPrimary: true },
  ],
  addresses: [
    {
      addressName: "Cabin",
      address: "9 Mill Rd",
      city: "Duncan",
      province: "BC",
      postalCode: "V9L 1A1",
      country: "CA",
      isPrimary: false,
    },
    {
      addressName: "Home",
      address: "1 Main St",
      city: "Victoria",
      province: "BC",
      postalCode: "V8V 1A1",
      country: "CA",
      isPrimary: true,
    },
  ],
  person: { personReference: "PERSON-1", firstName: "John", lastName: "Smith", dateOfBirth: "1980-05-01" },
  business: null,
};

const localPerson = {
  partyIdentifier: "PARTY-2",
  partyReference: null,
  partyAssociationRole: "WITNESS",
  aliases: [],
  contactMethods: [],
  addresses: [],
  person: { personReference: null, firstName: "Bob", lastName: "Zed", approximateAgeCode: "19TO30" },
  business: null,
};

const localBusiness = {
  partyIdentifier: "PARTY-3",
  partyReference: null,
  partyAssociationRole: "PTYOFINTRST",
  aliases: [{ name: "Acme Outfitters" }],
  contactMethods: [],
  // No primary address: the first one is used. It has no address name, so it doesn't count toward a complete profile
  addresses: [
    { address: "5 Dock St", city: "Sidney", province: "BC", postalCode: null, country: "CA", isPrimary: false },
  ],
  person: null,
  business: { businessReference: null, name: "Acme Ltd" },
};

const investigation = {
  name: "Zeta poaching",
  openedTimestamp: "2026-03-02T05:30:00Z",
  primaryInvestigatorGuid: "USER-1",
  community: "VIC",
  parties: [localPerson, publishedPerson, localBusiness],
};

// The contravention dates are date-only; midnight UTC would be the day before in Regina if converted
const ticketedContravention = {
  contraventionIdentifier: "CONTRAVENTION-1",
  legislationIdentifierRef: "LEG-1",
  date: "2026-05-01T00:00:00.000Z",
  community: "SID",
  investigationParty: [
    {
      partyIdentifier: "PARTY-1",
      enforcementActions: [
        { enforcementActionCode: { enforcementActionCode: "FDVT" }, ticket: { ticketOutcomeCode: "PAID" } },
        { enforcementActionCode: { enforcementActionCode: "WARN" } },
      ],
    },
    {
      partyIdentifier: "PARTY-3",
      enforcementActions: [{ enforcementActionCode: { enforcementActionCode: "ORDR" }, orderStatusCode: "ISSUED" }],
    },
  ],
};

const earlierContravention = {
  contraventionIdentifier: "CONTRAVENTION-2",
  legislationIdentifierRef: "LEG-2",
  date: "2026-04-01T00:00:00.000Z",
  community: "VIC",
  investigationParty: [{ partyIdentifier: "PARTY-1", enforcementActions: [] }],
};

// No parties: listed under the unknown party
const unknownPartyContravention = {
  contraventionIdentifier: "CONTRAVENTION-3",
  legislationIdentifierRef: "LEG-2",
  date: "2026-06-01T00:00:00.000Z",
  community: null,
  investigationParty: [],
};

const investigationWithContraventions = {
  ...investigation,
  contraventions: [ticketedContravention, earlierContravention, unknownPartyContravention],
};

// Answers the investigation query and the officer lookup
const mockResponses = (investigationResponse: unknown) => {
  mockGet.mockImplementation(async (_token: string, { query }: { query: string }) => {
    if (query.includes("appUsersByGuids")) {
      return { data: { appUsersByGuids: [{ firstName: "Ann", lastName: "Officer" }] } };
    }
    return { data: { getInvestigation: investigationResponse, ...codeTables, ...contraventionCodeTables } };
  });
  // Answers the legislation lookup, one aliased block per legislation guid
  mockPost.mockImplementation(async (_token: string, { query }: { query: string }) => {
    const blocks = [...query.matchAll(/(legislation_\d+): legislation\(legislationGuid: "([^"]+)"/g)];
    return {
      response: { data: { data: Object.fromEntries(blocks.map(([, alias, guid]) => [alias, legislations[guid]])) } },
    };
  });
};

const queriesSent = (): string[] => mockGet.mock.calls.map(([, payload]) => payload.query);

describe("investigation report data", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    mockGet.mockReset();
    mockPost.mockReset();
    mockGetCommunities.mockReset();
    mockGetCommunities.mockResolvedValue([
      { code: "SID", name: "Sidney" },
      { code: "VIC", name: "Victoria" },
    ]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("investigation details", () => {
    it("builds the header and investigation details in the user's time zone", async () => {
      mockResponses(investigation);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);

      expect(report.investigationName).toBe("Zeta poaching");
      expect(report.generatedOn).toBe("2026-11-27 at 23:30");
      expect(report.investigationDetails).toEqual([
        { label: "Investigation ID", value: "Zeta poaching" },
        // Opened 05:30 UTC on March 2, which is still March 1 in Regina
        { label: "Date opened", value: "2026-03-01" },
        { label: "Primary investigator", value: "Officer, Ann" },
        { label: "Community", value: "Victoria" },
      ]);
    });

    it("leaves out details that are missing", async () => {
      mockResponses({ ...investigation, primaryInvestigatorGuid: null, community: null });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);

      expect(report.investigationDetails.map((row) => row.label)).toEqual(["Investigation ID", "Date opened"]);
      // No officer lookup without a primary investigator, and no community lookup without a community
      expect(queriesSent().some((query) => query.includes("appUsersByGuids"))).toBe(false);
      expect(mockGetCommunities).not.toHaveBeenCalled();
    });

    it("shows the community code when it isn't a known community", async () => {
      mockResponses({ ...investigation, community: "UNKNOWN" });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);

      expect(report.investigationDetails).toContainEqual({ label: "Community", value: "UNKNOWN" });
    });

    it("throws when the investigation is not found", async () => {
      mockResponses(null);

      await expect(getInvestigationReportData(TOKEN, "MISSING", ["parties"], TZ)).rejects.toThrow(
        "Investigation not found: MISSING",
      );
    });

    it("throws when the investigation query returns GraphQL errors", async () => {
      mockGet.mockResolvedValue({ data: null, errors: [{ message: "boom" }] });

      await expect(getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ)).rejects.toThrow(
        "GraphQL errors occurred while fetching investigation",
      );
    });
  });

  describe("parties section", () => {
    it("is left out, without querying parties, when not requested", async () => {
      mockResponses(investigation);

      const report = await getInvestigationReportData(TOKEN, "INV-1", [], TZ);

      expect(report.includeParties).toBe(false);
      expect(report.hasParties).toBe(false);
      expect(report.partyGroups).toEqual([]);
      const [investigationQuery] = queriesSent();
      expect(investigationQuery).not.toContain("parties {");
      expect(investigationQuery).not.toContain("partyAssociationRoles");
    });

    it("flags an investigation with no parties so the template can say so", async () => {
      mockResponses({ ...investigation, parties: [] });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);

      expect(report.includeParties).toBe(true);
      expect(report.hasParties).toBe(false);
      expect(report.partyGroups).toEqual([]);
    });

    it("groups parties by role in the parties tab order, with counts, sorted by name", async () => {
      mockResponses(investigation);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);

      expect(report.hasParties).toBe(true);
      expect(
        report.partyGroups.map((group) => ({ role: group.role, titles: group.parties.map((p) => p.title) })),
      ).toEqual([
        { role: "Parties of interest (2)", titles: ["Acme Ltd (Incomplete)", "SMITH, John (Published)"] },
        { role: "Witnesses (1)", titles: ["ZED, Bob (Incomplete)"] },
      ]);
    });

    it("puts roles not in the parties tab order last", async () => {
      mockResponses({
        ...investigation,
        parties: [{ ...localPerson, partyAssociationRole: "NEWROLE" }, publishedPerson],
      });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);

      // Unknown roles fall back to the role code, sentence-cased and pluralized as on the parties tab
      expect(report.partyGroups.map((group) => group.role)).toEqual(["Parties of interest (1)", "Newroles (1)"]);
    });

    it("shows a person's date of birth, aliases, primary phone and primary address", async () => {
      mockResponses(investigation);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);
      const smith = report.partyGroups[0].parties.find((party) => party.title === "SMITH, John (Published)");

      expect(smith.rows).toEqual([
        { label: "Date of birth", value: "1980-05-01" },
        { label: "Alias(es)", value: "JS, Johnny" },
        // The primary phone only, never an email or an alternate phone
        { label: "Primary phone", value: "(250) 555-1234" },
        { label: "Primary address", value: "1 Main St, Victoria, British Columbia, V8V 1A1, Canada" },
      ]);
    });

    it("shows the age range when a person has no date of birth, leaving out empty values", async () => {
      mockResponses(investigation);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);
      const zed = report.partyGroups[1].parties[0];

      expect(zed).toEqual({ title: "ZED, Bob (Incomplete)", rows: [{ label: "Age range", value: "19 to 30" }] });
    });

    it("shows an organization's doing business as and its first address when none is primary", async () => {
      mockResponses(investigation);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);
      const acme = report.partyGroups[0].parties.find((party) => party.title === "Acme Ltd (Incomplete)");

      expect(acme.rows).toEqual([
        { label: "Doing business as", value: "Acme Outfitters" },
        { label: "Primary address", value: "5 Dock St, Sidney, British Columbia, Canada" },
      ]);
    });

    it("marks published parties: a person by person reference, a business by party reference", async () => {
      const publishedBusiness = { ...localBusiness, partyReference: "SHARED-3" };
      // A person with a party reference but no person reference is not published, as on the parties tab
      const unpublishedPerson = { ...localPerson, partyReference: "SHARED-2" };
      mockResponses({ ...investigation, parties: [publishedBusiness, unpublishedPerson] });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);
      const titles = report.partyGroups.flatMap((group) => group.parties.map((party) => party.title));

      expect(titles).toEqual(["Acme Ltd (Incomplete) (Published)", "ZED, Bob (Incomplete)"]);
    });

    it("marks a person incomplete without a first name, last name or date of birth, whatever their role", async () => {
      const complete = { ...localPerson, person: { ...localPerson.person, dateOfBirth: "1990-01-01" } };
      const noFirstName = { ...complete, partyIdentifier: "P-A", person: { ...complete.person, firstName: null } };
      const noLastName = { ...complete, partyIdentifier: "P-B", person: { ...complete.person, lastName: null } };
      const noDateOfBirth = { ...complete, partyIdentifier: "P-C", person: { ...complete.person, dateOfBirth: null } };
      mockResponses({ ...investigation, parties: [complete, noFirstName, noLastName, noDateOfBirth] });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);
      const titles = report.partyGroups.flatMap((group) => group.parties.map((party) => party.title));

      // All witnesses: incomplete applies to every role, not just parties of interest
      expect(report.partyGroups.map((group) => group.role)).toEqual(["Witnesses (4)"]);
      expect(titles).toEqual(["Bob (Incomplete)", "ZED (Incomplete)", "ZED, Bob", "ZED, Bob (Incomplete)"]);
    });

    it("marks an organization incomplete without a legal name or an address with a name, address line and country", async () => {
      const completeAddress = { addressName: "Office", address: "5 Dock St", country: "CA", isPrimary: true };
      const complete = { ...localBusiness, addresses: [completeAddress] };
      const noCountry = {
        ...complete,
        partyIdentifier: "B-A",
        business: { ...complete.business, name: "Beta Ltd" },
        addresses: [{ ...completeAddress, country: null }],
      };
      mockResponses({ ...investigation, parties: [complete, noCountry] });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);
      const titles = report.partyGroups.flatMap((group) => group.parties.map((party) => party.title));

      expect(titles).toEqual(["Acme Ltd", "Beta Ltd (Incomplete)"]);
    });
  });

  describe("contraventions section", () => {
    it("is left out, without querying contraventions, when not requested", async () => {
      mockResponses(investigation);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["parties"], TZ);

      expect(report.includeContraventions).toBe(false);
      expect(report.hasContraventions).toBe(false);
      expect(report.contraventionGroups).toEqual([]);
      const [investigationQuery] = queriesSent();
      expect(investigationQuery).not.toContain("contraventions {");
      expect(investigationQuery).not.toContain("enforcementActionCodes");
      expect(mockPost).not.toHaveBeenCalled();
    });

    it("flags an investigation with no contraventions so the template can say so", async () => {
      mockResponses({ ...investigation, contraventions: [] });

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["contraventions"], TZ);

      expect(report.includeContraventions).toBe(true);
      expect(report.hasContraventions).toBe(false);
      expect(report.contraventionGroups).toEqual([]);
      expect(mockPost).not.toHaveBeenCalled();
    });

    it("groups contraventions by party of interest sorted by name, then the unknown party, in date order", async () => {
      mockResponses(investigationWithContraventions);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["contraventions"], TZ);

      expect(report.hasContraventions).toBe(true);
      expect(
        report.contraventionGroups.map((group) => ({
          party: group.party,
          titles: group.contraventions.map((contravention) => contravention.title),
        })),
      ).toEqual([
        // An organization's aliases follow its name, as on the contraventions tab; the witness has no contraventions
        { party: "Acme Ltd (Acme Outfitters) (Incomplete)", titles: ["s. 9(1)(a)"] },
        { party: "SMITH, John (Published)", titles: ["Wildlife Act, Hunting Regulation, s. 33", "s. 9(1)(a)"] },
        { party: "Unknown party", titles: ["Wildlife Act, Hunting Regulation, s. 33"] },
      ]);
    });

    it("shows the contravention text, date, community and each of the party's decisions with its status", async () => {
      mockResponses(investigationWithContraventions);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["contraventions"], TZ);
      const smith = report.contraventionGroups.find((group) => group.party === "SMITH, John (Published)");

      expect(smith.contraventions[1].rows).toEqual([
        {
          label: "Contravention text",
          // The section title, its text, then each level below the section; <br/> becomes a line break
          value:
            "Hunting out of season\nApplies to all wildlife.\n(1) A person must not hunt wildlife\nout of season\n" +
            "(a) at a time not within the open season",
        },
        // Date-only, so not shifted into the user's time zone
        { label: "Date of contravention", value: "2026-05-01" },
        { label: "Community", value: "Sidney" },
        // A decision with no status shows the decision alone
        { label: "Decision", value: "Violation ticket (Paid)" },
        { label: "Decision", value: "Warning" },
      ]);
    });

    it("shows only the decisions of the party the contravention is listed under", async () => {
      mockResponses(investigationWithContraventions);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["contraventions"], TZ);
      const acme = report.contraventionGroups[0];

      expect(acme.contraventions[0].rows.filter((row) => row.label === "Decision")).toEqual([
        { label: "Decision", value: "Order (Issued)" },
      ]);
    });

    it("uses the alternate text and leaves out empty values", async () => {
      mockResponses(investigationWithContraventions);

      const report = await getInvestigationReportData(TOKEN, "INV-1", ["contraventions"], TZ);
      const unknownParty = report.contraventionGroups.find((group) => group.party === "Unknown party");

      // No community and no decisions
      expect(unknownParty.contraventions[0].rows).toEqual([
        { label: "Contravention text", value: "Open seasons" },
        { label: "Date of contravention", value: "2026-06-01" },
        { label: "Decision", value: "-" },
      ]);
    });

    it("fetches each legislation once, as a POST", async () => {
      mockResponses(investigationWithContraventions);

      await getInvestigationReportData(TOKEN, "INV-1", ["contraventions"], TZ);

      expect(mockPost).toHaveBeenCalledTimes(1);
      const [[, { query }]] = mockPost.mock.calls;
      expect(query.match(/"LEG-1"/g)).toHaveLength(1);
      expect(query.match(/"LEG-2"/g)).toHaveLength(1);
    });

    it("throws when the legislation lookup fails", async () => {
      mockResponses(investigationWithContraventions);
      mockPost.mockResolvedValue({ error: new Error("Network down") });

      await expect(getInvestigationReportData(TOKEN, "INV-1", ["contraventions"], TZ)).rejects.toThrow(
        "Request failed while fetching legislation: Network down",
      );
    });
  });
});
