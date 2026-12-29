import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react';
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
  MessageCircle,
  Phone,
  Unlock,
} from 'lucide-react';
import mountainHorizonImg from '../assets/images/finflow_sa_mountain_horizon.webp';
import capeBotanicalImg from '../assets/images/landing_cape_botanical_vignette.webp';
import categorySugarbirdImg from '../assets/images/category_sugarbird_basket.webp';
import goalsPenguinsImg from '../assets/images/goals_penguins_signpost.webp';
import sunbirdBranchImg from '../assets/images/sunbird_branch_vignette.png';
import penguinProteaImg from '../assets/images/penguin_protea_vignette.png';
import type { SouthAfricanBankCode } from '../types/finance';
import { DEFAULT_SA_TAX_RULES } from '../config/saTaxRules';
import { TermsAndConditionsModal } from './TermsAndConditionsModal';
import { TopRightLanguageSupport } from './TopRightLanguageSupport';
import { useI18n } from '../utils/i18n';

const TFSA_ANNUAL_LABEL = `R ${DEFAULT_SA_TAX_RULES.tfsaAnnualLimit.toLocaleString('en-US')}`;
const TFSA_LIFETIME_LABEL = `R ${DEFAULT_SA_TAX_RULES.tfsaLifetimeLimit.toLocaleString('en-US')}`;
const TFSA_PENALTY_LABEL = `${Math.round(DEFAULT_SA_TAX_RULES.tfsaPenaltyRate * 100)}%`;
import {
  HeaderBotanicalGarland,
  NdebeleBeadStrip,
  ProteaCornerSprig,
  SidebarBotanicalWatermark,
  SidebarBrandEmblem,
} from './BotanicalIllustrations';
import { BankBadgeIcon } from './SouthAfricanArt';

interface LandingPageProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onStartDemo: () => Promise<void>;
}

const BASE_EASE = [0.22, 1, 0.36, 1] as const;

const BANK_PREVIEWS: Record<
  'fnb' | 'capitec' | 'discovery' | 'easyequities',
  {
    label: string;
    account: string;
    currency: string;
    balance: string;
    rows: { merchant: string; category: string; date: string; amount: string; positive?: boolean }[];
  }
> = {
  fnb: {
    label: 'FNB',
    account: 'FNB Premier Cheque',
    currency: 'ZAR',
    balance: 'R 64,200.00',
    rows: [
      { merchant: 'Monthly Salary', category: 'Recurring income', date: '25 Nov', amount: '+R 42,500.00', positive: true },
      { merchant: 'Woolworths Food', category: 'Groceries', date: '02 Dec', amount: '−R 1,420.50' },
      { merchant: 'Afrihost Fibre', category: 'Day 1 debit order', date: '01 Dec', amount: '−R 899.00' },
    ],
  },
  capitec: {
    label: 'Capitec',
    account: 'Capitec Global One',
    currency: 'ZAR',
    balance: 'R 52,250.00',
    rows: [
      { merchant: 'Emergency Savings', category: 'Account transfer', date: '26 Nov', amount: '+R 5,000.00', positive: true },
      { merchant: 'Engen Forecourt', category: 'Fuel & Transport', date: '04 Dec', amount: '−R 1,180.00' },
      { merchant: 'City Power Prepaid', category: 'Utilities', date: '01 Dec', amount: '−R 950.00' },
    ],
  },
  discovery: {
    label: 'Discovery',
    account: 'Discovery Bank Suite',
    currency: 'ZAR',
    balance: 'R 19,840.00',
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
    rows: [
      { merchant: 'Satrix MSCI World', category: 'SARS TFSA', date: '01 Dec', amount: '+R 3,000.00', positive: true },
      { merchant: 'Vanguard S&P 500', category: 'USD Wallet', date: '01 Dec', amount: '+$ 180.00', positive: true },
      { merchant: 'Quarterly Dividend', category: 'Tax free growth', date: '28 Nov', amount: '+R 412.80', positive: true },
    ],
  },
};

const PAYDAY_CYCLES = {
  '25': { window: '25 Nov to 24 Dec', status: '10 days remaining', safeToSpend: 'R 11,420.00' },
  '20': { window: '20 Nov to 19 Dec', status: '5 days remaining', safeToSpend: 'R 6,840.00' },
  '15': { window: '15 Nov to 14 Dec', status: 'Resets tomorrow', safeToSpend: 'R 3,180.00' },
  '1': { window: '01 Dec to 31 Dec', status: '17 days remaining', safeToSpend: 'R 18,320.00' },
} as const;

