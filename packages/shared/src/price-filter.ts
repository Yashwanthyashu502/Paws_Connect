export const PRICE_BLOCK_MESSAGE =
  "PawsConnect is free — pets can't be sold here.";

/**
 * Patterns that indicate a listing is asking for money or quoting a price.
 * Covers currency symbols, INR abbreviations, words like "price"/"cost",
 * and Indian price notation like "5000/-".
 */
const PRICE_PATTERNS: RegExp[] = [
  /₹/,
  /\brs\.?\s*\d*/i,
  /\binr\b/i,
  /\brupees?\b/i,
  /\bprice\b/i,
  /\bcost\b/i,
  /\d+\s*\/-/,
  /\bfor\s+sale\b/i,
  /\bselling\b/i,
  /\bpayment\b/i,
  /\bfee\s+of\s+\d+/i,
  /\$\s*\d+/,
];

export function containsPricePattern(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return false;
  return PRICE_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function normalizeIndianPhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, '');
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return null;
}

export function formatPetAge(ageMonths: number): string {
  if (ageMonths < 1) return 'Under 1 month';
  if (ageMonths < 12) {
    return `${ageMonths} ${ageMonths === 1 ? 'month' : 'months'}`;
  }
  const years = Math.floor(ageMonths / 12);
  const remMonths = ageMonths % 12;
  const yrLabel = `${years} ${years === 1 ? 'yr' : 'yrs'}`;
  if (remMonths === 0) return yrLabel;
  return `${yrLabel} ${remMonths} ${remMonths === 1 ? 'mo' : 'mos'}`;
}
