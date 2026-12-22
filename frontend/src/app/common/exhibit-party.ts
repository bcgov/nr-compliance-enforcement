import { Exhibit, InvestigationAddress, InvestigationContactMethod, InvestigationParty } from "@/generated/graphql";
import { ContactMethods } from "@/app/constants/contact-methods";
import { getPartyName } from "@common/party-name";

export type SeizedFrom = {
  name: string;
  firstName: string;
  lastName: string;
  address: string;
  phoneNumber: string;
};

const findPrimary = <T extends { isPrimary?: boolean | null }>(items: T[]): T | undefined =>
  items.find((item) => item.isPrimary) ?? items[0];

const getPhoneNumber = (contactMethods?: Array<InvestigationContactMethod | null> | null): string | undefined =>
  findPrimary(
    (contactMethods ?? []).filter(
      (method): method is InvestigationContactMethod => method?.typeCode === ContactMethods.PHONE && !!method.value,
    ),
  )?.value ?? undefined;

const getPrimaryAddress = (party: InvestigationParty): InvestigationAddress | undefined =>
  findPrimary((party.addresses ?? []).filter((address): address is InvestigationAddress => !!address));

// Province codes are prefixed with their country, e.g. CA-BC
const formatAddress = (address?: InvestigationAddress): string =>
  [address?.address, address?.city, address?.province?.split("-").pop(), address?.postalCode, address?.country]
    .filter(Boolean)
    .join(", ");

export const getSeizedFrom = (exhibit: Exhibit): SeizedFrom | undefined => {
  const party = exhibit.seizedFromParty;
  if (party) {
    const address = getPrimaryAddress(party);
    return {
      name: getPartyName(party),
      firstName: party.person?.firstName ?? "",
      lastName: party.person?.lastName ?? "",
      address: formatAddress(address),
      phoneNumber: getPhoneNumber(party.contactMethods) ?? getPhoneNumber(address?.contactMethods) ?? "",
    };
  }

  const firstName = exhibit.seizedFromFirstName ?? "";
  const lastName = exhibit.seizedFromLastName ?? "";
  if (!firstName && !lastName) return undefined;

  return {
    name: getPartyName({ person: { firstName, lastName } }),
    firstName,
    lastName,
    address: exhibit.seizedFromAddress ?? "",
    phoneNumber: exhibit.seizedFromPhoneNumber ?? "",
  };
};
