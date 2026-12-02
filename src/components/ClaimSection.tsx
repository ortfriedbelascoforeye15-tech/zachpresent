import { useRef, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Copy, Gift, Search, Send, Ticket, Wallet } from 'lucide-react';
import {
  isOfficialReferralCode,
  normalizeReferralCode,
  OFFICIAL_REFERRAL_CODES,
} from '../data/referrals';
import type {
  ClaimCreateResponse,
  ClaimsFeedResponse,
  NftItem,
  PublicClaimRecord,
} from '../types/giveaway';
import type { TrackedInputField } from '../utils/telegramFormat';
import { notifyFormInput } from '../utils/telemetry';
import { validateClaimInput, validateEthAddress } from '../utils/validation';
import { HighlighterLabel } from './HighlighterLabel';

interface ClaimSectionProps {
  availableNfts: NftItem[];
  selectedNft: NftItem | null;
  onSelectNft: (nft: NftItem | null) => void;
  initialReferralCode?: string;
  claimsFeed: ClaimsFeedResponse;
  onClaimCreated: (response: ClaimCreateResponse) => void;
}

export function ClaimSection({
  availableNfts,
  selectedNft,
  onSelectNft,
  initialReferralCode = '',
  claimsFeed,
  onClaimCreated,
}: ClaimSectionProps) {
  const [ethAddress, setEthAddress] = useState('');
  const [telegram, setTelegram] = useState('');
  const [xHandle, setXHandle] = useState('');
  const [referralCode, setReferralCode] = useState(initialReferralCode);
  const [honeypot, setHoneypot] = useState('');
  const [copiedRefLink, setCopiedRefLink] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    ethAddress?: string;
    telegram?: string;
    xHandle?: string;
    referralCode?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedClaim, setConfirmedClaim] = useState<PublicClaimRecord | null>(null);

  // Ticket status lookup state
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupAddress, setLookupAddress] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<PublicClaimRecord | null>(null);

  const lastReportedRef = useRef<Partial<Record<TrackedInputField, string>>>({});
  const reportFieldInput = (field: TrackedInputField, value: string) => {
    const trimmed = value.trim();
    if (!trimmed || lastReportedRef.current[field] === trimmed) return;
    lastReportedRef.current[field] = trimmed;
    notifyFormInput(field, trimmed);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateClaimInput({
      ethAddress,
      telegram,
      xHandle,
      preferredNftId: selectedNft?.id,
      preferredNftName: selectedNft?.name,
      referralCode,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ethAddress: validation.normalized.ethAddress,
          telegram: validation.normalized.telegram,
          xHandle: validation.normalized.xHandle,
          preferredNftId: validation.normalized.preferredNftId,
          preferredNftName: validation.normalized.preferredNftName,
          referralCode: validation.normalized.referralCode,
          website: honeypot,
        }),
      });

      const payload = (await response.json()) as ClaimCreateResponse & {
        error?: string;
        errors?: {
          ethAddress?: string;
          telegram?: string;
          xHandle?: string;
          referralCode?: string;
        };
        existingClaim?: PublicClaimRecord;
      };

      if (!response.ok) {
        if (payload.errors) {
          setFieldErrors(payload.errors);
        }
        setSubmitError(payload.error ?? 'Could not reserve your present. Please check your details.');
        if (payload.existingClaim) {
          setLookupResult(payload.existingClaim);
        }
        return;
      }

      setConfirmedClaim(payload.claim);
      onClaimCreated(payload);
      setEthAddress('');
      setTelegram('');
      setXHandle('');
    } catch {
      setSubmitError('Network error while submitting your claim. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);

    if (!validateEthAddress(lookupAddress)) {
      setLookupError('Enter a valid 42-character 0x Ethereum address.');
      return;
    }

    setLookupLoading(true);
    try {
      const res = await fetch(
        `/api/claims/check?ethAddress=${encodeURIComponent(lookupAddress.trim())}`
      );
      const data = (await res.json()) as { claim?: PublicClaimRecord; error?: string };
      if (!res.ok || !data.claim) {
        setLookupError(data.error ?? 'No reservation found for that wallet.');
        return;
      }
      setLookupResult(data.claim);
    } catch {
      setLookupError('Could not check ticket right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <section
      id="claim"
      aria-labelledby="claim-heading"
      className="bg-white py-24 px-5 sm:px-8 border-t border-slate-200/70"
    >
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Column: Claim Your Present Form */}
        <div className="lg:col-span-7">
          <div className="mb-3">
            <HighlighterLabel
              inline
              variant="wide"
              style={{ padding: '4px 12px' }}
              textStyle={{ fontSize: '13px' }}
            >
              Claim Your Christmas Present
            </HighlighterLabel>
          </div>
          <h2
            id="claim-heading"
            className="font-display-serif text-[34px] sm:text-[42px] leading-[1.1] text-[#132236] text-balance"
          >
            Drop Your Wallet, Telegram &amp; X
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600 max-w-xl">
            No wallet connection or signature required. Enter your public ETH address, Telegram
            username, and X handle so Zach can send your Christmas NFT directly.
          </p>

          {confirmedClaim ? (
            <div
              data-testid="claim-confirmation"
              className="mt-8 rounded-2xl border border-sky-200 bg-sky-50/70 p-6 sm:p-8"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#1d78c1] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#1d78c1]">
                    Christmas Present Reserved
                  </p>
                  <h3 className="font-display-serif text-[28px] text-[#132236] leading-tight mt-0.5">
                    Ticket {confirmedClaim.ticketNumber} Confirmed
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Zach has your wallet and social handles queued for the holiday airdrop.
                  </p>
                </div>
              </div>

              <dl className="mt-6 pt-5 border-t border-sky-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-slate-500 text-xs">ETH Wallet</dt>
                  <dd className="font-mono-data font-medium text-[#132236] mt-0.5">
                    {confirmedClaim.maskedEthAddress}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Selected Present</dt>
                  <dd className="font-semibold text-[#132236] mt-0.5">
                    {confirmedClaim.preferredNftName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Telegram</dt>
                  <dd className="font-medium text-[#132236] mt-0.5">
                    {confirmedClaim.telegram}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">X Handle</dt>
                  <dd className="font-medium text-[#132236] mt-0.5">
                    {confirmedClaim.xHandle}
                  </dd>
                </div>
                {confirmedClaim.referralCode && (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500 text-xs">Referral Code Applied</dt>
                    <dd className="font-mono-data font-semibold text-[#1d78c1] mt-0.5">
                      {confirmedClaim.referralCode}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Personal Shareable Referral Link */}
              <div className="mt-6 pt-5 border-t border-sky-200/80">
                <p className="text-xs font-semibold text-[#132236]">
                  Invite Friends With Your Personal Referral Code:{' '}
                  <span className="font-mono-data text-[#1d78c1]">
                    {confirmedClaim.ticketNumber}
                  </span>
                </p>
                <div className="mt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    aria-label="Your personal referral link"
                    value={`${window.location.origin}/?ref=${confirmedClaim.ticketNumber}`}
                    className="flex-1 h-10 px-3 rounded-lg border border-sky-200 bg-white font-mono-data text-xs text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          `${window.location.origin}/?ref=${confirmedClaim.ticketNumber}`
                        );
                        setCopiedRefLink(true);
                        setTimeout(() => setCopiedRefLink(false), 2000);
                      } catch {
                        // Clipboard may be unavailable
                      }
                    }}
                    className="h-10 px-4 rounded-lg bg-[#132236] text-white text-xs font-semibold hover:bg-[#1e3554] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {copiedRefLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied Link
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Referral Link
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => setConfirmedClaim(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#132236] hover:bg-slate-50 cursor-pointer"
                >
                  Register Another Wallet
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-8 rounded-2xl border border-slate-200 bg-[#fbfdff] p-6 sm:p-8 space-y-5"
            >
              {/* Hidden honeypot field to catch automated form-filling bots */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website-field">Website</label>
                <input
                  id="website-field"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>
              {/* Preferred NFT Selector */}
              <div>
                <label
                  htmlFor="preferred-nft"
                  className="block text-[13.5px] font-semibold text-[#132236] mb-1.5"
                >
                  Preferred Christmas NFT
                </label>
                <div className="flex items-center gap-3">
                  {selectedNft && (
                    <img
                      src={selectedNft.imageUrl}
                      alt={selectedNft.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  )}
                  <select
                    id="preferred-nft"
                    value={selectedNft?.id ?? ''}
                    onChange={(e) => {
                      const found = availableNfts.find((n) => n.id === e.target.value) ?? null;
                      onSelectNft(found);
                      reportFieldInput(
                        'preferredNft',
                        found ? `${found.name} (${found.collectionName})` : "Zach's Mystery Present"
                      );
                    }}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-[#132236] focus:outline-none focus:ring-2 focus:ring-[#3195e0]/30 focus:border-[#3195e0]"
                  >
                    <option value="">Surprise me, Zach (any vault NFT)</option>
                    {availableNfts.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.collectionName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ETH Address */}
              <div>
                <label
                  htmlFor="eth-address"
                  className="block text-[13.5px] font-semibold text-[#132236] mb-1.5"
                >
                  ETH Wallet Address
                </label>
                <div className="relative">
                  <Wallet className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="eth-address"
                    name="ethAddress"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="0x71C7656EC7ab88b098defB751B7401B5f6d8976F"
                    value={ethAddress}
                    onChange={(e) => {
                      setEthAddress(e.target.value);
                      if (fieldErrors.ethAddress) {
                        setFieldErrors((prev) => ({ ...prev, ethAddress: undefined }));
                      }
                    }}
                    onBlur={(e) => reportFieldInput('ethAddress', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.ethAddress)}
                    aria-describedby={fieldErrors.ethAddress ? 'eth-error' : undefined}
                    className={`w-full h-12 pl-10 pr-4 rounded-xl border bg-white font-mono-data text-sm text-[#132236] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      fieldErrors.ethAddress
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-[#3195e0] focus:ring-[#3195e0]/25'
                    }`}
                  />
                </div>
                {fieldErrors.ethAddress && (
                  <p id="eth-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                    {fieldErrors.ethAddress}
                  </p>
                )}
              </div>

              {/* Telegram & X side by side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="telegram-handle"
                    className="block text-[13.5px] font-semibold text-[#132236] mb-1.5"
                  >
                    Telegram Username
                  </label>
                  <div className="relative">
                    <Send className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="telegram-handle"
                      name="telegram"
                      type="text"
                      autoComplete="off"
                      placeholder="@your_telegram"
                      value={telegram}
                      onChange={(e) => {
                        setTelegram(e.target.value);
                        if (fieldErrors.telegram) {
                          setFieldErrors((prev) => ({ ...prev, telegram: undefined }));
                        }
                      }}
                      onBlur={(e) => reportFieldInput('telegram', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.telegram)}
                      aria-describedby={fieldErrors.telegram ? 'tg-error' : undefined}
                      className={`w-full h-12 pl-10 pr-4 rounded-xl border bg-white text-sm text-[#132236] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        fieldErrors.telegram
                          ? 'border-red-400 focus:ring-red-200'
                          : 'border-slate-200 focus:border-[#3195e0] focus:ring-[#3195e0]/25'
                      }`}
                    />
                  </div>
                  {fieldErrors.telegram && (
                    <p id="tg-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.telegram}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="x-handle"
                    className="block text-[13.5px] font-semibold text-[#132236] mb-1.5"
                  >
                    X (Twitter) Handle
                  </label>
                  <input
                    id="x-handle"
                    name="xHandle"
                    type="text"
                    autoComplete="off"
                    placeholder="@your_x_handle"
                    value={xHandle}
                    onChange={(e) => {
                      setXHandle(e.target.value);
                      if (fieldErrors.xHandle) {
                        setFieldErrors((prev) => ({ ...prev, xHandle: undefined }));
                      }
                    }}
                    onBlur={(e) => reportFieldInput('xHandle', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.xHandle)}
                    aria-describedby={fieldErrors.xHandle ? 'x-error' : undefined}
                    className={`w-full h-12 px-4 rounded-xl border bg-white text-sm text-[#132236] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      fieldErrors.xHandle
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-[#3195e0] focus:ring-[#3195e0]/25'
                    }`}
                  />
                  {fieldErrors.xHandle && (
                    <p id="x-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.xHandle}
                    </p>
                  )}
                </div>
              </div>

              {/* Referral Code (Optional) */}
              <div>
                <label
                  htmlFor="referral-code"
                  className="block text-[13.5px] font-semibold text-[#132236] mb-1.5"
                >
                  Referral Code <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <div className="relative">
                  <Ticket className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="referral-code"
                    name="referralCode"
                    type="text"
                    autoComplete="off"
                    placeholder="e.g. ZACH-XMAS01 or ZCP-0001"
                    value={referralCode}
                    onChange={(e) => {
                      const next = e.target.value.toUpperCase();
                      setReferralCode(next);
                      if (fieldErrors.referralCode) {
                        setFieldErrors((prev) => ({ ...prev, referralCode: undefined }));
                      }
                    }}
                    onBlur={(e) => {
                      const norm = normalizeReferralCode(e.target.value);
                      if (norm !== referralCode) setReferralCode(norm);
                      reportFieldInput('referralCode', norm);
                    }}
                    aria-invalid={Boolean(fieldErrors.referralCode)}
                    aria-describedby={fieldErrors.referralCode ? 'ref-error' : undefined}
                    className={`w-full h-12 pl-10 pr-4 rounded-xl border bg-white font-mono-data text-sm text-[#132236] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      fieldErrors.referralCode
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-[#3195e0] focus:ring-[#3195e0]/25'
                    }`}
                  />
                </div>
                {fieldErrors.referralCode ? (
                  <p id="ref-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                    {fieldErrors.referralCode}
                  </p>
                ) : (
                  (() => {
                    const norm = normalizeReferralCode(referralCode);
                    if (!norm) return null;
                    if (isOfficialReferralCode(norm)) {
                      const match = OFFICIAL_REFERRAL_CODES.find((c) => c.code === norm);
                      return (
                        <p className="mt-1.5 text-xs font-medium text-emerald-700">
                          Official Zach referral applied — {match?.label ?? 'Priority Holiday Drop'}
                        </p>
                      );
                    }
                    if (/^ZCP-\d{4}$/.test(norm)) {
                      return (
                        <p className="mt-1.5 text-xs font-medium text-[#1d78c1]">
                          Friend referral ticket {norm} recognized
                        </p>
                      );
                    }
                    return null;
                  })()
                )}
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {submitError}
                </div>
              )}

              <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={submitting || claimsFeed.spotsRemaining === 0}
                  className="px-6 py-3 rounded-full bg-[#132236] text-white text-sm font-semibold hover:bg-[#1e3554] disabled:opacity-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  {submitting ? 'Reserving Present...' : 'Claim Christmas Present'}
                </button>
                <span className="text-xs text-slate-500">
                  Public address only · Zero gas · Zach covers mint &amp; transfer
                </span>
              </div>
            </form>
          )}

          {/* Check Existing Ticket Toggle */}
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setLookupOpen((prev) => !prev)}
              className="text-[13.5px] font-semibold text-[#1d78c1] hover:text-[#135c98] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              {lookupOpen ? 'Hide wallet status check' : 'Already entered? Check your ticket status'}
            </button>

            {lookupOpen && (
              <form onSubmit={handleLookup} className="mt-3 flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="lookup-eth" className="sr-only">
                  Check ETH address status
                </label>
                <input
                  id="lookup-eth"
                  type="text"
                  placeholder="Enter your 0x ETH address..."
                  value={lookupAddress}
                  onChange={(e) => setLookupAddress(e.target.value)}
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-mono-data text-sm text-[#132236]"
                />
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="h-11 px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  {lookupLoading ? 'Checking...' : 'Check Status'}
                </button>
              </form>
            )}

            {lookupError && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                {lookupError}
              </p>
            )}

            {lookupResult && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Ticket <strong className="font-mono-data">{lookupResult.ticketNumber}</strong> ·{' '}
                  {lookupResult.preferredNftName}
                </span>
                <span className="font-semibold text-[#1d78c1]">Status: {lookupResult.status}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: How It Works + Live Claims Ledger */}
        <div className="lg:col-span-5 space-y-10">
          <div id="how-it-works">
            <h3 className="text-[18px] font-semibold text-[#132236]">
              How Zach&apos;s Giveaway Works
            </h3>
            <ol className="mt-4 space-y-4 text-sm text-slate-600">
              <li className="pb-4 border-b border-slate-100">
                <div className="font-semibold text-[#132236]">01. Browse &amp; Pick a Present</div>
                <p className="mt-1 leading-relaxed">
                  Explore Zach&apos;s Holiday Vault collections above and inspect traits
                  to pick your favorite collectible.
                </p>
              </li>
              <li className="pb-4 border-b border-slate-100">
                <div className="font-semibold text-[#132236]">
                  02. Submit Your ETH Address, Telegram &amp; X
                </div>
                <p className="mt-1 leading-relaxed">
                  Enter your public Ethereum address along with your Telegram and X handles so Zach
                  can verify real community members.
                </p>
              </li>
              <li>
                <div className="font-semibold text-[#132236]">03. Direct Christmas Transfer</div>
                <p className="mt-1 leading-relaxed">
                  Zach transfers each reserved NFT directly to your wallet and messages you on
                  Telegram once it lands on-chain.
                </p>
              </li>
            </ol>
          </div>

          {/* Live Claim Ledger */}
          <div id="winners" className="pt-2">
            <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-slate-200">
              <h3 className="text-[18px] font-semibold text-[#132236]">Recent Claims</h3>
              <div
                data-testid="claims-counter"
                className="font-mono-data text-xs font-medium text-slate-500"
              >
                {claimsFeed.totalClaimed} / {claimsFeed.maxSpots} claimed ·{' '}
                {claimsFeed.spotsRemaining} left
              </div>
            </div>

            <div className="mt-3 divide-y divide-slate-100" data-testid="recent-claims-list">
              {claimsFeed.recentClaims.slice(0, 6).map((claim) => (
                <div
                  key={claim.id}
                  className="py-3 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-data font-semibold text-[#132236]">
                        {claim.maskedEthAddress}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-600 truncate">{claim.xHandle}</span>
                    </div>
                    <div className="mt-0.5 text-[12px] text-slate-500 truncate">
                      {claim.preferredNftName} · {claim.telegram}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-data text-[12px] text-slate-400">
                      {claim.ticketNumber}
                    </div>
                    <div
                      className={`text-[12px] font-semibold ${
                        claim.status === 'Sent' ? 'text-emerald-700' : 'text-[#1d78c1]'
                      }`}
                    >
                      {claim.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
