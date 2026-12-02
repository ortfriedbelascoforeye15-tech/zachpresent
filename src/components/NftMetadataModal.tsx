import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { NftItem } from '../types/giveaway';
import { maskEthAddress } from '../utils/validation';

interface NftMetadataModalProps {
  nft: NftItem | null;
  onClose: () => void;
  onSelectForClaim: (nft: NftItem) => void;
}

export function NftMetadataModal({
  nft,
  onClose,
  onSelectForClaim,
}: NftMetadataModalProps) {
  const [detailedNft, setDetailedNft] = useState<NftItem | null>(nft);
  const [copiedContract, setCopiedContract] = useState(false);

  useEffect(() => {
    setDetailedNft(nft);
    setCopiedContract(false);
    if (!nft) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    // Fetch enriched OpenSea trait metadata if traits are missing
    if (nft.traits.length === 0 && nft.contract && nft.identifier) {
      let cancelled = false;
      fetch(
        `/api/nfts/${encodeURIComponent(nft.chain)}/${encodeURIComponent(
          nft.contract
        )}/${encodeURIComponent(nft.identifier)}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { nft?: NftItem } | null) => {
          if (!cancelled && data?.nft) {
            setDetailedNft((prev) =>
              prev ? { ...prev, ...data.nft, imageUrl: data.nft!.imageUrl || prev.imageUrl } : data.nft!
            );
          }
        })
        .catch(() => {
          // Keep existing metadata
        });
      return () => {
        cancelled = true;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [nft, onClose]);

  if (!detailedNft) return null;

  const handleCopyContract = async () => {
    try {
      await navigator.clipboard.writeText(detailedNft.contract);
      setCopiedContract(true);
      setTimeout(() => setCopiedContract(false), 1800);
    } catch {
      // Clipboard may be blocked in some contexts
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nft-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0e1f36]/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close NFT metadata dialog"
          className="absolute right-4 top-4 z-10 w-10 h-10 rounded-full bg-white/90 border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left: High-res NFT Art */}
          <div className="bg-sky-50 p-6 flex items-center justify-center">
            <img
              src={detailedNft.imageUrl}
              alt={detailedNft.name}
              referrerPolicy="no-referrer"
              className="w-full max-w-[340px] aspect-square object-cover rounded-xl border-4 border-white shadow-md"
              onError={(e) => {
                const img = e.currentTarget;
                if (detailedNft.fallbackImageUrl && img.src !== detailedNft.fallbackImageUrl) {
                  img.src = detailedNft.fallbackImageUrl;
                }
              }}
            />
          </div>

          {/* Right: Full On-Chain Metadata & Traits */}
          <div className="p-6 sm:p-7 flex flex-col">
            <p className="text-[12.5px] font-semibold text-[#1d78c1]">
              {detailedNft.collectionName}
            </p>
            <h3
              id="nft-modal-title"
              className="font-display-serif text-[28px] leading-tight text-[#132236] mt-1"
            >
              {detailedNft.name}
            </h3>

            <p className="mt-3 text-[14px] leading-relaxed text-slate-600">
              {detailedNft.description}
            </p>

            {/* Contract & Token Details */}
            <dl className="mt-5 pt-4 border-t border-slate-100 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Contract</dt>
                <dd className="flex items-center gap-1.5 font-mono-data text-slate-800">
                  <span>{maskEthAddress(detailedNft.contract)}</span>
                  <button
                    type="button"
                    onClick={handleCopyContract}
                    aria-label="Copy contract address"
                    className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                  >
                    {copiedContract ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Token ID</dt>
                <dd className="font-mono-data text-slate-800">#{detailedNft.identifier}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Token Standard</dt>
                <dd className="font-mono-data text-slate-800">{detailedNft.tokenStandard}</dd>
              </div>
              {detailedNft.rarityRank != null && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Rarity Rank</dt>
                  <dd className="font-mono-data text-slate-800">#{detailedNft.rarityRank}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Blockchain</dt>
                <dd className="capitalize text-slate-800">{detailedNft.chain}</dd>
              </div>
            </dl>

            {/* Traits Grid */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <h4 className="text-[13px] font-semibold text-[#132236] mb-2.5">
                Attributes &amp; Traits
              </h4>
              {detailedNft.traits.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {detailedNft.traits.map((trait) => (
                    <div
                      key={`${trait.traitType}-${trait.value}`}
                      className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2"
                    >
                      <div className="text-[11px] font-medium text-slate-400 truncate">
                        {trait.traitType}
                      </div>
                      <div className="text-[13px] font-semibold text-[#132236] truncate mt-0.5">
                        {trait.value}
                      </div>
                      {trait.rarityPct && (
                        <div className="text-[11px] font-mono-data text-[#1d78c1] mt-0.5">
                          {trait.rarityPct} have this
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-slate-500">
                  Verified on-chain Ethereum collectible.
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onSelectForClaim(detailedNft);
                  onClose();
                }}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#132236] text-white text-sm font-semibold hover:bg-[#1e3554] transition-colors whitespace-nowrap cursor-pointer"
              >
                Pick This Present
              </button>
              <a
                href={`https://etherscan.io/token/${detailedNft.contract}?a=${detailedNft.identifier}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                Etherscan
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
