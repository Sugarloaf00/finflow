import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import mountainHorizonImg from '../assets/images/finflow_sa_mountain_horizon.webp';
import type { SouthAfricanBankCode } from '../types/finance';
import {
  NdebeleBeadStrip,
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
    prefersReducedMotion ? [0, 0] : [8, 0]
  );
  const stageScale = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [0.97, 1]
  );

  const activeBank = BANK_PREVIEWS[selectedBank];
  const activeCycle = PAYDAY_CYCLES[payday];

  return (
    <div
      data-testid="finflow-landing-page"
      className="min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex flex-col selection:bg-[#1F513F] selection:text-[#FFFDF8] overflow-x-clip"
    >
      {/* Clean Sticky Editorial Header */}
      <header className="sticky top-0 z-50 bg-[var(--rv-canvas)]/92 backdrop-blur-md border-b border-[var(--rv-hairline)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
          >
            <SidebarBrandEmblem className="w-10 h-9" />
            <span className="font-display text-lg font-extrabold tracking-[-0.03em] text-[var(--rv-ink)]">
              FinFlow
            </span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--rv-ink-muted)]"
          >
            <a href="#banks" className="py-2 hover:text-[var(--rv-ink)] transition-colors">
              Banks
            </a>
            <a href="#payday" className="py-2 hover:text-[var(--rv-ink)] transition-colors">
              Payday &amp; SARS
            </a>
            <a href="#security" className="py-2 hover:text-[var(--rv-ink)] transition-colors">
              Security
            </a>
            <a href="#pricing" className="py-2 hover:text-[var(--rv-ink)] transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3.5 h-10 rounded-full text-sm font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              data-testid="landing-nav-cta"
              onClick={() => onOpenAuth('register')}
              className="px-5 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              Create account
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* 1. PUBLIC OPENING — Clear in 3 Seconds */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-12 sm:pb-16">
          <div className="max-w-3xl space-y-5">
            <h1 className="font-display text-[2.35rem] sm:text-[3.5rem] lg:text-[4rem] font-extrabold tracking-[-0.038em] leading-[1.05] text-[var(--rv-ink)]">
              Track every Rand across all your South African banks.
            </h1>

            <p className="text-base sm:text-lg text-[var(--rv-ink-muted)] leading-relaxed max-w-2xl">
              Import CSV statements, automate monthly debit orders, and track your R 36,000 SARS tax-free limit in one private workspace — without ever sharing your banking password.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                data-testid="landing-hero-start-btn"
                onClick={() => onOpenAuth('register')}
                className="px-6 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-sm font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_14px_28px_-14px_rgba(31,81,63,0.65)] cursor-pointer"
              >
                Create account
              </button>

              <button
                type="button"
                data-testid="landing-demo-btn"
                onClick={() => void onStartDemo()}
                className="px-5 h-12 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-sm font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors cursor-pointer"
              >
                Try live demo
              </button>
            </div>
          </div>

          {/* Realistic Interactive FinFlow Product Preview */}
          <div ref={stageRef} style={{ perspective: 1400 }} className="mt-12 sm:mt-16">
            <motion.div
              style={{ rotateX: stageRotateX, scale: stageScale }}
              className="rv-bezel-shell shadow-[0_32px_70px_-28px_rgba(44,33,16,0.28)] dark:shadow-[0_36px_80px_-28px_rgba(0,0,0,0.7)]"
            >
              <div className="rv-bezel-core overflow-hidden">
                <NdebeleBeadStrip
                  orientation="horizontal"
                  className="!rounded-none !border-x-0 !border-t-0"
                />

                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Left Sidebar Mirror */}
                  <div className="hidden lg:flex lg:col-span-3 flex-col justify-between border-r border-[var(--rv-hairline)] bg-[var(--rv-surface)]/75 p-5">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <SidebarBrandEmblem className="w-8 h-7" />
                        <span className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                          FinFlow
                        </span>
                      </div>
                      <div className="space-y-1 text-xs font-display font-bold">
                        {['Home', 'My Banks', 'Spending', 'Budgets & Goals', 'SA Advice', 'Settings'].map(
                          (tab, i) => (
                            <div
                              key={tab}
                              className={`px-3 py-2 rounded-xl ${
                                i === 0
                                  ? 'bg-[#1F513F] text-[#FFFDF8]'
                                  : 'text-[var(--rv-ink-muted)]'
                              }`}
                            >
                              {tab}
                            </div>
                          )
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] font-mono-num text-[var(--rv-ink-muted)] pt-4 border-t border-[var(--rv-hairline)]">
                      Sample South African ledger
                    </div>
                  </div>

                  {/* Right Live Snapshot Canvas */}
                  <div className="lg:col-span-9 p-5 sm:p-8 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[var(--rv-ink-muted)]">
                          Total Balance (ZAR + 63 Currencies)
                        </p>
                        <div className="flex items-baseline gap-3 mt-1">
                          <span
                            className={`font-mono-num text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--rv-ink)] transition-[filter] duration-200 ${
                              blurred ? 'blur-[8px] select-none' : ''
                            }`}
                          >
                            R 148,450.00
                          </span>
                          <span className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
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

                    {/* 4 Exact FinFlow KPI Summary Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'Total Balance', value: 'R 148,450', color: 'bg-[#1F513F]' },
                        { label: 'Money In', value: 'R 42,500', color: 'bg-[#DDA234]' },
                        { label: 'Money Out', value: 'R 24,180', color: 'bg-[#D65572]' },
                        { label: 'Tax-Free Left', value: 'R 18,000', color: 'bg-[#2B629E]' },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-2xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/55 p-3.5 relative overflow-hidden"
                        >
                          <div className={`absolute top-0 inset-x-0 h-1 ${kpi.color}`} />
                          <div className="text-[11px] font-medium text-[var(--rv-ink-muted)]">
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

                    {/* Clean 6-Month Net Worth Chart */}
                    <div className="rounded-2xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/45 p-4 sm:p-5">
                      <svg
                        viewBox="0 0 640 140"
                        className="w-full h-32 overflow-visible"
                        role="img"
                        aria-label="Six month net worth trend from July to December"
                      >
                        <defs>
                          <linearGradient id="ffProArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#1F513F" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#1F513F" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {[28, 70, 112].map((y) => (
                          <line
                            key={y}
                            x1="0"
                            y1={y}
                            x2="640"
                            y2={y}
                            stroke="currentColor"
                            strokeOpacity="0.08"
                            strokeDasharray="3 5"
                          />
                        ))}
                        <path
                          d="M 16 108 C 100 102, 160 88, 230 82 C 300 76, 360 56, 440 46 C 510 38, 570 24, 624 16 L 624 128 L 16 128 Z"
                          fill="url(#ffProArea)"
                        />
                        <motion.path
                          d="M 16 108 C 100 102, 160 88, 230 82 C 300 76, 360 56, 440 46 C 510 38, 570 24, 624 16"
                          fill="none"
                          stroke="#1F513F"
                          strokeWidth="2.75"
                          strokeLinecap="round"
                          initial={prefersReducedMotion ? false : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                        />
                        {[
                          { x: 16, y: 108, m: 'Jul' },
                          { x: 138, y: 94, m: 'Aug' },
                          { x: 260, y: 78, m: 'Sep' },
                          { x: 382, y: 54, m: 'Oct' },
                          { x: 504, y: 34, m: 'Nov' },
                          { x: 624, y: 16, m: 'Dec' },
                        ].map((pt, idx) => (
                          <g key={pt.m}>
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={idx === 5 ? 5 : 3.2}
                              fill={idx === 5 ? '#E4A93C' : '#FFFDF8'}
                              stroke="#1F513F"
                              strokeWidth="2"
                            />
                            <text
                              x={pt.x}
                              y={136}
                              textAnchor="middle"
                              className="fill-[var(--rv-ink-muted)] text-[10px] font-mono-num"
                            >
                              {pt.m}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 2. SOUTH AFRICAN BANKS & CSV IMPORT */}
        <section id="banks" className="border-t border-[var(--rv-hairline)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                Import CSV statements from every major South African bank.
              </h2>
              <p className="text-sm sm:text-base text-[var(--rv-ink-muted)] leading-relaxed">
                Drop in a statement from FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery Bank, TymeBank, or EasyEquities. Local retailers are tagged automatically and overlapping dates are skipped so balances never double-count.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 pt-2">
                {ALL_SA_BANKS.map((b) => (
                  <div
                    key={b.code}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl border border-[var(--rv-hairline)] bg-[var(--rv-surface-elevated)]"
                  >
                    <BankBadgeIcon bank={b.code} className="w-7 h-7 shrink-0" />
                    <span className="text-xs font-display font-bold text-[var(--rv-ink)] truncate">
                      {b.name}
                    </span>
                  </div>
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
                              : 'bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] border border-[var(--rv-hairline)] hover:text-[var(--rv-ink)]'
                          }`}
                        >
                          {BANK_PREVIEWS[key].label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
                    63 currencies supported
                  </span>
                </div>

                <div className="rounded-2xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/55 p-5 min-h-[210px]">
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
        </section>

        {/* 3. PAYDAY CYCLES, AUTO-RECURRING & SARS TFSA */}
        <section id="payday" className="border-t border-[var(--rv-hairline)] bg-[var(--rv-surface)]/45">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: Interactive Payday & SARS TFSA Card */}
            <div className="lg:col-span-6 rv-bezel-shell">
              <div className="rv-bezel-core p-6 sm:p-7 space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rv-ink)]">
                    Budget on your actual payday.
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--rv-ink-muted)]">
                    Switch between the 25th, 15th, or 1st of the month. Your SARS TFSA annual (R 36,000) and lifetime (R 500,000) caps update alongside it.
                  </p>
                </div>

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

            {/* Right: Auto-Recurring Debit Orders Schedule */}
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                Debit orders and salaries post themselves on time.
              </h2>
              <p className="text-sm sm:text-base text-[var(--rv-ink-muted)] leading-relaxed">
                Set recurring expenses like rent, fibre, medical aid, or monthly salary once. FinFlow posts each entry automatically on its due day and keeps every account balance reconciled.
              </p>

              <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] divide-y divide-[var(--rv-hairline)]">
                {RECURRING_SCHEDULE.map((item) => (
                  <div
                    key={item.title}
                    className="px-4 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] shrink-0">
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
        </section>

        {/* 4. PRIVACY & SECURITY SPECIFICATIONS */}
        <section id="security" className="border-t border-[var(--rv-hairline)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                Your financial data stays encrypted and under your control.
              </h2>
              <p className="text-sm sm:text-base text-[var(--rv-ink-muted)]">
                No screen-scraping bots, no stored banking PINs, and no lock-in.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[var(--rv-hairline)] pt-8">
              {[
                {
                  icon: Lock,
                  title: 'Zero bank passwords',
                  body: 'You never hand over online banking credentials. Add transactions in seconds or upload standard CSV statements.',
                },
                {
                  icon: ShieldCheck,
                  title: 'AES-256-GCM & TOTP 2FA',
                  body: 'Records are encrypted on your device and protected by Authenticator App Two-Factor Authentication with recovery codes.',
                },
                {
                  icon: Check,
                  title: 'One-click Excel & JSON export',
                  body: 'Download a full copy of your accounts, spending, budgets, and savings goals anytime in CSV or JSON format.',
                },
              ].map((spec) => {
                const Icon = spec.icon;
                return (
                  <div key={spec.title} className="space-y-2.5">
                    <Icon className="w-5 h-5 text-[#1F513F] dark:text-[#6EE7B7]" strokeWidth={2} />
                    <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                      {spec.title}
                    </h3>
                    <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
                      {spec.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. PRICING WITH TERMS */}
        <section id="pricing" className="border-t border-[var(--rv-hairline)] bg-[var(--rv-surface)]/45">
          <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
            <div className="rv-bezel-shell">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[var(--rv-ink)] pt-2 border-t border-[var(--rv-hairline)]">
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
                      className="px-7 h-12 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-bold text-sm hover:bg-[#184132] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      {billing === 'annual'
                        ? 'Subscribe for R 490 / year'
                        : 'Subscribe for R 49 / month'}
                    </button>
                    <span className="text-xs text-[var(--rv-ink-muted)]">
                      SA Debit Card, Credit Card &amp; Instant EFT
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle Watercolor Horizon Footer Accent */}
          <div className="w-full overflow-hidden pointer-events-none select-none">
            <img
              src={mountainHorizonImg}
              alt=""
              width={1600}
              height={584}
              loading="lazy"
              className="w-full max-h-[210px] object-cover object-top opacity-80 dark:opacity-35"
            />
          </div>
        </section>
      </main>

      {/* Direct Founder Contact & Footer */}
      <footer id="contact" className="border-t border-[var(--rv-border)] bg-[var(--rv-canvas)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <SidebarBrandEmblem className="w-10 h-9" />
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
