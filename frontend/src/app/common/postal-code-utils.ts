// Canadian postal code format: A1A 1A1
const CANADIAN_POSTAL_CODE_REGEX = /^[A-Z]\d[A-Z] \d[A-Z]\d$/;

// Uppercase, drop anything that isn't a letter or digit, and insert the space after the third character (A1A 1A1)
export const formatPostalCode = (value?: string | null): string => {
  const compact = (value ?? "").replaceAll(/[^a-z0-9]/gi, "").toUpperCase();
  return compact.length > 3 ? `${compact.slice(0, 3)} ${compact.slice(3)}` : compact;
};

export const isValidPostalCode = (postalCode: string): boolean => {
  return CANADIAN_POSTAL_CODE_REGEX.test(postalCode);
};
