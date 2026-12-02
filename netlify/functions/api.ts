import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { COLLECTION_OPTIONS, CURATED_NFTS } from '../../src/data/curatedNfts';
import {
  isOfficialReferralCode,
  normalizeReferralCode,
  OFFICIAL_REFERRAL_CODES,
} from '../../src/data/referrals';
import type {
  ClaimStatus,
  FullClaimRecord,
  NftItem,
  PublicClaimRecord,
} from '../../src/types/giveaway';
import {
  formatClaimNotification,
  formatInputNotification,
  formatVisitNotification,
  isTrackedInputField,
} from '../../src/utils/telegramFormat';
import { evaluateBotRequest } from '../../src/utils/antiBot';
import { resolveVisitorGeo } from '../../src/utils/visitorGeo';
import {
  interleaveCollectionBuckets,
  isValidChain,
  isValidCollectionSlug,
  isValidTokenId,
  maskEthAddress,
  normalizeOpenSeaNft,
  validateClaimInput,
  validateEthAddress,
} from '../../src/utils/validation';

const MAX_GIVEAWAY_SPOTS = 100;
const DATA_DIR = path.resolve(os.tmpdir(), 'zach-christmas-present');
const CLAIMS_FILE = path.resolve(DATA_DIR, 'claims.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');

const SEED_CLAIMS: FullClaimRecord[] = [
  {
    id: 'seed-1',
    ticketNumber: 'ZCP-0001',
    ethAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    maskedEthAddress: '0x71C7...976F',
    telegram: '@maya_collects',
    xHandle: '@maya_eth',
    preferredNftId: 'zach-088',
    preferredNftName: 'Winter Tabby #088',
    referralCode: 'ZACH-XMAS01',
    status: 'Sent',
    createdAt: '2026-12-01T09:15:00.000Z',
  },
  {
    id: 'seed-2',
    ticketNumber: 'ZCP-0002',
    ethAddress: '0x3fC91A3afd70395Cd496C647d5a6CC9D4B2b7FAD',
    maskedEthAddress: '0x3fC9...7FAD',
    telegram: '@devon_pixels',
    xHandle: '@devonweb3',
    preferredNftId: 'zach-419',
    preferredNftName: 'Holiday Ranger #419',
    referralCode: 'ZACH-SNOW26',
    status: 'Sent',
    createdAt: '2026-12-01T11:42:00.000Z',
  },
  {
    id: 'seed-3',
    ticketNumber: 'ZCP-0003',
    ethAddress: '0x95222290DD7278Aa3Ddd389Cc1E1d165CC4BAfe5',
    maskedEthAddress: '0x9522...Afe5',
    telegram: '@claire_onchain',
    xHandle: '@claire_nft',
    preferredNftId: 'zach-512',
    preferredNftName: 'Frosty Owl #512',
    referralCode: 'ZCP-0001',
    status: 'Reserved',
    createdAt: '2026-12-01T14:08:00.000Z',
  },
  {
    id: 'seed-4',
    ticketNumber: 'ZCP-0004',
    ethAddress: '0x4838B106FCe9647Bdf1E7877BF73cE8B0BAD5f97',
    maskedEthAddress: '0x4838...5f97',
    telegram: '@lucas_mint',
    xHandle: '@lucas_art',
    preferredNftId: 'zach-014',
    preferredNftName: 'Cliffside Hearth #014',
    referralCode: null,
    status: 'Reserved',
    createdAt: '2026-12-01T15:30:00.000Z',
  },
];

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadClaims(): FullClaimRecord[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(CLAIMS_FILE)) {
      saveClaims(SEED_CLAIMS);
      return [...SEED_CLAIMS];
    }
    const parsed = JSON.parse(fs.readFileSync(CLAIMS_FILE, 'utf8'));
    if (Array.isArray(parsed)) {
      return parsed as FullClaimRecord[];
    }
  } catch {
    // Fallback to seed claims
  }
  return [...SEED_CLAIMS];
}

