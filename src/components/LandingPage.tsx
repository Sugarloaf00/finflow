import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import mountainHorizonImg from '../assets/images/finflow_sa_mountain_horizon.webp';
import capeBotanicalImg from '../assets/images/landing_cape_botanical_vignette.webp';
import type { SouthAfricanBankCode } from '../types/finance';
import { DEFAULT_SA_TAX_RULES } from '../config/saTaxRules';
import { TermsAndConditionsModal } from './TermsAndConditionsModal';
import { LandingDashboardPreview } from './LandingDashboardPreview';
import { useI18n } from '../utils/i18n';
import { BRAND_SUPPORT_EMAIL } from '../config/brandContact';
import {
  CategorySugarbirdBasketScene,
  NdebeleBeadStrip,
  ProteaCornerSprig,
  SavingsGoalsPenguinSignpostScene,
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

const PROOF_FACTS = [
  {
    figure: '8 SA banks',
    barColor: 'bg-[#1F513F]',
    detailKey:
      'Works with CSV statements from FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery, TymeBank, and EasyEquities.',
  },
  {
    figure: TFSA_ANNUAL_LABEL,
    barColor: 'bg-[#DDA234]',
    detailKey:
      'Tracks the 2026/27 SARS annual tax-free savings limit alongside the {lifetime} lifetime cap.',
    vars: { lifetime: TFSA_LIFETIME_LABEL },
  },
  {
    figure: '25th or 20th',
    barColor: 'bg-[#D65572]',
    detailKey:
      'Set your budget to start on the 25th, 20th, 15th, or 1st so your month matches payday.',
  },
  {
    figure: 'No bank logins',
    barColor: 'bg-[#2B629E]',
    detailKey:
      'We never ask for your banking password or PIN. Upload a CSV statement or add entries yourself.',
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
    balance: 'R 52,480.00',
    skippedDuplicates: 3,
    rows: [
      { merchant: 'Cape Digital Systems Salary', category: 'Income & Salary', date: '01 Dec', amount: '+R 48,500.00', positive: true },
      { merchant: 'Woolworths Food — Cavendish', category: 'Groceries', date: '05 Dec', amount: '−R 2,389.60' },
      { merchant: 'Afrihost 200Mbps Fibre', category: 'Connectivity', date: '07 Dec', amount: '−R 997.00' },
    ],
  },
  capitec: {
    label: 'Capitec',
    account: 'Capitec Global One',
    currency: 'ZAR',
    balance: 'R 28,950.00',
    skippedDuplicates: 2,
    rows: [
      { merchant: 'Design Consulting Retainer', category: 'Income & Salary', date: '16 Dec', amount: '+R 8,000.00', positive: true },
      { merchant: 'Checkers Sixty60', category: 'Groceries', date: '14 Dec', amount: '−R 1,730.40' },
      { merchant: 'Oranjezicht Market & Braai', category: 'Dining & Braai', date: '12 Dec', amount: '−R 980.00' },
    ],
  },
  discovery: {
    label: 'Discovery',
    account: 'Discovery Vitality Purple',
    currency: 'ZAR',
    balance: '−R 3,490.10',
    skippedDuplicates: 4,
    rows: [
      { merchant: 'Engen QuickShop — N1', category: 'Fuel & Transport', date: '09 Dec', amount: '−R 1,890.00' },
      { merchant: 'Takealot.com', category: 'Shopping & Retail', date: '13 Dec', amount: '−R 1,140.00' },
      { merchant: 'Netflix & Spotify Duo', category: 'Subscriptions & Entertainment', date: '10 Dec', amount: '−R 349.00' },
    ],
  },
  easyequities: {
    label: 'EasyEquities',
    account: 'EasyEquities ZAR TFSA',
    currency: 'ZAR / USD',
    balance: 'R 148,600.00',
    skippedDuplicates: 1,
    rows: [
      { merchant: 'EasyEquities Satrix MSCI World', category: 'Stokvel & Savings', date: '04 Dec', amount: '+R 3,000.00', positive: true },
      { merchant: 'Vanguard S&P 500 USD', category: 'Stokvel & Savings', date: '04 Dec', amount: '+$ 180.00', positive: true },
      { merchant: 'Quarterly Tax-Free Dividend', category: 'Income & Salary', date: '28 Nov', amount: '+R 612.80', positive: true },
    ],
  },
};

const PAYDAY_CYCLES = {
  '25': { window: '25 Nov to 24 Dec', status: '10 days left in cycle', safeToSpend: 'R 27,079.50' },
  '20': { window: '20 Nov to 19 Dec', status: '5 days left in cycle', safeToSpend: 'R 19,420.00' },
  '15': { window: '15 Nov to 14 Dec', status: 'Resets tomorrow', safeToSpend: 'R 11,840.00' },
  '1': { window: '01 Dec to 31 Dec', status: '17 days left in cycle', safeToSpend: 'R 27,079.50' },
} as const;

const RECURRING_SCHEDULE = [
  { day: 'Day 01', title: 'Standard Bank Home Loan', type: 'Auto-posted debit order', amount: '−R 14,500.00', positive: false },
  { day: 'Day 03', title: 'Discovery Health Classic Saver', type: 'Auto-posted debit order', amount: '−R 4,280.00', positive: false },
  { day: 'Day 07', title: 'Afrihost 200Mbps Fibre', type: 'Auto-posted debit order', amount: '−R 997.00', positive: false },
  { day: 'Day 25', title: 'Monthly Net Salary', type: 'Recurring income', amount: '+R 48,500.00', positive: true },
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
    title: 'Upload a bank CSV or add an account',
    desc: 'Drop a statement from any major South African bank. Duplicate rows are skipped and local shops are sorted for you.',
  },
  {
    id: 1,
    num: '2',
    title: 'Set your real payday and debit orders',
    desc: 'Pick the 25th, 20th, 15th, or 1st as your month start. Add rent, fibre, medical aid, and salary once so they track automatically.',
  },
  {
    id: 2,
    num: '3',
    title: 'Track your tax-free savings and goals',
    desc: 'Keep an eye on your {cap} yearly SARS tax-free limit so you never hit the {penalty} excess tax, alongside your savings goals.',
    vars: { cap: TFSA_ANNUAL_LABEL, penalty: TFSA_PENALTY_LABEL },
  },
];

