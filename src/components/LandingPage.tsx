import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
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
    rows: { merchant: string; tag: string; amount: string; positive?: boolean }[];
  }
> = {
  fnb: {
    label: 'FNB',
    account: 'FNB Premier Cheque',
    currency: 'ZAR',
    balance: 'R 64,200.00',
    rows: [
      { merchant: 'Salary Deposit', tag: 'Auto-Recurring', amount: '+R 42,500.00', positive: true },
      { merchant: 'Woolworths Food', tag: 'Groceries', amount: '−R 1,420.50' },
      { merchant: 'Afrihost Fibre', tag: 'Day 1 · Auto', amount: '−R 899.00' },
    ],
  },
  capitec: {
    label: 'Capitec',
    account: 'Capitec Global One',
    currency: 'ZAR',
    balance: 'R 52,250.00',
    rows: [
      { merchant: 'Monthly Savings Pocket', tag: 'Transfer', amount: '+R 5,000.00', positive: true },
      { merchant: 'Engen Forecourt', tag: 'Fuel & Transport', amount: '−R 1,180.00' },
      { merchant: 'City Power Prepaid', tag: 'Utilities', amount: '−R 950.00' },
    ],
  },
  discovery: {
    label: 'Discovery',
    account: 'Discovery Black Suite',
    currency: 'ZAR',
    balance: 'R 19,840.00',
    rows: [
      { merchant: 'Vitality CashBack', tag: 'Rewards', amount: '+R 640.00', positive: true },
      { merchant: 'Checkers Sixty60', tag: 'Groceries', amount: '−R 785.00' },
      { merchant: 'Discovery Health', tag: 'Day 25 · Auto', amount: '−R 3,450.00' },
    ],
  },
  easyequities: {
    label: 'EasyEquities',
    account: 'EasyEquities TFSA & USD',
    currency: 'USD / ZAR',
    balance: 'R 32,000.00',
    rows: [
      { merchant: 'Satrix MSCI World ETF', tag: 'SARS TFSA', amount: '+R 3,000.00', positive: true },
      { merchant: 'Vanguard S&P 500 (USD)', tag: 'USD Wallet', amount: '+$ 180.00', positive: true },
      { merchant: 'Dividend Reinvest', tag: 'Tax-Free', amount: '+R 412.80', positive: true },
    ],
  },
};

const PAYDAY_CYCLES = {
  '25': { window: '25 Nov — 24 Dec', leftDays: '10 days left', safeToSpend: 'R 11,420' },
  '15': { window: '15 Nov — 14 Dec', leftDays: 'Resets tomorrow', safeToSpend: 'R 3,180' },
  '1': { window: '01 Dec — 31 Dec', leftDays: '17 days left', safeToSpend: 'R 18,320' },
} as const;