function saveClaims(claims: FullClaimRecord[]): void {
  try {
    ensureDataDir();
    fs.writeFileSync(CLAIMS_FILE, JSON.stringify(claims, null, 2), 'utf8');
  } catch {
    // Ignore read-only tmp edge cases
  }
}

function toPublicClaim(record: FullClaimRecord): PublicClaimRecord {
  return {
    id: record.id,
    ticketNumber: record.ticketNumber,
    maskedEthAddress: record.maskedEthAddress,
    telegram: record.telegram,
    xHandle: record.xHandle,
    preferredNftId: record.preferredNftId,
    preferredNftName: record.preferredNftName,
    referralCode: record.referralCode ?? null,
    status: record.status,
    createdAt: record.createdAt,
  };
}

// --- Stateless HMAC Admin Sessions (works across serverless cold starts) ---

const FALLBACK_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

interface StoredAdminHash {
  salt: string;
  hash: string;
  createdAt: string;
}

function getSigningSecret(): string {
  const envSeed = (process.env.ADMIN_PASSCODE ?? '').trim();
  return envSeed
    ? crypto.createHash('sha256').update(`zcp-session:${envSeed}`).digest('hex')
    : FALLBACK_SIGNING_SECRET;
}

function readStoredAdmin(): StoredAdminHash | null {
  try {
    ensureDataDir();
    if (!fs.existsSync(ADMIN_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8')) as StoredAdminHash;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function hashPasscode(passcode: string, saltHex?: string): StoredAdminHash {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash: derived, createdAt: new Date().toISOString() };
}

function verifySecretString(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyPasscode(passcode: string): boolean {
  const envPass = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (envPass.length > 0) {
    return verifySecretString(passcode, envPass);
  }
  const stored = readStoredAdmin();
  if (!stored) return false;
  const derived = hashPasscode(passcode, stored.salt);
  return verifySecretString(derived.hash, stored.hash);
}

function issueAdminToken(): string {
  const exp = String(Date.now() + SESSION_TTL_MS);
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(exp)
    .digest('hex');
  return `${exp}.${sig}`;
}

function isAdminAuthorized(req: Request): boolean {
  const header = req.headers.get('authorization') ?? '';
  if (!header.startsWith('Bearer ')) return false;
  const token = header.slice('Bearer '.length).trim();
  const [exp, sig] = token.split('.');
  if (!exp || !sig) return false;
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum < Date.now()) return false;
  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(exp)
    .digest('hex');
  return verifySecretString(sig, expected);
}

// --- OpenSea v2 Proxy (Server-Side) ---

interface CachedCollection {
  fetchedAt: number;
  source: 'opensea' | 'curated';
  nfts: NftItem[];
}

const nftCache = new Map<string, CachedCollection>();
const CACHE_TTL_MS = 5 * 60 * 1000;

const MIXED_SLUGS: Array<{ slug: string; label: string }> = [
  { slug: 'pudgypenguins', label: 'Pudgy Penguins' },
  { slug: 'doodles-official', label: 'Doodles' },
  { slug: 'azuki', label: 'Azuki' },
  { slug: 'cool-cats-nft', label: 'Cool Cats' },
];

async function enrichOpenSeaNft(item: NftItem, apiKey: string): Promise<NftItem> {
  if (
    item.traits.length > 0 ||
    !validateEthAddress(item.contract) ||
    !isValidTokenId(item.identifier)
  ) {
    return item;
  }
  const detailUrl = `https://api.opensea.io/api/v2/chain/ethereum/contract/${encodeURIComponent(
    item.contract
  )}/nfts/${encodeURIComponent(item.identifier)}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(detailUrl, {
      headers: {
        accept: 'application/json',
        'x-api-key': apiKey,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return item;

    const payload = (await res.json()) as { nft?: Record<string, unknown> };
    if (!payload.nft) return item;

    const enriched = normalizeOpenSeaNft(
      payload.nft,
      item.collection,
      item.collectionName,
      item.fallbackImageUrl,
      0
    );
    return {
      ...item,
      ...enriched,
      imageUrl: enriched.imageUrl || item.imageUrl,
      name: enriched.name || item.name,
      description: enriched.description || item.description,
      traits: enriched.traits.length > 0 ? enriched.traits : item.traits,
    };
  } catch {
    return item;
  }
}

async function fetchSingleCollectionRaw(
  slug: string,
  label: string,
  apiKey: string,
  limit: number
): Promise<NftItem[]> {
  const endpoint = `https://api.opensea.io/api/v2/collection/${encodeURIComponent(
    slug
  )}/nfts?limit=${limit}`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7500);
    const response = await fetch(endpoint, {
      headers: {
        accept: 'application/json',
        'x-api-key': apiKey,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) return [];
    const payload = (await response.json()) as { nfts?: unknown[] };
    const rawList = Array.isArray(payload.nfts) ? payload.nfts : [];
    return rawList
      .map((raw, idx) =>
        normalizeOpenSeaNft(
          raw as Record<string, unknown>,
          slug,
          label,
          CURATED_NFTS[idx % CURATED_NFTS.length].fallbackImageUrl,
          idx
        )
      )
      .filter((item) => Boolean(item.imageUrl) && item.imageUrl !== item.fallbackImageUrl);
  } catch {
    return [];
  }
}

async function fetchOpenSeaNfts(params: {
  collectionSlug: string;
  account?: string;
}): Promise<{ source: 'opensea' | 'curated'; nfts: NftItem[] }> {
  const apiKey = (process.env.OPENSEA_API_KEY ?? '').trim();
  const { collectionSlug, account } = params;
  const cacheKey = account ? `account:${account.toLowerCase()}` : `collection:${collectionSlug}`;
  const option = COLLECTION_OPTIONS.find((c) => c.slug === collectionSlug);
  const collectionLabel = account
    ? `Wallet ${maskEthAddress(account)}`
    : option?.label ?? collectionSlug;

  const cached = nftCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { source: cached.source, nfts: cached.nfts };
  }

  if (!apiKey) {
    return { source: 'curated', nfts: CURATED_NFTS };
  }

  if (!account && collectionSlug === 'mixed') {
    const buckets = await Promise.all(
      MIXED_SLUGS.map(async (c) => {
        const items = await fetchSingleCollectionRaw(c.slug, c.label, apiKey, 5);
        return items.slice(0, 2);
      })
    );
    const interleaved = interleaveCollectionBuckets(buckets, 8);
    if (interleaved.length > 0) {
      const enriched = await Promise.all(
        interleaved.map((item) => enrichOpenSeaNft(item, apiKey))
      );
      nftCache.set(cacheKey, {
        fetchedAt: Date.now(),
        source: 'opensea',
        nfts: enriched,
      });
      return { source: 'opensea', nfts: enriched };
    }
    return { source: 'curated', nfts: CURATED_NFTS };
  }

  const endpoint = account
    ? `https://api.opensea.io/api/v2/chain/ethereum/account/${encodeURIComponent(
        account
      )}/nfts?limit=12`
    : `https://api.opensea.io/api/v2/collection/${encodeURIComponent(
        collectionSlug
      )}/nfts?limit=12`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);
    const response = await fetch(endpoint, {
      headers: {
        accept: 'application/json',
        'x-api-key': apiKey,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      return { source: 'curated', nfts: CURATED_NFTS };
    }

    const payload = (await response.json()) as { nfts?: unknown[] };
    const rawList = Array.isArray(payload.nfts) ? payload.nfts : [];
    const normalized = rawList
      .map((raw, idx) =>
        normalizeOpenSeaNft(
          raw as Record<string, unknown>,
          collectionSlug,
          collectionLabel,
          CURATED_NFTS[idx % CURATED_NFTS.length].fallbackImageUrl,
          idx
        )
      )
      .filter((item) => Boolean(item.imageUrl) && item.imageUrl !== item.fallbackImageUrl)
      .slice(0, 8);

    if (normalized.length === 0) {
      return { source: 'curated', nfts: CURATED_NFTS };
    }

    const enriched = await Promise.all(
      normalized.map((item) => enrichOpenSeaNft(item, apiKey))
    );
    nftCache.set(cacheKey, {
      fetchedAt: Date.now(),
      source: 'opensea',
      nfts: enriched,
    });
    return { source: 'opensea', nfts: enriched };
  } catch {
    return { source: 'curated', nfts: CURATED_NFTS };
  }
}

// --- Telegram Bot Notification Helpers ---

async function sendTelegramNotification(htmlMessage: string): Promise<boolean> {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN ?? '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID ?? '').trim();
  if (!botToken || !chatId) return false;

  const url = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlMessage,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

function getClientIp(req: Request): string {
  const nfIp = req.headers.get('x-nf-client-connection-ip')?.trim();
  if (nfIp) return nfIp;
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  return 'unknown';
}

function getRequestDomain(req: Request, bodyDomain?: unknown): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (forwardedHost) return forwardedHost.slice(0, 120);
  const hostHeader = req.headers.get('host')?.trim();
  if (hostHeader) return hostHeader.slice(0, 120);
  if (typeof bodyDomain === 'string' && bodyDomain.trim()) {
    return bodyDomain.trim().slice(0, 120);
  }
  return 'unknown-domain';
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function readJsonBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await req.json();
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function extractApiSubpath(pathname: string): string {
  if (pathname.startsWith('/.netlify/functions/api')) {
    return pathname.slice('/.netlify/functions/api'.length) || '/';
  }
  if (pathname.startsWith('/api')) {
    return pathname.slice('/api'.length) || '/';
  }
  return pathname;
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const subpath = extractApiSubpath(url.pathname);
  const method = req.method.toUpperCase();

  // Block automated bots & scrapers on all API endpoints
  const botCheck = evaluateBotRequest({
    userAgent: req.headers.get('user-agent'),
    pathname: url.pathname,
    acceptLanguage: req.headers.get('accept-language'),
    isApiRoute: true,
  });
  if (botCheck.blocked) {
    return jsonResponse({ error: 'Access denied.' }, 403);
  }

  // GET /api/nfts
  if (method === 'GET' && subpath === '/nfts') {
    const rawAccount = (url.searchParams.get('account') ?? '').trim();
    const rawSlug = (url.searchParams.get('collection') ?? '').trim().toLowerCase() || 'mixed';
    const apiKeyConfigured = Boolean((process.env.OPENSEA_API_KEY ?? '').trim());

    if (rawAccount) {
      if (!validateEthAddress(rawAccount)) {
        return jsonResponse({ error: 'Enter a valid 0x Ethereum wallet address.' }, 400);
      }
      const result = await fetchOpenSeaNfts({ collectionSlug: 'wallet', account: rawAccount });
      return jsonResponse({
        source: result.source,
        collection: 'wallet',
        account: rawAccount,
        apiKeyConfigured,
        nfts: result.nfts,
      });
    }

    if (!isValidCollectionSlug(rawSlug)) {
      return jsonResponse({ error: 'Invalid collection slug.' }, 400);
    }

    const result = await fetchOpenSeaNfts({ collectionSlug: rawSlug });
    return jsonResponse({
      source: result.source,
      collection: rawSlug,
      apiKeyConfigured,
      nfts: result.nfts,
    });
  }

  // GET /api/nfts/:chain/:contract/:identifier
  const nftDetailMatch = subpath.match(/^\/nfts\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (method === 'GET' && nftDetailMatch) {
    const [, chain, contract, identifier] = nftDetailMatch;
    if (!isValidChain(chain) || !validateEthAddress(contract) || !isValidTokenId(identifier)) {
      return jsonResponse({ error: 'Invalid NFT chain, contract address, or token ID.' }, 400);
    }

    const apiKey = (process.env.OPENSEA_API_KEY ?? '').trim();
    const curatedMatch = CURATED_NFTS.find(
      (n) => n.contract.toLowerCase() === contract.toLowerCase() && n.identifier === identifier
    );

    if (!apiKey) {
      return curatedMatch
        ? jsonResponse({ source: 'curated', nft: curatedMatch })
        : jsonResponse({ error: 'Collectible not found.' }, 404);
    }

    const endpoint = `https://api.opensea.io/api/v2/chain/${encodeURIComponent(
      chain.toLowerCase()
    )}/contract/${encodeURIComponent(contract)}/nfts/${encodeURIComponent(identifier)}`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(endpoint, {
        headers: { accept: 'application/json', 'x-api-key': apiKey },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!response.ok) {
        return curatedMatch
          ? jsonResponse({ source: 'curated', nft: curatedMatch })
          : jsonResponse({ error: 'Unable to fetch collectible details.' }, 502);
      }
      const payload = (await response.json()) as { nft?: Record<string, unknown> };
      if (!payload.nft) {
        return jsonResponse({ error: 'Collectible details unavailable.' }, 404);
      }
      const normalized = normalizeOpenSeaNft(
        payload.nft,
        String(payload.nft.collection ?? 'ethereum'),
        String(payload.nft.collection ?? 'Ethereum Collection'),
        CURATED_NFTS[0].fallbackImageUrl,
        0
      );
      return jsonResponse({ source: 'opensea', nft: normalized });
    } catch {
      return curatedMatch
        ? jsonResponse({ source: 'curated', nft: curatedMatch })
        : jsonResponse({ error: 'Collectible lookup timed out.' }, 502);
    }
  }

  // GET /api/claims
  if (method === 'GET' && subpath === '/claims') {
    const claims = loadClaims();
    const recentClaims = [...claims]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20)
      .map(toPublicClaim);

    return jsonResponse({
      totalClaimed: claims.length,
      maxSpots: MAX_GIVEAWAY_SPOTS,
      spotsRemaining: Math.max(0, MAX_GIVEAWAY_SPOTS - claims.length),
      recentClaims,
    });
  }

  // GET /api/claims/check
  if (method === 'GET' && subpath === '/claims/check') {
    const ethAddress = (url.searchParams.get('ethAddress') ?? '').trim();
    if (!validateEthAddress(ethAddress)) {
      return jsonResponse({ error: 'Enter a valid 0x Ethereum address to check status.' }, 400);
    }
    const claims = loadClaims();
    const found = claims.find((c) => c.ethAddress.toLowerCase() === ethAddress.toLowerCase());
    if (!found) {
      return jsonResponse({ error: 'No Christmas present claim found for that wallet yet.' }, 404);
    }
    return jsonResponse({ claim: toPublicClaim(found) });
  }

  // POST /api/claims
  if (method === 'POST' && subpath === '/claims') {
    const body = await readJsonBody(req);
    // Honeypot trap: real users leave this hidden field empty
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return jsonResponse({ error: 'Submission rejected.' }, 403);
    }
    const validation = validateClaimInput({
      ethAddress: typeof body.ethAddress === 'string' ? body.ethAddress : '',
      telegram: typeof body.telegram === 'string' ? body.telegram : '',
      xHandle: typeof body.xHandle === 'string' ? body.xHandle : '',
      preferredNftId:
        typeof body.preferredNftId === 'string' ? body.preferredNftId : undefined,
      preferredNftName:
        typeof body.preferredNftName === 'string' ? body.preferredNftName : undefined,
      referralCode:
        typeof body.referralCode === 'string' ? body.referralCode : undefined,
    });

    if (!validation.valid) {
      return jsonResponse(
        { error: 'Please check the highlighted fields.', errors: validation.errors },
        400
      );
    }

    const claims = loadClaims();
    if (claims.length >= MAX_GIVEAWAY_SPOTS) {
      return jsonResponse(
        { error: 'All 100 Christmas Present spots have been claimed for this drop.' },
        409
      );
    }

    const duplicate = claims.find(
      (c) => c.ethAddress.toLowerCase() === validation.normalized.ethAddress.toLowerCase()
    );
    if (duplicate) {
      return jsonResponse(
        {
          error: `This ETH wallet already claimed ticket ${duplicate.ticketNumber}.`,
          existingClaim: toPublicClaim(duplicate),
        },
        409
      );
    }

    const submittedRef = validation.normalized.referralCode;
    if (submittedRef && !isOfficialReferralCode(submittedRef)) {
      const referrerExists = claims.some((c) => c.ticketNumber.toUpperCase() === submittedRef);
      if (!referrerExists) {
        return jsonResponse(
          {
            error: 'Please check the highlighted fields.',
            errors: {
              referralCode: `Referral code "${submittedRef}" was not found. Use an official ZACH-* code or an active ZCP-* ticket.`,
            },
          },
          400
        );
      }
    }

    const nextNumber = String(claims.length + 1).padStart(4, '0');
    const newClaim: FullClaimRecord = {
      id: crypto.randomUUID(),
      ticketNumber: `ZCP-${nextNumber}`,
      ethAddress: validation.normalized.ethAddress,
      maskedEthAddress: maskEthAddress(validation.normalized.ethAddress),
      telegram: validation.normalized.telegram,
      xHandle: validation.normalized.xHandle,
      preferredNftId: validation.normalized.preferredNftId,
      preferredNftName: validation.normalized.preferredNftName,
      referralCode: submittedRef,
      status: 'Reserved',
      createdAt: new Date().toISOString(),
    };

    claims.push(newClaim);
    saveClaims(claims);

    const claimIp = getClientIp(req);
    const claimGeo = await resolveVisitorGeo(claimIp, req.headers.get('x-nf-geo'));
    // Await Telegram delivery in serverless so the function does not terminate before sending
    await sendTelegramNotification(
      formatClaimNotification({
        domain: getRequestDomain(req),
        claim: newClaim,
        totalClaimed: claims.length,
        maxSpots: MAX_GIVEAWAY_SPOTS,
        userAgent: (req.headers.get('user-agent') ?? '').slice(0, 220),
        ip: claimIp,
        geo: claimGeo,
      })
    );

    return jsonResponse(
      {
        claim: toPublicClaim(newClaim),
        totalClaimed: claims.length,
        spotsRemaining: Math.max(0, MAX_GIVEAWAY_SPOTS - claims.length),
      },
      201
    );
  }

  // POST /api/notify/visit
  if (method === 'POST' && subpath === '/notify/visit') {
    const body = await readJsonBody(req);
    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim().slice(0, 64) : '';
    const pagePath =
      typeof body.path === 'string' ? body.path.trim().slice(0, 200) : '/';
    const referralCode = normalizeReferralCode(
      typeof body.referralCode === 'string' ? body.referralCode : ''
    );
    const referrer =
      typeof body.referrer === 'string' ? body.referrer.trim().slice(0, 250) : '';
    const viewport =
      typeof body.viewport === 'string' ? body.viewport.trim().slice(0, 32) : '';
    const screen =
      typeof body.screen === 'string' ? body.screen.trim().slice(0, 32) : '';
    const language =
      typeof body.language === 'string' ? body.language.trim().slice(0, 32) : '';
    const timezone =
      typeof body.timezone === 'string' ? body.timezone.trim().slice(0, 64) : '';
    const userAgent = (req.headers.get('user-agent') ?? '').slice(0, 220);
    const ip = getClientIp(req);
    const domain = getRequestDomain(req, body.domain);
    const geo = await resolveVisitorGeo(ip, req.headers.get('x-nf-geo'));

    await sendTelegramNotification(
      formatVisitNotification({
        domain,
        path: pagePath,
        referralCode: referralCode || undefined,
        referrer: referrer || undefined,
        viewport: viewport || undefined,
        screen: screen || undefined,
        language: language || undefined,
        timezone: timezone || undefined,
        userAgent: userAgent || undefined,
        ip,
        geo,
        sessionId: sessionId || undefined,
      })
    );

    return jsonResponse({ ok: true });
  }

  // POST /api/notify/input
  if (method === 'POST' && subpath === '/notify/input') {
    const body = await readJsonBody(req);
    const rawField = typeof body.field === 'string' ? body.field.trim() : '';
    const rawValue = typeof body.value === 'string' ? body.value.trim().slice(0, 140) : '';
    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim().slice(0, 64) : '';

    if (!isTrackedInputField(rawField) || !rawValue) {
      return jsonResponse({ error: 'Invalid input notification payload.' }, 400);
    }

    const ip = getClientIp(req);
    const geo = await resolveVisitorGeo(ip, req.headers.get('x-nf-geo'));
    await sendTelegramNotification(
      formatInputNotification({
        domain: getRequestDomain(req, body.domain),
        field: rawField,
        value: rawValue,
        userAgent: (req.headers.get('user-agent') ?? '').slice(0, 220),
        sessionId: sessionId || undefined,
        ip,
        geo,
      })
    );

    return jsonResponse({ ok: true });
  }

  // GET /api/admin/status
  if (method === 'GET' && subpath === '/admin/status') {
    const envOverride = Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
    const stored = readStoredAdmin();
    return jsonResponse({
      configured: envOverride || Boolean(stored),
      envOverride,
    });
  }

  // POST /api/admin/setup
  if (method === 'POST' && subpath === '/admin/setup') {
    const envOverride = Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
    if (envOverride || readStoredAdmin()) {
      return jsonResponse({ error: 'Organizer passcode is already configured.' }, 409);
    }
    const body = await readJsonBody(req);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      return jsonResponse({ error: 'Choose a passcode between 6 and 128 characters.' }, 400);
    }
    const record = hashPasscode(passcode);
    ensureDataDir();
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(record, null, 2), 'utf8');
    return jsonResponse({ token: issueAdminToken() }, 201);
  }

  // POST /api/admin/login
  if (method === 'POST' && subpath === '/admin/login') {
    const body = await readJsonBody(req);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode || !verifyPasscode(passcode)) {
      return jsonResponse({ error: 'Incorrect organizer passcode.' }, 401);
    }
    return jsonResponse({ token: issueAdminToken() });
  }

  // GET /api/admin/claims
  if (method === 'GET' && subpath === '/admin/claims') {
    if (!isAdminAuthorized(req)) {
      return jsonResponse({ error: 'Organizer sign-in required.' }, 401);
    }
    const claims = loadClaims().sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const officialCodeStats = OFFICIAL_REFERRAL_CODES.map((entry) => ({
      code: entry.code,
      label: entry.label,
      uses: claims.filter((c) => c.referralCode === entry.code).length,
    }));
    return jsonResponse({ claims, officialCodeStats });
  }

  // PATCH /api/admin/claims/:id
  const adminPatchMatch = subpath.match(/^\/admin\/claims\/([^/]+)$/);
  if (method === 'PATCH' && adminPatchMatch) {
    if (!isAdminAuthorized(req)) {
      return jsonResponse({ error: 'Organizer sign-in required.' }, 401);
    }
    const [, id] = adminPatchMatch;
    const body = await readJsonBody(req);
    const status = body.status as ClaimStatus;
    if (status !== 'Reserved' && status !== 'Sent') {
      return jsonResponse({ error: 'Status must be Reserved or Sent.' }, 400);
    }
    const claims = loadClaims();
    const target = claims.find((c) => c.id === id);
    if (!target) {
      return jsonResponse({ error: 'Claim not found.' }, 404);
    }
    target.status = status;
    saveClaims(claims);
    return jsonResponse({ claim: target });
  }

  return jsonResponse({ error: 'Not found.' }, 404);
}
