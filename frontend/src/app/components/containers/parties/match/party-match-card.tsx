// party-match-card.tsx
import { FC, Fragment, ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Button, Card } from "react-bootstrap";
import { useAppSelector } from "@/app/hooks/hooks";
import { selectCodeTable } from "@store/reducers/code-table";
import { CODE_TABLE_TYPES } from "@/app/constants/code-table-types";
import { ContactMethods } from "@/app/constants/contact-methods";
import { Address, Alias, BusinessIdentifier, ContactMethod, Party, PartyMatchedField } from "@/generated/graphql";
import { formatPhoneNumber } from "react-phone-number-input";
import { PartyTypeCodes } from "@/app/constants/party-types";
import { BusinessIdentifiers } from "@/app/constants/business-identifiers";
import { getPartyName } from "@/app/common/party-name";
import { isYoungPerson } from "@/app/common/methods";
import { formatDateObjectAsString, parseUTCDateToLocal } from "@/app/common/date-utils";
import { CompBadge } from "@/app/common/comp-badge";
import { selectCanAccessParties } from "@/app/access/module-access";
import { formatPostalCode } from "@/app/common/postal-code-utils";

const MATCH_FIELD_LABELS: Record<string, string> = {
  driversLicenseNumber: "Driver's licence",
  externalId: "External ID",
  firstName: "First name",
  lastName: "Last name",
  middleNames: "Middle name",
  alias: "Alias",
  nickname: "Nickname",
  dateOfBirth: "Date of birth",
  phone: "Phone number",
  email: "Email",
  addressLine: "Address",
  city: "City",
  postalCode: "Postal code",
  province: "Province",
  country: "Country",
  sexCode: "Sex as per ID",
  youngPerson: "Young person",
  approximateAgeCode: "Approximate age",
  heightInCm: "Height",
  weightInKg: "Weight",
  buildCode: "Build",
  complexionCode: "Complexion",
  eyeColourCode: "Eye colour",
  hairColourCode: "Hair colour",
  hairLengthCode: "Hair length",
  facialHairIndicator: "Facial hair",
  tattooIndicator: "Tattoos",
  businessName: "Legal name",
  businessNumber: "Business number",
  worksafeBCNumber: "WorkSafeBC number",
  contactPhone: "Contact phone",
  contactEmail: "Contact email",
  contactFirstName: "Contact first name",
  contactLastName: "Contact last name",
  "firstName+lastName": "First and last name bonus",
  "firstName+lastName+dateOfBirth": "Name and date of birth bonus",
};

const STRONG_MATCH_MINIMUM = 850;
// An exact name pair with its bonus is 200, so this needs at least one corroborating field
const LIKELY_MATCH_MINIMUM = 250;

type PartyMatchCardProps = {
  party: Party;
  score: number;
  matchedFields: PartyMatchedField[];
  onAdd: (party: Party) => void;
  isDisabled?: boolean;
  pulse?: boolean;
};

