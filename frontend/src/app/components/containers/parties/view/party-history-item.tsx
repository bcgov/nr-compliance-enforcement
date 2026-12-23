import { FC } from "react";
import { AppUser, Event } from "@/generated/graphql";
import { formatPhoneNumber } from "react-phone-number-input/input";
import { useAppSelector } from "@/app/hooks/hooks";
import { selectCodeTable } from "@/app/store/reducers/code-table";
import { CODE_TABLE_TYPES } from "@/app/constants/code-table-types";
import {
  selectApproximateAges,
  selectBuilds,
  selectComplexions,
  selectCountries,
  selectCountrySubdivisions,
  selectEyeColours,
  selectFacialHairStyles,
  selectGenders,
  selectHairColours,
  selectHairLengths,
} from "@/app/store/reducers/code-table-selectors";
import { cmToFeetInches, kgToLb } from "@/app/components/containers/parties/form/party-form-utils";
import { formatDateObjectAsString, parseUTCTimestampToLocal } from "@/app/common/date-utils";
import { formatPostalCode } from "@/app/common/postal-code-utils";

interface PartyHistoryItemProps {
  event: Event;
  appUsers?: AppUser[];
}

const getIconByVerb = (verbCode: string): string => {
  const verbIcons: { [key: string]: string } = {
    CREATED: "bi-box-seam",
    ADDED: "bi-plus-circle",
    EDITED: "bi-pencil-square",
    REMOVED: "bi-x-circle",
  };
  return verbIcons[verbCode] || "bi-clock";
};

