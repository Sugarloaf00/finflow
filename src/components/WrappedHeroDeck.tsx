import { useState } from 'react';
import { ArrowUpRight, Lock, Cloud, ShieldCheck } from 'lucide-react';
import {
  KingProteaIllustration,
  LedgerCardsIllustration,
  RandiMascot,
  TableMountainIllustration,
  VaultShieldIllustration,
} from './SouthAfricanArt';
import { formatZAR } from '../utils/finance';

interface WrappedHeroDeckProps {
  netWorth: number;
  monthlyCashflow: number;
  transactionCount: number;
  tfsaRemaining: number;
  keyVersion: number;
  isSignedIn: boolean;
  userDisplayName: string | null;
  onAddTransaction: () => void;
  onLockVault: () => void;
  onCloudAuthAction: () => void;
  onJumpToSection: (sectionId: string) => void;
}

interface DeckChapter {
  id: string;
  sectionId: string;
  titleLine1: string;
  titleLine2: string;
  ctaLabel: string;
  statLabel: string;
  statValue: string;
  halftoneClass: string;
  arrowBg: string;
  lipColor: string;
  renderArt: () => React.ReactNode;
}

export function WrappedHeroDeck({
  netWorth,
  monthlyCashflow,
  transactionCount,
  tfsaRemaining,
  keyVersion,
  isSignedIn,
  userDisplayName,
  onAddTransaction,
  onLockVault,
  onCloudAuthAction,
  onJumpToSection,
}: WrappedHeroDeckProps) {
  const [activeDeckIdx, setActiveDeckIdx] = useState(0);

  const chapters: DeckChapter[] = [
    {
      id: 'cashflow',
      sectionId: 'accounts-overview',
      titleLine1: 'ACCOUNTS &',
      titleLine2: 'CASHFLOW',
      ctaLabel: 'Explore 5 SA accounts',
      statLabel: 'Total Net Worth',
      statValue: formatZAR(netWorth),
      halftoneClass: 'rv-halftone-green',
      arrowBg: 'bg-[#86EFAC] text-[#030507]',
      lipColor: '#2EA859',
      renderArt: () => <TableMountainIllustration className="w-full h-full max-h-[210px]" />,
    },
    {
      id: 'ledger',
      sectionId: 'encrypted-ledger',
      titleLine1: 'ENCRYPTED',
      titleLine2: 'LEDGER',
      ctaLabel: `Inspect ${transactionCount} entries`,
      statLabel: 'December Cashflow',
      statValue: formatZAR(monthlyCashflow, { signed: true }),
      halftoneClass: 'rv-halftone-blue',
      arrowBg: 'bg-[#93C5FD] text-[#030507]',
      lipColor: '#1A73E8',
      renderArt: () => <LedgerCardsIllustration className="w-full h-full max-h-[210px]" />,
    },
    {
      id: 'tfsa',
      sectionId: 'budgets-tfsa',
      titleLine1: 'STOKVEL &',
      titleLine2: 'SARS TFSA',
      ctaLabel: 'Plan FY 2026/27 room',
      statLabel: 'TFSA Room Left',
      statValue: formatZAR(tfsaRemaining),
      halftoneClass: 'rv-halftone-gold',
      arrowBg: 'bg-[#FDE68A] text-[#030507]',
      lipColor: '#FFB81C',
      renderArt: () => <KingProteaIllustration className="w-full h-full max-h-[210px]" />,
    },
    {
      id: 'vault',
      sectionId: 'security-vault',
      titleLine1: 'BANK-LEVEL',
      titleLine2: 'VAULT',
      ctaLabel: 'Audit AES-256-GCM',
      statLabel: 'Key Rotation',
      statValue: `v${keyVersion} · 310k PBKDF2`,
      halftoneClass: 'rv-halftone-red',
      arrowBg: 'bg-[#FCA5A5] text-[#030507]',
      lipColor: '#DE3831',
      renderArt: () => <VaultShieldIllustration className="w-full h-full max-h-[210px]" />,
    },
  ];

  const activeChapter = chapters[activeDeckIdx];
  const remainingChapters = chapters.filter((_, i) => i !== activeDeckIdx);

  const selectDeckCard = (index: number) => {
    const docWithVt = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (typeof docWithVt.startViewTransition === 'function') {
      docWithVt.startViewTransition(() => setActiveDeckIdx(index));
    } else {
      setActiveDeckIdx(index);
    }
  };

  return (
    <section id="top" className="relative overflow-hidden">
      {/* Hero Banner directly echoing chrome.dev/css-wrapped-2026 */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Graphic Title Lockup + Copy */}
          <div className="lg:col-span-7 space-y-6">
            {/* Layered Graphic Title Badges matching CSS WRAPPED 2026 */}
            <div className="inline-flex flex-col items-start select-none" aria-label="RandVault 2026">
              <div className="flex items-center gap-2.5 -mb-2 z-20 ml-3">
                <span className="inline-block px-5 py-1 rounded-full bg-[#34A853] text-[#030507] border-2 border-[#030507] font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  RAND
                </span>
                <span className="text-xs font-mono-num font-bold text-[var(--rv-ink-muted)]">
                  ZAR · RSA
                </span>
              </div>
              <div className="relative z-10 px-6 sm:px-8 py-2.5 bg-[#1A73E8] text-white border-2 border-[#030507] font-display text-4xl sm:text-6xl font-extrabold tracking-tight uppercase">
                VAULT
              </div>
              <div className="flex items-center gap-3 -mt-2.5 ml-auto mr-0 sm:-mr-6 z-20">
                <span className="rv-stepped-badge inline-block px-5 py-1.5 bg-[#FFB81C] text-[#030507] font-display text-xl sm:text-2xl font-extrabold tracking-wider">
                  2026
                </span>
              </div>
            </div>

            <div className="space-y-3 max-w-2xl">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[var(--rv-ink)]">
                Give a big hand to bank-grade Mzansi money control.
              </h1>
              <p className="text-base sm:text-lg text-[var(--rv-ink-muted)] leading-relaxed">
                Track FNB, Capitec, Discovery, and EasyEquities balances, SARS TFSA allowances, and
                Stokvel contributions with client-side AES-256-GCM encryption and interactive CSS
                Wrapped 2026 components.
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-num text-[var(--rv-ink-muted)] pt-1">
                <span>AES-256-GCM Zero-Knowledge</span>
                <span aria-hidden="true">·</span>
                <span>PBKDF2 310,000 rounds</span>
                <span aria-hidden="true">·</span>
                <span>SARS FY 2026/27</span>
                <span aria-hidden="true">·</span>
                <span>POPIA Privacy First</span>
              </div>
            </div>

            {/* Primary CTA (Button-in-Button trailing icon) + Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onAddTransaction}
                className="group inline-flex items-center gap-3 pl-6 pr-2 py-2 rounded-full bg-[#030507] dark:bg-[#FFB81C] text-white dark:text-[#030507] border-2 border-[var(--rv-border)] font-display font-bold text-sm active:scale-[0.98] transition-transform duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>Add ZAR Entry</span>
                <span className="w-8 h-8 rounded-full bg-[#34A853] dark:bg-[#030507] text-[#030507] dark:text-[#FFB81C] inline-flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                  <ArrowUpRight className="w-4 h-4" strokeWidth={2.25} />
                </span>
              </button>

              <button
                type="button"
                onClick={onCloudAuthAction}
                className="inline-flex items-center gap-2 px-5 h-12 rounded-full border-2 border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] font-semibold text-sm text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Cloud className="w-4 h-4 text-[#1A73E8]" strokeWidth={2} />
                <span>{isSignedIn ? `Cloud Sync: ${userDisplayName ?? 'Active'}` : 'Sync to Cloud'}</span>
              </button>

              <button
                type="button"
                onClick={onLockVault}
                className="inline-flex items-center gap-2 px-5 h-12 rounded-full border-2 border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] font-semibold text-sm text-[var(--rv-ink)] hover:border-[#DE3831] hover:text-[#DE3831] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-4 h-4" strokeWidth={2} />
                <span>Lock Vault</span>
              </button>
            </div>
          </div>

          {/* Right: Mascot + Stacked Split-Color Deck matching ref-css-wrapped-s3.png */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[540px]">
              {/* Mascot & Quick Deck Selector Strip */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2.5">
                  <RandiMascot locked={false} className="w-14 h-14 shrink-0" />
                  <div className="text-xs leading-snug">
                    <div className="font-display font-extrabold text-[var(--rv-ink)] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#007749]" strokeWidth={2.25} />
                      <span>Vault Unlocked Locally</span>
                    </div>
                    <div className="text-[var(--rv-ink-muted)]">
                      Select a chapter card below to jump
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold text-[var(--rv-ink-muted)]">
                  0{activeDeckIdx + 1} / 0{chapters.length}
                </span>
              </div>

              {/* Active Split-Color Stacked Card (Exact CSS Wrapped 2026 Split Card!) */}
              <div className="relative pb-9">
                <div
                  className="rv-view-panel relative z-30 rounded-[1.5rem] border-2 border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] overflow-hidden grid grid-cols-1 sm:grid-cols-12 min-h-[240px]"
                >
                  {/* Left half: Bold italic title + metric + circular arrow button */}
                  <div className="sm:col-span-6 p-6 flex flex-col justify-between bg-[var(--rv-surface-elevated)]">
                    <div>
                      <h2 className="font-display italic font-extrabold text-2xl sm:text-[1.65rem] leading-[1.06] tracking-tight text-[var(--rv-ink)]">
                        {activeChapter.titleLine1}
                        <br />
                        {activeChapter.titleLine2}
                      </h2>
                      <div className="mt-4">
                        <div className="text-xs text-[var(--rv-ink-muted)]">
                          {activeChapter.statLabel}
                        </div>
                        <div className="font-mono-num text-lg font-bold text-[var(--rv-ink)] mt-0.5">
                          {activeChapter.statValue}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onJumpToSection(activeChapter.sectionId)}
                      className="group mt-5 inline-flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className={`w-10 h-10 rounded-full border-2 border-[#030507] inline-flex items-center justify-center shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${activeChapter.arrowBg}`}
                      >
                        <ArrowUpRight className="w-5 h-5" strokeWidth={2.25} />
                      </span>
                      <span className="font-display font-bold text-xs text-[var(--rv-ink)] group-hover:underline">
                        {activeChapter.ctaLabel}
                      </span>
                    </button>
                  </div>

                  {/* Right half: Halftone SA color block + custom SVG art */}
                  <div
                    className={`sm:col-span-6 p-4 flex items-center justify-center border-t-2 sm:border-t-0 sm:border-l-2 border-[var(--rv-border)] ${activeChapter.halftoneClass}`}
                  >
                    {activeChapter.renderArt()}
                  </div>
                </div>

                {/* Physical Stacked Card Lips underneath (Clean CSS Wrapped 2026 split-color depth) */}
                {remainingChapters.map((chap, stackPos) => {
                  const insetPx = (stackPos + 1) * 10;
                  const topOffsetPx = (stackPos + 1) * 11;
                  return (
                    <div
                      key={chap.id}
                      aria-hidden="true"
                      style={{
                        left: `${insetPx}px`,
                        right: `${insetPx}px`,
                        bottom: `${28 - topOffsetPx}px`,
                        zIndex: 20 - stackPos,
                      }}
                      className="pointer-events-none absolute h-8 rounded-b-[1.25rem] border-2 border-[var(--rv-border)] overflow-hidden grid grid-cols-2"
                    >
                      <span className="bg-[var(--rv-surface-elevated)] h-full" />
                      <span
                        className="h-full border-l-2 border-[var(--rv-border)]"
                        style={{ backgroundColor: chap.lipColor }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Accessible Deck Chapter Switcher */}
              <div
                role="tablist"
                aria-label="Featured RandVault chapters"
                className="mt-4 grid grid-cols-4 gap-2"
              >
                {chapters.map((chap, idx) => {
                  const active = idx === activeDeckIdx;
                  const shortLabels = ['Accounts', 'Ledger', 'TFSA', 'Vault'];
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show ${chap.titleLine1} ${chap.titleLine2} card`}
                      onClick={() => selectDeckCard(idx)}
                      className={`h-9 px-2 rounded-full border-2 text-xs font-display font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[var(--rv-border)] bg-[#030507] text-white dark:bg-[#FFB81C] dark:text-[#030507]'
                          : 'border-[var(--rv-hairline)] bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] hover:border-[var(--rv-border)] hover:text-[var(--rv-ink)]'
                      }`}
                    >
                      {shortLabels[idx]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CSS Wrapped 2026 Scrolling Marquee Ribbon */}
      <div
        aria-hidden="true"
        className="border-y-2 border-[var(--rv-border)] bg-[#030507] text-white py-3 overflow-hidden select-none"
      >
        <div className="rv-marquee-track gap-8 items-center">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center gap-8 whitespace-nowrap font-display text-sm font-extrabold tracking-wide uppercase">
              <span>RandVault 2026</span>
              <span className="text-[#FFB81C]">◆</span>
              <span>South African Rand (ZAR)</span>
              <span className="text-[#34A853]">◆</span>
              <span>AES-256-GCM Zero-Knowledge</span>
              <span className="text-[#1A73E8]">◆</span>
              <span>SARS FY 2026/27</span>
              <span className="text-[#DE3831]">◆</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
