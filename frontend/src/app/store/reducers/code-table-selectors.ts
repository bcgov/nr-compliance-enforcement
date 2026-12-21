import { RootState } from "@store/store";
import { createSelector } from "@reduxjs/toolkit";
export const selectCodeTables = (state: RootState) => state.codeTables;

export const selectDischargeDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { discharge: items } = codeTables;
  return items.map(({ discharge: value, longDescription: label }) => ({ label, value }));
});

export const selectNonComplianceDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "non-compliance": items } = codeTables;
  return items.map(({ nonCompliance: value, longDescription: label }) => ({ label, value }));
});

export const selectSectorDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { sector: items } = codeTables;
  return items.map(({ sector: value, longDescription: label }) => ({ label, value }));
});

export const selectScheduleSectorXref = createSelector(
  [selectCodeTables],
  (codeTables) => codeTables["schedule-sector-type"],
);

export const selectScheduleDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { schedule: items } = codeTables;
  return items.map(({ schedule: value, longDescription: label }) => ({ label, value }));
});

export const selectIPMAuthCategoryDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "ipm-auth-category": items } = codeTables;
  return items
    .filter((item) => item.isActive === true)
    .map(({ ipmAuthCategoryCode: value, longDescription: label }) => ({ label, value }));
});

export const selectDecisionTypeDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "decision-type": items } = codeTables;
  return items.map(({ decisionType: value, longDescription: label }) => ({ label, value }));
});

export const selectEquipmentStatusDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "equipment-status": items } = codeTables;
  return items.map(({ equipmentStatus: value, longDescription: label }) => ({ label, value }));
});

export const selectParkAreasDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "park-area": items } = codeTables;
  return items.map(({ parkAreaGuid: value, name: label }) => ({ label, value }));
});

export const selectPartyTypeDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "party-type": items } = codeTables;
  return items.map(({ partyTypeCode: value, shortDescription: label, isActive, displayOrder }) => ({
    label,
    value,
    isActive,
    displayOrder,
  }));
});

export const selectPartyExternalIdTypeDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "party-external-id-type": items } = codeTables;
  return [...items]
    .sort((left, right) => (left.displayOrder ?? 0) - (right.displayOrder ?? 0))
    .map(({ partyExternalIdCode: value, shortDescription: label, isActive, displayOrder }) => ({
      label,
      value,
      isActive,
      displayOrder,
    }));
});

export const selectPartyAssociationRoleDropdown = createSelector([selectCodeTables], (codeTables) => {
  const { "party-association-role": items } = codeTables;
  return items.map(
    ({
      partyAssociationRole: value,
      caseActivityTypeCode,
      shortDescription: label,
      activeIndicator,
      displayOrder,
    }) => ({
      label,
      value,
      activeIndicator,
      displayOrder,
      caseActivityTypeCode,
    }),
  );
});

export const selectTaskCategory = createSelector([selectCodeTables], (codeTables) => {
  const { "task-category-type": items } = codeTables;
  return items.map(({ taskCategoryTypeCode: value, longDescription: label }) => ({ label, value }));
});

export const selectTaskStatus = createSelector([selectCodeTables], (codeTables) => {
  const { "task-status-type": items } = codeTables;
  return items.map(({ taskStatusCode: value, longDescription: label }) => ({ label, value }));
});

export const selectInvestigationSourceCodes = createSelector([selectCodeTables], (codeTables) => {
  const { "investigation-source-code": items } = codeTables;
  return (items as Array<{ investigationSourceCode: string; longDescription: string }>).map(
    ({ investigationSourceCode: value, longDescription: label }) => ({ label, value }),
  );
});

export const selectLegislationTypes = createSelector([selectCodeTables], (codeTables) => {
  const { "legislation-type": items } = codeTables;
  return items;
});

export const selectLegislationTypeLabels = createSelector([selectCodeTables], (codeTables) => {
  const { "legislation-type": items } = codeTables;
  return items.reduce(
    (acc, item) => {
      acc[item.legislationTypeCode] = item.shortDescription;
      return acc;
    },
    {} as Record<string, string>,
  );
});

export const selectEnforcementActions = createSelector([selectCodeTables], (codeTables) => {
  const { "enforcement-action-type": items } = codeTables;
  return items.map(({ enforcementActionCode: value, longDescription: label }) => ({ label, value }));
});

