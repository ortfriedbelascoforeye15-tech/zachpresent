import { useState, type FormEvent } from 'react';
import { ExternalLink, Layers, RefreshCw, Search } from 'lucide-react';
import { COLLECTION_OPTIONS } from '../data/curatedNfts';
import type { CollectionSlug, NftItem } from '../types/giveaway';
import { isValidCollectionSlug, validateEthAddress } from '../utils/validation';
import { HighlighterLabel } from './HighlighterLabel';

interface NftVaultSectionProps {
  activeCollection: CollectionSlug;
  activeAccount: string | null;
  onSelectCollection: (slug: CollectionSlug) => void;
  onLoadCustomSource: (params: { collection?: string; account?: string }) => void;
  nfts: NftItem[];
  source: 'opensea' | 'curated';
  apiKeyConfigured: boolean;
  notice?: string;
  loading: boolean;
  error: string | null;
  selectedNftId: string | null;
  onInspectNft: (nft: NftItem) => void;
  onPickNft: (nft: NftItem) => void;
  onRetry: () => void;
}

export function NftVaultSection({
  activeCollection,
  activeAccount,
  onSelectCollection,
  onLoadCustomSource,
  nfts,
  source,
  apiKeyConfigured,
  notice,
  loading,
  error,
  selectedNftId,
  onInspectNft,
  onPickNft,
  onRetry,
}: NftVaultSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [customQuery, setCustomQuery] = useState('');
  const [queryError, setQueryError] = useState<string | null>(null);

  const currentOption = COLLECTION_OPTIONS.find((opt) => opt.slug === activeCollection);

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customQuery.trim();
    if (!trimmed) {
      setQueryError('Enter an OpenSea collection slug (e.g. boredapeyachtclub) or a 0x wallet address.');
      return;
    }
    if (trimmed.startsWith('0x')) {
      if (!validateEthAddress(trimmed)) {
        setQueryError('Enter a valid 42-character 0x Ethereum wallet address.');
        return;
      }
      setQueryError(null);
      onLoadCustomSource({ account: trimmed });
      return;
    }
    const slug = trimmed
      .replace(/^https?:\/\/(www\.)?opensea\.io\/collection\//i, '')
      .split(/[/?#]/)[0]
      .toLowerCase();
    if (!isValidCollectionSlug(slug)) {
      setQueryError('Collection slug may only contain lowercase letters, numbers, and hyphens.');
      return;
    }
    setQueryError(null);
    onLoadCustomSource({ collection: slug });
  };

  return (
    <section
      id="vault"
      aria-labelledby="vault-heading"
      className="relative bg-gradient-to-b from-white via-[#f8fbff] to-[#f4f9ff] pt-20 pb-24 px-5 sm:px-8"
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200/80">
          <div className="max-w-2xl">
            <div className="mb-3">
              <HighlighterLabel
                inline
                variant="compact"
                style={{ padding: '4px 12px' }}
                textStyle={{ fontSize: '13px' }}
              >
                OpenSea Live NFT Vault
              </HighlighterLabel>
            </div>
            <h2
              id="vault-heading"
              className="font-display-serif text-[34px] sm:text-[44px] leading-[1.1] text-[#132236] text-balance"
            >
              Inspect the Christmas NFTs &amp; OpenSea Metadata
            </h2>
            <p className="mt-3 text-[15px] sm:text-[16px] leading-relaxed text-slate-600">
              {activeAccount
                ? `Showing OpenSea NFTs held in ${activeAccount.slice(0, 6)}...${activeAccount.slice(-4)} — also featured on the hero island above.`
                : currentOption?.tagline ??
                  `Live NFTs & metadata from OpenSea collection "${activeCollection}" — synced directly to the hero island cards.`}
            </p>
          </div>

          {/* Interactive OpenSea Collection Filter Bar */}
          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <div
              role="tablist"
              aria-label="OpenSea NFT collection filter"
              className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-100 rounded-xl"
            >
              {COLLECTION_OPTIONS.map((option) => {
                const isActive = !activeAccount && option.slug === activeCollection;
                return (
                  <button
                    key={option.slug}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setQueryError(null);
                      onSelectCollection(option.slug);
                    }}
                    className={`px-3.5 py-2 text-[13px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#132236] shadow-xs'
                        : 'text-slate-600 hover:text-[#132236]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {/* Custom OpenSea Slug or Zach's Wallet Loader */}
            <form onSubmit={handleCustomSubmit} className="flex items-center gap-2 w-full sm:w-auto">
              <label htmlFor="opensea-custom-query" className="sr-only">
                OpenSea collection slug or Ethereum wallet address
              </label>
              <div className="relative flex-1 sm:w-[290px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="opensea-custom-query"
                  type="text"
                  value={customQuery}
                  onChange={(e) => {
                    setCustomQuery(e.target.value);
                    if (queryError) setQueryError(null);
                  }}
                  placeholder="OpenSea slug or Zach's 0x wallet..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-[#132236] placeholder:text-slate-400 focus:outline-none focus:border-[#3195e0]"
                />
              </div>
              <button
                type="submit"
                className="h-9 px-3.5 rounded-lg bg-[#132236] text-white text-xs font-semibold hover:bg-[#1e3554] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load NFTs
              </button>
            </form>
            {queryError && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {queryError}
              </p>
            )}
          </div>
        </div>

        {/* Source & Notice Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">
              {source === 'opensea' ? 'Live OpenSea v2 API' : 'OpenSea Fallback Preview'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data">{nfts.length} NFTs synced to hero &amp; vault</span>
            {!apiKeyConfigured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-600">
                  Set <span className="font-mono-data font-medium">OPENSEA_API_KEY</span> in
                  Settings → Secrets to stream live OpenSea artwork
                </span>
              </>
            )}
            {apiKeyConfigured && notice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-500">{notice}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1d78c1] hover:text-[#135c98] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Metadata
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 flex items-center justify-between gap-4 text-sm text-amber-900"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading ? (
          <div
            className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            aria-label="Loading NFT collectibles"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-slate-200/80 p-4 animate-pulse"
              >
                <div className="aspect-square rounded-xl bg-slate-200/70" />
                <div className="mt-4 h-5 w-2/3 rounded bg-slate-200/70" />
                <div className="mt-2 h-3.5 w-1/2 rounded bg-slate-100" />
                <div className="mt-5 flex gap-2">
                  <div className="h-9 flex-1 rounded-lg bg-slate-100" />
                  <div className="h-9 flex-1 rounded-lg bg-slate-200/70" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            data-testid="nft-vault-grid"
            className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {nfts.map((nft) => {
              const isSelected = selectedNftId === nft.id;
              const imgFailed = failedImages[nft.id];
              return (
                <article
                  key={nft.id}
                  className={`group rounded-2xl bg-white border transition-all duration-200 flex flex-col overflow-hidden ${
                    isSelected
                      ? 'border-[#3195e0] ring-2 ring-[#3195e0]/20'
                      : 'border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onInspectNft(nft)}
                    aria-label={`View full metadata for ${nft.name}`}
                    className="relative aspect-square w-full overflow-hidden bg-sky-50 block cursor-pointer p-0 border-0 text-left"
                  >
                    {imgFailed ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-sky-100 to-blue-50 text-sky-800 p-4 text-center">
                        <Layers className="w-8 h-8 mb-2 opacity-70" />
                        <span className="text-sm font-semibold">{nft.name}</span>
                      </div>
                    ) : (
                      <img
                        src={nft.imageUrl}
                        alt={nft.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (
                            nft.fallbackImageUrl &&
                            !target.src.endsWith(nft.fallbackImageUrl)
                          ) {
                            target.src = nft.fallbackImageUrl;
                          } else {
                            setFailedImages((prev) => ({ ...prev, [nft.id]: true }));
                          }
                        }}
                      />
                    )}
                  </button>

                  <div className="p-4 flex flex-col flex-1">
                    <h3 className="text-[16px] font-semibold text-[#132236] truncate">
                      {nft.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 text-[12.5px] text-slate-500">
                      <span className="font-mono-data">{nft.tokenStandard}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-data">#{nft.identifier}</span>
                      {nft.rarityRank ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-data">Rank #{nft.rarityRank}</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {nft.traits.length > 0
                              ? `${nft.traits.length} traits`
                              : 'On-chain metadata'}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Top 2 metadata traits preview */}
                    <div className="mt-3 pt-3 border-t border-slate-100 text-[12.5px] text-slate-600 space-y-1 flex-1">
                      {nft.traits.slice(0, 2).map((trait) => (
                        <div
                          key={`${nft.id}-${trait.traitType}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="text-slate-400 truncate">{trait.traitType}</span>
                          <span className="font-medium text-slate-700 truncate">
                            {trait.value}
                          </span>
                        </div>
                      ))}
                      {nft.traits.length === 0 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400">Chain</span>
                          <span className="font-medium text-slate-700 capitalize">
                            {nft.chain}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectNft(nft)}
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Metadata
                      </button>
                      <button
                        type="button"
                        onClick={() => onPickNft(nft)}
                        className={`flex-1 px-3 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isSelected
                            ? 'bg-[#f6f03b] text-[#161c08]'
                            : 'bg-[#132236] text-white hover:bg-[#1e3554]'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Pick Present'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <a
            href="https://opensea.io"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-[#132236]"
          >
            Images &amp; traits fetched via OpenSea v2 API
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
