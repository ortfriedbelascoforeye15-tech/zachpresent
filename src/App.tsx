import { useCallback, useEffect, useState } from 'react';
import { ClaimSection } from './components/ClaimSection';
import { FaqAndFooter } from './components/FaqAndFooter';
import { HeroSection } from './components/HeroSection';
import { NftMetadataModal } from './components/NftMetadataModal';
import { NftVaultSection } from './components/NftVaultSection';
import { OrganizerModal } from './components/OrganizerModal';
import { CURATED_NFTS } from './data/curatedNfts';
import { normalizeReferralCode } from './data/referrals';
import { notifyFormInput, notifySiteVisit } from './utils/telemetry';
import type {
  ClaimCreateResponse,
  ClaimsFeedResponse,
  CollectionSlug,
  NftItem,
  NftsApiResponse,
} from './types/giveaway';

const INITIAL_CLAIMS_FEED: ClaimsFeedResponse = {
  totalClaimed: 4,
  maxSpots: 100,
  spotsRemaining: 96,
  recentClaims: [],
};

export default function App() {
  const [activeCollection, setActiveCollection] =
    useState<CollectionSlug>('mixed');
  const [activeAccount, setActiveAccount] = useState<string | null>(null);
  const [nfts, setNfts] = useState<NftItem[]>(CURATED_NFTS);
  const [nftSource, setNftSource] = useState<'opensea' | 'curated'>('curated');
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [nftNotice, setNftNotice] = useState<string | undefined>(undefined);
  const [nftsLoading, setNftsLoading] = useState(false);
  const [nftsError, setNftsError] = useState<string | null>(null);

  const [inspectedNft, setInspectedNft] = useState<NftItem | null>(null);
  const [selectedNftForClaim, setSelectedNftForClaim] = useState<NftItem | null>(
    CURATED_NFTS[0]
  );

  const [claimsFeed, setClaimsFeed] = useState<ClaimsFeedResponse>(INITIAL_CLAIMS_FEED);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [initialReferralCode] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = normalizeReferralCode(params.get('ref') || params.get('referral'));
      if (fromUrl) {
        window.sessionStorage.setItem('zcp_referral_code', fromUrl);
        return fromUrl;
      }
      return normalizeReferralCode(window.sessionStorage.getItem('zcp_referral_code'));
    } catch {
      return '';
    }
  });

  const loadNfts = useCallback(
    async (params: { collection?: CollectionSlug; account?: string | null }) => {
      setNftsLoading(true);
      setNftsError(null);
      try {
        const query = params.account
          ? `account=${encodeURIComponent(params.account)}`
          : `collection=${encodeURIComponent(params.collection ?? 'mixed')}`;
        const res = await fetch(`/api/nfts?${query}`);
        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errPayload.error ?? 'Could not fetch OpenSea metadata.');
        }
        const data = (await res.json()) as NftsApiResponse;
        setNfts(data.nfts);
        setNftSource(data.source);
        setApiKeyConfigured(Boolean(data.apiKeyConfigured));
        setNftNotice(data.notice);
        if (data.nfts.length > 0) {
          setSelectedNftForClaim((prev) =>
            prev && data.nfts.some((item) => item.id === prev.id) ? prev : data.nfts[0]
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach the OpenSea metadata proxy. Showing fallback NFTs.';
        setNftsError(msg);
        setNfts(CURATED_NFTS);
        setNftSource('curated');
      } finally {
        setNftsLoading(false);
      }
    },
    []
  );

  const loadClaims = useCallback(async () => {
    try {
      const res = await fetch('/api/claims');
      if (!res.ok) return;
      const data = (await res.json()) as ClaimsFeedResponse;
      setClaimsFeed(data);
    } catch {
      // Keep current claims state on transient error
    }
  }, []);

  useEffect(() => {
    loadNfts({ collection: activeCollection, account: activeAccount });
  }, [activeCollection, activeAccount, loadNfts]);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  useEffect(() => {
    notifySiteVisit(initialReferralCode || undefined);
  }, [initialReferralCode]);

  const handleSelectCollection = useCallback((slug: CollectionSlug) => {
    setActiveAccount(null);
    setActiveCollection(slug);
  }, []);

  const handleLoadCustomSource = useCallback(
    (params: { collection?: string; account?: string }) => {
      if (params.account) {
        setActiveAccount(params.account);
      } else if (params.collection) {
        setActiveAccount(null);
        setActiveCollection(params.collection);
      }
    },
    []
  );

  const scrollToClaim = useCallback(() => {
    const el = document.getElementById('claim');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      document.getElementById('eth-address')?.focus({ preventScroll: true });
    }, 350);
  }, []);

  const handlePickNft = useCallback(
    (nft: NftItem) => {
      setSelectedNftForClaim(nft);
      notifyFormInput('preferredNft', `${nft.name} (${nft.collectionName})`);
      scrollToClaim();
    },
    [scrollToClaim]
  );

  const handleClaimCreated = useCallback((res: ClaimCreateResponse) => {
    setClaimsFeed((prev) => ({
      ...prev,
      totalClaimed: res.totalClaimed,
      spotsRemaining: res.spotsRemaining,
      recentClaims: [res.claim, ...prev.recentClaims],
    }));
  }, []);

  // All 4 hero island cards dynamically showcase the fetched OpenSea NFT images & metadata
  const heroIslandCards = nfts.length >= 4 ? nfts.slice(0, 4) : [...nfts, ...CURATED_NFTS].slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fbff]">
      <main className="flex-1">
        <HeroSection
          islandCards={heroIslandCards}
          onInspectNft={(nft) => setInspectedNft(nft)}
          onStartClaim={scrollToClaim}
        />

        <NftVaultSection
          activeCollection={activeCollection}
          activeAccount={activeAccount}
          onSelectCollection={handleSelectCollection}
          onLoadCustomSource={handleLoadCustomSource}
          nfts={nfts}
          source={nftSource}
          apiKeyConfigured={apiKeyConfigured}
          notice={nftNotice}
          loading={nftsLoading}
          error={nftsError}
          selectedNftId={selectedNftForClaim?.id ?? null}
          onInspectNft={(nft) => setInspectedNft(nft)}
          onPickNft={handlePickNft}
          onRetry={() => loadNfts({ collection: activeCollection, account: activeAccount })}
        />

        <ClaimSection
          availableNfts={nfts}
          selectedNft={selectedNftForClaim}
          onSelectNft={setSelectedNftForClaim}
          initialReferralCode={initialReferralCode}
          claimsFeed={claimsFeed}
          onClaimCreated={handleClaimCreated}
        />

        <FaqAndFooter onOpenOrganizer={() => setOrganizerOpen(true)} />
      </main>

      <NftMetadataModal
        nft={inspectedNft}
        onClose={() => setInspectedNft(null)}
        onSelectForClaim={handlePickNft}
      />

      <OrganizerModal
        open={organizerOpen}
        onClose={() => setOrganizerOpen(false)}
        onStatusUpdated={loadClaims}
      />
    </div>
  );
}
