import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  Unlock,
  X,
} from 'lucide-react';
import mountainHorizonImg from '../assets/images/finflow_sa_mountain_horizon.webp';
import capeBotanicalImg from '../assets/images/landing_cape_botanical_vignette.webp';
import categorySugarbirdImg from '../assets/images/category_sugarbird_basket.webp';
import goalsPenguinsImg from '../assets/images/goals_penguins_signpost.webp';
import type { SouthAfricanBankCode } from '../types/finance';
import { DEFAULT_SA_TAX_RULES } from '../config/saTaxRules';
import { TermsAndConditionsModal } from './TermsAndConditionsModal';
import { useI18n } from '../utils/i18n';
import {
  NdebeleBeadStrip,
  ProteaCornerSprig,
  SidebarBrandEmblem,
} from './BotanicalIllustrations';
import { BankBadgeIcon } from './SouthAfricanArt';

export interface LandingPageProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onStartDemo?: () => Promise<void>;
}

const TFSA_ANNUAL_LABEL = `R ${DEFAULT_SA_TAX_RULES.tfsaAnnualLimit.toLocaleString('en-US')}`;
const TFSA_LIFETIME_LABEL = `R ${DEFAULT_SA_TAX_RULES.tfsaLifetimeLimit.toLocaleString('en-US')}`;
const TFSA_PENALTY_LABEL = `${Math.round(DEFAULT_SA_TAX_RULES.tfsaPenaltyRate * 100)}%`;

