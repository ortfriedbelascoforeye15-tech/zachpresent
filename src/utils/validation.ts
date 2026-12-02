import {
  isValidReferralCodeFormat,
  normalizeReferralCode,
} from '../data/referrals';
import type { ClaimSubmission, FullClaimRecord, NftItem, NftTrait } from '../types/giveaway';

const ETH_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
const TELEGRAM_REGEX = /^[a-zA-Z][a-zA-Z0-9_]{3,31}$/;
const X_HANDLE_REGEX = /^[a-zA-Z0-9_]{1,15}$/;
const COLLECTION_SLUG_REGEX = /^[a-z0-9-]{2,64}$/;
const TOKEN_ID_REGEX = /^\d{1,78}$/;
const ALLOWED_CHAINS = new Set(['ethereum', 'polygon', 'base', 'arbitrum', 'optimism']);

export interface ClaimValidationResult {
  valid: boolean;
  errors: {
    ethAddress?: string;
    telegram?: string;
    xHandle?: string;
    referralCode?: string;
  };
  normalized: {
    ethAddress: string;
    telegram: string;
    xHandle: string;
    preferredNftId: string | null;
    preferredNftName: string;
    referralCode: string | null;
  };
}

export function validateEthAddress(raw: string): boolean {
  return ETH_ADDRESS_REGEX.test(raw.trim());
}

