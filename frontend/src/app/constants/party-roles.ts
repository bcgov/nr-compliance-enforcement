// The order party roles are shown in wherever parties are grouped by role
export const PARTY_ROLE_DISPLAY_ORDER = ["PTYOFINTRST", "ASSCTE", "CMPLNNT", "WITNESS", "EXTRNLOFFCR", "OTHER"];

export const comparePartyRoles = (a: string, b: string): number => {
  const orderA = PARTY_ROLE_DISPLAY_ORDER.indexOf(a);
  const orderB = PARTY_ROLE_DISPLAY_ORDER.indexOf(b);
  return (orderA === -1 ? 999 : orderA) - (orderB === -1 ? 999 : orderB);
};