const useEventDescription = (event: Event): string => {
  const countries = useAppSelector(selectCountries);
  const countrySubdivisions = useAppSelector(selectCountrySubdivisions);
  const approximateAges = useAppSelector(selectApproximateAges);
  const genders = useAppSelector(selectGenders);
  const complexions = useAppSelector(selectComplexions);
  const builds = useAppSelector(selectBuilds);
  const eyeColours = useAppSelector(selectEyeColours);
  const hairColours = useAppSelector(selectHairColours);
  const hairLengths = useAppSelector(selectHairLengths);
  const facialHairStyles = useAppSelector(selectFacialHairStyles);

  const verb = event.eventVerbTypeCode.eventVerbTypeCode;
  const content = event.content as {
    field?: string;
    oldValue?: string;
    newValue?: string;
    streetAddress?: string;
    city?: string;
    province?: string;
    postalCode?: string;
    country?: string;
    phoneNumber?: string;
    emailAddress?: string;
    activityContext?: string;
    role?: string;
  } | null;

  const field = content?.field ?? "information";
  const fieldLabel = field === "sex" ? "Sex as per ID" : field;
  const oldValue = content?.oldValue;
  const newValue = content?.newValue;

  const formatValue = (value: string | null | undefined): string => {
    if (!value) return "";
    if (field === "gender") return genders.find((s) => s.value === value)?.label ?? value;
    if (field === "sex") return value;
    if (field.includes("phone number")) return formatPhoneNumber(value) || value;
    if (field.includes("country")) return countries.find((c) => c.value === value)?.label ?? value;
    if (field.includes("province")) return countrySubdivisions.find((s) => s.value === value)?.label ?? value;
    if (field === "approximate age") return approximateAges.find((s) => s.value === value)?.label ?? value;
    if (field === "height") return formatHeight(Number.parseFloat(value)) || value;
    if (field === "weight") return formatWeight(Number.parseFloat(value)) || value;
    if (field === "complexion") return complexions.find((s) => s.value === value)?.label ?? value;
    if (field === "build") return builds.find((s) => s.value === value)?.label ?? value;
    if (field === "eye colour") return eyeColours.find((s) => s.value === value)?.label ?? value;
    if (field === "hair colour") return hairColours.find((s) => s.value === value)?.label ?? value;
    if (field === "hair length") return hairLengths.find((s) => s.value === value)?.label ?? value;
    if (field === "facial hair style") return facialHairStyles.find((s) => s.value === value)?.label ?? value;
    return value;
  };

  const formatHeight = (metricHeight: number): string => {
    const imperialHeight = cmToFeetInches(metricHeight ?? 0);
    return `${metricHeight} cm (${imperialHeight.feet} feet ${imperialHeight.inches} inches)`;
  };

  const formatWeight = (metricWeight: number): string => {
    const imperialWeight = kgToLb(metricWeight ?? 0);
    return `${metricWeight} kg (${imperialWeight} lbs)`;
  };

  // Builds the detail portion for address add/remove events: "123 Main St, Victoria, British Columbia, V8V 1A1, Canada"
  const formatAddressDetails = (): string => {
    const provinceName = content?.province
      ? (countrySubdivisions.find((s) => s.value === content.province)?.label ?? content.province)
      : null;
    const countryName = content?.country
      ? (countries.find((c) => c.value === content.country)?.label ?? content.country)
      : null;
    return [
      content?.streetAddress,
      content?.city,
      provinceName,
      formatPostalCode(content?.postalCode),
      countryName,
      ...contactDetails(),
    ]
      .filter(Boolean)
      .join(", ");
  };

  const contactDetails = (): (string | null | undefined)[] => {
    const phone = content?.phoneNumber ? formatPhoneNumber(content.phoneNumber) || content.phoneNumber : null;
    return [phone, content?.emailAddress];
  };

  // Address, organization contact, and activity events carry extra detail in the event content, so they render
  // as "<verb> <field> <name>: <details>" rather than the plain field/value form.
  const describeDetailedChange = (verbLabel: string, value: string | null | undefined): string | undefined => {
    if (field === "address") {
      const details = formatAddressDetails();
      return details ? `${verbLabel} address ${value}: ${details}` : `${verbLabel} address: ${value}`;
    }
    if (field === "organization contact") {
      const details = contactDetails().filter(Boolean).join(", ");
      return details
        ? `${verbLabel} organization contact ${value}: ${details}`
        : `${verbLabel} organization contact: ${value}`;
    }
    if (field === "investigation") {
      const preposition = verbLabel === "added" ? "to" : "from";
      const roleSuffix = content?.role ? ` with role ${content.role}` : "";
      return `${verbLabel} ${preposition} investigation ${value}${roleSuffix}`;
    }
    return undefined;
  };

  const describeChange = (): string => {
    switch (verb) {
      case "CREATED":
        return "created the party";
      case "ADDED":
        return describeDetailedChange("added", newValue) ?? `added ${fieldLabel}: ${formatValue(newValue)}`;
      case "REMOVED":
        return describeDetailedChange("removed", oldValue) ?? `removed ${fieldLabel}: ${formatValue(oldValue)}`;
      case "EDITED": {
        if (oldValue === newValue) {
          return `updated ${fieldLabel} "${formatValue(oldValue)}"`;
        }
        return `updated ${fieldLabel} from "${formatValue(oldValue)}" to "${formatValue(newValue)}"`;
      }
      default:
        return `performed ${verb.toLowerCase()} on ${fieldLabel}`;
    }
  };

  const description = describeChange();
  return content?.activityContext ? `${description} ${content.activityContext}` : description;
};

export const PartyHistoryItem: FC<PartyHistoryItemProps> = ({ event, appUsers }) => {
  const eventDescription = useEventDescription(event);
  const agencies = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.AGENCY));

  const getActorName = () => {
    const actorId = event.actorId;
    if (actorId && event.actorEntityTypeCode?.eventEntityTypeCode === "USER" && appUsers) {
      const officer = appUsers.find((o) => o.authUserGuid?.toUpperCase().replaceAll("-", "") === actorId);
      if (officer) {
        const agency = agencies.find((item) => item.agency === officer.agencyCode);
        return `${officer.lastName}, ${officer.firstName} (${agency?.shortDescription})`;
      }
    }
    return actorId;
  };

  return (
    <li className="list-group-item d-flex align-items-center py-2">
      <i className={`bi ${getIconByVerb(event.eventVerbTypeCode.eventVerbTypeCode)} me-3 text-primary`}></i>
      <span className="me-3 text-muted">
        {formatDateObjectAsString(parseUTCTimestampToLocal(event.publishedTimestamp), { format: "dateTime" })}
      </span>
      <span className="me-3 text-muted">{`•`}</span>
      <span className="fw-bold me-2">{getActorName()}</span>
      <span>{eventDescription}</span>
    </li>
  );
};
