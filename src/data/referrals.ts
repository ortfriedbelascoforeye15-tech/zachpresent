export interface OfficialReferralCode {
  code: string;
  label: string;
}

export const OFFICIAL_REFERRAL_CODES: OfficialReferralCode[] = [
  { code: 'ZACH-XMAS01', label: 'VIP Launch Drop' },
  { code: 'ZACH-SNOW26', label: 'Winter Community' },
  { code: 'ZACH-GIFT88', label: 'Holiday Early Access' },
  { code: 'ZACH-NORTH7', label: 'North Pole Wave' },
  { code: 'ZACH-ELVES9', label: 'Helper Squad' },
  { code: 'ZACH-FROST4', label: 'Frosty Vault' },
  { code: 'ZACH-MINT25', label: 'Christmas Mint' },
  { code: 'ZACH-STAR12', label: 'Starlight Collectors' },
  { code: 'ZACH-SLED99', label: 'Sleigh Express' },
  { code: 'ZACH-BELL77', label: 'Jingle Drop' },
];

export const OFFICIAL_REFERRAL_CODE_SET = new Set(
  OFFICIAL_REFERRAL_CODES.map((entry) => entry.code)
);

const TICKET_REFERRAL_REGEX = /^ZCP-\d{4}$/;

export function normalizeReferralCode(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
}

export function isOfficialReferralCode(code: string): boolean {
  return OFFICIAL_REFERRAL_CODE_SET.has(normalizeReferralCode(code));
}

export function isValidReferralCodeFormat(code: string): boolean {
  const normalized = normalizeReferralCode(code);
  if (!normalized) return true; // Optional field
  return OFFICIAL_REFERRAL_CODE_SET.has(normalized) || TICKET_REFERRAL_REGEX.test(normalized);
}
