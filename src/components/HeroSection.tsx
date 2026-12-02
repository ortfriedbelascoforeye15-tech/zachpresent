import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { HERO_PLATE_URL, HERO_VIDEO_URL } from '../data/curatedNfts';
import type { NftItem } from '../types/giveaway';
import { HighlighterLabel } from './HighlighterLabel';

interface HeroSectionProps {
  islandCards: NftItem[];
  onInspectNft: (nft: NftItem) => void;
  onStartClaim: () => void;
}

const CARD_SLOTS = [
  { left: 472, top: 419, tilt: '-12deg' },
  { left: 601, top: 407, tilt: '-4deg' },
  { left: 711, top: 409, tilt: '4deg' },
  { left: 827, top: 419, tilt: '12deg' },
];

const NAV_ITEMS = [
  { label: 'Vault', href: '#vault' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Claim Gift', href: '#claim' },
  { label: 'Winners', href: '#winners' },
  { label: 'Q&A', href: '#qa' },
];

function SixPetalFlower({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g fill="#ffffff">
        <ellipse cx="22" cy="10.5" rx="5.3" ry="8.8" />
        <ellipse cx="22" cy="33.5" rx="5.3" ry="8.8" />
        <ellipse
          cx="12.04"
          cy="16.25"
          rx="5.3"
          ry="8.8"
          transform="rotate(-60 12.04 16.25)"
        />
        <ellipse
          cx="31.96"
          cy="27.75"
          rx="5.3"
          ry="8.8"
          transform="rotate(-60 31.96 27.75)"
        />
        <ellipse
          cx="31.96"
          cy="16.25"
          rx="5.3"
          ry="8.8"
          transform="rotate(60 31.96 16.25)"
        />
        <ellipse
          cx="12.04"
          cy="27.75"
          rx="5.3"
          ry="8.8"
          transform="rotate(60 12.04 27.75)"
        />
        <circle cx="22" cy="22" r="4.6" fill="#3a9ee8" />
      </g>
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function HeroSection({
  islandCards,
  onInspectNft,
  onStartClaim,
}: HeroSectionProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const navRef = useRef<HTMLElement | null>(null);
  const topBrushRef = useRef<HTMLSpanElement | null>(null);
  const topTextRef = useRef<HTMLSpanElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const botBrushRef = useRef<HTMLSpanElement | null>(null);
  const botTextRef = useRef<HTMLSpanElement | null>(null);
  const sublineRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);
    if (mq.matches) return;

    const anims: Animation[] = [];

    if (navRef.current) {
      anims.push(
        navRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 420,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'both',
        })
      );
    }

    if (topBrushRef.current) {
      anims.push(
        topBrushRef.current.animate(
          [
            { clipPath: 'inset(0 100% 0 0)', opacity: 0.9 },
            { clipPath: 'inset(0 0% 0 0)', opacity: 1 },
          ],
          {
            delay: 350,
            duration: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          }
        )
      );
    }

    if (topTextRef.current) {
      anims.push(
        topTextRef.current.animate(
          [
            { opacity: 0, transform: 'translateY(6px) scale(0.96)' },
            { opacity: 1, transform: 'translateY(0) scale(1)' },
          ],
          {
            delay: 520,
            duration: 280,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }

    if (headlineRef.current) {
      anims.push(
        headlineRef.current.animate(
          [
            {
              opacity: 0,
              filter: 'blur(14px)',
              transform: 'translateX(-50%) scale(1.04)',
            },
            {
              opacity: 1,
              filter: 'blur(0px)',
              transform: 'translateX(-50%) scale(1)',
            },
          ],
          {
            delay: 700,
            duration: 680,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }

    if (botBrushRef.current) {
      anims.push(
        botBrushRef.current.animate(
          [
            { clipPath: 'inset(0 100% 0 0)', opacity: 0.9 },
            { clipPath: 'inset(0 0% 0 0)', opacity: 1 },
          ],
          {
            delay: 1450,
            duration: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          }
        )
      );
    }

    if (botTextRef.current) {
      anims.push(
        botTextRef.current.animate(
          [
            { opacity: 0, transform: 'translateY(6px) scale(0.96)' },
            { opacity: 1, transform: 'translateY(0) scale(1)' },
          ],
          {
            delay: 1620,
            duration: 280,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }

    if (sublineRef.current) {
      anims.push(
        sublineRef.current.animate(
          [
            {
              opacity: 0,
              filter: 'blur(8px)',
              transform: 'translateX(-50%) translateY(6px)',
            },
            {
              opacity: 1,
              filter: 'blur(0px)',
              transform: 'translateX(-50%) translateY(0)',
            },
          ],
          {
            delay: 1850,
            duration: 540,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }

    return () => {
      anims.forEach((a) => a.cancel());
    };
  }, []);

  const renderIslandInteractiveLayer = () => (
    <>
      {/* Four tilted NFT cards resting on the island */}
      {islandCards.slice(0, 4).map((nft, index) => {
        const slot = CARD_SLOTS[index];
        return (
          <button
            key={nft.id}
            type="button"
            className="island-card"
            onClick={() => onInspectNft(nft)}
            aria-label={`Inspect ${nft.name} NFT metadata`}
            style={
              {
                left: `calc(${slot.left} * var(--u))`,
                top: `calc(${slot.top} * var(--u))`,
                zIndex: 12 + index,
                '--tilt': slot.tilt,
              } as React.CSSProperties
            }
          >
            <img
              src={nft.imageUrl}
              alt={nft.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover block"
              onError={(e) => {
                const img = e.currentTarget;
                if (img.src !== nft.fallbackImageUrl) {
                  img.src = nft.fallbackImageUrl;
                }
              }}
            />
          </button>
        );
      })}

      {/* Left highlighter label + curving yellow arrow to card 1 */}
      <div
        className="pointer-events-none hero-side-callout"
        style={{
          position: 'absolute',
          left: 'calc(385 * var(--u))',
          top: 'calc(424 * var(--u))',
          transform: 'translate(-50%, -50%) rotate(-11deg)',
          zIndex: 20,
        }}
      >
        <HighlighterLabel
          variant="tilted"
          style={{ padding: 'calc(5 * var(--u)) calc(12 * var(--u))' }}
          textStyle={{ fontSize: 'calc(18.5 * var(--u))' }}
        >
          100% Free Gift!
        </HighlighterLabel>
      </div>
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none hero-side-callout"
        style={{
          position: 'absolute',
          left: 'calc(396 * var(--u))',
          top: 'calc(444 * var(--u))',
          width: 'calc(76 * var(--u))',
          height: 'calc(52 * var(--u))',
          zIndex: 19,
          filter: 'drop-shadow(0 0 calc(1.5 * var(--u)) rgba(246,240,59,.75))',
        }}
      >
        <path
          d="M12 8 C18 38, 46 48, 82 36"
          stroke="#f6f03b"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M71 27 L85 35.5 L75 48"
          stroke="#f6f03b"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Right highlighter label + arrow up to card 4 & double arrow down */}
      <div
        className="pointer-events-none hero-side-callout"
        style={{
          position: 'absolute',
          left: 'calc(966 * var(--u))',
          top: 'calc(520 * var(--u))',
          transform: 'rotate(-6deg)',
          zIndex: 20,
        }}
      >
        <HighlighterLabel
          variant="tilted"
          style={{ padding: 'calc(5 * var(--u)) calc(12 * var(--u))' }}
          textStyle={{ fontSize: 'calc(18 * var(--u))' }}
        >
          Real Ethereum NFTs
        </HighlighterLabel>
      </div>
      {/* Curling arrow up to the 4th card */}
      <svg
        viewBox="0 0 74 66"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none hero-side-callout"
        style={{
          position: 'absolute',
          left: 'calc(964 * var(--u))',
          top: 'calc(448 * var(--u))',
          width: 'calc(64 * var(--u))',
          height: 'calc(58 * var(--u))',
          zIndex: 19,
          filter: 'drop-shadow(0 0 calc(1.5 * var(--u)) rgba(246,240,59,.75))',
        }}
      >
        <path
          d="M52 56 C56 30, 38 14, 10 14"
          stroke="#f6f03b"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M21 6 L8 14 L20 24"
          stroke="#f6f03b"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {/* Double arrow curling down toward the vault */}
      <svg
        viewBox="0 0 60 66"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none hero-side-callout"
        style={{
          position: 'absolute',
          left: 'calc(1022 * var(--u))',
          top: 'calc(556 * var(--u))',
          width: 'calc(52 * var(--u))',
          height: 'calc(56 * var(--u))',
          zIndex: 19,
          filter: 'drop-shadow(0 0 calc(1.5 * var(--u)) rgba(246,240,59,.75))',
        }}
      >
        <path
          d="M26 4 C34 22, 26 40, 14 54"
          stroke="#f6f03b"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M6 44 L13.5 55 L26 49"
          stroke="#f6f03b"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 33 L18 42 L29 37"
          stroke="#f6f03b"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Island Call to Action */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 'calc(582 * var(--u))',
          transform: 'translateX(-50%)',
          width: 'calc(112 * var(--u))',
          height: 'calc(27 * var(--u))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 22,
        }}
      >
        <HighlighterLabel
          variant="compact"
          style={{ width: '100%', height: '100%' }}
          textStyle={{ fontSize: 'calc(16.5 * var(--u))' }}
        >
          Zero Cost
        </HighlighterLabel>
      </div>

      <button
        type="button"
        onClick={onStartClaim}
        className="island-cta-pill"
        style={{ zIndex: 23 }}
      >
        Claim Your NFT
      </button>

      <p
        style={{
          position: 'absolute',
          left: '50%',
          top: 'calc(682 * var(--u))',
          transform: 'translateX(-50%)',
          fontSize: 'calc(15.6 * var(--u))',
          lineHeight: 1.35,
          color: '#ffffff',
          fontWeight: 500,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          textShadow: '0 2px 10px rgba(15, 65, 110, 0.38)',
          margin: 0,
          zIndex: 22,
        }}
      >
        Drop your ETH wallet, Telegram &amp; X to claim.
      </p>
    </>
  );

  return (
    <section
      className="hero-stage"
      aria-label="Zach Christmas Present NFT Giveaway Hero"
      data-testid="hero-section"
    >
      {/* Desktop Pinned Nav (--n scaling) */}
      <header ref={navRef} className="hero-nav-desktop">
        <a
          href="#"
          className="hero-nav-logo"
          aria-label="Zach Christmas Present Home"
        >
          <SixPetalFlower className="w-full h-full" />
        </a>

        <nav className="hero-nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} className="hero-nav-link">
              {item.label}
            </a>
          ))}
        </nav>

        <a
          href="#claim"
          onClick={(e) => {
            e.preventDefault();
            onStartClaim();
          }}
          className="hero-nav-x"
          aria-label="Enter X handle to claim"
          title="Drop your X handle to enter"
        >
          <XIcon className="w-[42%] h-[42%]" />
        </a>

        <button
          type="button"
          onClick={onStartClaim}
          className="hero-nav-pill cursor-pointer border-0"
        >
          Claim Present
        </button>
      </header>

      {/* Desktop 1440x900 Exact Coordinate Frame */}
      <div className="hero-frame hero-desktop-only">
        <img
          src={HERO_PLATE_URL}
          alt="Floating grassy island with a waterfall above fluffy white clouds in a clear blue sky"
          referrerPolicy="no-referrer"
          className="hero-plate"
        />

        {!reduceMotion && (
          <video
            className="hero-video"
            src={HERO_VIDEO_URL}
            poster={HERO_PLATE_URL}
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
          />
        )}

        {/* Headline Block (Exact Coordinates) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 'calc(115 * var(--u))',
            transform: 'translateX(-50%)',
            width: 'calc(154 * var(--u))',
            height: 'calc(46 * var(--u))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 20,
          }}
        >
          <HighlighterLabel
            variant="compact"
            brushRef={topBrushRef}
            textRef={topTextRef}
            style={{ width: '100%', height: '100%' }}
            textStyle={{ fontSize: 'calc(38 * var(--u))' }}
          >
            Zach&apos;s
          </HighlighterLabel>
        </div>

        <h1
          ref={headlineRef}
          className="hero-headline"
          style={{
            position: 'absolute',
            left: '50%',
            top: 'calc(140 * var(--u))',
            transform: 'translateX(-50%)',
            fontSize: 'calc(103 * var(--u))',
            margin: 0,
            zIndex: 18,
          }}
        >
          Christmas Present
        </h1>

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 'calc(241 * var(--u))',
            transform: 'translateX(-50%)',
            width: 'calc(184 * var(--u))',
            height: 'calc(46 * var(--u))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 20,
          }}
        >
          <HighlighterLabel
            variant="wide"
            brushRef={botBrushRef}
            textRef={botTextRef}
            style={{ width: '100%', height: '100%' }}
            textStyle={{ fontSize: 'calc(38 * var(--u))' }}
          >
            No Cost!
          </HighlighterLabel>
        </div>

        <p
          ref={sublineRef}
          style={{
            position: 'absolute',
            left: '50%',
            top: 'calc(312 * var(--u))',
            transform: 'translateX(-50%)',
            fontSize: 'calc(17.2 * var(--u))',
            lineHeight: 'calc(24.5 * var(--u))',
            color: '#ffffff',
            textAlign: 'center',
            fontWeight: 500,
            margin: 0,
            whiteSpace: 'nowrap',
            textShadow: '0 2px 12px rgba(17, 77, 134, 0.28)',
            zIndex: 19,
          }}
        >
          Drop your ETH wallet, Telegram, and X — Zach is
          <br />
          gifting hand-picked Ethereum NFTs this Christmas.
        </p>

        {renderIslandInteractiveLayer()}
      </div>

      {/* Mobile Layout (<= 820px): Compact Nav + Copy in Flow + Cropped 100vw/720 Island Frame */}
      <div className="hero-mobile-shell">
        <header className="flex items-center justify-between px-4 pt-4 pb-2">
          <a
            href="#"
            className="w-10 h-10 inline-flex items-center justify-center shrink-0"
            aria-label="Zach Christmas Present Home"
          >
            <SixPetalFlower className="w-9 h-9" />
          </a>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onStartClaim}
              className="h-10 px-4 rounded-full bg-white text-[#161c08] text-sm font-semibold shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Claim Present
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="w-10 h-10 rounded-full bg-white/25 border border-white/45 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="mx-4 mt-1 mb-2 rounded-2xl bg-white/95 backdrop-blur-md p-3 shadow-lg flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-semibold text-[#132236] hover:bg-sky-50"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <div className="px-5 pt-4 pb-2 text-center flex flex-col items-center">
          <HighlighterLabel
            inline
            variant="compact"
            style={{ padding: '4px 14px' }}
            textStyle={{ fontSize: '22px' }}
          >
            Zach&apos;s
          </HighlighterLabel>

          <h1
            className="font-display-serif text-white text-[44px] leading-[1.04] mt-2 mb-1.5"
            style={{
              WebkitTextStroke: '0.6px #ffffff',
              textShadow: '0 3px 16px rgba(17, 77, 134, 0.25)',
            }}
          >
            Christmas Present
          </h1>

          <HighlighterLabel
            inline
            variant="wide"
            style={{ padding: '4px 16px' }}
            textStyle={{ fontSize: '22px' }}
          >
            No Cost!
          </HighlighterLabel>

          <p className="mt-3 text-white text-[14.5px] leading-[1.45] max-w-[330px] font-medium drop-shadow-[0_1px_6px_rgba(17,77,134,0.28)]">
            Drop your ETH wallet, Telegram, and X — Zach is gifting hand-picked Ethereum NFTs this Christmas.
          </p>
        </div>

        {/* Same 1440x900 frame scaled to 100vw/720, cropped around the island */}
        <div className="hero-mobile-island-crop">
          <div className="hero-mobile-top-fade" aria-hidden="true" />
          <div className="hero-frame-mobile">
            <img
              src={HERO_PLATE_URL}
              alt="Floating island with four Christmas NFT art cards"
              referrerPolicy="no-referrer"
              className="hero-plate"
            />
            {!reduceMotion && (
              <video
                className="hero-video"
                src={HERO_VIDEO_URL}
                poster={HERO_PLATE_URL}
                autoPlay
                loop
                muted
                playsInline
                aria-hidden="true"
              />
            )}
            {renderIslandInteractiveLayer()}
          </div>
        </div>
      </div>
    </section>
  );
}