export const PartyMatchCard: FC<PartyMatchCardProps> = ({
  party,
  score,
  matchedFields,
  onAdd,
  isDisabled = false,
  pulse = false,
}) => {
  const { person, business } = party;
  const isBusiness = party.partyTypeCode === PartyTypeCodes.ORGANIZATION;

  const [showMatchScore, setShowMatchScore] = useState(false);

  const approximateAgeCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.APPROXIMATE_AGE));
  const countrySubdivisions = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.COUNTRY_SUBDIVISION));
  const countries = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.COUNTRY));
  const canAccessParties = useAppSelector(selectCanAccessParties);

  const name = getPartyName(party);

  const aliases =
    (party.aliases ?? [])
      .filter((a): a is Alias => a != null)
      .map((a) => a.name)
      .join(", ") || "-";

  const businessIdentifiers = (business?.businessIdentifiers ?? []).filter(
    (bi): bi is BusinessIdentifier => bi != null,
  );
  const businessNumber =
    businessIdentifiers.find((bi) => bi.identifierCode === BusinessIdentifiers.BUSINESS_NUMBER)?.identifierValue ?? "-";

  const addresses = (party.addresses ?? []).filter((a): a is Address => a != null);
  const primaryAddress = addresses.find((a) => a.isPrimary) ?? addresses[0];

  // A contact method belongs to the party both directly or through one of its addresses
  const contactMethods = [
    ...(party.contactMethods ?? []),
    ...addresses.flatMap((address) => address.contactMethods ?? []),
  ].filter((cm): cm is ContactMethod => cm != null);
  const primaryPhone = contactMethods.find((cm) => cm.typeCode === ContactMethods.PHONE && cm.isPrimary)?.value;
  const phone = primaryPhone ? formatPhoneNumber(primaryPhone) || primaryPhone : "-";
  const email = contactMethods.find((cm) => cm.typeCode === ContactMethods.EMAIL && cm.isPrimary)?.value ?? "-";
  const address = primaryAddress
    ? [
        primaryAddress.address,
        primaryAddress.city,
        countrySubdivisions?.find((code: any) => code.countrySubdivisionCode === primaryAddress.province)
          ?.shortDescription,
        formatPostalCode(primaryAddress.postalCode),
        countries?.find((code: any) => code.countryCode === primaryAddress.country)?.longDescription,
      ]
        .filter(Boolean)
        .join(", ")
    : "-";

  const dob = parseUTCDateToLocal(person?.dateOfBirth);
  const getAge = (): string => {
    if (dob) {
      return `${formatDateObjectAsString(dob, { format: "date" })}`;
    }
    if (person?.approximateAgeCode) {
      return (
        approximateAgeCodes?.find((code: any) => code.approximateAgeCode === person.approximateAgeCode)
          ?.shortDescription ?? person.approximateAgeCode
      );
    }
    return "-";
  };

  const personIsYoung = isYoungPerson(dob, person?.approximateAgeCode);
  const ageDisplay = personIsYoung ? (
    <>
      {getAge()} <Badge bg="species-badge comp-species-badge">Young person</Badge>
    </>
  ) : (
    getAge()
  );

  const matchedFieldNames = new Set(matchedFields.map((matchedField) => matchedField.field));
  const anyMatched = (...fields: string[]) => fields.some((field) => matchedFieldNames.has(field));

  const scoreBorderClass = score >= STRONG_MATCH_MINIMUM ? "comp-party-match-card-border-strong" : "";

  const detailRow = (label: string, value: ReactNode, matched = false) => (
    <div className="row mb-1">
      <div className="col-5 text-muted">{label}</div>
      <div className="col-7">
        {value}
        {matched && <i className="bi bi-circle-fill text-success comp-party-match-card-matched-dot ms-1" />}
      </div>
    </div>
  );

  return (
    <Card
      className={["comp-party-match-card", scoreBorderClass, pulse ? "comp-party-match-card-pulse" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="d-flex justify-content-between align-items-center pt-2 px-3">
        <div className="w-100 border-bottom d-flex align-items-center gap-2 pb-2 justify-content-between">
          {canAccessParties ? (
            <Link
              to={`/party/${party.partyIdentifier}`}
              target="_blank"
              rel="noopener noreferrer"
              className="comp-party-match-card-name"
            >
              {name}
            </Link>
          ) : (
            <span className="comp-party-match-card-name">{name}</span>
          )}
          {score >= STRONG_MATCH_MINIMUM ? (
            <CompBadge
              id="strong-match"
              label="Strong match"
              variantClassName="comp-badge-green"
              iconClassName="bi bi-check-circle-fill"
            />
          ) : (
            score >= LIKELY_MATCH_MINIMUM && (
              <CompBadge
                id="good-match"
                label="Good match"
                variantClassName="comp-badge-yellow"
                iconClassName="bi bi-check-circle-fill"
              />
            )
          )}
        </div>
      </div>
      <Card.Body className="py-2 px-3 d-flex flex-column">
        <div className="flex-grow-1 d-flex flex-column">
          {isBusiness ? (
            <div>
              {detailRow("Doing business as", aliases, anyMatched("alias"))}
              {detailRow("Business number", businessNumber, anyMatched("businessNumber"))}
              {detailRow("Primary phone", phone, anyMatched("phone"))}
              {detailRow("Primary address", address, anyMatched("addressLine", "city", "province", "country"))}
              {detailRow("Email", email, anyMatched("email"))}
            </div>
          ) : (
            <div>
              {detailRow("Aliases", aliases, anyMatched("alias"))}
              {detailRow("Sex as per ID", person?.sexCode ?? "-", anyMatched("sexCode"))}
              {detailRow(
                person?.approximateAgeCode ? "Age" : "Date of birth",
                ageDisplay,
                anyMatched("dateOfBirth", "approximateAgeCode"),
              )}
              {detailRow(
                "Driver's licence",
                person?.driversLicenseNumber?.trim() || "-",
                anyMatched("driversLicenseNumber"),
              )}
              {detailRow("Primary", phone, anyMatched("phone"))}
              {detailRow("Email", email, anyMatched("email"))}
              {detailRow("Address", address, anyMatched("addressLine", "city", "postalCode", "province", "country"))}
            </div>
          )}
          <div className="row mt-auto pt-3 mb-2 align-items-start">
            <div className="col-auto comp-party-match-card-select">
              <Button
                variant="primary"
                size="sm"
                onClick={() => onAdd(party)}
                disabled={isDisabled}
              >
                <i className="bi bi-plus-circle" />
                <span>Select profile</span>
              </Button>
            </div>
            {matchedFields.length > 0 && (
              <div className="col-auto">
                <Button
                  variant="link"
                  className="comp-party-match-card-score-toggle p-0 pt-1"
                  aria-expanded={showMatchScore}
                  onClick={() => setShowMatchScore((show) => !show)}
                >
                  <span>Why did this match?</span>&nbsp;
                  <i className={`bi bi-chevron-${showMatchScore ? "up" : "down"} me-1`} />
                </Button>
                {showMatchScore && (
                  <div className="comp-party-match-card-score-table comp-party-match-card-body-line border-top pt-2 mt-2">
                    {matchedFields.map((matchedField, index) => (
                      <Fragment key={`${matchedField.field}-${index}`}>
                        <span>
                          {isBusiness && matchedField.field === "alias"
                            ? "Doing business as"
                            : (MATCH_FIELD_LABELS[matchedField.field] ?? matchedField.field)}
                          {!matchedField.exact && " (similar)"}
                        </span>
                        <span className="comp-party-match-card-score-points">{`+${matchedField.points}`}</span>
                      </Fragment>
                    ))}
                    <span className="fw-bold">Total</span>
                    <span className="comp-party-match-card-score-points fw-bold">{score}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Card.Body>
    </Card>
  );
};