const RECURRING_SCHEDULE = [
  { day: 'Day 01', title: 'Home Fibre · Afrihost', type: 'Debit order', amount: '−R 899.00' },
  { day: 'Day 01', title: 'Bond / Rent Payment', type: 'Debit order', amount: '−R 11,500.00' },
  { day: 'Day 25', title: 'Monthly Salary', type: 'Income', amount: '+R 42,500.00', positive: true },
  { day: 'Day 25', title: 'Discovery Medical Aid', type: 'Debit order', amount: '−R 3,450.00' },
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

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Add your accounts or drop a CSV',
    desc: 'Create your cheque, savings, credit card, or TFSA accounts, then import CSV statements from any major South African bank. Duplicate lines are skipped automatically.',
  },
  {
    step: '02',
    title: 'Set your payday and debit orders',
    desc: 'Pick the 25th, 20th, 15th, or 1st as your budget start date. Add rent, fibre, medical aid, and salary once so they post on schedule every month.',
  },
  {
    step: '03',
    title: 'Track spending and SARS limits',
    desc: `See your true safe to spend total, monitor your ${TFSA_ANNUAL_LABEL} annual tax free savings cap, and export clean Excel backups whenever you want.`,
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'Do I have to give FinFlow my banking password?',
    a: 'Never. FinFlow does not use screen scraping bots or ask for your banking PIN or login details. You import standard CSV statements from your bank app or add transactions directly, while your vault stays encrypted with AES 256 GCM.',
  },
  {
    q: 'Which South African banks work with CSV import?',
    a: 'FinFlow recognises statement exports from FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery Bank, TymeBank, and EasyEquities. Local merchants such as Woolworths, Checkers, Engen, Vodacom, and Eskom are tagged automatically.',
  },
  {
    q: 'How does the SARS Tax Free Savings tracker work?',
    a: `Every contribution you tag to a Tax Free Savings Account counts against the ${TFSA_ANNUAL_LABEL} annual SARS limit and the ${TFSA_LIFETIME_LABEL} lifetime limit, so you can see exactly how much room remains before triggering the ${TFSA_PENALTY_LABEL} penalty.`,
  },
  {
    q: 'How does billing work, and can I cancel anytime?',
    a: 'Subscriptions are billed via Paystack using your SA debit card, credit card, or Instant EFT. Choose R 49 per month or R 490 per year (two months free). You can cancel in one click from Settings with no cancellation fees.',
  },
  {
    q: 'Can I export my data if I decide to leave?',
    a: 'Yes. Your financial history belongs to you. You can download your full transaction ledger as an Excel CSV or JSON backup in one click at any time.',
  },
  {
    q: 'Does FinFlow support USD, EUR, or GBP accounts?',
    a: 'Yes. You can hold accounts and switch your display currency across 63 world currencies in Settings, including ZAR, USD, EUR, GBP, AUD, and CAD for offshore investments or remote income.',
  },
] as const;

const LOGO_INSPIRED_BARS = [
  { month: 'Jul', h: 38, color: '#2B629E' },
  { month: 'Aug', h: 52, color: '#D65572' },
  { month: 'Sep', h: 64, color: '#E4A93C' },
  { month: 'Oct', h: 74, color: '#2B629E' },
  { month: 'Nov', h: 86, color: '#1F513F' },
  { month: 'Dec', h: 100, color: '#1F513F' },
] as const;

const TAGLINE_WORDS =
  'Spreadsheets break by March. Banking apps only show one account at a time. FinFlow brings every South African account, debit order, and tax free goal into one calm workspace.'.split(
    ' '
  );

function RevealWord({
  word,
  index,
  total,
  progress,
  reduced,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  reduced: boolean;
}) {
  const start = index / total;
  const end = Math.min(1, start + 1 / Math.max(total * 0.45, 1));
  const opacity = useTransform(progress, [start, end], [0.24, 1]);

  if (reduced) {
    return <span className="inline-block mr-[0.28em]">{word}</span>;
  }

  return (
    <motion.span style={{ opacity }} className="inline-block mr-[0.28em] will-change-[opacity]">
      {word}
    </motion.span>
  );
}