const PREVIEW_SAVINGS_GOALS = [
  { id: 'solar', name: 'Inverter & Solar Reserve', saved: 44500, target: 65000, bar: 'bg-[#1F513F]' },
  { id: 'holiday', name: 'December Holiday Fund', saved: 18200, target: 24000, bar: 'bg-[#DDA234]' },
  { id: 'emergency', name: 'Emergency Buffer', saved: 27000, target: 50000, bar: 'bg-[#2B629E]' },
] as const;

const COMPARISON_ROWS: {
  topic: string;
  usual: string;
  finflow: string;
  vars?: Record<string, string | number>;
}[] = [
  {
    topic: 'No bank passwords',
    usual: 'Asks for your banking password or uses bots to log into your bank.',
    finflow: 'Never asks for your banking password or PIN. Works with normal CSV statements from your bank app.',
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
    a: 'Never. FinFlow never asks for your banking login or PIN. You upload normal CSV statements from your bank app or type entries in yourself, and your data stays private to your account.',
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
  const [activeStep, setActiveStep] = useState<WorkbenchStepId>(0);
  const [selectedBank, setSelectedBank] = useState<BankPreviewKey>('fnb');
  const [payday, setPayday] = useState<'25' | '20' | '15' | '1'>('25');
  const [goalBonus, setGoalBonus] = useState<number>(0);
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

      {/* Sticky Top Navigation matching FinFlow's Warm Botanical Parchment Header */}
      <header className="sticky top-0 z-40 bg-[var(--rv-canvas)]/95 backdrop-blur-md border-b border-[var(--rv-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <a
            href="#top"
            className="inline-flex items-center gap-2 min-h-[44px] pr-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] shrink-0"
          >
            <SidebarBrandEmblem className="w-11 h-10" />
            <div>
              <span className="block font-display text-[17px] sm:text-lg font-extrabold tracking-[-0.03em] leading-none text-[var(--rv-ink)]">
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
              className="h-11 px-3 sm:px-4 rounded-full text-xs sm:text-sm font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              {t.signIn}
            </button>

            <button
              type="button"
              data-testid="landing-nav-cta"
              onClick={() => onOpenAuth('register')}
              className="group inline-flex items-center gap-2 pl-3.5 sm:pl-4 pr-1.5 h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs sm:text-sm font-display font-bold hover:bg-[#184132] transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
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
            <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-5 gap-1">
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
        {/* 1. HERO — Editorial Lead + Balanced Breathing Room + Zero-Scroll Dashboard Snapshot */}
        <section className="relative pt-9 sm:pt-14 lg:pt-16 pb-12 sm:pb-18 overflow-x-clip">
          {/* Subtle Table Mountain Watercolor Horizon Behind Top Transition */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-x-0 top-[275px] sm:top-[320px] h-[230px] sm:h-[310px] w-full overflow-hidden opacity-55 dark:opacity-20 z-0"
            style={{
              maskImage:
                'linear-gradient(to bottom, transparent 0%, black 22%, black 75%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, black 22%, black 75%, transparent 100%)',
            }}
          >
            <img
              src={mountainHorizonImg}
              alt=""
              width={1600}
              height={584}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-[center_55%]"
            />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-10 sm:space-y-14">
            {/* Hero Intro Band — Generous Vertical Rhythm & Symmetrical Mobile Scaling */}
            <div className="max-w-3xl mx-auto text-center space-y-5 sm:space-y-6">
              <h1 className="font-display text-[1.95rem] sm:text-[2.8rem] lg:text-[3.2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-balance text-[var(--rv-ink)]">
                {tx('All your banks, bills, and savings')}{' '}
                <span className="text-[#1F513F] dark:text-[#6EE7B7]">
                  {tx('in one simple place.')}
                </span>
              </h1>

              <p className="text-[15px] sm:text-[17px] text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty max-w-[58ch] mx-auto">
                {tx(
                  'Upload a CSV statement from FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery, or TymeBank. Budget around your 25th or 20th payday and track your {cap} SARS tax-free limit without sharing a banking password.',
                  { cap: TFSA_ANNUAL_LABEL }
                )}
              </p>

              {/* 4x2 Balanced Grid on Mobile (< sm), Clean Single Row on sm+ */}
              <ul
                aria-label="Supported South African banks"
                className="max-w-[236px] sm:max-w-none mx-auto grid grid-cols-4 sm:flex sm:flex-wrap items-center justify-items-center justify-center gap-3 sm:gap-2.5 pt-1"
              >
                {ALL_SA_BANKS.map((b) => (
                  <li key={b.code} className="list-none">
                    <BankBadgeIcon bank={b.code} eager className="w-9 h-9" />
                  </li>
                ))}
              </ul>

              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
                  <button
                    type="button"
                    data-testid="landing-hero-start-btn"
                    onClick={() => onOpenAuth('register')}
                    className="group inline-flex items-center gap-3 pl-5 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-bold hover:bg-[#184132] transition-colors motion-reduce:transition-none shadow-[0_12px_24px_-12px_rgba(31,81,63,0.6)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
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
                      className="group inline-flex items-center gap-1.5 h-12 px-4 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/92 text-sm font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:border-[#1F513F] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                    >
                      <span>{t.tryLiveDemo}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 motion-reduce:transition-none group-hover:translate-x-0.5" />
                    </button>
                  )}
                </div>

                <div>
                  <p className="inline-block px-3.5 py-1 rounded-full bg-[var(--rv-canvas)]/88 backdrop-blur-xs text-xs font-medium text-[#3E3931] dark:text-[#DDD5C7] text-pretty">
                    {tx('R 49/mo or R 490/yr via Paystack · Cancel in one click · Full Excel export')}
                  </p>
                </div>
              </div>
            </div>

            {/* THE FIRST BOX: Exact Coded Main FinFlow Dashboard (Clean Zero-Scroll Snapshot) */}
            <div className="relative max-w-[1040px] mx-auto">
              <ProteaCornerSprig
                variant="top-right"
                className="hidden sm:block absolute -top-7 -right-4 w-24 h-18 z-20"
              />
              <ProteaCornerSprig
                variant="bottom-left"
                className="hidden sm:block absolute -bottom-7 -left-4 w-24 h-18 z-20"
              />
              <LandingDashboardPreview onOpenAuth={onOpenAuth} />
            </div>
          </div>
        </section>

        {/* 2. REAL PROOF — Balanced 2x2 Mobile Bento / 4-Column Desktop Strip */}
        <section
          id="proof"
          aria-label="Product proof and capabilities"
          className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {PROOF_FACTS.map((fact) => (
              <div key={fact.figure} className="rv-bezel-shell">
                <div className="rv-bezel-core overflow-hidden h-full flex flex-col">
                  <div className={`h-1.5 w-full ${fact.barColor}`} />
                  <div className="p-4 sm:p-5 space-y-1.5 sm:space-y-2 flex-1">
                    <div className="font-mono-num text-lg sm:text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                      {tx(fact.figure)}
                    </div>
                    <p className="text-xs sm:text-sm text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty">
                      {tx(fact.detailKey, 'vars' in fact ? fact.vars : undefined)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. HOW IT WORKS — Interactive 3-Step Workbench With Symmetrical Mobile Controls */}
        <section
          id="how-it-works"
          className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-22"
        >
          <div className="max-w-[62ch] space-y-2.5 mb-9">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
              {tx('How FinFlow works in 3 simple steps')}
            </h2>
            <p className="text-sm sm:text-base text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty">
              {tx(
                'Pick any step below to preview the bank statement importer, payday budget window, and tax-free savings tracker.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
            {/* Step Selector List */}
            <div role="tablist" aria-label="How FinFlow works steps" className="lg:col-span-5 space-y-3">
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
                    className={`w-full text-left p-4 sm:p-5 rounded-2xl border-[1.5px] transition-all motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                      active
                        ? 'bg-[var(--rv-surface-elevated)] border-[#1F513F] dark:border-[#6EE7B7] shadow-[0_12px_26px_-16px_rgba(31,81,63,0.35)]'
                        : 'bg-[var(--rv-surface)]/65 border-[var(--rv-border)]/80 hover:bg-[var(--rv-surface-elevated)]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`w-8 h-8 rounded-full font-mono-num text-xs font-extrabold inline-flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                            : 'bg-[var(--rv-surface-elevated)] text-[var(--rv-ink)] border border-[var(--rv-border)]'
                        }`}
                      >
                        {step.num}
                      </span>
                      <div className="space-y-1">
                        <span className="block font-display text-base font-extrabold text-[var(--rv-ink)]">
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
              className="lg:col-span-7 rv-bezel-shell"
            >
              <div className="rv-bezel-core overflow-hidden">
                <NdebeleBeadStrip
                  orientation="horizontal"
                  className="!rounded-none !border-x-0 !border-t-0"
                />

                {activeStep === 0 && (
                  <div className="p-5 sm:p-7 space-y-5 bg-[var(--rv-surface-elevated)]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div
                        className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5"
                        role="group"
                        aria-label="Preview bank statement"
                      >
                        {(Object.keys(BANK_PREVIEWS) as BankPreviewKey[]).map((key) => {
                          const active = selectedBank === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setSelectedBank(key)}
                              className={`px-4 h-11 rounded-full text-xs font-display font-bold transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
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
                      <span className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                        {activeBank.skippedDuplicates} overlap rows skipped
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-3 border-y border-[var(--rv-hairline)]">
                      <div className="flex items-center gap-3 min-w-0">
                        <BankBadgeIcon bank={selectedBank} className="w-9 h-9 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display text-sm sm:text-base font-extrabold text-[var(--rv-ink)] truncate">
                            {activeBank.account}
                          </div>
                          <div className="font-mono-num text-xs text-[#575046] dark:text-[#C5BDAE] truncate">
                            Closing balance synced · {activeBank.currency}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--rv-ink)] whitespace-nowrap shrink-0">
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
                            <div className="font-display font-bold text-[var(--rv-ink)] truncate">
                              {r.merchant}
                            </div>
                            <div className="text-xs text-[#575046] dark:text-[#C5BDAE]">
                              {tCategory(r.category)} · {r.date}
                            </div>
                          </div>
                          <span
                            className={`font-mono-num font-bold shrink-0 ${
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
                      <span className="block text-xs font-display font-bold text-[#575046] dark:text-[#C5BDAE]">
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
                              className={`h-11 rounded-full text-xs font-display font-bold transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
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
                        <div className="font-mono-num text-xs sm:text-sm font-bold text-[var(--rv-ink)]">
                          {activeCycle.window}
                        </div>
                        <div className="text-xs font-semibold text-[#1F513F] dark:text-[#6EE7B7] mt-0.5">
                          {activeCycle.status}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-[#575046] dark:text-[#C5BDAE]">{tx('Safe to spend')}</div>
                        <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-[var(--rv-ink)]">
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
                            <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--rv-surface)] border border-[var(--rv-hairline)] text-[var(--rv-ink)] shrink-0">
                              {item.day}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[var(--rv-ink)] truncate">
                                {item.title}
                              </div>
                              <div className="text-xs text-[#575046] dark:text-[#C5BDAE]">{item.type}</div>
                            </div>
                          </div>
                          <span
                            className={`font-mono-num font-bold shrink-0 ${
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
                        <span className="font-display text-sm sm:text-base font-extrabold text-[var(--rv-ink)]">
                          {tx('Your Tax-Free Savings Limit')}
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                          R 16,000 / {TFSA_ANNUAL_LABEL}
                        </span>
                      </div>
                      <div className="h-3.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] overflow-hidden p-0.5">
                        <div className="h-full w-[65%] rounded-full bg-gradient-to-r from-[#D65572] to-[#DDA234]" />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#575046] dark:text-[#C5BDAE]">
                        <span>R 30,000 / {TFSA_ANNUAL_LABEL}</span>
                        <span>
                          {TFSA_LIFETIME_LABEL} ({TFSA_PENALTY_LABEL} SARS)
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                          {tx('My Savings Goals')}
                        </span>

                        <button
                          type="button"
                          onClick={() => setGoalBonus((v) => (v >= 5000 ? 0 : v + 1000))}
                          className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:border-[#1F513F] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ R 1,000</span>
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {PREVIEW_SAVINGS_GOALS.map((goal, idx) => {
                          const current = Math.min(
                            goal.target,
                            goal.saved + (idx === 0 ? goalBonus : 0)
                          );
                          const pct = Math.round((current / goal.target) * 100);
                          return (
                            <div
                              key={goal.id}
                              className="rounded-xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/75 px-3.5 py-2.5 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-display font-bold text-[var(--rv-ink)]">
                                  {goal.name}
                                </span>
                                <span className="font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                                  R {current.toLocaleString('en-US')} / R{' '}
                                  {goal.target.toLocaleString('en-US')} ({pct}%)
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[var(--rv-surface-elevated)] overflow-hidden">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className={`h-full rounded-full transition-all duration-300 ${goal.bar}`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 4. KEY BENEFITS — Comparison Ledger + Authentic FinFlow Botanical Components */}
        <section
          id="benefits"
          className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16 sm:pb-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end mb-9">
            <div className="lg:col-span-7 space-y-2.5">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
                {tx('Why FinFlow beats spreadsheets and overseas apps')}
              </h2>
              <p className="text-sm sm:text-base text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty max-w-[60ch]">
                {tx(
                  'Most budget apps expect a 1st-of-the-month paycheque or ask for your banking login. FinFlow is made for South African paydays, stokvels, debit orders, and SARS rules.'
                )}
              </p>
            </div>

            <div className="lg:col-span-5 flex items-end justify-center lg:justify-end gap-4">
              <CategorySugarbirdBasketScene className="w-32 sm:w-44 h-auto" />
              <SavingsGoalsPenguinSignpostScene className="w-36 sm:w-48 h-auto" />
            </div>
          </div>

          <div className="rv-bezel-shell">
            <div className="rv-bezel-core overflow-hidden">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />
              <div className="hidden md:grid md:grid-cols-12 px-6 py-3.5 bg-[var(--rv-surface)] border-b border-[var(--rv-hairline)] text-xs font-display font-extrabold text-[var(--rv-ink)]">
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
                    <div className="md:col-span-3 font-display text-sm font-extrabold text-[var(--rv-ink)]">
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
          </div>
        </section>

        {/* 5. PRICING — Exact FinFlow Paywall Bezel Card with Ndebele Strip & Protea Corners */}
        <section
          id="pricing"
          className="scroll-mt-20 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-22 relative"
        >
          <ProteaCornerSprig
            variant="top-right"
            className="hidden sm:block absolute -top-9 right-3 w-28 h-20 z-20"
          />
          <ProteaCornerSprig
            variant="bottom-left"
            className="hidden sm:block absolute bottom-10 -left-4 w-28 h-20 z-20"
          />

          <div className="relative z-10 rv-bezel-shell shadow-[0_18px_38px_-20px_rgba(44,33,16,0.28)]">
            <div className="rv-bezel-core overflow-hidden">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />
              <div className="p-6 sm:p-10 space-y-7 bg-[var(--rv-surface-elevated)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                      {tx('One plan with every South African tool included')}
                    </h2>
                    <p className="text-sm text-[#575046] dark:text-[#C5BDAE]">
                      {tx('Billed in South Africa via Paystack with card or Instant EFT.')}
                    </p>
                  </div>

                  <div
                    role="group"
                    aria-label="Billing interval"
                    className="grid grid-cols-2 sm:inline-flex p-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] shrink-0"
                  >
                    {(['monthly', 'annual'] as const).map((mode) => {
                      const active = billing === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setBilling(mode)}
                          className={`px-4 h-11 rounded-full text-xs font-display font-bold transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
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
                  <span className="font-mono-num text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--rv-ink)]">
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
                      className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-bold text-sm hover:bg-[#184132] transition-colors motion-reduce:transition-none shadow-[0_12px_24px_-12px_rgba(31,81,63,0.6)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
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
                        className="inline-flex items-center gap-1.5 h-12 px-3.5 text-sm font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[var(--rv-surface)] underline underline-offset-4 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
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
          </div>
        </section>

        {/* 6. FAQ — FinFlow Double-Bezel Question Cards */}
        <section id="faq" className="scroll-mt-20 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-22">
          <div className="space-y-2 mb-8">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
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
                className="group rv-bezel-shell overflow-hidden"
              >
                <summary className="rv-bezel-core min-h-[52px] flex items-center justify-between gap-4 px-5 py-3.5 font-display text-sm sm:text-base font-bold text-[var(--rv-ink)] cursor-pointer list-none select-none hover:bg-[var(--rv-surface)]/70 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F513F]">
                  <span>{tx(item.q)}</span>
                  <ChevronDown className="w-4 h-4 text-[#575046] dark:text-[#C5BDAE] shrink-0 transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-4 pt-2.5 text-sm text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty border-t border-[var(--rv-hairline)] bg-[var(--rv-surface-elevated)]">
                  {tx(item.a, item.vars)}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* 7. FINAL CALL TO ACTION — FinFlow Parchment Double-Frame Closing Band */}
        <section id="get-started" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
          <div className="rv-parchment-double-frame">
            <div className="relative overflow-hidden rv-parchment-double-inner">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />
              <ProteaCornerSprig
                variant="bottom-left"
                className="hidden sm:block absolute -bottom-5 -left-5 w-28 h-20 opacity-75 z-0"
              />
              <div className="relative z-10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-balance text-[var(--rv-ink)]">
                    {tx('Get your money sorted before next payday.')}
                  </h2>
                  <p className="text-sm sm:text-base text-[#575046] dark:text-[#C5BDAE] leading-relaxed text-pretty max-w-[56ch]">
                    {tx(
                      'Set up your account in two minutes, drop in your latest bank CSV statement, and see exactly what is left to spend before payday.'
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      data-testid="landing-final-cta"
                      onClick={() => onOpenAuth('register')}
                      className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-bold hover:bg-[#184132] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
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
                        className="inline-flex items-center gap-1.5 h-12 px-3.5 rounded-full text-sm font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[var(--rv-surface)] underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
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
          </div>
        </section>
      </main>

      {/* FOOTER — Direct Founder Contact, Section Links & Non-FAIS Notice */}
      <footer id="contact" className="border-t border-[var(--rv-border)] bg-[var(--rv-surface)]/65">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <SidebarBrandEmblem className="w-11 h-10" />
              <div>
                <div className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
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
                  className="min-h-[44px] px-2.5 inline-flex items-center rounded-lg text-xs font-display font-bold text-[#575046] dark:text-[#C5BDAE] hover:text-[var(--rv-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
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
              className="inline-flex items-center gap-2 px-4 h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <MessageCircle className="w-4 h-4 text-[#E4A93C]" />
              <span>WhatsApp 081 534 9663</span>
            </a>

            <a
              href="tel:+27815349663"
              className="inline-flex items-center gap-2 px-4 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span className="font-mono-num">081 534 9663</span>
            </a>

            <a
              href={`mailto:${BRAND_SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-2 px-4 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span>{BRAND_SUPPORT_EMAIL}</span>
            </a>

            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="inline-flex items-center gap-1.5 px-4 h-11 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <span>{t.termsAndConditions}</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 text-[11px] text-[#575046] dark:text-[#C5BDAE] leading-relaxed">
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