const NAV_LINKS = [
  { href: '#proof', label: 'Proof' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#benefits', label: 'Benefits' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
] as const;

const ALL_SA_BANKS: { code: SouthAfricanBankCode; name: string }[] = [
  { code: 'fnb', name: 'FNB' },
  { code: 'capitec', name: 'Capitec' },
  { code: 'standard', name: 'Standard Bank' },
  { code: 'absa', name: 'Absa' },
  { code: 'nedbank', name: 'Nedbank' },
  { code: 'discovery', name: 'Discovery Bank' },
  { code: 'tymebank', name: 'TymeBank' },
  { code: 'easyequities', name: 'EasyEquities' },
];

const HERO_CASHFLOW_BARS = [
  { month: 'Jul', incomeH: 58, spendH: 44 },
  { month: 'Aug', incomeH: 62, spendH: 42 },
  { month: 'Sep', incomeH: 55, spendH: 48 },
  { month: 'Oct', incomeH: 68, spendH: 46 },
  { month: 'Nov', incomeH: 74, spendH: 45 },
  { month: 'Dec', incomeH: 86, spendH: 49 },
] as const;

const HERO_SAMPLE_ROWS = [
  { merchant: 'Monthly Salary', meta: 'Day 25 · Income', amount: '+R 42,500', tone: 'positive' as const },
  { merchant: 'Woolworths Food', meta: 'Groceries · 02 Dec', amount: '−R 1,420', tone: 'neutral' as const },
  { merchant: 'Satrix MSCI World', meta: 'SARS TFSA · 01 Dec', amount: '+R 3,000', tone: 'tfsa' as const },
] as const;

const PROOF_FACTS = [
  {
    figure: '8 SA banks',
    detailKey: 'CSV statement parsers for FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery, TymeBank, and EasyEquities.',
  },
  {
    figure: TFSA_ANNUAL_LABEL,
    detailKey: '2026/27 SARS annual tax-free savings cap tracked alongside the {lifetime} lifetime limit.',
    vars: { lifetime: TFSA_LIFETIME_LABEL },
  },
  {
    figure: '25th or 20th',
    detailKey: 'Custom payday budget windows (25th, 20th, 15th, or 1st) so mid-month debit orders never skew your month.',
  },
  {
    figure: '0 passwords',
    detailKey: 'No screen-scraping bots and no bank PINs requested. Your vault encrypts locally with AES-256-GCM.',
  },
] as const;

type BankPreviewKey = 'fnb' | 'capitec' | 'discovery' | 'easyequities';

const BANK_PREVIEWS: Record<
  BankPreviewKey,
  {
    label: string;
    account: string;
    currency: string;
    balance: string;
    skippedDuplicates: number;
    rows: { merchant: string; category: string; date: string; amount: string; positive?: boolean }[];
  }
> = {
  fnb: {
    label: 'FNB',
    account: 'FNB Premier Cheque',
    currency: 'ZAR',
    balance: 'R 64,200.00',
    skippedDuplicates: 3,
    rows: [
      { merchant: 'Monthly Salary', category: 'Recurring income', date: '25 Nov', amount: '+R 42,500.00', positive: true },
      { merchant: 'Woolworths Food', category: 'Groceries', date: '02 Dec', amount: '−R 1,420.50' },
      { merchant: 'Afrihost Fibre', category: 'Day 01 debit order', date: '01 Dec', amount: '−R 899.00' },
    ],
  },
  capitec: {
    label: 'Capitec',
    account: 'Capitec Global One',
    currency: 'ZAR',
    balance: 'R 52,250.00',
    skippedDuplicates: 2,
    rows: [
      { merchant: 'Emergency Savings', category: 'Account transfer (neutral)', date: '26 Nov', amount: '+R 5,000.00', positive: true },
      { merchant: 'Engen Forecourt', category: 'Fuel & Transport', date: '04 Dec', amount: '−R 1,180.00' },
      { merchant: 'City Power Prepaid', category: 'Electricity & Utilities', date: '01 Dec', amount: '−R 950.00' },
    ],
  },
  discovery: {
    label: 'Discovery',
    account: 'Discovery Bank Suite',
    currency: 'ZAR',
    balance: 'R 19,840.00',
    skippedDuplicates: 4,
    rows: [
      { merchant: 'Vitality CashBack', category: 'Rewards', date: '01 Dec', amount: '+R 640.00', positive: true },
      { merchant: 'Checkers Sixty60', category: 'Groceries', date: '05 Dec', amount: '−R 785.00' },
      { merchant: 'Discovery Health', category: 'Day 25 debit order', date: '25 Nov', amount: '−R 3,450.00' },
    ],
  },
  easyequities: {
    label: 'EasyEquities',
    account: 'EasyEquities TFSA & USD',
    currency: 'ZAR / USD',
    balance: 'R 32,000.00',
    skippedDuplicates: 1,
    rows: [
      { merchant: 'Satrix MSCI World', category: 'SARS TFSA contribution', date: '01 Dec', amount: '+R 3,000.00', positive: true },
      { merchant: 'Vanguard S&P 500', category: 'USD Wallet', date: '01 Dec', amount: '+$ 180.00', positive: true },
      { merchant: 'Quarterly Dividend', category: 'Tax-free growth', date: '28 Nov', amount: '+R 412.80', positive: true },
    ],
  },
};

const PAYDAY_CYCLES = {
  '25': { window: '25 Nov to 24 Dec', status: '10 days left in cycle', safeToSpend: 'R 11,420.00' },
  '20': { window: '20 Nov to 19 Dec', status: '5 days left in cycle', safeToSpend: 'R 6,840.00' },
  '15': { window: '15 Nov to 14 Dec', status: 'Resets tomorrow', safeToSpend: 'R 3,180.00' },
  '1': { window: '01 Dec to 31 Dec', status: '17 days left in cycle', safeToSpend: 'R 18,320.00' },
} as const;

const RECURRING_SCHEDULE = [
  { day: 'Day 01', title: 'Afrihost Home Fibre', type: 'Auto-posted debit order', amount: '−R 899.00', positive: false },
  { day: 'Day 01', title: 'Bond / Rent Payment', type: 'Auto-posted debit order', amount: '−R 11,500.00', positive: false },
  { day: 'Day 25', title: 'Monthly Salary', type: 'Recurring income', amount: '+R 42,500.00', positive: true },
  { day: 'Day 25', title: 'Discovery Medical Aid', type: 'Auto-posted debit order', amount: '−R 3,450.00', positive: false },
] as const;

type WorkbenchStepId = 0 | 1 | 2;

const WORKBENCH_STEPS: {
  id: WorkbenchStepId;
  num: string;
  title: string;
  desc: string;
  vars?: Record<string, string | number>;
}[] = [
  {
    id: 0,
    num: '1',
    title: 'Drop a bank CSV statement or add an account',
    desc: 'Import exports from any major South African bank. Duplicate overlap rows are skipped automatically and local retailers are tagged on arrival.',
  },
  {
    id: 1,
    num: '2',
    title: 'Match your actual payday and monthly debit orders',
    desc: 'Pick the 25th, 20th, 15th, or 1st as your budget start date. Add rent, fibre, medical aid, and salary once so they post on schedule.',
  },
  {
    id: 2,
    num: '3',
    title: 'Track SARS tax-free room inside an encrypted vault',
    desc: "Monitor your {cap} annual TFSA cap before triggering SARS's {penalty} penalty, with every ledger row encrypted on your device.",
    vars: { cap: TFSA_ANNUAL_LABEL, penalty: TFSA_PENALTY_LABEL },
  },
];

const COMPARISON_ROWS: {
  topic: string;
  usual: string;
  finflow: string;
  vars?: Record<string, string | number>;
}[] = [
  {
    topic: 'Bank security',
    usual: 'Asks for your banking login or uses third-party screen-scraping bots.',
    finflow: 'Never asks for bank passwords. Uses standard CSV exports and local AES-256-GCM encryption.',
  },
  {
    topic: 'Payday timing',
    usual: 'Forces a 1st-to-31st calendar month even when salary lands on the 25th or 20th.',
    finflow: 'Custom 25th, 20th, 15th, or 1st budget cycles with a 5-minute payday checklist.',
  },
  {
    topic: 'Account transfers',
    usual: 'Counts moving money between Cheque and Savings as fake income and fake spending.',
    finflow: 'Matches internal transfers neutrally so your monthly spending total stays accurate.',
  },
  {
    topic: 'South African tax rules',
    usual: 'Built for US 401(k) or UK ISA rules with no SARS tax-year awareness.',
    finflow: 'Tracks the 2026/27 {annual} annual and {lifetime} lifetime TFSA caps plus RA tax-back estimates.',
    vars: { annual: TFSA_ANNUAL_LABEL, lifetime: TFSA_LIFETIME_LABEL },
  },
  {
    topic: 'Foreign income & exits',
    usual: 'Single currency or locked behind proprietary cloud databases.',
    finflow: '63 display currencies in Settings (ZAR, USD, EUR, GBP) and 1-click Excel CSV or JSON export.',
  },
];

const PRICING_FEATURES: { key: string; vars?: Record<string, string | number> }[] = [
  { key: 'Unlimited bank, credit card, bond & TFSA accounts' },
  { key: 'SA bank statement CSV import with duplicate detection' },
  { key: 'Automatic recurring debit orders & salary posting' },
  { key: '2026/27 SARS TFSA ({cap}), RA refund & debt payoff tools', vars: { cap: TFSA_ANNUAL_LABEL } },
  { key: 'Custom 25th, 20th, 15th & 1st payday windows + 63 currencies' },
  { key: 'Paystack SA card & Instant EFT billing with 1-click cancel' },
];

const FAQ_ITEMS: { q: string; a: string; vars?: Record<string, string | number> }[] = [
  {
    q: 'Do I have to give FinFlow my banking password?',
    a: 'Never. FinFlow does not use screen-scraping bots or ask for your banking PIN or login details. You import standard CSV statements from your bank app or add entries directly, while your vault stays encrypted with AES-256-GCM.',
  },
  {
    q: 'Which South African banks work with CSV import?',
    a: 'FinFlow parses statement exports from FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery Bank, TymeBank, and EasyEquities. Local merchants such as Woolworths, Checkers, Engen, Vodacom, and Eskom are categorized automatically.',
  },
  {
    q: 'How does the SARS Tax-Free Savings tracker work?',
    a: 'Every contribution you tag to a Tax-Free Savings Account counts against the {annual} annual SARS limit (effective 1 March 2026 for the 2026/27 tax year) and the {lifetime} lifetime cap, showing how much room remains before the {penalty} penalty applies.',
    vars: { annual: TFSA_ANNUAL_LABEL, lifetime: TFSA_LIFETIME_LABEL, penalty: TFSA_PENALTY_LABEL },
  },
  {
    q: 'How does billing work, and can I cancel anytime?',
    a: 'Subscriptions are billed in South Africa via Paystack using your debit card, credit card, or Instant EFT. Choose R 49 per month or R 490 per year (two months free). Cancel in one click from Settings with zero cancellation fees.',
  },
  {
    q: 'Can I export my data if I decide to leave?',
    a: 'Yes. Your financial history belongs to you. Download your complete ledger as an Excel-ready CSV spreadsheet or readable JSON backup in one click at any time.',
  },
  {
    q: 'Does FinFlow support USD, EUR, or GBP accounts?',
    a: 'Yes. Switch your display currency across 63 world currencies in Settings, including ZAR, USD, EUR, GBP, AUD, and CAD for remote income or offshore EasyEquities holdings.',
  },
];

export function LandingPage({ onOpenAuth, onStartDemo }: LandingPageProps) {
  const { t, tx, tCategory } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const [activeStep, setActiveStep] = useState<WorkbenchStepId>(0);
  const [selectedBank, setSelectedBank] = useState<BankPreviewKey>('fnb');
  const [payday, setPayday] = useState<'25' | '20' | '15' | '1'>('25');
  const [vaultEncryptedView, setVaultEncryptedView] = useState(false);
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [showTermsModal, setShowTermsModal] = useState(false);

  const activeBank = BANK_PREVIEWS[selectedBank];
  const activeCycle = PAYDAY_CYCLES[payday];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div
      id="top"
      className="min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex flex-col selection:bg-[#1F513F] selection:text-[#FFFDF8]"
    >
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-50 min-h-[44px] px-4 inline-flex items-center rounded-full bg-[#1F513F] text-[#FFFDF8] font-display text-xs font-semibold -translate-y-24 focus:translate-y-0 transition-transform motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
      >
        {tx('Skip to main content')}
      </a>

      {/* Sticky Top Navigation with Section Links & >=44x44px Touch Targets */}
      <header className="sticky top-0 z-40 bg-[var(--rv-canvas)]/95 backdrop-blur-md border-b border-[var(--rv-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2">
          <a
            href="#top"
            className="inline-flex items-center gap-2 min-h-[44px] pr-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] shrink-0"
          >
            <SidebarBrandEmblem className="w-10 h-9" />
            <div>
              <span className="block font-display text-[17px] sm:text-lg font-bold tracking-[-0.03em] leading-none text-[var(--rv-ink)]">
                FinFlow
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-[#575046] dark:text-[#C5BDAE] mt-0.5">
                {tx('Simple Money')}
              </span>
            </div>
          </a>

          <nav aria-label="Page sections" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="h-11 px-3.5 inline-flex items-center rounded-full text-sm font-medium text-[#575046] dark:text-[#C5BDAE] hover:text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
              >
                {link.label === 'How it works'
                  ? t.howItWorks
                  : link.label === 'Pricing'
                    ? t.pricing
                    : tx(link.label)}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close page sections menu' : 'Open page sections menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="landing-mobile-sections"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-11 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[var(--rv-ink)] inline-flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="h-11 px-3 sm:px-4 rounded-full text-xs sm:text-sm font-display font-semibold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              {t.signIn}
            </button>

            <button
              type="button"
              data-testid="landing-nav-cta"
              onClick={() => onOpenAuth('register')}
              className="group inline-flex items-center gap-2 pl-3.5 sm:pl-4 pr-1.5 h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs sm:text-sm font-display font-semibold hover:bg-[#184132] transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <span className="sm:hidden">{t.signUp}</span>
              <span className="hidden sm:inline">{t.startYourAccount}</span>
              <span className="w-8 h-8 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-200 motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="landing-mobile-sections"
            aria-label="Mobile page sections"
            className="lg:hidden border-t border-[var(--rv-hairline)] bg-[var(--rv-surface-elevated)] px-4 py-2"
          >
            <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-5 gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3 rounded-xl inline-flex items-center text-sm font-display font-semibold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                >
                  {link.label === 'How it works'
                    ? t.howItWorks
                    : link.label === 'Pricing'
                      ? t.pricing
                      : tx(link.label)}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {/* 1. HERO — Asymmetric 5/7 Split Studio: Offer, Audience, Action & Live Product UI Above the Fold */}
        <section className="relative pt-7 sm:pt-10 overflow-hidden">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-9 items-center">
            {/* Left Column (5 cols): What It Is, Who It's For, Supported SA Banks & Main Action */}
            <div className="lg:col-span-5 space-y-5">
              <h1 className="font-display text-[2rem] sm:text-[2.6rem] lg:text-[2.85rem] font-bold tracking-[-0.03em] leading-[1.09] text-balance text-[var(--rv-ink)]">
                {tx('See your real balance across all your')}{' '}
                <span className="text-[#1F513F] dark:text-[#6EE7B7]">
                  {tx('South African banks.')}
                </span>
              </h1>

              <p className="text-[15px] sm:text-base text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty max-w-[54ch]">
                {tx(
                  'Personal finance tracker for South African households and multi-currency earners. Import bank CSV statements, align budgets to your 25th or 20th payday, and track your {cap} SARS tax-free cap without sharing your banking password.',
                  { cap: TFSA_ANNUAL_LABEL }
                )}
              </p>

              <ul
                aria-label="Supported South African banks"
                className="flex flex-wrap items-center gap-2 pt-0.5"
              >
                {ALL_SA_BANKS.map((b) => (
                  <li key={b.code} className="list-none">
                    <BankBadgeIcon bank={b.code} eager className="w-8 h-8 sm:w-9 sm:h-9" />
                  </li>
                ))}
              </ul>

              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    data-testid="landing-hero-start-btn"
                    onClick={() => onOpenAuth('register')}
                    className="group inline-flex items-center gap-3 pl-5 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-semibold hover:bg-[#184132] transition-colors motion-reduce:transition-none shadow-[0_12px_24px_-12px_rgba(31,81,63,0.6)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                  >
                    <span>{t.startYourAccount}</span>
                    <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-200 motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                    </span>
                  </button>

                  {onStartDemo && (
                    <button
                      type="button"
                      data-testid="landing-demo-btn"
                      onClick={() => void onStartDemo()}
                      className="group inline-flex items-center gap-1.5 h-12 px-3.5 rounded-full text-sm font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[var(--rv-surface)] underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                    >
                      <span>{t.tryLiveDemo}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 motion-reduce:transition-none group-hover:translate-x-0.5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-[#575046] dark:text-[#C5BDAE] text-pretty">
                  {tx('R 49/mo or R 490/yr via Paystack · Cancel in one click · Full Excel export')}
                </p>
              </div>
            </div>

            {/* Right Column (7 cols): Real Product UI Visible Above the Fold (Single Ledger Surface, Zero Nested Cards) */}
            <div className="lg:col-span-7 relative">
              <ProteaCornerSprig
                variant="top-right"
                className="hidden sm:block absolute -top-8 -right-4 w-28 h-22 z-20"
              />

              <div className="relative z-10 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] overflow-hidden">
                  <NdebeleBeadStrip
                    orientation="horizontal"
                    className="!rounded-none !border-x-0 !border-t-0"
                  />

                  {/* Snapshot Top Bar */}
                  <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-[var(--rv-surface-elevated)]">
                    <div>
                      <div className="text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                        {t.greeting}
                      </div>
                      <div className="font-display text-lg sm:text-xl font-bold text-[var(--rv-ink)] tracking-tight">
                        {t.moneySnapshot}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="hidden sm:inline-flex items-center px-3 h-8 rounded-full bg-[#E2EFE7] dark:bg-[#1F513F]/35 text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                        25 Nov to 24 Dec
                      </span>

                      <button
                        type="button"
                        aria-pressed={blurred}
                        onClick={() => setBlurred((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3.5 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                      >
                        {blurred ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                            <span>{tx('Show figures')}</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-[#575046] dark:text-[#C5BDAE]" />
                            <span>{tx('Hide figures')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 4-Metric Hairline Ledger Row (No Card-Inside-Card Boxes) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--rv-hairline)] border-y border-[var(--rv-hairline)] bg-[var(--rv-surface)]/45">
                    {[
                      { dot: 'bg-[#1F513F]', label: t.kpiTotalBalance, value: 'R 148,450', sub: '4 accounts' },
                      { dot: 'bg-[#DDA234]', label: tx('Money in'), value: 'R 42,500', sub: '+12% vs 6M' },
                      { dot: 'bg-[#D65572]', label: tx('Money out'), value: 'R 24,180', sub: '+R 18,320' },
                      { dot: 'bg-[#2B629E]', label: t.kpiTaxFreeLeft, value: 'R 28,000', sub: '/ R 46,000' },
                    ].map((kpi) => (
                      <div key={kpi.label} className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#575046] dark:text-[#C5BDAE]">
                          <span aria-hidden="true" className={`w-2 h-2 rounded-full ${kpi.dot}`} />
                          <span>{kpi.label}</span>
                        </div>
                        <div
                          className={`font-mono-num text-base sm:text-[17px] font-bold text-[var(--rv-ink)] mt-1 transition-[filter] duration-200 motion-reduce:transition-none ${
                            blurred ? 'blur-[7px] select-none' : ''
                          }`}
                        >
                          {kpi.value}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#575046] dark:text-[#C5BDAE] mt-0.5">
                          {kpi.sub}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Lower Split: 6-Month Cashflow Chart + Auto-Tagged Statement Rows */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-[var(--rv-hairline)] bg-[var(--rv-surface-elevated)]">
                    <div className="sm:col-span-7 p-4 sm:p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-display text-xs sm:text-[13px] font-bold text-[var(--rv-ink)]">
                          {tx('Money in vs money out')} · 6M
                        </span>
                        <span className="text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                          Saved 43% (+R 18.3k)
                        </span>
                      </div>

                      <div className="relative h-32 flex items-end justify-between gap-2.5 pt-4 px-1 border-b border-[var(--rv-hairline)]">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-[46%] border-t border-dashed border-[#B5893A]/75"
                        />
                        {HERO_CASHFLOW_BARS.map((bar) => (
                          <div key={bar.month} className="flex-1 flex flex-col items-center h-full justify-end">
                            <div className="w-full flex items-end justify-center gap-1 h-full">
                              <span
                                style={{ height: `${bar.incomeH}%` }}
                                className="w-2.5 sm:w-3 rounded-t-md bg-[#1F513F]"
                              />
                              <span
                                style={{ height: `${bar.spendH}%` }}
                                className="w-2.5 sm:w-3 rounded-t-md bg-[#D65572]"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between px-1 pt-1.5 text-[11px] font-mono-num text-[#575046] dark:text-[#C5BDAE]">
                        {HERO_CASHFLOW_BARS.map((bar) => (
                          <span key={bar.month} className="flex-1 text-center">
                            {bar.month}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="sm:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="font-display font-bold text-[var(--rv-ink)]">
                            {tx('Auto-tagged CSV rows')}
                          </span>
                          <span className="font-mono-num text-[11px] text-[#1F513F] dark:text-[#6EE7B7]">
                            FNB · Capitec
                          </span>
                        </div>

                        <div className="divide-y divide-[var(--rv-hairline)]">
                          {HERO_SAMPLE_ROWS.map((row) => (
                            <div key={row.merchant} className="py-2 flex items-center justify-between gap-2 text-xs">
                              <div className="min-w-0">
                                <div className="font-semibold text-[var(--rv-ink)] truncate">
                                  {row.merchant}
                                </div>
                                <div className="text-[11px] text-[#575046] dark:text-[#C5BDAE]">
                                  {row.meta}
                                </div>
                              </div>
                              <span
                                className={`font-mono-num font-semibold shrink-0 transition-[filter] duration-200 motion-reduce:transition-none ${
                                  blurred ? 'blur-[6px] select-none' : ''
                                } ${
                                  row.tone === 'positive'
                                    ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                                    : row.tone === 'tfsa'
                                      ? 'text-[#2B629E] dark:text-[#7DD3FC]'
                                      : 'text-[var(--rv-ink)]'
                                }`}
                              >
                                {row.amount}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--rv-hairline)]">
                        <div className="flex items-center justify-between text-[11px] font-mono-num mb-1.5">
                          <span className="font-semibold text-[var(--rv-ink)]">SARS TFSA 2026/27</span>
                          <span className="text-[#575046] dark:text-[#C5BDAE]">R 18k / R 46k</span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--rv-surface)] overflow-hidden">
                          <div className="h-full w-[39%] rounded-full bg-[#2B629E]" />
                        </div>
                      </div>
                    </div>
                  </div>
              </div>
            </div>
          </div>

          {/* Table Mountain Watercolor Horizon Band Below Hero Copy (Zero Overlap Behind Text) */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none mt-6 sm:mt-8 h-[130px] sm:h-[180px] w-full overflow-hidden opacity-75 dark:opacity-30"
            style={{
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 22%, black 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 22%, black 100%)',
            }}
          >
            <img
              src={mountainHorizonImg}
              alt=""
              width={1600}
              height={584}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-[center_58%]"
            />
          </div>
        </section>

        {/* 2. REAL PROOF — Verifiable Product Capabilities & South African Rule Coverage */}
        <section
          id="proof"
          aria-label="Product proof and capabilities"
          className="scroll-mt-20 border-y border-[var(--rv-border)] bg-[var(--rv-surface)]/75"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {PROOF_FACTS.map((fact) => (
              <div key={fact.figure} className="space-y-1.5">
                <div className="font-mono-num text-xl sm:text-2xl font-bold tracking-tight text-[#1F513F] dark:text-[#6EE7B7]">
                  {tx(fact.figure)}
                </div>
                <p className="text-xs sm:text-sm text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty">
                  {tx(fact.detailKey, 'vars' in fact ? fact.vars : undefined)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. HOW IT WORKS — Interactive 3-Step Workbench Shown With Actual FinFlow UI */}
        <section id="how-it-works" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-22">
          <div className="max-w-[62ch] space-y-2.5 mb-10">
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
              {tx('How FinFlow works from your first statement import')}
            </h2>
            <p className="text-sm sm:text-base text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty">
              {tx(
                'Select any step below to try the exact statement importer, payday cycle calculator, and encrypted SARS vault controls used inside the app.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
            {/* Step Selector List */}
            <div role="tablist" aria-label="How FinFlow works steps" className="lg:col-span-5 space-y-2.5">
              {WORKBENCH_STEPS.map((step) => {
                const active = activeStep === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    id={`workbench-tab-${step.id}`}
                    aria-selected={active}
                    aria-controls={`workbench-panel-${step.id}`}
                    onClick={() => setActiveStep(step.id)}
                    className={`w-full text-left p-4 sm:p-5 rounded-2xl border transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                      active
                        ? 'bg-[var(--rv-surface-elevated)] border-[#1F513F] dark:border-[#6EE7B7]'
                        : 'bg-[var(--rv-surface)]/55 border-[var(--rv-border)]/80 hover:bg-[var(--rv-surface)]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`w-8 h-8 rounded-full font-mono-num text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? 'bg-[#1F513F] text-[#FFFDF8]'
                            : 'bg-[var(--rv-surface-elevated)] text-[var(--rv-ink)] border border-[var(--rv-border)]'
                        }`}
                      >
                        {step.num}
                      </span>
                      <div className="space-y-1">
                        <span className="block font-display text-base font-bold text-[var(--rv-ink)]">
                          {tx(step.title)}
                        </span>
                        <span className="block text-xs sm:text-sm text-[#575046] dark:text-[#C5BDAE] leading-relaxed">
                          {tx(step.desc, step.vars)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live FinFlow UI Workbench Panel */}
            <div
              role="tabpanel"
              id={`workbench-panel-${activeStep}`}
              aria-labelledby={`workbench-tab-${activeStep}`}
              className="lg:col-span-7 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] overflow-hidden"
            >
                <NdebeleBeadStrip
                  orientation="horizontal"
                  className="!rounded-none !border-x-0 !border-t-0"
                />

                {activeStep === 0 && (
                  <div className="p-5 sm:p-7 space-y-5 bg-[var(--rv-surface-elevated)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preview bank statement">
                        {(Object.keys(BANK_PREVIEWS) as BankPreviewKey[]).map((key) => {
                          const active = selectedBank === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setSelectedBank(key)}
                              className={`px-4 h-11 rounded-full text-xs font-display font-semibold transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                                active
                                  ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                                  : 'bg-[var(--rv-surface)] text-[var(--rv-ink)] border border-[var(--rv-border)] hover:border-[#1F513F]'
                              }`}
                            >
                              {BANK_PREVIEWS[key].label}
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                        {activeBank.skippedDuplicates} overlap rows skipped
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-3 border-y border-[var(--rv-hairline)]">
                      <div className="flex items-center gap-3">
                        <BankBadgeIcon bank={selectedBank} className="w-9 h-9" />
                        <div>
                          <div className="font-display text-sm sm:text-base font-bold text-[var(--rv-ink)]">
                            {activeBank.account}
                          </div>
                          <div className="font-mono-num text-xs text-[#575046] dark:text-[#C5BDAE]">
                            Closing balance synced · {activeBank.currency}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-base sm:text-lg font-bold text-[var(--rv-ink)]">
                        {activeBank.balance}
                      </div>
                    </div>

                    <div className="divide-y divide-[var(--rv-hairline)]">
                      {activeBank.rows.map((r) => (
                        <div
                          key={r.merchant}
                          className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--rv-ink)] truncate">
                              {r.merchant}
                            </div>
                            <div className="text-xs text-[#575046] dark:text-[#C5BDAE]">
                              {tCategory(r.category)} · {r.date}
                            </div>
                          </div>
                          <span
                            className={`font-mono-num font-semibold shrink-0 ${
                              r.positive
                                ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                                : 'text-[var(--rv-ink)]'
                            }`}
                          >
                            {r.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="p-5 sm:p-7 space-y-5 bg-[var(--rv-surface-elevated)]">
                    <div className="space-y-2">
                      <span className="block text-xs font-display font-semibold text-[#575046] dark:text-[#C5BDAE]">
                        {tx('Choose your monthly payday reset date')}
                      </span>
                      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Payday cycle day">
                        {(['25', '20', '15', '1'] as const).map((d) => {
                          const active = payday === d;
                          return (
                            <button
                              key={d}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setPayday(d)}
                              className={`h-11 rounded-full text-xs font-display font-semibold transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                                active
                                  ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                                  : 'bg-[var(--rv-surface)] text-[var(--rv-ink)] border border-[var(--rv-border)] hover:border-[#1F513F]'
                              }`}
                            >
                              {d === '1' ? '1st' : `${d}th`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="py-3.5 border-y border-[var(--rv-hairline)] flex flex-wrap items-baseline justify-between gap-3">
                      <div>
                        <div className="font-mono-num text-xs sm:text-sm font-semibold text-[var(--rv-ink)]">
                          Active window: {activeCycle.window}
                        </div>
                        <div className="text-xs font-semibold text-[#1F513F] dark:text-[#6EE7B7] mt-0.5">
                          {activeCycle.status}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-[#575046] dark:text-[#C5BDAE]">{tx('Safe to spend')}</div>
                        <div className="font-mono-num text-xl sm:text-2xl font-bold text-[var(--rv-ink)]">
                          {activeCycle.safeToSpend}
                        </div>
                      </div>
                    </div>

                    <div className="divide-y divide-[var(--rv-hairline)]">
                      {RECURRING_SCHEDULE.map((item) => (
                        <div
                          key={item.title}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--rv-surface)] text-[var(--rv-ink)] shrink-0">
                              {item.day}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display font-semibold text-[var(--rv-ink)] truncate">
                                {item.title}
                              </div>
                              <div className="text-xs text-[#575046] dark:text-[#C5BDAE]">{item.type}</div>
                            </div>
                          </div>
                          <span
                            className={`font-mono-num font-semibold shrink-0 ${
                              item.positive
                                ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                                : 'text-[var(--rv-ink)]'
                            }`}
                          >
                            {item.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="p-5 sm:p-7 space-y-5 bg-[var(--rv-surface-elevated)]">
                    <div className="space-y-2 pb-4 border-b border-[var(--rv-hairline)]">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-display text-sm sm:text-base font-bold text-[var(--rv-ink)]">
                          2026/27 SARS Tax-Free Savings Cap
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                          R 28,000 tax-free room left
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-[var(--rv-surface)] overflow-hidden">
                        <div className="h-full w-[39%] rounded-full bg-[#1F513F]" />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#575046] dark:text-[#C5BDAE]">
                        <span>Contributed: R 18,000 / {TFSA_ANNUAL_LABEL}</span>
                        <span>Lifetime cap: {TFSA_LIFETIME_LABEL} ({TFSA_PENALTY_LABEL} SARS excess penalty)</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                          {vaultEncryptedView ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {vaultEncryptedView
                              ? 'Cloud sync envelope (AES-256-GCM)'
                              : 'Decrypted locally on your device'}
                          </span>
                        </span>

                        <button
                          type="button"
                          aria-pressed={vaultEncryptedView}
                          onClick={() => setVaultEncryptedView((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-4 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                          <span>{vaultEncryptedView ? 'Show plain entry' : 'Inspect encrypted envelope'}</span>
                        </button>
                      </div>

                      <div className="rounded-xl bg-[var(--rv-surface)] px-4 py-3.5 font-mono-num text-xs leading-relaxed">
                        {vaultEncryptedView ? (
                          <div className="space-y-1 text-[#575046] dark:text-[#C5BDAE] break-all">
                            <div>
                              <span className="text-[#1F513F] dark:text-[#6EE7B7] font-semibold">iv:</span>{' '}
                              9f4a·c81e·72b0·d411
                            </div>
                            <div>
                              <span className="text-[#1F513F] dark:text-[#6EE7B7] font-semibold">cipher:</span>{' '}
                              e7b31a9c40f2d081c3a5…88d4a1b9c6e0
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 text-[var(--rv-ink)]">
                            <span>EasyEquities TFSA · Satrix MSCI World</span>
                            <span className="font-semibold text-[#1F513F] dark:text-[#6EE7B7] shrink-0">
                              +R 3,000.00
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </section>

        {/* 4. KEY BENEFITS — Concrete Comparison Ledger + South African Botanical Vignettes */}
        <section id="benefits" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-9">
            <div className="lg:col-span-7 space-y-2.5">
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
                {tx('Built for how money actually moves in South Africa')}
              </h2>
              <p className="text-sm sm:text-base text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty max-w-[60ch]">
                {tx(
                  'Global budget apps assume first-of-the-month paycheques and ask for live bank credentials. FinFlow is built around local statements, stokvels, debit orders, and SARS rules.'
                )}
              </p>
            </div>

            <div className="lg:col-span-5 flex items-center lg:justify-end gap-5">
              <img
                src={categorySugarbirdImg}
                alt="Cape Sugarbird perched beside a King Protea watercolor"
                width={200}
                height={124}
                loading="lazy"
                decoding="async"
                className="w-36 sm:w-44 h-auto object-contain select-none"
              />
              <img
                src={goalsPenguinsImg}
                alt="Boulders Beach penguins beside savings goal signposts"
                width={220}
                height={124}
                loading="lazy"
                decoding="async"
                className="w-40 sm:w-48 h-auto object-contain select-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] overflow-hidden">
              <div className="hidden md:grid md:grid-cols-12 px-6 py-3.5 bg-[var(--rv-surface)] border-b border-[var(--rv-hairline)] text-xs font-display font-bold text-[var(--rv-ink)]">
                <div className="md:col-span-3">{tx('What matters')}</div>
                <div className="md:col-span-4 text-[#575046] dark:text-[#C5BDAE]">
                  {tx('Spreadsheets & bank-login apps')}
                </div>
                <div className="md:col-span-5 text-[#1F513F] dark:text-[#6EE7B7]">
                  FinFlow {tx('Simple Money')}
                </div>
              </div>

              <div className="divide-y divide-[var(--rv-hairline)]">
                {COMPARISON_ROWS.map((row) => (
                  <div
                    key={row.topic}
                    className="p-5 sm:px-6 sm:py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start"
                  >
                    <div className="md:col-span-3 font-display text-sm font-bold text-[var(--rv-ink)]">
                      {tx(row.topic)}
                    </div>
                    <div className="md:col-span-4 text-xs sm:text-sm text-[#575046] dark:text-[#C5BDAE] leading-relaxed">
                      {tx(row.usual)}
                    </div>
                    <div className="md:col-span-5 text-xs sm:text-sm font-medium text-[var(--rv-ink)] leading-relaxed flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>{tx(row.finflow, row.vars)}</span>
                    </div>
                  </div>
                ))}
              </div>
          </div>
        </section>

        {/* 5. PRICING — Transparent Paystack Plan Before FAQ */}
        <section id="pricing" className="scroll-mt-20 max-w-3xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24 relative">
          <ProteaCornerSprig
            variant="top-right"
            className="hidden sm:block absolute -top-9 right-3 w-28 h-20 z-20"
          />

          <div className="relative z-10 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] shadow-[0_18px_38px_-20px_rgba(44,33,16,0.24)] overflow-hidden">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />
              <div className="p-6 sm:p-10 space-y-7 bg-[var(--rv-surface-elevated)]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--rv-ink)]">
                      {tx('One plan with every South African tool included')}
                    </h2>
                    <p className="text-sm text-[#575046] dark:text-[#C5BDAE]">
                      {tx('Billed in South Africa via Paystack with card or Instant EFT.')}
                    </p>
                  </div>

                  <div
                    role="group"
                    aria-label="Billing interval"
                    className="inline-flex p-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]"
                  >
                    {(['monthly', 'annual'] as const).map((mode) => {
                      const active = billing === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setBilling(mode)}
                          className={`px-4 h-11 rounded-full text-xs font-display font-semibold transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                            active
                              ? 'bg-[#1F513F] text-[#FFFDF8]'
                              : 'text-[var(--rv-ink)] hover:bg-[var(--rv-surface-elevated)]'
                          }`}
                        >
                          {mode === 'monthly' ? tx('Monthly') : tx('Annual (2 months free)')}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono-num text-4xl sm:text-5xl font-bold tracking-tight text-[var(--rv-ink)]">
                    {billing === 'annual' ? 'R 490' : 'R 49'}
                  </span>
                  <span className="text-sm text-[#575046] dark:text-[#C5BDAE]">
                    {billing === 'annual'
                      ? tx('per year (works out to R 40.83/month)')
                      : tx('per month')}
                  </span>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[var(--rv-ink)] pt-4 border-t border-[var(--rv-hairline)]">
                  {PRICING_FEATURES.map((feat) => (
                    <li key={feat.key} className="flex items-start gap-2.5 list-none">
                      <Check className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>{tx(feat.key, feat.vars)}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      data-testid="landing-pricing-start-btn"
                      onClick={() => onOpenAuth('register')}
                      className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-semibold text-sm hover:bg-[#184132] transition-colors motion-reduce:transition-none shadow-[0_12px_24px_-12px_rgba(31,81,63,0.6)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                    >
                      <span>{t.startYourAccount}</span>
                      <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-200 motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                      </span>
                    </button>

                    {onStartDemo && (
                      <button
                        type="button"
                        onClick={() => void onStartDemo()}
                        className="inline-flex items-center gap-1.5 h-12 px-3.5 text-sm font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[var(--rv-surface)] underline underline-offset-4 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                      >
                        <span>{t.tryLiveDemo}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[#575046] dark:text-[#C5BDAE] text-pretty">
                    {tx('Cancel in one click from Settings · No cancellation fees · Export to Excel & JSON anytime')}
                  </p>
                </div>
              </div>
          </div>
        </section>

        {/* 6. FAQ — Addressing Real Buyer Objections After Pricing */}
        <section id="faq" className="scroll-mt-20 max-w-3xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24">
          <div className="space-y-2 mb-8">
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
              {tx('Questions people ask before moving their budget')}
            </h2>
            <p className="text-sm sm:text-base text-[#575046] dark:text-[#C5BDAE]">
              {tx('Straight answers on privacy, bank CSV exports, SARS tax-free limits, and billing.')}
            </p>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.q}
                name="finflow-faq"
                className="group rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] overflow-hidden"
              >
                <summary className="min-h-[52px] flex items-center justify-between gap-4 px-5 py-3.5 font-display text-sm sm:text-base font-semibold text-[var(--rv-ink)] cursor-pointer list-none select-none hover:bg-[var(--rv-surface)]/70 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F513F]">
                  <span>{tx(item.q)}</span>
                  <ChevronDown className="w-4 h-4 text-[#575046] dark:text-[#C5BDAE] shrink-0 transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-4 pt-2 text-sm text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty border-t border-[var(--rv-hairline)]">
                  {tx(item.a, item.vars)}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* 7. FINAL CALL TO ACTION — Cape Coastal Watercolor Closing Band */}
        <section id="get-started" className="max-w-6xl mx-auto px-4 sm:px-8 pb-16 sm:pb-22">
          <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] overflow-hidden">
            <NdebeleBeadStrip
              orientation="horizontal"
              className="!rounded-none !border-x-0 !border-t-0"
            />
            <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
                    {tx('Put every bank balance, debit order, and SARS limit in one calm place.')}
                  </h2>
                  <p className="text-sm sm:text-base text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty max-w-[56ch]">
                    {tx(
                      'Create your private vault in two minutes, drop your latest South African bank CSV statement, and see your real safe-to-spend balance before next payday.'
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      data-testid="landing-final-cta"
                      onClick={() => onOpenAuth('register')}
                      className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-semibold hover:bg-[#184132] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                    >
                      <span>{t.startYourAccount}</span>
                      <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-200 motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                      </span>
                    </button>

                    {onStartDemo && (
                      <button
                        type="button"
                        onClick={() => void onStartDemo()}
                        className="inline-flex items-center gap-1.5 h-12 px-3.5 rounded-full text-sm font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[var(--rv-surface)] underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                      >
                        <span>{t.tryLiveDemo}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <img
                    src={capeBotanicalImg}
                    alt="Hand-painted Cape coastal watercolor with an African penguin, Ndebele basket, King Proteas, and soaring sunbird"
                    width={1280}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto rounded-xl mix-blend-multiply dark:mix-blend-normal dark:opacity-90 select-none"
                  />
                </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER — Direct Founder Contact, Section Links & Non-FAIS Notice */}
      <footer id="contact" className="border-t border-[var(--rv-border)] bg-[var(--rv-surface)]/65">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <SidebarBrandEmblem className="w-11 h-10" />
              <div>
                <div className="font-display text-sm font-bold text-[var(--rv-ink)]">
                  FinFlow · Heinrich van der Merwe
                </div>
                <div className="text-xs text-[#575046] dark:text-[#C5BDAE]">
                  {tx('Direct founder support · South Africa')}
                </div>
              </div>
            </div>

            <nav aria-label="Footer section links" className="flex flex-wrap items-center gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="min-h-[44px] px-2.5 inline-flex items-center rounded-lg text-xs font-display font-semibold text-[#575046] dark:text-[#C5BDAE] hover:text-[var(--rv-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                >
                  {link.label === 'How it works'
                    ? t.howItWorks
                    : link.label === 'Pricing'
                      ? t.pricing
                      : tx(link.label)}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="https://wa.me/27815349663?text=Hi%20Heinrich%2C%20I%27d%20like%20to%20ask%20about%20FinFlow."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-semibold hover:bg-[#184132] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <MessageCircle className="w-4 h-4 text-[#E4A93C]" />
              <span>WhatsApp 081 534 9663</span>
            </a>

            <a
              href="tel:+27815349663"
              className="inline-flex items-center gap-2 px-4 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span className="font-mono-num">081 534 9663</span>
            </a>

            <a
              href="mailto:Heinrichvandermerwe40@gmail.com"
              className="inline-flex items-center gap-2 px-4 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span>Heinrichvandermerwe40@gmail.com</span>
            </a>

            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="inline-flex items-center gap-1.5 px-4 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <span>{t.termsAndConditions}</span>
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-6 text-[11px] text-[#575046] dark:text-[#C5BDAE] leading-relaxed">
          {tx(
            'Personal budgeting and record-keeping tool only, not licensed FAIS financial or SARS tax advice. Imported bank statements, category tags, and summaries can contain errors. Always double-check figures against your official bank statements and SARS.'
          )}
        </div>

        <NdebeleBeadStrip
          orientation="horizontal"
          className="!rounded-none !border-x-0 !border-b-0"
        />
      </footer>

      {showTermsModal && <TermsAndConditionsModal onClose={() => setShowTermsModal(false)} />}
    </div>
  );
}