export function LandingPage({ onOpenAuth, onStartDemo }: LandingPageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const stageRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);

  const [blurred, setBlurred] = useState(false);
  const [vaultEncryptedView, setVaultEncryptedView] = useState(true);
  const [selectedBank, setSelectedBank] = useState<keyof typeof BANK_PREVIEWS>('fnb');
  const [payday, setPayday] = useState<keyof typeof PAYDAY_CYCLES>('25');
  const [billing, setBilling] = useState<'annual' | 'monthly'>('annual');
  const [showTermsModal, setShowTermsModal] = useState(false);
  const { t } = useI18n();

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'center center'],
  });
  const stageRotateX = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [8, 0]
  );
  const stageScale = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [0.97, 1]
  );

  const { scrollYProgress: taglineProgress } = useScroll({
    target: taglineRef,
    offset: ['start 85%', 'end 48%'],
  });

  const activeBank = BANK_PREVIEWS[selectedBank];
  const activeCycle = PAYDAY_CYCLES[payday];

  return (
    <div
      data-testid="finflow-landing-page"
      className="min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex flex-col selection:bg-[#1F513F] selection:text-[#FFFDF8] overflow-x-clip"
    >
      {/* Keyboard Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#1F513F] focus:text-[#FFFDF8] focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Signature Botanical Parchment Top Bar (Single Brand Emblem — Zero Duplicate Logos) */}
      <header className="sticky top-0 z-50 h-[74px] bg-[var(--rv-canvas)]/95 backdrop-blur-md border-b border-[var(--rv-border)] overflow-visible">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-3">
          <a
            href="#main-content"
            className="relative z-10 flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
          >
            <SidebarBrandEmblem className="w-12 h-11 -ml-1" />
            <div>
              <span className="block font-display text-lg font-bold tracking-[-0.03em] leading-none text-[var(--rv-ink)]">
                FinFlow
              </span>
              <span className="block text-xs font-medium text-[var(--rv-ink-muted)] mt-0.5">
                Simple Money
              </span>
            </div>
          </a>

          {/* Exact FinFlow Watercolor Botanical Garland */}
          <div className="hidden xl:flex items-center justify-center pointer-events-none select-none flex-1 max-w-[440px] h-full overflow-hidden">
            <HeaderBotanicalGarland className="w-[430px] h-[132px] scale-[1.18] translate-y-1.5" />
          </div>

          <nav aria-label="Primary navigation" className="relative z-10 flex items-center gap-1.5 sm:gap-2.5">
            <div className="hidden md:block">
              <TopRightLanguageSupport
                variant="inline"
                showSupportLink
                onOpenTerms={() => setShowTermsModal(true)}
              />
            </div>
            <div className="md:hidden">
              <TopRightLanguageSupport
                variant="inline"
                showSupportLink={false}
                onOpenTerms={() => setShowTermsModal(true)}
              />
            </div>
            <a
              href="#how-it-works"
              className="hidden lg:inline-block px-2.5 py-2 text-xs sm:text-sm font-medium text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] transition-colors duration-300 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              {t.howItWorks}
            </a>
            <a
              href="#pricing"
              className="hidden lg:inline-block px-2.5 py-2 text-xs sm:text-sm font-medium text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] transition-colors duration-300 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              {t.pricing}
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3 h-10 rounded-full text-xs sm:text-sm font-display font-semibold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] active:scale-[0.98] transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              {t.signIn}
            </button>
            <button
              type="button"
              data-testid="landing-nav-cta"
              onClick={() => onOpenAuth('register')}
              className="group inline-flex items-center gap-2 pl-4 pr-1.5 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs sm:text-sm font-display font-semibold hover:bg-[#184132] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_10px_22px_-10px_rgba(31,81,63,0.65)] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <span>{t.startYourAccount}</span>
              <span className="w-7 h-7 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* 1. HERO — Single Clear Offer, One Primary Action, Real Bank Logos Above the Fold */}
        <section className="relative pt-10 sm:pt-16 pb-16 sm:pb-24 overflow-hidden">
          {/* Soft Table Mountain Watercolor Horizon */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-x-0 bottom-0 h-[320px] sm:h-[380px] overflow-hidden opacity-75 dark:opacity-30"
            style={{
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 42%, black 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 42%, black 100%)',
            }}
          >
            <img
              src={mountainHorizonImg}
              alt=""
              width={1600}
              height={584}
              fetchPriority="high"
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-8 relative z-10">
            <div className="max-w-[680px] mx-auto text-center space-y-5 pt-2 sm:pt-4">
              {/* Hero Eyebrow (Category + Audience) */}
              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: BASE_EASE }}
                className="text-xs sm:text-sm font-mono-num font-semibold tracking-wide text-[#1F513F] dark:text-[#6EE7B7]"
              >
                Personal finance tracker for South Africa
              </motion.p>

              {/* Hero H1 — Clean Tailwind Scale, Balanced Wrap, Meaningful Breaks */}
              <motion.h1
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.04, ease: BASE_EASE }}
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.08] text-balance text-[var(--rv-ink)]"
              >
                See your real balance across all your{' '}
                <span className="text-[#1F513F] dark:text-[#6EE7B7]">
                  South African banks.
                </span>
              </motion.h1>

              {/* Hero Subhead — Specific Outcome + Pain Removed, Zero Em Dashes */}
              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: BASE_EASE }}
                className="text-base sm:text-lg text-[var(--rv-ink-muted)] leading-relaxed text-pretty max-w-[600px] mx-auto"
              >
                Import bank CSV statements, automate monthly debit orders, and track your {TFSA_ANNUAL_LABEL} SARS tax free cap without ever sharing your banking password.
              </motion.p>

              {/* Real Official South African Bank Logos — Visible on First Phone Screen */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: BASE_EASE }}
                aria-label="Supported South African banks"
                className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-1"
              >
                {ALL_SA_BANKS.map((b) => (
                  <BankBadgeIcon
                    key={b.code}
                    bank={b.code}
                    className="w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:scale-105"
                  />
                ))}
              </motion.div>

              {/* Single Primary CTA + Quiet Secondary Text Link (Zero Competing Boxed Buttons) */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.16, ease: BASE_EASE }}
                className="flex flex-col items-center gap-3 pt-2"
              >
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    data-testid="landing-hero-start-btn"
                    onClick={() => onOpenAuth('register')}
                    className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-semibold hover:bg-[#184132] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_14px_28px_-12px_rgba(31,81,63,0.65)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                  >
                    <span>Start your account</span>
                    <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="landing-demo-btn"
                    onClick={() => void onStartDemo()}
                    className="group inline-flex items-center gap-1.5 px-2 py-2 text-sm font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] rounded-lg"
                  >
                    <span>Try live demo</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" />
                  </button>
                </div>

                <p className="text-xs text-[var(--rv-ink-muted)]">
                  R 49 per month via Paystack · Cancel anytime in one click · Export to Excel anytime
                </p>
              </motion.div>
            </div>

            {/* Interactive FinFlow Dashboard Preview Framed with King Protea Sprigs & Ndebele Beadwork */}
            <div ref={stageRef} style={{ perspective: 1500 }} className="relative mt-12 sm:mt-16">
              <ProteaCornerSprig
                variant="top-left"
                className="hidden md:block absolute -top-11 -left-8 w-36 h-28 z-20 pointer-events-none"
              />
              <ProteaCornerSprig
                variant="bottom-right"
                className="hidden md:block absolute -bottom-10 -right-7 w-36 h-28 z-20 pointer-events-none"
              />

              <motion.div
                style={{ rotateX: stageRotateX, scale: stageScale }}
                className="rv-bezel-shell relative z-10 shadow-[0_34px_75px_-28px_rgba(44,33,16,0.32)] dark:shadow-[0_38px_84px_-28px_rgba(0,0,0,0.75)]"
              >
                <div className="rv-bezel-core overflow-hidden">
                  <NdebeleBeadStrip
                    orientation="horizontal"
                    className="!rounded-none !border-x-0 !border-t-0"
                  />

                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Botanical Left Sidebar Preview */}
                    <div className="hidden lg:flex lg:col-span-3 relative bg-[var(--rv-surface)] overflow-hidden">
                      <SidebarBotanicalWatermark className="absolute inset-0 pointer-events-none" />
                      <div className="relative z-10 flex-1 flex flex-col justify-between p-5">
                        <div className="space-y-4">
                          <div className="px-1">
                            <span className="block font-display text-xs font-bold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
                              Dashboard preview
                            </span>
                            <span className="block text-xs text-[var(--rv-ink-muted)] mt-0.5">
                              Sample balance ledger
                            </span>
                          </div>
                          <NdebeleBeadStrip orientation="horizontal" className="!h-[8px]" />
                          <div className="space-y-1 text-xs font-display font-semibold">
                            {[
                              'Home',
                              'My Banks',
                              'Spending',
                              'Budgets & Goals',
                              'Settings',
                            ].map((tab, i) => (
                              <div
                                key={tab}
                                className={`px-3 py-2 rounded-xl border ${
                                  i === 0
                                    ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72] shadow-xs'
                                    : 'text-[var(--rv-ink-muted)] border-transparent'
                                }`}
                              >
                                {tab}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/90 px-3 py-2 text-xs font-mono-num text-[var(--rv-ink-muted)]">
                          63 World Currencies
                        </div>
                      </div>
                      <NdebeleBeadStrip orientation="vertical" className="h-full" />
                    </div>

                    {/* Right Live Money Snapshot Canvas */}
                    <div className="lg:col-span-9 p-5 sm:p-8 space-y-6 bg-[var(--rv-surface-elevated)]">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                            Sawubona · Your Money Snapshot
                          </p>
                          <div className="flex flex-wrap items-baseline gap-3 mt-1">
                            <span
                              className={`font-mono-num text-3xl sm:text-4xl font-bold tracking-tight text-[var(--rv-ink)] transition-[filter] duration-300 ${
                                blurred ? 'blur-[8px] select-none' : ''
                              }`}
                            >
                              R 148,450.00
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#E2EFE7] dark:bg-[#1F513F]/35 text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                              +R 18,320 this month
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-pressed={blurred}
                          onClick={() => setBlurred((v) => !v)}
                          className="inline-flex items-center gap-2 px-4 h-10 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] active:scale-[0.98] transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                        >
                          {blurred ? (
                            <>
                              <EyeOff className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7]" />
                              <span>Show balances</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4 text-[var(--rv-ink-muted)]" />
                              <span>Hide balances</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* 4 Exact FinFlow KPI Cards Echoing the 4 Logo Colors */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          { label: 'Total Balance', value: 'R 148,450', color: 'bg-[#1F513F]' },
                          { label: 'Money In', value: 'R 42,500', color: 'bg-[#DDA234]' },
                          { label: 'Money Out', value: 'R 24,180', color: 'bg-[#D65572]' },
                          { label: 'Tax Free Left', value: 'R 28,000', color: 'bg-[#2B629E]' },
                        ].map((kpi) => (
                          <div
                            key={kpi.label}
                            className="rounded-2xl border border-[var(--rv-border)]/75 bg-[var(--rv-surface)]/55 p-3.5 relative overflow-hidden"
                          >
                            <div className={`absolute top-0 inset-x-0 h-1.5 ${kpi.color}`} />
                            <div className="text-xs font-medium text-[var(--rv-ink-muted)] mt-0.5">
                              {kpi.label}
                            </div>
                            <div
                              className={`font-mono-num text-base font-bold text-[var(--rv-ink)] mt-1 transition-[filter] duration-300 ${
                                blurred ? 'blur-[6px] select-none' : ''
                              }`}
                            >
                              {kpi.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Logo-Inspired Ascending Stock Bars */}
                      <div className="rounded-2xl border border-[var(--rv-border)]/70 bg-[var(--rv-surface)]/45 p-4 sm:p-5">
                        <div className="flex items-center justify-between text-xs font-mono-num text-[var(--rv-ink-muted)] mb-3">
                          <span>Six month growth · Sample ledger</span>
                          <span className="text-[#1F513F] dark:text-[#6EE7B7] font-semibold">
                            Savings rate 43%
                          </span>
                        </div>

                        <div className="relative h-32 flex items-end justify-between gap-3 sm:gap-5 px-2 pt-4">
                          {LOGO_INSPIRED_BARS.map((bar, idx) => (
                            <div
                              key={bar.month}
                              className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                            >
                              <motion.div
                                initial={prefersReducedMotion ? false : { height: '16%' }}
                                whileInView={{ height: `${bar.h}%` }}
                                viewport={{ once: true }}
                                transition={{
                                  duration: 0.65,
                                  delay: idx * 0.06,
                                  ease: BASE_EASE,
                                }}
                                style={{ backgroundColor: bar.color }}
                                className="w-full max-w-[44px] rounded-t-xl border border-[#23211D]/15 shadow-xs"
                              />
                              <span className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
                                {bar.month}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Signature Ndebele Heritage Divider */}
        <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0" />

        {/* 2. HOW IT WORKS — 3 Concrete Steps */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-8 pt-16 sm:pt-24 pb-8">
          <div className="max-w-[680px] space-y-3 mb-10">
            <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
              How it works
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance text-[var(--rv-ink)]">
              Up and running in three simple steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS_STEPS.map((item, idx) => (
              <motion.article
                key={item.step}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.65, delay: idx * 0.08, ease: BASE_EASE }}
                className="rv-bezel-shell"
              >
                <div className="rv-bezel-core p-6 h-full flex flex-col gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#1F513F] text-[#FFFDF8] font-mono-num text-xs font-bold">
                    {item.step}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[var(--rv-ink)] text-balance">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed text-pretty">
                    {item.desc}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* 3. SOUTH AFRICAN BANKS & CSV IMPORT — Botanical Parchment Frame */}
        <section id="banks" className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-20">
          <div className="rv-parchment-double-frame">
            <div className="rv-parchment-double-inner p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-4">
                <img
                  src={categorySugarbirdImg}
                  alt="Cape Sugarbird perched on King Protea botanical watercolor"
                  width={260}
                  height={160}
                  loading="lazy"
                  className="w-52 sm:w-60 h-auto object-contain select-none -ml-2"
                />
                <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
                  Bank CSV import
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance text-[var(--rv-ink)]">
                  Drop a bank statement and see every retailer tagged automatically.
                </h2>
                <p className="text-sm sm:text-base text-[var(--rv-ink-muted)] leading-relaxed text-pretty">
                  Built for FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery Bank, TymeBank, and EasyEquities. Overlapping rows are detected automatically so your balances stay exact.
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {ALL_SA_BANKS.map((b) => (
                    <span
                      key={b.code}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)]"
                    >
                      <BankBadgeIcon bank={b.code} className="w-5 h-5" />
                      <span>{b.name}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 rv-bezel-shell">
                <div className="rv-bezel-core p-5 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(BANK_PREVIEWS) as (keyof typeof BANK_PREVIEWS)[]).map((key) => {
                        const active = selectedBank === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedBank(key)}
                            className={`px-3.5 h-9 rounded-full text-xs font-display font-semibold transition-colors duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                              active
                                ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                                : 'bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] border border-[var(--rv-border)]/70 hover:text-[var(--rv-ink)]'
                            }`}
                          >
                            {BANK_PREVIEWS[key].label}
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
                      63 currencies
                    </span>
                  </div>

                  <div className="rounded-2xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/55 p-5 min-h-[212px]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selectedBank}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -5 }}
                        transition={{ duration: 0.22, ease: BASE_EASE }}
                        className="space-y-4"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-[var(--rv-hairline)]">
                          <div className="flex items-center gap-3">
                            <BankBadgeIcon bank={selectedBank} className="w-8 h-8" />
                            <div>
                              <div className="font-display text-sm font-bold text-[var(--rv-ink)]">
                                {activeBank.account}
                              </div>
                              <div className="font-mono-num text-xs text-[var(--rv-ink-muted)]">
                                {activeBank.currency}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono-num text-base font-bold text-[var(--rv-ink)]">
                            {activeBank.balance}
                          </div>
                        </div>

                        <div className="divide-y divide-[var(--rv-hairline)]">
                          {activeBank.rows.map((r) => (
                            <div
                              key={r.merchant}
                              className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-[var(--rv-ink)] truncate">
                                  {r.merchant}
                                </div>
                                <div className="text-xs text-[var(--rv-ink-muted)]">
                                  {r.category} · {r.date}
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
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. MANDATORY TAGLINE REVEAL + NANO BANANA CAPE BOTANICAL EDITORIAL CENTERPIECE */}
        <section
          ref={taglineRef}
          aria-label="Why FinFlow exists"
          className="max-w-5xl mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-8"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: BASE_EASE }}
            className="max-w-3xl mx-auto"
          >
            <img
              src={capeBotanicalImg}
              alt="Hand-painted South African coastal watercolor with an African penguin, Ndebele basket, King Proteas, Bird of Paradise, and soaring Malachite Sunbird"
              width={1280}
              height={720}
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-2xl mix-blend-multiply dark:mix-blend-normal dark:opacity-90 select-none"
            />
          </motion.div>

          <p className="font-display text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.025em] leading-[1.2] text-[var(--rv-ink)] max-w-[680px] mx-auto text-center">
            {TAGLINE_WORDS.map((word, idx) => (
              <RevealWord
                key={`${word}-${idx}`}
                word={word}
                index={idx}
                total={TAGLINE_WORDS.length}
                progress={taglineProgress}
                reduced={prefersReducedMotion}
              />
            ))}
          </p>
        </section>

        {/* 5. PAYDAY CYCLES, SAVINGS GOALS & SARS TFSA — Signature Ndebele Triangle Band */}
        <section id="payday" className="max-w-6xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24">
          <div className="rv-ndebele-triangle-outer">
            <div className="rv-ndebele-triangle-band">
              <div className="rv-ndebele-triangle-inner p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <img
                    src={goalsPenguinsImg}
                    alt="Boulders Beach penguins with Emergency Fund, Stokvel, Holiday, and Tax Free signpost"
                    width={340}
                    height={190}
                    loading="lazy"
                    className="w-64 sm:w-72 h-auto object-contain rounded-xl select-none"
                  />
                  <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
                    Payday cycles and SARS tools
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance text-[var(--rv-ink)]">
                    Built for the 25th, stokvels, and SARS tax free limits.
                  </h2>
                  <p className="text-sm sm:text-base text-[var(--rv-ink-muted)] leading-relaxed text-pretty">
                    Align your monthly budget to your actual payday, track your {TFSA_ANNUAL_LABEL} annual and {TFSA_LIFETIME_LABEL} lifetime TFSA caps before triggering penalties, and estimate your Retirement Annuity tax refund.
                  </p>
                </div>

                <div className="lg:col-span-6 rv-bezel-shell">
                  <div className="rv-bezel-core p-6 space-y-5">
                    <div className="grid grid-cols-4 p-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                      {(['25', '20', '15', '1'] as const).map((d) => {
                        const active = payday === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setPayday(d)}
                            className={`h-9 rounded-full text-xs font-display font-semibold transition-colors duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                              active
                                ? 'bg-[#1F513F] text-[#FFFDF8]'
                                : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                            }`}
                          >
                            {d === '1' ? '1st' : `${d}th`}
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/65 p-5 space-y-4">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-mono-num font-semibold text-[var(--rv-ink)]">
                          {activeCycle.window}
                        </span>
                        <span className="font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                          {activeCycle.status}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-[var(--rv-ink-muted)]">Safe to spend</span>
                        <span className="font-mono-num text-2xl font-bold text-[var(--rv-ink)]">
                          {activeCycle.safeToSpend}
                        </span>
                      </div>

                      <div className="pt-3 border-t border-[var(--rv-hairline)] space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--rv-ink-muted)]">SARS TFSA Tax Year Cap</span>
                          <span className="font-mono-num font-semibold text-[var(--rv-ink)]">
                            R 18,000 / {TFSA_ANNUAL_LABEL}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[var(--rv-canvas)] border border-[var(--rv-hairline)] overflow-hidden">
                          <div className="h-full w-1/2 rounded-full bg-[#1F513F]" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. RECURRING DEBIT ORDERS + PRIVATE SECURITY VAULT */}
        <section
          id="security"
          className="max-w-6xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Left: Recurring Schedule */}
          <div className="lg:col-span-6 rv-bezel-shell">
            <div className="rv-bezel-core p-6 sm:p-8 h-full flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
                  Recurring bills
                </p>
                <h2 className="font-display text-2xl font-bold tracking-tight text-balance text-[var(--rv-ink)]">
                  Debit orders post themselves on time.
                </h2>
                <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed text-pretty">
                  Set rent, fibre, medical aid, or monthly salary once. FinFlow posts each entry automatically on its due day and keeps every account balance reconciled.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/55 divide-y divide-[var(--rv-hairline)]">
                {RECURRING_SCHEDULE.map((item) => (
                  <div
                    key={item.title}
                    className="px-4 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--rv-surface-elevated)] border border-[var(--rv-hairline)] text-[var(--rv-ink-muted)] shrink-0">
                        {item.day}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display font-semibold text-[var(--rv-ink)] truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-[var(--rv-ink-muted)]">{item.type}</div>
                      </div>
                    </div>
                    <span
                      className={`font-mono-num font-semibold shrink-0 ${
                        'positive' in item && item.positive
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
          </div>

          {/* Right: Warm Parchment Interactive Privacy & Vault Ledger (Zero AI Dark Card) */}
          <div className="lg:col-span-6 rv-bezel-shell">
            <div className="rv-bezel-core p-6 sm:p-8 h-full flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2 max-w-md">
                  <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
                    Private vault
                  </p>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-balance text-[var(--rv-ink)]">
                    Zero bank passwords. Always exportable.
                  </h2>
                  <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed text-pretty">
                    Your banking logins never touch our servers. Every saved ledger entry is encrypted on your device before syncing.
                  </p>
                </div>
                <img
                  src={sunbirdBranchImg}
                  alt="Cape Sugarbird perched on a fynbos branch"
                  width={96}
                  height={96}
                  loading="lazy"
                  decoding="async"
                  className="hidden sm:block w-20 h-20 object-contain shrink-0 select-none -mt-1 -mr-1"
                />
              </div>

              {/* Interactive Live Ciphertext / Plaintext Inspector */}
              <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono-num font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                    {vaultEncryptedView ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {vaultEncryptedView ? 'Stored in cloud (AES 256 GCM)' : 'Unlocked on your device'}
                    </span>
                  </span>

                  <button
                    type="button"
                    aria-pressed={vaultEncryptedView}
                    onClick={() => setVaultEncryptedView((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] active:scale-[0.98] transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                    <span>{vaultEncryptedView ? 'Preview unlocked' : 'Lock vault'}</span>
                  </button>
                </div>

                <div className="rounded-xl border border-[var(--rv-hairline)] bg-[var(--rv-surface-elevated)] px-3.5 py-3 font-mono-num text-xs leading-relaxed">
                  {vaultEncryptedView ? (
                    <div className="space-y-1 text-[var(--rv-ink-muted)] break-all">
                      <div>
                        <span className="text-[#1F513F] dark:text-[#6EE7B7] font-semibold">iv:</span>{' '}
                        9f4a·c81e·72b0·d411
                      </div>
                      <div>
                        <span className="text-[#1F513F] dark:text-[#6EE7B7] font-semibold">cipher:</span>{' '}
                        e7b31a9c40f2…88d4a1b9c6e0
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-[var(--rv-ink)]">
                      <span>FNB Premier Cheque · Woolworths Food</span>
                      <span className="font-semibold shrink-0">−R 1,420.50</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Clean Ledger-Style Privacy Commitments (No Generic AI Icon Boxes) */}
              <dl className="divide-y divide-[var(--rv-hairline)] border-t border-[var(--rv-hairline)] text-xs sm:text-sm">
                {[
                  { term: 'Banking password', detail: 'Never asked or stored' },
                  { term: 'Account sign in', detail: 'Authenticator app 2FA & recovery codes' },
                  { term: 'Data ownership', detail: 'One click Excel CSV & JSON export' },
                ].map((row) => (
                  <div key={row.term} className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[var(--rv-ink-muted)]">{row.term}</dt>
                    <dd className="font-display font-semibold text-[var(--rv-ink)] text-right">
                      {row.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* 7. FAQ — Addressing Real South African Buyer Objections */}
        <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24">
          <div className="space-y-3 mb-8 text-center">
            <img
              src={penguinProteaImg}
              alt="African penguin framed by blooming King Proteas"
              width={136}
              height={102}
              loading="lazy"
              decoding="async"
              className="w-28 h-auto mx-auto object-contain select-none"
            />
            <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
              Common questions
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance text-[var(--rv-ink)]">
              Everything you want to know before signing up.
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.q}
                name="finflow-faq"
                className="group rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] overflow-hidden"
              >
                <summary className="flex items-center justify-between gap-4 px-5 py-4 font-display text-sm sm:text-base font-semibold text-[var(--rv-ink)] cursor-pointer list-none select-none hover:bg-[var(--rv-surface)]/70 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F513F]">
                  <span>{item.q}</span>
                  <ChevronDown className="w-4 h-4 text-[var(--rv-ink-muted)] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-4 pt-1 text-sm text-[var(--rv-ink-muted)] leading-relaxed text-pretty border-t border-[var(--rv-hairline)]">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* 8. PRICING + RISK REVERSAL + FINAL CTA MATCHING THE HERO */}
        <section id="pricing" className="max-w-3xl mx-auto px-4 sm:px-8 pb-20 sm:pb-28 relative">
          <ProteaCornerSprig
            variant="top-right"
            className="hidden sm:block absolute -top-9 right-2 w-28 h-20 z-20 pointer-events-none"
          />

          <div className="rv-bezel-shell relative z-10">
            <div className="rv-bezel-core overflow-hidden">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />
              <div className="p-6 sm:p-10 space-y-7">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-[#1F513F] dark:text-[#6EE7B7]">
                      Simple pricing
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--rv-ink)] mt-1">
                      FinFlow Pro
                    </h2>
                    <p className="text-sm text-[var(--rv-ink-muted)] mt-1">
                      One plan with every South African tool included.
                    </p>
                  </div>

                  <div className="inline-flex p-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                    {(['monthly', 'annual'] as const).map((mode) => {
                      const active = billing === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setBilling(mode)}
                          className={`px-4 h-9 rounded-full text-xs font-display font-semibold transition-colors duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                            active
                              ? 'bg-[#1F513F] text-[#FFFDF8]'
                              : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                          }`}
                        >
                          {mode === 'monthly' ? 'Monthly' : 'Annual (2 months free)'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-4xl sm:text-5xl font-bold tracking-tight text-[var(--rv-ink)]">
                    {billing === 'annual' ? 'R 490' : 'R 49'}
                  </span>
                  <span className="text-sm text-[var(--rv-ink-muted)]">
                    {billing === 'annual' ? 'per year (R 40.83 per month)' : 'per month'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[var(--rv-ink)] pt-3 border-t border-[var(--rv-hairline)]">
                  {[
                    'Unlimited bank accounts & 63 currencies',
                    'Automatic recurring debit orders & salaries',
                    'SA bank statement CSV import',
                    'SARS TFSA cap, RA refund & debt simulator',
                    'Custom payday cycles & Partner Split',
                    'Paystack Card & Instant EFT billing',
                  ].map((feat) => (
                    <div key={feat} className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-semibold text-sm hover:bg-[#184132] active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_12px_24px_-10px_rgba(31,81,63,0.6)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                    >
                      <span>Start your account</span>
                      <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void onStartDemo()}
                      className="inline-flex items-center gap-1.5 text-sm font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:underline underline-offset-4 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
                    >
                      <span>Try live demo first</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[var(--rv-ink-muted)]">
                    Cancel anytime in one click · Full Excel &amp; JSON export · Zero banking passwords required
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Direct Founder Contact & Footer */}
      <footer id="contact" className="border-t border-[var(--rv-border)] bg-[var(--rv-surface)]/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <SidebarBrandEmblem className="w-11 h-10" />
            <div>
              <div className="font-display text-sm font-bold text-[var(--rv-ink)]">
                FinFlow · Heinrich van der Merwe
              </div>
              <div className="text-xs text-[var(--rv-ink-muted)]">
                Direct founder support · South Africa
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="https://wa.me/27815349663?text=Hi%20Heinrich%2C%20I%27d%20like%20to%20ask%20about%20FinFlow."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-semibold hover:bg-[#184132] active:scale-[0.98] transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <MessageCircle className="w-4 h-4 text-[#E4A93C]" />
              <span>WhatsApp 081 534 9663</span>
            </a>

            <a
              href="tel:+27815349663"
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] active:scale-[0.98] transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span className="font-mono-num">081 534 9663</span>
            </a>

            <a
              href="mailto:Heinrichvandermerwe40@gmail.com"
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] active:scale-[0.98] transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
            >
              <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span>Heinrichvandermerwe40@gmail.com</span>
            </a>

            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-semibold text-[var(--rv-ink)] hover:border-[#1F513F] cursor-pointer"
            >
              <span>Terms &amp; Conditions</span>
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-6 text-[11px] text-[var(--rv-ink-muted)] leading-relaxed">
          Personal budgeting and record-keeping tool only, not licensed FAIS financial or SARS tax
          advice. Imported bank statements, category tags, and summaries can contain errors. Always
          double-check figures against your official bank statements and SARS.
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