export function normalizeSocialHandle(raw: string): string {
  const trimmed = raw.trim();
  const stripped = trimmed
    .replace(/^https?:\/\/(www\.)?(t\.me|telegram\.me|x\.com|twitter\.com)\//i, '')
    .replace(/^@+/, '')
    .split(/[/?#]/)[0]
    .trim();
  return stripped;
}

export function validateTelegramUsername(raw: string): boolean {
  const clean = normalizeSocialHandle(raw);
  return TELEGRAM_REGEX.test(clean);
}

export function validateXHandle(raw: string): boolean {
  const clean = normalizeSocialHandle(raw);
  return X_HANDLE_REGEX.test(clean);
}

export function validateClaimInput(input: ClaimSubmission): ClaimValidationResult {
  const errors: ClaimValidationResult['errors'] = {};
  const ethTrimmed = (input.ethAddress ?? '').trim();
  const tgClean = normalizeSocialHandle(input.telegram ?? '');
  const xClean = normalizeSocialHandle(input.xHandle ?? '');

  if (!ethTrimmed) {
    errors.ethAddress = 'Enter your Ethereum wallet address (starts with 0x).';
  } else if (!validateEthAddress(ethTrimmed)) {
    errors.ethAddress = 'Must be a valid 42-character ETH address (0x followed by 40 hex characters).';
  }

  if (!tgClean) {
    errors.telegram = 'Enter your Telegram username so Zach can confirm your gift.';
  } else if (!TELEGRAM_REGEX.test(tgClean)) {
    errors.telegram = 'Telegram usernames must start with a letter and be 4–32 letters, numbers, or underscores.';
  }

  if (!xClean) {
    errors.xHandle = 'Enter your X (Twitter) handle.';
  } else if (!X_HANDLE_REGEX.test(xClean)) {
    errors.xHandle = 'X handles must be 1–15 letters, numbers, or underscores.';
  }

  const preferredNftId =
    typeof input.preferredNftId === 'string' && input.preferredNftId.trim().length > 0
      ? input.preferredNftId.trim().slice(0, 120)
      : null;

  const preferredNftName =
    typeof input.preferredNftName === 'string' && input.preferredNftName.trim().length > 0
      ? input.preferredNftName.trim().slice(0, 120)
      : "Zach's Mystery Present";

  const referralNormalized = normalizeReferralCode(input.referralCode);
  if (referralNormalized && !isValidReferralCodeFormat(referralNormalized)) {
    errors.referralCode =
      'Enter one of Zach’s official codes (e.g. ZACH-XMAS01) or a friend’s ticket code (e.g. ZCP-0001).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      ethAddress: ethTrimmed,
      telegram: tgClean ? `@${tgClean}` : '',
      xHandle: xClean ? `@${xClean}` : '',
      preferredNftId,
      preferredNftName,
      referralCode: referralNormalized || null,
    },
  };
}

export function maskEthAddress(address: string): string {
  const trimmed = address.trim();
  if (trimmed.length < 12) return trimmed;
  return `${trimmed.slice(0, 6)}...${trimmed.slice(-4)}`;
}

export function isValidCollectionSlug(slug: string): boolean {
  return COLLECTION_SLUG_REGEX.test(slug);
}

export function isValidChain(chain: string): boolean {
  return ALLOWED_CHAINS.has(chain.toLowerCase());
}

export function isValidTokenId(identifier: string): boolean {
  return TOKEN_ID_REGEX.test(identifier);
}

export function sanitizeExternalUrl(raw?: string | null, fallback = ''): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/src/assets/images/')) {
    return trimmed;
  }
  if (trimmed.startsWith('ipfs://')) {
    const cidPath = trimmed.slice('ipfs://'.length).replace(/^ipfs\//, '');
    return `https://ipfs.io/ipfs/${cidPath}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

interface RawOpenSeaTrait {
  trait_type?: unknown;
  value?: unknown;
  max_value?: unknown;
}

interface RawOpenSeaNft {
  identifier?: unknown;
  collection?: unknown;
  contract?: unknown;
  token_standard?: unknown;
  name?: unknown;
  description?: unknown;
  image_url?: unknown;
  display_image_url?: unknown;
  opensea_url?: unknown;
  creator?: unknown;
  traits?: unknown;
  rarity?: {
    rank?: unknown;
  } | null;
}

export function normalizeOpenSeaNft(
  raw: RawOpenSeaNft,
  collectionSlug: string,
  collectionLabel: string,
  fallbackImageUrl: string,
  index: number
): NftItem {
  const identifier =
    typeof raw.identifier === 'string' && raw.identifier.trim().length > 0
      ? raw.identifier.trim()
      : String(index + 1);
  const contract =
    typeof raw.contract === 'string' && ETH_ADDRESS_REGEX.test(raw.contract)
      ? raw.contract
      : '0x0000000000000000000000000000000000000000';
  const rawImg =
    typeof raw.display_image_url === 'string' && raw.display_image_url
      ? raw.display_image_url
      : typeof raw.image_url === 'string'
        ? raw.image_url
        : '';
  const imageUrl = sanitizeExternalUrl(rawImg, fallbackImageUrl);
  const openseaUrl = sanitizeExternalUrl(
    typeof raw.opensea_url === 'string' ? raw.opensea_url : '',
    `https://opensea.io/assets/ethereum/${contract}/${identifier}`
  );
  const rawTraits = Array.isArray(raw.traits) ? (raw.traits as RawOpenSeaTrait[]) : [];
  const traits: NftTrait[] = rawTraits
    .filter((t) => t && t.trait_type != null && t.value != null)
    .slice(0, 12)
    .map((t) => ({
      traitType: String(t.trait_type),
      value: String(t.value),
    }));

  const resolvedCollection =
    typeof raw.collection === 'string' && raw.collection.trim().length > 0
      ? raw.collection.trim()
      : collectionSlug;

  const rarityRank =
    raw.rarity && typeof raw.rarity.rank === 'number' && Number.isFinite(raw.rarity.rank)
      ? raw.rarity.rank
      : undefined;

  return {
    id: `${resolvedCollection}-${contract.slice(-6)}-${identifier}`,
    identifier,
    collection: resolvedCollection,
    collectionName: collectionLabel,
    name:
      typeof raw.name === 'string' && raw.name.trim().length > 0
        ? raw.name.trim()
        : `${collectionLabel} #${identifier}`,
    description:
      typeof raw.description === 'string' && raw.description.trim().length > 0
        ? raw.description.trim()
        : `Verified Ethereum collectible from ${collectionLabel}, showcased via OpenSea for Zach's Christmas Present giveaway.`,
    imageUrl,
    fallbackImageUrl,
    contract,
    chain: 'ethereum',
    tokenStandard:
      typeof raw.token_standard === 'string' && raw.token_standard.trim().length > 0
        ? raw.token_standard.toUpperCase()
        : 'ERC721',
    openseaUrl,
    creator:
      typeof raw.creator === 'string' && raw.creator.trim().length > 0
        ? maskEthAddress(raw.creator)
        : collectionLabel,
    rarityRank,
    traits,
  };
}

export function sanitizeCsvCell(value: string): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildClaimsCsv(claims: FullClaimRecord[]): string {
  const headers = [
    'Ticket',
    'ETH Address',
    'Telegram',
    'X Handle',
    'Selected Present',
    'Referral Code',
    'Status',
    'Submitted At',
  ];
  const rows = claims.map((c) =>
    [
      c.ticketNumber,
      c.ethAddress,
      c.telegram,
      c.xHandle,
      c.preferredNftName,
      c.referralCode ?? '',
      c.status,
      c.createdAt,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
}

export function interleaveCollectionBuckets<T>(buckets: T[][], limit: number): T[] {
  const result: T[] = [];
  const maxLen = buckets.reduce((acc, b) => Math.max(acc, b.length), 0);
  for (let round = 0; round < maxLen && result.length < limit; round++) {
    for (const bucket of buckets) {
      if (round < bucket.length && result.length < limit) {
        result.push(bucket[round]);
      }
    }
  }
  return result;
}
