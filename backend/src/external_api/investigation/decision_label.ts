const NO_ENFORCEMENT_ACTION_LABEL = "No enforcement action";

// Decision label for an enforcement action code table entry. Codes flagged noEnforcementActionIndicator are a
// reason for taking no enforcement action, shown as e.g. "No enforcement action - Unsolved"
export const toDecisionLabel = (code: Record<string, unknown>): string => {
  const description = typeof code.shortDescription === "string" ? code.shortDescription : "";
  return description && code.noEnforcementActionIndicator === true
    ? `${NO_ENFORCEMENT_ACTION_LABEL} - ${description}`
    : description;
};