export function LandingPage({ onOpenAuth, onStartDemo }: LandingPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  // Interactive UI states on the landing page
  const [heroBlurred, setHeroBlurred] = useState(false);
  const [selectedBank, setSelectedBank] = useState<keyof typeof BANK_PREVIEWS>('fnb');
  const [payday, setPayday] = useState<keyof typeof PAYDAY_CYCLES>('25');
  const [billing, setBilling] = useState<'annual' | 'monthly'>('annual');

  // Pointer-driven 3D tilt springs (compositor transform-only)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(30);

  const springConfig = { stiffness: 150, damping: 24, mass: 0.6 };
  const rotateY = useSpring(pointerX, springConfig);
  const rotateXPointer = useSpring(pointerY, springConfig);
  const smoothGlareX = useSpring(glareX, springConfig);
  const smoothGlareY = useSpring(glareY, springConfig);

  // Scroll-driven 3D elevation (tilts up smoothly as user scrolls into the stage)
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'center center'],
  });
  const scrollRotateX = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [13, 2]
  );
  const scrollScale = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [0.95, 1]
  );

  const combinedRotateX = useTransform(
    [scrollRotateX, rotateXPointer],
    ([s, p]) => Number(s) + Number(p)
  );

  const glareBackground = useMotionTemplate`radial-gradient(540px circle at ${smoothGlareX}% ${smoothGlareY}%, rgba(228, 169, 60, 0.14), transparent 70%)`;

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width; // 0..1
    const ny = (e.clientY - rect.top) / rect.height; // 0..1
    pointerX.set((nx - 0.5) * 11); // -5.5deg .. +5.5deg
    pointerY.set((0.5 - ny) * 8); // -4deg .. +4deg
    glareX.set(nx * 100);
    glareY.set(ny * 100);
  };

  const handleStageLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    glareX.set(50);
    glareY.set(25);
  };

  const activeBank = BANK_PREVIEWS[selectedBank];
  const activeCycle = PAYDAY_CYCLES[payday];

  return (
    <div
      data-testid="finflow-landing-page"
      className="min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex flex-col selection:bg-[#1F513F] selection:text-[#FFFDF8] overflow-x-clip"
    >
      {/* Minimal Floating Capsule Navigation */}
      <div className="fixed top-4 inset-x-0 z-50 px-4 pointer-events-none">
        <motion.header
          initial={prefersReducedMotion ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto max-w-3xl mx-auto h-13 px-3 sm:px-4 rounded-full border border-[var(--rv-border)]/85 bg-[var(--rv-surface-elevated)]/82 backdrop-blur-xl shadow-[0_14px_34px_-16px_rgba(62,46,22,0.22)] flex items-center justify-between gap-3"
        >
          <a
            href="#top"
            className="flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
          >
            <SidebarBrandEmblem className="w-9 h-8" />
            <span className="font-display text-[15px] font-extrabold tracking-[-0.03em] text-[var(--rv-ink)]">
              FinFlow
            </span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden sm:flex items-center gap-4 text-xs font-medium text-[var(--rv-ink-muted)]"
          >
            <a href="#product" className="py-2 px-2 hover:text-[var(--rv-ink)] transition-colors">
              Product
            </a>
            <a href="#pricing" className="py-2 px-2 hover:text-[var(--rv-ink)] transition-colors">
              Pricing
            </a>
            <a href="#contact" className="py-2 px-2 hover:text-[var(--rv-ink)] transition-colors">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3 h-8 rounded-full text-xs font-display font-bold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              data-testid="landing-nav-cta"
              onClick={() => onOpenAuth('register')}
              className="group inline-flex items-center gap-1.5 pl-3.5 pr-1 h-8 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]/80 text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.97] transition-all cursor-pointer"
            >
              <span>Start</span>
              <span className="w-6 h-6 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
            </button>
          </div>
        </motion.header>
      </div>

      <main id="top" className="flex-1">
        {/* HERO + INTERACTIVE 3D PERSPECTIVE STAGE */}
        <section className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 px-4 sm:px-6">
          {/* Subtle atmospheric radial warmth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-10 h-[520px] mx-auto max-w-4xl rounded-full blur-3xl opacity-45"
            style={{
              background:
                'radial-gradient(circle at 50% 32%, rgba(221,162,52,0.20), rgba(31,81,63,0.08) 52%, transparent 75%)',
            }}
          />

          <div className="max-w-3xl mx-auto text-center relative z-10 space-y-5">
            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[2.5rem] sm:text-[3.75rem] lg:text-[4.35rem] font-extrabold tracking-[-0.04em] leading-[1.02] text-[var(--rv-ink)]"
            >
              Private money.
              <br />
              <span className="text-[#1F513F] dark:text-[#6EE7B7]">Effortless clarity.</span>
            </motion.h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.07, ease: [0.22, 1, 0.36, 1] }}
              className="text-sm sm:text-base text-[var(--rv-ink-muted)] max-w-md mx-auto leading-relaxed"
            >
              Every South African bank account, debit order, and tax-free cent in one quiet workspace.
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center justify-center gap-4 pt-2"
            >
              <button
                type="button"
                data-testid="landing-hero-start-btn"
                onClick={() => onOpenAuth('register')}
                className="group inline-flex items-center gap-3 pl-5 pr-1.5 h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs sm:text-sm font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_14px_28px_-12px_rgba(31,81,63,0.65)] cursor-pointer"
              >
                <span>Get started — R 49/mo</span>
                <span className="w-8 h-8 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                </span>
              </button>

              <button
                type="button"
                data-testid="landing-demo-btn"
                onClick={() => void onStartDemo()}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] transition-colors cursor-pointer px-2 py-2"
              >
                <span>Try live demo</span>
                <span aria-hidden="true">→</span>
              </button>
            </motion.div>
          </div>

          {/* 3D INTERACTIVE MULTI-LAYER STAGE */}
          <div
            ref={stageRef}
            onMouseMove={handleStageMove}
            onMouseLeave={handleStageLeave}
            style={{ perspective: 1600 }}
            className="relative max-w-5xl mx-auto mt-12 sm:mt-16"
          >
            {/* Soft Watercolor Horizon Mist Behind the 3D Stage */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute -inset-x-8 -bottom-10 h-56 overflow-hidden opacity-55 dark:opacity-25"
              style={{
                maskImage:
                  'linear-gradient(to bottom, transparent 0%, black 35%, black 80%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, transparent 0%, black 35%, black 80%, transparent 100%)',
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

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              style={{
                rotateX: combinedRotateX,
                rotateY: prefersReducedMotion ? 0 : rotateY,
                scale: scrollScale,
                transformStyle: 'preserve-3d',
              }}
              className="relative mx-auto max-w-4xl"
            >
              {/* PLANE 0: Main Sculpted FinFlow Workspace Window */}
              <div className="rv-bezel-shell relative overflow-hidden shadow-[0_36px_80px_-28px_rgba(48,36,18,0.34)] dark:shadow-[0_40px_90px_-28px_rgba(0,0,0,0.75)]">
                {/* Dynamic specular light reflection */}
                <motion.div
                  aria-hidden="true"
                  style={{ background: glareBackground }}
                  className="pointer-events-none absolute inset-0 z-20"
                />

                <div className="rv-bezel-core overflow-hidden">
                  <NdebeleBeadStrip
                    orientation="horizontal"
                    className="!rounded-none !border-x-0 !border-t-0"
                  />

                  <div className="p-5 sm:p-8 space-y-6">
                    {/* Top Row inside 3D Window */}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
                          Net Worth · ZAR + 63 Currencies
                        </div>
                        <div className="flex items-baseline gap-3 mt-1">
                          <span
                            className={`font-mono-num text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--rv-ink)] transition-[filter] duration-250 ${
                              heroBlurred ? 'blur-[8px] select-none' : ''
                            }`}
                          >
                            R 148,450.00
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#1F513F]/10 text-[#1F513F] dark:text-[#6EE7B7] font-mono-num text-[11px] font-bold">
                            +12.4%
                          </span>
                        </div>
                      </div>

                      {/* Live Interactive Privacy Blur Button right on the 3D card */}
                      <button
                        type="button"
                        aria-pressed={heroBlurred}
                        onClick={() => setHeroBlurred((v) => !v)}
                        aria-label={heroBlurred ? 'Show preview numbers' : 'Blur preview numbers'}
                        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-display font-bold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors cursor-pointer"
                      >
                        {heroBlurred ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                            <span>Privacy on</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Tap to blur</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Smooth Animated Cashflow Curve */}
                    <div className="rounded-2xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/55 p-4 sm:p-5">
                      <svg
                        viewBox="0 0 640 150"
                        className="w-full h-32 sm:h-36 overflow-visible"
                        aria-label="Six month net worth trajectory"
                      >
                        <defs>
                          <linearGradient id="ffLandingArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#1F513F" stopOpacity="0.24" />
                            <stop offset="100%" stopColor="#1F513F" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {[32, 76, 120].map((y) => (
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

                        <motion.path
                          d="M 12 118 C 95 112, 140 94, 210 88 C 280 82, 330 62, 410 54 C 485 46, 555 26, 628 18 L 628 140 L 12 140 Z"
                          fill="url(#ffLandingArea)"
                          initial={prefersReducedMotion ? false : { opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.9, delay: 0.35 }}
                        />

                        <motion.path
                          d="M 12 118 C 95 112, 140 94, 210 88 C 280 82, 330 62, 410 54 C 485 46, 555 26, 628 18"
                          fill="none"
                          stroke="#1F513F"
                          strokeWidth="3"
                          strokeLinecap="round"
                          initial={prefersReducedMotion ? false : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 1.25, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        />

                        {[
                          { x: 12, y: 118, m: 'Jul' },
                          { x: 135, y: 101, m: 'Aug' },
                          { x: 258, y: 84, m: 'Sep' },
                          { x: 382, y: 58, m: 'Oct' },
                          { x: 505, y: 36, m: 'Nov' },
                          { x: 628, y: 18, m: 'Dec' },
                        ].map((pt, i) => (
                          <g key={pt.m}>
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={i === 5 ? 5.5 : 3.5}
                              fill={i === 5 ? '#E4A93C' : '#FFFDF8'}
                              stroke="#1F513F"
                              strokeWidth="2.2"
                            />
                            <text
                              x={pt.x}
                              y={146}
                              textAnchor="middle"
                              className="fill-[var(--rv-ink-muted)] text-[10px] font-mono-num"
                            >
                              {pt.m}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>

                    {/* 3 Clean Metrics Row */}
                    <div className="grid grid-cols-3 gap-3 sm:gap-4">
                      {[
                        { label: 'Money In', value: 'R 42,500', dot: 'bg-[#1F513F]' },
                        { label: 'Money Out', value: 'R 24,180', dot: 'bg-[#D65572]' },
                        { label: 'SARS Tax-Free Left', value: 'R 18,000', dot: 'bg-[#DDA234]' },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/40 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--rv-ink-muted)]">
                            <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                            <span className="truncate">{item.label}</span>
                          </div>
                          <div
                            className={`font-mono-num text-xs sm:text-sm font-extrabold text-[var(--rv-ink)] mt-1 transition-[filter] duration-250 ${
                              heroBlurred ? 'blur-[6px] select-none' : ''
                            }`}
                          >
                            {item.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* PLANE 1 (3D Floating Left Card — translateZ 46px): South African Banks Stack */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, x: -18, y: 12 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.7, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
                style={{ transform: 'translateZ(46px)' }}
                className="hidden md:flex items-center gap-3 absolute -left-7 -bottom-6 z-30 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/95 backdrop-blur-md px-4 py-3 shadow-[0_22px_44px_-16px_rgba(35,33,29,0.28)]"
              >
                <div className="flex -space-x-2">
                  {(['fnb', 'capitec', 'discovery', 'easyequities'] as SouthAfricanBankCode[]).map(
                    (code) => (
                      <BankBadgeIcon
                        key={code}
                        bank={code}
                        className="w-8 h-8 rounded-lg ring-2 ring-[var(--rv-surface-elevated)]"
                      />
                    )
                  )}
                </div>
                <div>
                  <div className="font-display text-xs font-extrabold text-[var(--rv-ink)]">
                    8 SA Banks · 63 Currencies
                  </div>
                  <div className="font-mono-num text-[10.5px] text-[var(--rv-ink-muted)]">
                    Synced in real time
                  </div>
                </div>
              </motion.div>

              {/* PLANE 2 (3D Floating Right Card — translateZ 62px): Auto-Recurring Debit Order Pill */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, x: 18, y: -12 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.7, delay: 0.46, ease: [0.22, 1, 0.36, 1] }}
                style={{ transform: 'translateZ(62px)' }}
                className="hidden md:flex items-center gap-3 absolute -right-6 -top-5 z-30 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/95 backdrop-blur-md px-4 py-2.5 shadow-[0_22px_44px_-16px_rgba(35,33,29,0.28)]"
              >
                <span className="w-2 h-2 rounded-full bg-[#1F513F] animate-pulse" />
                <div className="text-left">
                  <div className="font-display text-[11.5px] font-extrabold text-[var(--rv-ink)]">
                    Auto-Posted · Home Fibre
                  </div>
                  <div className="font-mono-num text-[10.5px] text-[var(--rv-ink-muted)]">
                    Day 1 · −R 899.00
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* MINIMAL INTERACTIVE BENTO SHOWCASE (3 Tactile Interactive Cards, Zero Text-Wall Slop) */}
        <section id="product" className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* BENTO 1 (7 Cols): Interactive SA Bank Switcher & Statement Auto-Tagging */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 rv-bezel-shell"
            >
              <div className="rv-bezel-core p-6 sm:p-7 h-full flex flex-col justify-between gap-6">
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                    Drop a statement. Instant clarity.
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--rv-ink-muted)]">
                    Import CSVs from any major South African bank with automatic merchant tagging and duplicate protection.
                  </p>
                </div>

                {/* Interactive Bank Selector */}
                <div className="space-y-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      Object.keys(BANK_PREVIEWS) as (keyof typeof BANK_PREVIEWS)[]
                    ).map((key) => {
                      const active = selectedBank === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedBank(key)}
                          className={`relative px-3 h-8 rounded-full text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'text-[#FFFDF8]'
                              : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] bg-[var(--rv-surface)]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="ffBankPill"
                              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-[#1F513F] border border-[#C9AA72]"
                            />
                          )}
                          <span className="relative z-10">{BANK_PREVIEWS[key].label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Animated Bank Ledger Card */}
                  <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/55 p-4 min-h-[178px]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selectedBank}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-3"
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-[var(--rv-hairline)]">
                          <div className="flex items-center gap-2.5">
                            <BankBadgeIcon bank={selectedBank} className="w-7 h-7" />
                            <div>
                              <div className="font-display text-xs font-extrabold text-[var(--rv-ink)]">
                                {activeBank.account}
                              </div>
                              <div className="font-mono-num text-[10px] text-[var(--rv-ink-muted)]">
                                {activeBank.currency}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono-num text-sm font-extrabold text-[var(--rv-ink)]">
                            {activeBank.balance}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {activeBank.rows.map((r) => (
                            <div
                              key={r.merchant}
                              className="flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-medium text-[var(--rv-ink)] truncate">
                                  {r.merchant}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-[var(--rv-surface-elevated)] border border-[var(--rv-hairline)] text-[10px] text-[var(--rv-ink-muted)] shrink-0">
                                  {r.tag}
                                </span>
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
            </motion.div>

            {/* BENTO 2 (5 Cols): Interactive Payday Cycle & SARS TFSA */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 rv-bezel-shell"
            >
              <div className="rv-bezel-core p-6 sm:p-7 h-full flex flex-col justify-between gap-6">
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                    Built for the 25th.
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--rv-ink-muted)]">
                    Match your budget to your actual payday and stay within SARS tax-free limits.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Payday Day Picker */}
                  <div className="grid grid-cols-3 p-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                    {(['25', '15', '1'] as const).map((d) => {
                      const active = payday === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPayday(d)}
                          className={`relative h-8 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
                            active ? 'text-[#FFFDF8]' : 'text-[var(--rv-ink-muted)]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="ffPaydayPill"
                              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-[#1F513F]"
                            />
                          )}
                          <span className="relative z-10">
                            {d === '1' ? '1st' : `${d}th`} Payday
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live Cycle Readout */}
                  <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/55 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-num font-bold text-[var(--rv-ink)]">
                        {activeCycle.window}
                      </span>
                      <span className="text-[11px] text-[#1F513F] dark:text-[#6EE7B7] font-bold">
                        {activeCycle.leftDays}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[var(--rv-ink-muted)]">Safe to spend</span>
                      <span className="font-mono-num text-lg font-extrabold text-[var(--rv-ink)]">
                        {activeCycle.safeToSpend}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-[var(--rv-hairline)] space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--rv-ink-muted)]">SARS TFSA Cap</span>
                        <span className="font-mono-num font-bold text-[var(--rv-ink)]">
                          R 18,000 / R 36,000
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--rv-canvas)] overflow-hidden border border-[var(--rv-hairline)]">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: '50%' }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-[#1F513F]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* BENTO 3 (12 Cols): Minimal Zero-Knowledge Security Bar */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-12 rv-bezel-shell"
            >
              <div className="rv-bezel-core p-6 sm:px-8 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 text-[#E4A93C]" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                      No bank passwords. Encrypted on your device.
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--rv-ink-muted)] mt-0.5">
                      AES-256-GCM vault encryption, Authenticator 2FA, and one-click Excel export whenever you want.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px] font-mono-num font-bold text-[var(--rv-ink-muted)]">
                  <span className="px-3 py-1.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                    AES-256-GCM
                  </span>
                  <span className="px-3 py-1.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                    TOTP 2FA
                  </span>
                  <span className="px-3 py-1.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                    CSV / JSON Export
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* MINIMAL SCULPTURAL PRICING CARD */}
        <section id="pricing" className="max-w-xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="rv-bezel-shell shadow-[0_26px_60px_-26px_rgba(48,36,18,0.28)]"
          >
            <div className="rv-bezel-core overflow-hidden">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />

              <div className="p-6 sm:p-9 space-y-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                    Simple pricing.
                  </h2>

                  {/* Sliding Monthly / Annual Toggle */}
                  <div className="inline-flex p-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                    {(['monthly', 'annual'] as const).map((mode) => {
                      const active = billing === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setBilling(mode)}
                          className={`relative px-3.5 h-8 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
                            active ? 'text-[#FFFDF8]' : 'text-[var(--rv-ink-muted)]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="ffPricingSwitch"
                              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-[#1F513F]"
                            />
                          )}
                          <span className="relative z-10">
                            {mode === 'monthly' ? 'Monthly' : 'Annual · −17%'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Animated Price Display */}
                <div className="flex items-baseline gap-2">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={billing}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.18 }}
                      className="font-mono-num text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--rv-ink)]"
                    >
                      {billing === 'annual' ? 'R 490' : 'R 49'}
                    </motion.span>
                  </AnimatePresence>
                  <span className="text-sm text-[var(--rv-ink-muted)]">
                    {billing === 'annual' ? '/ year (2 months free)' : '/ month'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[var(--rv-ink)] pt-1">
                  {[
                    'Unlimited accounts & 63 currencies',
                    'Auto-recurring debit orders',
                    'SA bank CSV import',
                    'SARS TFSA, RA & debt calculators',
                    'Paystack Card & Instant EFT',
                    'Cancel anytime in one click',
                  ].map((feat) => (
                    <div key={feat} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="group w-full h-12 pl-5 pr-1.5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-bold text-xs sm:text-sm flex items-center justify-between hover:bg-[#184132] active:scale-[0.99] transition-all shadow-[0_12px_24px_-10px_rgba(31,81,63,0.6)] cursor-pointer"
                >
                  <span>
                    {billing === 'annual'
                      ? 'Get started — R 490 / year'
                      : 'Get started — R 49 / month'}
                  </span>
                  <span className="w-9 h-9 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* MINIMAL DIRECT FOUNDER CONTACT & FOOTER */}
      <footer id="contact" className="border-t border-[var(--rv-hairline)] mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <SidebarBrandEmblem className="w-10 h-9" />
            <div>
              <div className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                Heinrich van der Merwe
              </div>
              <div className="text-xs text-[var(--rv-ink-muted)]">
                FinFlow South Africa ·{' '}
                <a
                  href="tel:+27608540006"
                  className="font-mono-num inline-block py-1 hover:text-[var(--rv-ink)] transition-colors"
                >
                  060 854 0006
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://wa.me/27608540006?text=Hi%20Heinrich%2C%20I%27d%20like%20to%20chat%20about%20FinFlow."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 h-9 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#E4A93C]" />
              <span>WhatsApp</span>
            </a>

            <a
              href="tel:+27608540006"
              className="inline-flex items-center gap-2 px-4 h-9 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span className="font-mono-num">060 854 0006</span>
            </a>

            <a
              href="mailto:Heinrichvandermerwe40@gmail.com"
              className="inline-flex items-center gap-2 px-4 h-9 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span>Email</span>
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
