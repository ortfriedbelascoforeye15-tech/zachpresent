import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { COLLECTION_OPTIONS, CURATED_NFTS } from './src/data/curatedNfts';
import {
  isOfficialReferralCode,
  normalizeReferralCode,
  OFFICIAL_REFERRAL_CODES,
} from './src/data/referrals';
import type {
  ClaimStatus,
  FullClaimRecord,
  NftItem,
  PublicClaimRecord,
} from './src/types/giveaway';
import {
  interleaveCollectionBuckets,
  isValidChain,
  isValidCollectionSlug,
  isValidTokenId,
  maskEthAddress,
  normalizeOpenSeaNft,
  validateClaimInput,
  validateEthAddress,
} from './src/utils/validation';
import {
  formatClaimNotification,
  formatInputNotification,
  formatVisitNotification,
  isTrackedInputField,
} from './src/utils/telegramFormat';
import { evaluateBotRequest } from './src/utils/antiBot';
import { resolveVisitorGeo } from './src/utils/visitorGeo';

const PORT = Number(process.env.PORT) || 3000;
const MAX_GIVEAWAY_SPOTS = 100;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CLAIMS_FILE = resolveConfinedPath('claims.json');
const ADMIN_FILE = resolveConfinedPath('admin.json');

function resolveConfinedPath(filename: string): string {
  const resolved = path.resolve(DATA_DIR, filename);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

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

function loadClaims(): FullClaimRecord[] {
  ensureDataDir();
  if (!fs.existsSync(CLAIMS_FILE)) {
    saveClaims(SEED_CLAIMS);
    return [...SEED_CLAIMS];
  }
  try {
    const raw = fs.readFileSync(CLAIMS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as FullClaimRecord[];
    }
  } catch {
    // Fall back to seed data if storage file was corrupted
  }
  return [...SEED_CLAIMS];
}

function saveClaims(claims: FullClaimRecord[]): void {
  ensureDataDir();
  const tempPath = resolveConfinedPath(`claims.${process.pid}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(claims, null, 2), 'utf8');
  fs.renameSync(tempPath, CLAIMS_FILE);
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

// --- Organizer passcode & bearer session handling (server-side only) ---

interface StoredAdminHash {
  salt: string;
  hash: string;
  createdAt: string;
}

const activeAdminSessions = new Map<string, number>();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function readStoredAdmin(): StoredAdminHash | null {
  ensureDataDir();
  if (!fs.existsSync(ADMIN_FILE)) return null;
  try {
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
  const token = crypto.randomBytes(32).toString('hex');
  activeAdminSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function requireAdminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const header = req.header('authorization') ?? '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Organizer sign-in required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const expiresAt = activeAdminSessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    activeAdminSessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  next();
}

// --- OpenSea API v2 server-side proxy with 5-minute cache ---

interface CachedCollection {
  fetchedAt: number;
  source: 'opensea' | 'curated';
  nfts: NftItem[];
  notice?: string;
}

const nftCache = new Map<string, CachedCollection>();
const CACHE_TTL_MS = 5 * 60 * 1000;

async function enrichOpenSeaNft(
  item: NftItem,
  apiKey: string
): Promise<NftItem> {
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

const MIXED_SLUGS: Array<{ slug: string; label: string }> = [
  { slug: 'pudgypenguins', label: 'Pudgy Penguins' },
  { slug: 'doodles-official', label: 'Doodles' },
  { slug: 'azuki', label: 'Azuki' },
  { slug: 'cool-cats-nft', label: 'Cool Cats' },
];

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
    const timeout = setTimeout(() => controller.abort(), 8000);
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
}): Promise<{ source: 'opensea' | 'curated'; nfts: NftItem[]; notice?: string }> {
  const apiKey = (process.env.OPENSEA_API_KEY ?? '').trim();
  const { collectionSlug, account } = params;
  const cacheKey = account ? `account:${account.toLowerCase()}` : `collection:${collectionSlug}`;
  const option = COLLECTION_OPTIONS.find((c) => c.slug === collectionSlug);
  const collectionLabel = account
    ? `Wallet ${maskEthAddress(account)}`
    : option?.label ?? collectionSlug;

  const cached = nftCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { source: cached.source, nfts: cached.nfts, notice: cached.notice };
  }

  if (!apiKey) {
    const fallbackSubset = CURATED_NFTS.map((item, idx) => ({
      ...item,
      id: `${collectionSlug}-preview-${idx + 1}`,
      collection: collectionSlug,
      collectionName: `${collectionLabel} (Preview)`,
    }));
    return {
      source: 'curated',
      nfts: fallbackSubset,
      notice:
        'Add OPENSEA_API_KEY in Settings -> Secrets to replace preview cards with live OpenSea NFTs & metadata.',
    };
  }

  // Mixed Drop: fetch from 4 distinct OpenSea collections in parallel and interleave evenly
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
      const entry: CachedCollection = {
        fetchedAt: Date.now(),
        source: 'opensea',
        nfts: enriched,
      };
      nftCache.set(cacheKey, entry);
      return { source: 'opensea', nfts: enriched };
    }
    return {
      source: 'curated',
      nfts: CURATED_NFTS,
      notice: 'Live OpenSea mixed fetch unavailable. Showing fallback preview.',
    };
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
    const timeout = setTimeout(() => controller.abort(), 9000);
    const response = await fetch(endpoint, {
      headers: {
        accept: 'application/json',
        'x-api-key': apiKey,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`OpenSea returned ${response.status}`);
    }

    const payload = (await response.json()) as { nfts?: unknown[] };
    const rawList = Array.isArray(payload.nfts) ? payload.nfts : [];
    const normalizedBase = rawList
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

    const candidates =
      normalizedBase.length > 0
        ? normalizedBase
        : rawList
            .map((raw, idx) =>
              normalizeOpenSeaNft(
                raw as Record<string, unknown>,
                collectionSlug,
                collectionLabel,
                CURATED_NFTS[idx % CURATED_NFTS.length].fallbackImageUrl,
                idx
              )
            )
            .slice(0, 8);

    if (candidates.length === 0) {
      throw new Error('No NFTs found for this OpenSea query');
    }

    // Enrich all 8 NFTs in parallel with full OpenSea traits & rarity metadata
    const enriched = await Promise.all(
      candidates.map((item) => enrichOpenSeaNft(item, apiKey))
    );

    const entry: CachedCollection = {
      fetchedAt: Date.now(),
      source: 'opensea',
      nfts: enriched,
    };
    nftCache.set(cacheKey, entry);
    return { source: 'opensea', nfts: enriched };
  } catch (err) {
    const fallbackSubset = CURATED_NFTS.map((item, idx) => ({
      ...item,
      id: `${collectionSlug}-fallback-${idx + 1}`,
      collection: collectionSlug,
      collectionName: `${collectionLabel} (Preview)`,
    }));
    const reason = err instanceof Error ? err.message : 'OpenSea request failed';
    return {
      source: 'curated',
      nfts: fallbackSubset,
      notice: `Live OpenSea fetch unavailable (${reason}). Showing fallback preview.`,
    };
  }
}

// --- Telegram Bot Notification Helpers (server-side only) ---

const notifyRateMap = new Map<string, number>();

function isRateLimited(key: string, windowMs: number): boolean {
  const now = Date.now();
  const prev = notifyRateMap.get(key);
  if (prev && now - prev < windowMs) {
    return true;
  }
  notifyRateMap.set(key, now);
  if (notifyRateMap.size > 5000) {
    for (const [k, ts] of notifyRateMap.entries()) {
      if (now - ts > 120_000) notifyRateMap.delete(k);
    }
  }
  return false;
}

function getClientIp(req: express.Request): string {
  const forwarded = req.header('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function getRequestDomain(req: express.Request, bodyDomain?: unknown): string {
  const forwardedHost = req.header('x-forwarded-host')?.split(',')[0]?.trim();
  if (forwardedHost) return forwardedHost.slice(0, 120);
  const hostHeader = req.header('host')?.trim();
  if (hostHeader) return hostHeader.slice(0, 120);
  if (typeof bodyDomain === 'string' && bodyDomain.trim()) {
    return bodyDomain.trim().slice(0, 120);
  }
  return 'unknown-domain';
}

async function sendTelegramNotification(htmlMessage: string): Promise<boolean> {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN ?? '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID ?? '').trim();
  if (!botToken || !chatId) {
    return false;
  }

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

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  // Anti-bot & anti-scraper middleware (allows social link-preview bots on non-API routes)
  app.use((req, res, next) => {
    const botCheck = evaluateBotRequest({
      userAgent: req.header('user-agent'),
      pathname: req.path,
      acceptLanguage: req.header('accept-language'),
      isApiRoute: req.path.startsWith('/api'),
    });
    if (botCheck.blocked) {
      res.status(403).send('Access denied.');
      return;
    }
    next();
  });

  // --- API Routes ---

  app.get('/api/nfts', async (req, res) => {
    const rawAccount =
      typeof req.query.account === 'string' ? req.query.account.trim() : '';
    const rawSlug =
      typeof req.query.collection === 'string' && req.query.collection.trim().length > 0
        ? req.query.collection.trim().toLowerCase()
        : 'mixed';

    if (rawAccount) {
      if (!validateEthAddress(rawAccount)) {
        res.status(400).json({ error: 'Enter a valid 0x Ethereum wallet address.' });
        return;
      }
      const apiKeyConfigured = Boolean((process.env.OPENSEA_API_KEY ?? '').trim());
      const result = await fetchOpenSeaNfts({
        collectionSlug: 'wallet',
        account: rawAccount,
      });
      res.json({
        source: result.source,
        collection: 'wallet',
        account: rawAccount,
        apiKeyConfigured,
        notice: result.notice,
        nfts: result.nfts,
      });
      return;
    }

    if (!isValidCollectionSlug(rawSlug)) {
      res.status(400).json({ error: 'Invalid OpenSea collection slug.' });
      return;
    }

    const apiKeyConfigured = Boolean((process.env.OPENSEA_API_KEY ?? '').trim());
    const result = await fetchOpenSeaNfts({ collectionSlug: rawSlug });
    res.json({
      source: result.source,
      collection: rawSlug,
      apiKeyConfigured,
      notice: result.notice,
      nfts: result.nfts,
    });
  });

  app.get('/api/nfts/:chain/:contract/:identifier', async (req, res) => {
    const { chain, contract, identifier } = req.params;
    if (!isValidChain(chain) || !validateEthAddress(contract) || !isValidTokenId(identifier)) {
      res.status(400).json({ error: 'Invalid NFT chain, contract address, or token ID.' });
      return;
    }

    const apiKey = (process.env.OPENSEA_API_KEY ?? '').trim();
    const curatedMatch = CURATED_NFTS.find(
      (n) =>
        n.contract.toLowerCase() === contract.toLowerCase() && n.identifier === identifier
    );

    if (!apiKey) {
      if (curatedMatch) {
        res.json({ source: 'curated', nft: curatedMatch });
        return;
      }
      res.status(404).json({ error: 'NFT metadata not found in curated preview.' });
      return;
    }

    const endpoint = `https://api.opensea.io/api/v2/chain/${encodeURIComponent(
      chain.toLowerCase()
    )}/contract/${encodeURIComponent(contract)}/nfts/${encodeURIComponent(identifier)}`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(endpoint, {
        headers: {
          accept: 'application/json',
          'x-api-key': apiKey,
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        if (curatedMatch) {
          res.json({ source: 'curated', nft: curatedMatch });
          return;
        }
        res.status(502).json({ error: 'Unable to fetch OpenSea NFT metadata.' });
        return;
      }

      const payload = (await response.json()) as { nft?: Record<string, unknown> };
      if (!payload.nft) {
        res.status(404).json({ error: 'NFT metadata unavailable.' });
        return;
      }

      const normalized = normalizeOpenSeaNft(
        payload.nft,
        String(payload.nft.collection ?? 'opensea'),
        String(payload.nft.collection ?? 'OpenSea Collection'),
        CURATED_NFTS[0].fallbackImageUrl,
        0
      );
      res.json({ source: 'opensea', nft: normalized });
    } catch {
      if (curatedMatch) {
        res.json({ source: 'curated', nft: curatedMatch });
        return;
      }
      res.status(502).json({ error: 'OpenSea request timed out.' });
    }
  });

  app.get('/api/claims', (_req, res) => {
    const claims = loadClaims();
    const recentClaims = [...claims]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20)
      .map(toPublicClaim);

    res.json({
      totalClaimed: claims.length,
      maxSpots: MAX_GIVEAWAY_SPOTS,
      spotsRemaining: Math.max(0, MAX_GIVEAWAY_SPOTS - claims.length),
      recentClaims,
    });
  });

  app.get('/api/claims/check', (req, res) => {
    const ethAddress = typeof req.query.ethAddress === 'string' ? req.query.ethAddress.trim() : '';
    if (!validateEthAddress(ethAddress)) {
      res.status(400).json({ error: 'Enter a valid 0x Ethereum address to check status.' });
      return;
    }

    const claims = loadClaims();
    const found = claims.find(
      (c) => c.ethAddress.toLowerCase() === ethAddress.toLowerCase()
    );
    if (!found) {
      res.status(404).json({ error: 'No Christmas present claim found for that wallet yet.' });
      return;
    }
    res.json({ claim: toPublicClaim(found) });
  });

  app.post('/api/claims', (req, res) => {
    const body = req.body as Record<string, unknown>;
    if (typeof body?.website === 'string' && body.website.trim().length > 0) {
      res.status(403).json({ error: 'Submission rejected.' });
      return;
    }
    const validation = validateClaimInput({
      ethAddress: typeof body?.ethAddress === 'string' ? body.ethAddress : '',
      telegram: typeof body?.telegram === 'string' ? body.telegram : '',
      xHandle: typeof body?.xHandle === 'string' ? body.xHandle : '',
      preferredNftId:
        typeof body?.preferredNftId === 'string' ? body.preferredNftId : undefined,
      preferredNftName:
        typeof body?.preferredNftName === 'string' ? body.preferredNftName : undefined,
      referralCode:
        typeof body?.referralCode === 'string' ? body.referralCode : undefined,
    });

    if (!validation.valid) {
      res.status(400).json({
        error: 'Please check the highlighted fields.',
        errors: validation.errors,
      });
      return;
    }

    const claims = loadClaims();
    if (claims.length >= MAX_GIVEAWAY_SPOTS) {
      res.status(409).json({
        error: 'All 100 Christmas Present spots have been claimed for this drop.',
      });
      return;
    }

    const duplicate = claims.find(
      (c) => c.ethAddress.toLowerCase() === validation.normalized.ethAddress.toLowerCase()
    );
    if (duplicate) {
      res.status(409).json({
        error: `This ETH wallet already claimed ticket ${duplicate.ticketNumber}.`,
        existingClaim: toPublicClaim(duplicate),
      });
      return;
    }

    const submittedRef = validation.normalized.referralCode;
    if (submittedRef && !isOfficialReferralCode(submittedRef)) {
      const referrerExists = claims.some(
        (c) => c.ticketNumber.toUpperCase() === submittedRef
      );
      if (!referrerExists) {
        res.status(400).json({
          error: 'Please check the highlighted fields.',
          errors: {
            referralCode: `Referral code "${submittedRef}" was not found. Use an official ZACH-* code or an active ZCP-* ticket.`,
          },
        });
        return;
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

    const ip = getClientIp(req);
    const domain = getRequestDomain(req);
    const userAgent = (req.header('user-agent') ?? '').slice(0, 220);
    const nfGeo = req.header('x-nf-geo');

    void resolveVisitorGeo(ip, nfGeo).then((geo) =>
      sendTelegramNotification(
        formatClaimNotification({
          domain,
          claim: newClaim,
          totalClaimed: claims.length,
          maxSpots: MAX_GIVEAWAY_SPOTS,
          userAgent,
          ip,
          geo,
        })
      )
    );

    res.status(201).json({
      claim: toPublicClaim(newClaim),
      totalClaimed: claims.length,
      spotsRemaining: Math.max(0, MAX_GIVEAWAY_SPOTS - claims.length),
    });
  });

  // --- Telegram Visit & Form Input Notifications ---

  app.post('/api/notify/visit', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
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
    const userAgent = (req.header('user-agent') ?? '').slice(0, 220);
    const ip = getClientIp(req);
    const domain = getRequestDomain(req, body.domain);
    const nfGeo = req.header('x-nf-geo');

    const dedupeKey = sessionId ? `visit:${sessionId}` : `visit:${ip}`;
    if (isRateLimited(dedupeKey, 60_000)) {
      res.json({ ok: true, deduplicated: true });
      return;
    }

    void resolveVisitorGeo(ip, nfGeo).then((geo) =>
      sendTelegramNotification(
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
      )
    );

    res.json({ ok: true });
  });

  app.post('/api/notify/input', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawField = typeof body.field === 'string' ? body.field.trim() : '';
    const rawValue = typeof body.value === 'string' ? body.value.trim().slice(0, 140) : '';
    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim().slice(0, 64) : '';

    if (!isTrackedInputField(rawField) || !rawValue) {
      res.status(400).json({ error: 'Invalid input notification payload.' });
      return;
    }

    const ip = getClientIp(req);
    const domain = getRequestDomain(req, body.domain);
    const userAgent = (req.header('user-agent') ?? '').slice(0, 220);
    const nfGeo = req.header('x-nf-geo');
    const dedupeKey = `input:${sessionId || ip}:${rawField}:${rawValue}`;
    if (isRateLimited(dedupeKey, 30_000)) {
      res.json({ ok: true, deduplicated: true });
      return;
    }

    void resolveVisitorGeo(ip, nfGeo).then((geo) =>
      sendTelegramNotification(
        formatInputNotification({
          domain,
          field: rawField,
          value: rawValue,
          userAgent: userAgent || undefined,
          sessionId: sessionId || undefined,
          ip,
          geo,
        })
      )
    );

    res.json({ ok: true });
  });

  // --- Organizer (Zach) Protected Routes ---

  app.get('/api/admin/status', (_req, res) => {
    const envOverride = Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
    const stored = readStoredAdmin();
    res.json({
      configured: envOverride || Boolean(stored),
      envOverride,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const envOverride = Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
    if (envOverride || readStoredAdmin()) {
      res.status(409).json({ error: 'Organizer passcode is already configured.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({ error: 'Choose a passcode between 6 and 128 characters.' });
      return;
    }
    const record = hashPasscode(passcode);
    ensureDataDir();
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(record, null, 2), 'utf8');
    const token = issueAdminToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || !verifyPasscode(passcode)) {
      res.status(401).json({ error: 'Incorrect organizer passcode.' });
      return;
    }
    const token = issueAdminToken();
    res.json({ token });
  });

  app.get('/api/admin/claims', requireAdminAuth, (_req, res) => {
    const claims = loadClaims().sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const officialCodeStats = OFFICIAL_REFERRAL_CODES.map((entry) => ({
      code: entry.code,
      label: entry.label,
      uses: claims.filter((c) => c.referralCode === entry.code).length,
    }));
    res.json({ claims, officialCodeStats });
  });

  app.patch('/api/admin/claims/:id', requireAdminAuth, (req, res) => {
    const { id } = req.params;
    const status = req.body?.status as ClaimStatus;
    if (status !== 'Reserved' && status !== 'Sent') {
      res.status(400).json({ error: 'Status must be Reserved or Sent.' });
      return;
    }
    const claims = loadClaims();
    const target = claims.find((c) => c.id === id);
    if (!target) {
      res.status(404).json({ error: 'Claim not found.' });
      return;
    }
    target.status = status;
    saveClaims(claims);
    res.json({ claim: target });
  });

  // --- Vite / Static Frontend Serving ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zach Christmas Present server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
