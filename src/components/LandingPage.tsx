import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import finflowLoginLogo from '../assets/images/finflow_login_logo.webp';
import mountainHorizonImg from '../assets/images/finflow_sa_mountain_horizon.webp';
import categorySugarbirdImg from '../assets/images/category_sugarbird_basket.webp';
import goalsPenguinsImg from '../assets/images/goals_penguins_signpost.webp';
import type { SouthAfricanBankCode } from '../types/finance';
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
      { merchant: 'Monthly Salary', category: 'Auto-Recurring', date: '25 Nov', amount: '+R 42,500.00', positive: true },
      { merchant: 'Woolworths Food', category: 'Groceries', date: '02 Dec', amount: '−R 1,420.50' },
      { merchant: 'Afrihost Fibre', category: 'Day 1 · Auto', date: '01 Dec', amount: '−R 899.00' },
    ],
  },
  capitec: {
    label: 'Capitec',
    account: 'Capitec Global One',
    currency: 'ZAR',
    balance: 'R 52,250.00',
    rows: [
      { merchant: 'Emergency Savings', category: 'Transfer', date: '26 Nov', amount: '+R 5,000.00', positive: true },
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
      { merchant: 'Discovery Health', category: 'Day 25 · Auto', date: '25 Nov', amount: '−R 3,450.00' },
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
      { merchant: 'Quarterly Dividend', category: 'Tax-Free', date: '28 Nov', amount: '+R 412.80', positive: true },
    ],
  },
};

