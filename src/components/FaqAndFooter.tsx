import { useState } from 'react';
import { ChevronDown, ShieldCheck } from 'lucide-react';

interface FaqAndFooterProps {
  onOpenOrganizer: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'Does claiming a Christmas NFT cost any gas or ETH?',
    a: 'No. You never connect your wallet or sign a transaction. Zach pays 100% of the Ethereum transfer gas when sending your NFT to the public 0x address you submit.',
  },
  {
    q: 'Why do you ask for my Telegram username and X handle?',
    a: 'Zach uses Telegram and X to verify real people, prevent duplicate bot entries, and send you a quick message with your Etherscan transaction link once your present is sent.',
  },
  {
    q: 'Are these real OpenSea collectibles?',
    a: 'Yes. The Vault connects directly to OpenSea v2 API metadata on the server so you can inspect contract addresses, token IDs, and traits before picking your preferred NFT.',
  },
  {
    q: 'Can I submit more than one wallet address?',
    a: 'Each Ethereum address can claim one Christmas present ticket so as many people as possible receive a gift this holiday season.',
  },
];

export function FaqAndFooter({ onOpenOrganizer }: FaqAndFooterProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <>
      <section
        id="qa"
        aria-labelledby="qa-heading"
        className="bg-[#f4f9ff] py-20 px-5 sm:px-8 border-t border-slate-200/70"
      >
        <div className="max-w-[820px] mx-auto">
          <h2
            id="qa-heading"
            className="font-display-serif text-[32px] sm:text-[38px] text-[#132236] text-center"
          >
            Questions &amp; Answers
          </h2>

          <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-[15.5px] font-semibold text-[#132236]">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 pr-8 text-[14.5px] leading-relaxed text-slate-600">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 py-10 px-5 sm:px-8">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2 text-[#132236] font-semibold">
            <span className="font-display-serif text-[19px]">Zach Christmas Present</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-xs font-normal text-slate-500">Holiday NFT Giveaway</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[13px]">
            <a href="#vault" className="hover:text-[#132236]">
              Vault
            </a>
            <a href="#claim" className="hover:text-[#132236]">
              Claim Gift
            </a>
            <a href="#winners" className="hover:text-[#132236]">
              Recent Claims
            </a>
            <button
              type="button"
              onClick={onOpenOrganizer}
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#132236] font-medium cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Zach&apos;s Host List
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