export const selectEnforcementActionsByAgency = (agencyCode: string) =>
  createSelector([selectCodeTables], (codeTables) => {
    const { "enforcement-action-type": items } = codeTables;
    return items
      .filter((item) => item.agencyCode === agencyCode)
      .map(({ enforcementActionCode: value, longDescription: label }) => ({ label, value }));
  });

export const selectNoEnforcementActionCodes = createSelector([selectCodeTables], (codeTables) => {
  const { "enforcement-action-type": items } = codeTables;
  return new Set(items.filter((item) => item.noEnforcementActionIndicator).map((item) => item.enforcementActionCode));
});

export const selectTicketOutcomes = createSelector([selectCodeTables], (codeTables) => {
  const { "ticket-outcome-type": items } = codeTables;
  return items.map(({ ticketOutcomeCode: value, longDescription: label }) => ({ label, value }));
});

export const selectTicketTypes = createSelector([selectCodeTables], (codeTables) => {
  const { "ticket-type": items } = codeTables;
  return items.map(({ ticketTypeCode: value, longDescription: label }) => ({ label, value }));
});

export const selectSanctionTypes = createSelector([selectCodeTables], (codeTables) => {
  const { "sanction-type": items } = codeTables;
  return items.map(({ sanctionTypeCode: value, longDescription: label }) => ({ label, value }));
});

export const selectSanctionStatuses = createSelector([selectCodeTables], (codeTables) => {
  const { "sanction-status-type": items } = codeTables;
  return items.map(({ sanctionStatusCode: value, longDescription: label }) => ({ label, value }));
});

export const selectOrderTypes = createSelector([selectCodeTables], (codeTables) => {
  const { "order-type": items } = codeTables;
  return items.map(({ orderTypeCode: value, longDescription: label }) => ({ label, value }));
});

export const selectOrderStatuses = createSelector([selectCodeTables], (codeTables) => {
  const { "order-status-type": items } = codeTables;
  return items.map(({ orderStatusCode: value, longDescription: label }) => ({ label, value }));
});

export const selectCourtProsecutionStatuses = createSelector([selectCodeTables], (codeTables) => {
  const { "court-prosecution-status-type": items } = codeTables;
  return items.map(({ courtProsecutionStatusCode: value, longDescription: label }) => ({ label, value }));
});

export const selectAdministrativePenaltyStatuses = createSelector([selectCodeTables], (codeTables) => {
  const { "administrative-penalty-status-type": items } = codeTables;
  return items.map(({ administrativePenaltyStatusCode: value, longDescription: label }) => ({ label, value }));
});

export const selectCountries = createSelector([selectCodeTables], (codeTables) => {
  const { "country-type": items } = codeTables;
  return [...items]
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map(({ countryCode: value, longDescription: label }) => ({ label, value }));
});

export const selectCountrySubdivisions = createSelector([selectCodeTables], (codeTables) => {
  const { "country-subdivision-type": items } = codeTables;
  return items.map(({ countrySubdivisionCode: value, longDescription: label }) => ({ label, value }));
});

export const selectApproximateAges = createSelector([selectCodeTables], (codeTables) => {
  const { "approximate-age-type": items } = codeTables;
  return items.map(({ approximateAgeCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectGenders = createSelector([selectCodeTables], (codeTables) => {
  const { "gender-type": items } = codeTables;
  return items.map(({ genderCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectComplexions = createSelector([selectCodeTables], (codeTables) => {
  const { "complexion-type": items } = codeTables;
  return items.map(({ complexionCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectBuilds = createSelector([selectCodeTables], (codeTables) => {
  const { "build-type": items } = codeTables;
  return items.map(({ buildCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectEyeColours = createSelector([selectCodeTables], (codeTables) => {
  const { "eye-colour-type": items } = codeTables;
  return items.map(({ eyeColourCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectHairColours = createSelector([selectCodeTables], (codeTables) => {
  const { "hair-colour-type": items } = codeTables;
  return items.map(({ hairColourCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectHairLengths = createSelector([selectCodeTables], (codeTables) => {
  const { "hair-length-type": items } = codeTables;
  return items.map(({ hairLengthCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectFacialHairStyles = createSelector([selectCodeTables], (codeTables) => {
  const { "facial-hair-style-type": items } = codeTables;
  return items.map(({ facialHairStyleCode: value, shortDescription: label }) => ({ label, value }));
});

export const selectWildlifeManagementUnits = createSelector([selectCodeTables], (codeTables) => {
  const { "wildlife-management-unit-type": items } = codeTables;
  return items.map(({ wildlifeManagementUnitCode: value, shortDescription: label }) => ({ label, value }));
});