const PAYDAY_CYCLES = {
  '25': { window: '25 Nov – 24 Dec', status: '10 days remaining', safeToSpend: 'R 11,420.00' },
  '15': { window: '15 Nov – 14 Dec', status: 'Resets tomorrow', safeToSpend: 'R 3,180.00' },
  '1': { window: '01 Dec – 31 Dec', status: '17 days remaining', safeToSpend: 'R 18,320.00' },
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

// Stock bar heights echoing the ascending bars inside the FinFlow Soaring Sunbird logo
const LOGO_INSPIRED_BARS = [
  { month: 'Jul', h: 38, color: '#2B629E' },
  { month: 'Aug', h: 52, color: '#D65572' },
  { month: 'Sep', h: 64, color: '#E4A93C' },
  { month: 'Oct', h: 74, color: '#2B629E' },
  { month: 'Nov', h: 86, color: '#1F513F' },
  { month: 'Dec', h: 100, color: '#1F513F' },
] as const;

export function LandingPage({ onOpenAuth, onStartDemo }: LandingPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const [blurred, setBlurred] = useState(false);
  const [selectedBank, setSelectedBank] = useState<keyof typeof BANK_PREVIEWS>('fnb');
  const [payday, setPayday] = useState<keyof typeof PAYDAY_CYCLES>('25');
  const [billing, setBilling] = useState<'annual' | 'monthly'>('annual');

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'center center'],
  });
  const stageRotateX = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [9, 0]
  );
  const stageScale = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [0.965, 1]
  );

  const activeBank = BANK_PREVIEWS[selectedBank];
  const activeCycle = PAYDAY_CYCLES[payday];

  return (
    <div
      data-testid="finflow-landing-page"
      className="min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex flex-col selection:bg-[#1F513F] selection:text-[#FFFDF8] overflow-x-clip"
    >
      {/* Signature Botanical Parchment Top Bar with Centered Protea & Sunbird Garland */}
      <header className="sticky top-0 z-50 h-[74px] bg-[var(--rv-canvas)]/94 backdrop-blur-md border-b border-[var(--rv-border)] overflow-hidden">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-3">
          <a
            href="#top"
            className="relative z-10 flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
          >
            <SidebarBrandEmblem className="w-12 h-11 -ml-1" />
            <div>
              <span className="block font-display text-lg font-extrabold tracking-[-0.03em] leading-none text-[var(--rv-ink)]">
                FinFlow
              </span>
              <span className="block text-[11px] font-medium text-[var(--rv-ink-muted)] mt-0.5">
                Simple Money
              </span>
            </div>
          </a>

          {/* Exact FinFlow Watercolor Botanical Garland (King Proteas, Bird of Paradise & Sunbird) */}
          <div className="hidden lg:flex items-center justify-center pointer-events-none select-none flex-1 max-w-[440px] h-full overflow-visible">
            <HeaderBotanicalGarland className="w-[430px] h-[132px] scale-[1.18] translate-y-1.5" />
          </div>

          <div className="relative z-10 flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3.5 h-10 rounded-full text-xs sm:text-sm font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              data-testid="landing-nav-cta"
              onClick={() => onOpenAuth('register')}
              className="group inline-flex items-center gap-2 pl-4 pr-1.5 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs sm:text-sm font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_10px_22px_-10px_rgba(31,81,63,0.65)] cursor-pointer whitespace-nowrap"
            >
              <span>Create account</span>
              <span className="w-7 h-7 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* 1. HERO — Inspired Directly by the Soaring Sunbird Logo & Table Mountain Horizon */}
        <section className="relative pt-12 sm:pt-16 pb-16 sm:pb-24 overflow-hidden">
          {/* Soft Table Mountain Watercolor Horizon Anchoring the Hero */}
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
            {/* Editorial Opening Centered Around Your Exact Soaring Sunbird Crest */}
            <div className="max-w-3xl mx-auto text-center space-y-5">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="flex justify-center"
              >
                <img
                  src={finflowLoginLogo}
                  alt="FinFlow Soaring Sunbird emblem"
                  width={132}
                  height={112}
                  fetchPriority="high"
                  className="w-24 sm:w-28 h-auto object-contain select-none drop-shadow-[0_10px_22px_rgba(31,81,63,0.16)]"
                />
              </motion.div>

              <motion.h1
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-[2.35rem] sm:text-[3.5rem] lg:text-[4.15rem] font-extrabold tracking-[-0.04em] leading-[1.04] text-[var(--rv-ink)]"
              >
                Track every Rand across all your{' '}
                <span className="text-[#1F513F] dark:text-[#6EE7B7]">South African banks.</span>
              </motion.h1>

              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="text-sm sm:text-lg text-[var(--rv-ink-muted)] leading-relaxed max-w-xl mx-auto"
              >
                Import CSV statements, automate monthly debit orders, and track your R 36,000 SARS tax-free cap — without ever sharing your banking password.
              </motion.p>

              {/* 4-Color Sunbird Heritage Accent Line (Emerald · Gold · Table Bay Blue · Protea Crimson) */}
              <div
                aria-hidden="true"
                className="flex items-center justify-center gap-1.5 pt-0.5"
              >
                <span className="h-1.5 w-10 rounded-full bg-[#1F513F]" />
                <span className="h-1.5 w-7 rounded-full bg-[#E4A93C]" />
                <span className="h-1.5 w-6 rounded-full bg-[#2B629E]" />
                <span className="h-1.5 w-5 rounded-full bg-[#D65572]" />
              </div>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center justify-center gap-3.5 pt-2"
              >
                <button
                  type="button"
                  data-testid="landing-hero-start-btn"
                  onClick={() => onOpenAuth('register')}
                  className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_14px_28px_-12px_rgba(31,81,63,0.65)] cursor-pointer"
                >
                  <span>Create account</span>
                  <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="landing-demo-btn"
                  onClick={() => void onStartDemo()}
                  className="px-6 h-12 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/92 backdrop-blur-sm text-sm font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors cursor-pointer"
                >
                  Try live demo
                </button>
              </motion.div>
            </div>

            {/* Authentic FinFlow Dashboard Showcase Framed with King Protea Sprigs & Ndebele Beadwork */}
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
                    {/* Authentic Botanical Left Sidebar with Watermark + Vertical Ndebele Divider */}
                    <div className="hidden lg:flex lg:col-span-3 relative bg-[var(--rv-surface)] overflow-hidden">
                      <SidebarBotanicalWatermark className="absolute inset-0 pointer-events-none" />
                      <div className="relative z-10 flex-1 flex flex-col justify-between p-5">
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <SidebarBrandEmblem className="w-9 h-8" />
                            <div>
                              <span className="block font-display text-sm font-extrabold text-[var(--rv-ink)] leading-none">
                                FinFlow
                              </span>
                              <span className="block text-[10px] text-[var(--rv-ink-muted)] mt-0.5">
                                Simple Money
                              </span>
                            </div>
                          </div>
                          <NdebeleBeadStrip orientation="horizontal" className="!h-[8px]" />
                          <div className="space-y-1 text-xs font-display font-bold">
                            {[
                              'Home',
                              'My Banks',
                              'Spending',
                              'Budgets & Goals',
                              'SA Advice',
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

                        <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/90 px-3 py-2 text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
                          63 World Currencies
                        </div>
                      </div>
                      <NdebeleBeadStrip orientation="vertical" className="h-full" />
                    </div>

                    {/* Right Live Money Snapshot Canvas */}
                    <div className="lg:col-span-9 p-5 sm:p-8 space-y-6 bg-[var(--rv-surface-elevated)]">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                            Sawubona · Your Money Snapshot
                          </p>
                          <div className="flex items-baseline gap-3 mt-1">
                            <span
                              className={`font-mono-num text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--rv-ink)] transition-[filter] duration-200 ${
                                blurred ? 'blur-[8px] select-none' : ''
                              }`}
                            >
                              R 148,450.00
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#E2EFE7] dark:bg-[#1F513F]/35 text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                              +R 18,320 this month
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-pressed={blurred}
                          onClick={() => setBlurred((v) => !v)}
                          className="inline-flex items-center gap-2 px-4 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors cursor-pointer"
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
                          { label: 'Tax-Free Left', value: 'R 18,000', color: 'bg-[#2B629E]' },
                        ].map((kpi) => (
                          <div
                            key={kpi.label}
                            className="rounded-2xl border border-[var(--rv-border)]/75 bg-[var(--rv-surface)]/55 p-3.5 relative overflow-hidden"
                          >
                            <div className={`absolute top-0 inset-x-0 h-1.5 ${kpi.color}`} />
                            <div className="text-[11px] font-medium text-[var(--rv-ink-muted)] mt-0.5">
                              {kpi.label}
                            </div>
                            <div
                              className={`font-mono-num text-base font-extrabold text-[var(--rv-ink)] mt-1 transition-[filter] duration-200 ${
                                blurred ? 'blur-[6px] select-none' : ''
                              }`}
                            >
                              {kpi.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Logo-Inspired Ascending Stock Bars + Soaring Emerald Growth Curve */}
                      <div className="rounded-2xl border border-[var(--rv-border)]/70 bg-[var(--rv-surface)]/45 p-4 sm:p-5">
                        <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--rv-ink-muted)] mb-3">
                          <span>6-Month Growth · Sample Ledger</span>
                          <span className="text-[#1F513F] dark:text-[#6EE7B7] font-bold">
                            Savings Rate 43%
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
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                style={{ backgroundColor: bar.color }}
                                className="w-full max-w-[44px] rounded-t-xl border border-[#23211D]/15 shadow-xs"
                              />
                              <span className="text-[10.5px] font-mono-num text-[var(--rv-ink-muted)]">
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

        {/* 2. SOUTH AFRICAN BANKS & CSV IMPORT — Framed in Your Double-Hairline Botanical Parchment */}
        <section id="banks" className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
          <div className="rv-parchment-double-frame">
            <div className="rv-parchment-double-inner p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-5">
                <img
                  src={categorySugarbirdImg}
                  alt="Cape Sugarbird perched on King Protea botanical watercolor"
                  width={260}
                  height={160}
                  loading="lazy"
                  className="w-52 sm:w-60 h-auto object-contain select-none -ml-2"
                />
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                  Drop a bank CSV. Every retailer tagged automatically.
                </h2>
                <p className="text-sm sm:text-base text-[var(--rv-ink-muted)] leading-relaxed">
                  Works with FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery Bank, TymeBank, and EasyEquities. Duplicates are flagged automatically so balances stay exact.
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {ALL_SA_BANKS.map((b) => (
                    <span
                      key={b.code}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[11px] font-display font-bold text-[var(--rv-ink)]"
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
                            className={`px-3.5 h-9 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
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
                        transition={{ duration: 0.16 }}
                        className="space-y-4"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-[var(--rv-hairline)]">
                          <div className="flex items-center gap-3">
                            <BankBadgeIcon bank={selectedBank} className="w-8 h-8" />
                            <div>
                              <div className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                                {activeBank.account}
                              </div>
                              <div className="font-mono-num text-xs text-[var(--rv-ink-muted)]">
                                {activeBank.currency}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono-num text-base font-extrabold text-[var(--rv-ink)]">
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
                                <div className="text-[11px] text-[var(--rv-ink-muted)]">
                                  {r.category} · {r.date}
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
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. PAYDAY CYCLES, SAVINGS GOALS & SARS TFSA — Framed in Your Signature Ndebele Triangle Band */}
        <section id="payday" className="max-w-6xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24">
          <div className="rv-ndebele-triangle-outer">
            <div className="rv-ndebele-triangle-band">
              <div className="rv-ndebele-triangle-inner p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-5">
                  <img
                    src={goalsPenguinsImg}
                    alt="Boulders Beach penguins with Emergency Fund, Stokvel, Holiday, and Tax-Free signpost"
                    width={340}
                    height={190}
                    loading="lazy"
                    className="w-64 sm:w-72 h-auto object-contain rounded-xl select-none"
                  />
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                    Built for the 25th, stokvels, and SARS tax-free limits.
                  </h2>
                  <p className="text-sm sm:text-base text-[var(--rv-ink-muted)] leading-relaxed">
                    Align your monthly budget to your real payday, track your R 36,000 annual &amp; R 500,000 lifetime TFSA limits before triggering penalties, and simulate your RA tax refund.
                  </p>
                </div>

                <div className="lg:col-span-6 rv-bezel-shell">
                  <div className="rv-bezel-core p-6 space-y-5">
                    <div className="grid grid-cols-3 p-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                      {(['25', '15', '1'] as const).map((d) => {
                        const active = payday === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setPayday(d)}
                            className={`h-9 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1F513F] text-[#FFFDF8]'
                                : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                            }`}
                          >
                            {d === '1' ? '1st' : `${d}th`} Payday
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/65 p-5 space-y-4">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-mono-num font-bold text-[var(--rv-ink)]">
                          {activeCycle.window}
                        </span>
                        <span className="font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                          {activeCycle.status}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-[var(--rv-ink-muted)]">Safe to spend</span>
                        <span className="font-mono-num text-2xl font-extrabold text-[var(--rv-ink)]">
                          {activeCycle.safeToSpend}
                        </span>
                      </div>

                      <div className="pt-3 border-t border-[var(--rv-hairline)] space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--rv-ink-muted)]">SARS TFSA Tax Year Cap</span>
                          <span className="font-mono-num font-bold text-[var(--rv-ink)]">
                            R 18,000 / R 36,000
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

        {/* 4. AUTO-RECURRING DEBIT ORDERS + DEEP EMERALD SECURITY VAULT */}
        <section id="security" className="max-w-6xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Auto-Recurring Schedule */}
          <div className="lg:col-span-6 rv-bezel-shell">
            <div className="rv-bezel-core p-6 sm:p-8 h-full flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                  Debit orders post themselves on time.
                </h2>
                <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
                  Set rent, fibre, medical aid, or monthly salary once. FinFlow posts each entry automatically on its due day and keeps every balance reconciled.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/55 divide-y divide-[var(--rv-hairline)]">
                {RECURRING_SCHEDULE.map((item) => (
                  <div
                    key={item.title}
                    className="px-4 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[var(--rv-surface-elevated)] border border-[var(--rv-hairline)] text-[var(--rv-ink-muted)] shrink-0">
                        {item.day}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-[var(--rv-ink)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--rv-ink-muted)]">{item.type}</div>
                      </div>
                    </div>
                    <span
                      className={`font-mono-num font-bold shrink-0 ${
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

          {/* Right: Deep Fynbos Emerald & Gold Security Vault Panel */}
          <div className="lg:col-span-6 rounded-[1.25rem] p-[2px] border-[1.5px] border-[#C9AA72] bg-[#153B2D] text-[#FBF7EE] shadow-[0_24px_54px_-22px_rgba(16,45,34,0.65)]">
            <div className="h-full rounded-[calc(1.25rem-2px)] border border-[#E4A93C]/35 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-mono-num font-bold text-[#E4A93C]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Private Vault Architecture</span>
                </div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#FFFDF8]">
                  Zero bank passwords. Always exportable.
                </h2>
                <p className="text-sm text-[#D6E2DC] leading-relaxed">
                  No screen-scraping bots, no stored banking PINs, and no lock-in. Your numbers stay encrypted on your device.
                </p>
              </div>

              <div className="space-y-3.5 border-t border-white/15 pt-5">
                {[
                  {
                    icon: Lock,
                    title: 'AES-256-GCM Device Encryption',
                    desc: 'Protected by Authenticator App 2FA and single-use recovery codes.',
                  },
                  {
                    icon: EyeOff,
                    title: 'One-Tap Privacy Blur',
                    desc: 'Blur all Rand balances instantly when sharing screenshots or working in public.',
                  },
                  {
                    icon: Check,
                    title: 'Full Excel / CSV & JSON Ownership',
                    desc: 'Export your complete financial history in one click anytime.',
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.title} className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#E4A93C]/15 border border-[#E4A93C]/40 text-[#E4A93C] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="font-display text-sm font-bold text-[#FFFDF8]">
                          {row.title}
                        </div>
                        <div className="text-xs text-[#C7D7CF] mt-0.5">{row.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 5. PRICING CARD WITH PROTEA CORNERS & NDEBELE CROWN */}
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
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                      FinFlow Pro
                    </h2>
                    <p className="text-sm text-[var(--rv-ink-muted)] mt-1">
                      Billed in South African Rand via Paystack. Cancel anytime.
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
                          className={`px-4 h-9 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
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
                  <span className="font-mono-num text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                    {billing === 'annual' ? 'R 490' : 'R 49'}
                  </span>
                  <span className="text-sm text-[var(--rv-ink-muted)]">
                    {billing === 'annual' ? 'per year (R 40.83 / month)' : 'per month'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[var(--rv-ink)] pt-3 border-t border-[var(--rv-hairline)]">
                  {[
                    'Unlimited bank accounts & 63 currencies',
                    'Auto-recurring debit orders & salaries',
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

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="group inline-flex items-center gap-3 pl-6 pr-1.5 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-bold text-sm hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_12px_24px_-10px_rgba(31,81,63,0.6)] cursor-pointer"
                  >
                    <span>
                      {billing === 'annual'
                        ? 'Subscribe for R 490 / year'
                        : 'Subscribe for R 49 / month'}
                    </span>
                    <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                    </span>
                  </button>
                  <span className="text-xs text-[var(--rv-ink-muted)]">
                    SA Debit Card, Credit Card &amp; Instant EFT
                  </span>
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
              <div className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                FinFlow · Heinrich van der Merwe
              </div>
              <div className="text-xs text-[var(--rv-ink-muted)]">
                Direct support · South Africa
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="https://wa.me/27608540006?text=Hi%20Heinrich%2C%20I%27d%20like%20to%20ask%20about%20FinFlow."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#E4A93C]" />
              <span>WhatsApp 060 854 0006</span>
            </a>

            <a
              href="tel:+27608540006"
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span className="font-mono-num">060 854 0006</span>
            </a>

            <a
              href="mailto:Heinrichvandermerwe40@gmail.com"
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span>Heinrichvandermerwe40@gmail.com</span>
            </a>
          </div>
        </div>
        <NdebeleBeadStrip
          orientation="horizontal"
          className="!rounded-none !border-x-0 !border-b-0"
        />
      </footer>
    </div>
  );
}
