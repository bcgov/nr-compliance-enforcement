import { FC, ReactNode, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { CompTable } from "@components/common/comp-table";
import { CompColumn } from "@/app/types/app/comp-tables";
import { usePartySearch } from "../hooks/use-party-search";
import { SORT_TYPES } from "@constants/sort-direction";
import { PartyTypeCodes } from "@/app/constants/party-types";
import { isYoungPerson } from "@common/methods";
import { formatDateObjectAsString, parseUTCDateToLocal } from "@/app/common/date-utils";
import { ContactMethods } from "@/app/constants/contact-methods";
import { BusinessIdentifiers } from "@/app/constants/business-identifiers";
import { formatPhoneNumber } from "react-phone-number-input/input";
import { Address, Alias, BusinessIdentifier, ContactMethod, Party } from "@/generated/graphql";
import { useAppSelector } from "@/app/hooks/hooks";
import { CountrySubdivisionType } from "@/app/types/app/code-tables/country-subdivision";
import { CountryType } from "@/app/types/app/code-tables/country";
import { ApproximateAgeType } from "@/app/types/app/code-tables/approximate-age-type";
import { getPartyName } from "@/app/common/party-name";
import { Badge } from "react-bootstrap";
import { formatPostalCode } from "@/app/common/postal-code-utils";

type Props = {
  parties: any[];
  partyTypeCode: string;
  totalItems?: number;
  isLoading?: boolean;
  error?: Error | null;
};

const getPrimaryPhone = (contactMethods: ContactMethod[]): string => {
  if (!contactMethods?.length) {
    return "";
  }
  const primary = contactMethods.find((cm) => cm.typeCode === ContactMethods.PHONE && cm.isPrimary);
  if (!primary?.value) {
    return "";
  }
  return formatPhoneNumber(primary.value) ?? primary.value;
};

const getPrimaryAddress = (
  addresses: Address[],
  countrySubdivisions: CountrySubdivisionType[],
  countries: CountryType[],
): string => {
  if (!addresses?.length) {
    return "";
  }
  const primary = addresses.find((a) => a.isPrimary);
  if (!primary) {
    return "";
  }

  const province =
    countrySubdivisions.find((s) => s.countrySubdivisionCode === primary?.province)?.shortDescription ??
    primary?.province;

  const country = countries.find((c) => c.countryCode === primary?.country)?.shortDescription ?? primary?.country;

  return [primary?.address, primary?.city, province, country, formatPostalCode(primary?.postalCode)]
    .filter(Boolean)
    .join(", ");
};

const getBusinessNumber = (identifiers: BusinessIdentifier[]): string => {
  if (!identifiers?.length) {
    return "";
  }
  const businessNumber = identifiers.find((id) => id.identifierCode === BusinessIdentifiers.BUSINESS_NUMBER);
  return businessNumber?.identifierValue ?? "";
};

const getAliases = (aliases: Alias[]): string => (aliases ?? []).map((a) => a.name).join(", ");

const aliasesColumn = (label: string): CompColumn<any> => ({
  label,
  headerClassName: "comp-cell-min-width-140",
  cellClassName: "comp-cell-width-140",
  isSortable: false,
  getValue: (party) => getAliases(party.aliases),
  renderCell: (party) => getAliases(party.aliases),
});

const getDateOfBirthDisplay = (party: Party, approxAges: ApproximateAgeType[]): string => {
  const dateOfBirth = parseUTCDateToLocal(party?.person?.dateOfBirth) ?? null;
  if (!dateOfBirth) {
    return approxAges.find((a) => a.approximateAgeCode === party.person?.approximateAgeCode)?.shortDescription ?? "";
  }
  return formatDateObjectAsString(dateOfBirth, { format: "date" });
};

const renderDateOfBirthCell = (party: Party, approxAges: ApproximateAgeType[]): ReactNode => {
  const dateOfBirthText = getDateOfBirthDisplay(party, approxAges);
  const dateOfBirth = parseUTCDateToLocal(party?.person?.dateOfBirth) ?? null;
  if (!isYoungPerson(dateOfBirth, party.person?.approximateAgeCode)) {
    return dateOfBirthText;
  }
  return (
    <>
      {dateOfBirthText} <Badge bg="species-badge comp-species-badge">Young person</Badge>
    </>
  );
};

const partyNameColumn = (label: string): CompColumn<any> => ({
  label,
  sortKey: "partyName",
  headerClassName: "comp-cell-width-140 comp-cell-min-width-140 sticky-col sticky-col--left",
  cellClassName: "comp-cell-width-140 comp-cell-min-width-140 sticky-col sticky-col--left",
  isSortable: true,
  getValue: (party) => getPartyName(party),
  renderCell: (party) => (
    <Link
      to={`/party/${party.partyIdentifier}`}
      className="comp-cell-link"
    >
      {getPartyName(party)}
    </Link>
  ),
});

const getBusinessColumns = (
  countrySubdivisions: CountrySubdivisionType[],
  countries: CountryType[],
): CompColumn<any>[] => [
  partyNameColumn("Legal name"),
  aliasesColumn("Doing business as"),
  {
    label: "Business number",
    headerClassName: "comp-cell-min-width-110",
    cellClassName: "comp-cell-width-110",
    isSortable: false,
    getValue: (party) => getBusinessNumber(party.business?.businessIdentifiers),
    renderCell: (party) => getBusinessNumber(party.business?.businessIdentifiers),
  },
  {
    label: "Primary phone",
    headerClassName: "comp-cell-min-width-110",
    cellClassName: "comp-cell-width-110",
    isSortable: false,
    getValue: (party) => getPrimaryPhone(party.contactMethods),
    renderCell: (party) => getPrimaryPhone(party.contactMethods),
  },
  {
    label: "Primary address",
    headerClassName: "comp-cell-min-width-110",
    cellClassName: "comp-cell-width-110",
    isSortable: false,
    getValue: (party) => getPrimaryAddress(party.addresses, countrySubdivisions, countries),
    renderCell: (party) => getPrimaryAddress(party.addresses, countrySubdivisions, countries),
  },
];

const getPersonColumns = (
  countrySubdivisions: CountrySubdivisionType[],
  countries: CountryType[],
  approxAges: ApproximateAgeType[],
): CompColumn<any>[] => [
  partyNameColumn("Party name"),
  aliasesColumn("Alias(es)"),
  {
    label: "Date of birth",
    sortKey: "age",
    headerClassName: "comp-cell-min-width-60",
    cellClassName: "comp-cell-width-60",
    isSortable: false,
    getValue: (party) => getDateOfBirthDisplay(party, approxAges),
    renderCell: (party) => renderDateOfBirthCell(party, approxAges),
  },
  {
    label: "Sex as per ID",
    headerClassName: "comp-cell-min-width-110",
    cellClassName: "comp-cell-width-110",
    isSortable: false,
    getValue: (party) => party.person?.sexCode ?? "",
    renderCell: (party) => party.person?.sexCode ?? "",
  },
  {
    label: "Primary phone",
    headerClassName: "comp-cell-min-width-80",
    cellClassName: "comp-cell-width-80",
    isSortable: false,
    getValue: (party) => getPrimaryPhone(party.contactMethods),
    renderCell: (party) => getPrimaryPhone(party.contactMethods),
  },
  {
    label: "Primary address",
    headerClassName: "comp-cell-min-width-170",
    cellClassName: "comp-cell-width-170",
    isSortable: false,
    getValue: (party) => getPrimaryAddress(party.addresses, countrySubdivisions, countries),
    renderCell: (party) => getPrimaryAddress(party.addresses, countrySubdivisions, countries),
  },
];

export const PartyList: FC<Props> = ({ parties, partyTypeCode, totalItems = 0, isLoading = false, error = null }) => {
  const { searchValues, setValues, setSort } = usePartySearch();

  const handleSort = useCallback(
    (sortKey: string, sortDirection: string) => {
      setSort(sortKey, sortDirection);
    },
    [setSort],
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      setValues({ page: newPage });
    },
    [setValues],
  );

  const countrySubdivisions = useAppSelector((state) => state.codeTables["country-subdivision-type"]);
  const countries = useAppSelector((state) => state.codeTables["country-type"]);
  const approximateAgeCodes = useAppSelector((state) => state.codeTables["approximate-age-type"]);

  const columns = useMemo(
    () =>
      partyTypeCode === PartyTypeCodes.ORGANIZATION
        ? getBusinessColumns(countrySubdivisions, countries)
        : getPersonColumns(countrySubdivisions, countries, approximateAgeCodes),
    [partyTypeCode],
  );

  return (
    <CompTable
      data={parties}
      isFixedHeight={true}
      tableIdentifier="party-list"
      columns={columns}
      getRowKey={(party) => party.partyIdentifier}
      isLoading={isLoading}
      error={error}
      totalItems={totalItems}
      currentPage={searchValues.page}
      pageSize={searchValues.pageSize}
      defaultSort="partyName"
      defaultSortDirection={SORT_TYPES.ASC}
      onSort={handleSort}
      onPageChange={handlePageChange}
    />
  );
};
