export const NO_ENFORCEMENT_ACTION = "NO_ENFORCEMENT_ACTION";
export const NO_ENFORCEMENT_ACTION_LABEL = "No enforcement action";

export const getDecisionLabel = (
  code: { shortDescription?: string | null; noEnforcementActionIndicator?: boolean | null } | null | undefined,
): string => {
  const label = code?.shortDescription ?? "";
  return label && code?.noEnforcementActionIndicator ? `${NO_ENFORCEMENT_ACTION_LABEL} - ${label}` : label;
};

export const CODE_WARNING = "WARN";
export const CODE_VIOLATION_TICKET = "FDVT";
export const CODE_ADMINISTRATIVE_SANCTION = "ADSN";
export const CODE_ORDER = "ORDR";
export const CODE_RESTORATIVE_JUSTICE = "RJUS";
export const CODE_COURT_PROSECUTION = "CTPR";
export const CODE_ADMINISTRATIVE_PENALTY = "ADPN";
export const NOC_ATTACHMENT_DESCRIPTION = "NOC";

export const CODE_PROVINCIAL_TICKET = "PROV";

// Decisions that record a "Comments" field
export const COMMENT_DECISION_CODES = new Set([
  CODE_ADMINISTRATIVE_SANCTION,
  CODE_RESTORATIVE_JUSTICE,
  CODE_ADMINISTRATIVE_PENALTY,
]);
