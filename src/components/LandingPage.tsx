import {
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Globe2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import finflowLoginLogo from '../assets/images/finflow_login_logo.webp';
import mountainHorizonImg from '../assets/images/finflow_sa_mountain_horizon.webp';
import {
  NdebeleBeadStrip,
  ProteaCornerSprig,
  SidebarBrandEmblem,
} from './BotanicalIllustrations';

interface LandingPageProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onStartDemo: () => Promise<void>;
}

const FEATURES = [
  {
    icon: Globe2,
    title: 'All Your Banks & 63 Currencies',
    body: 'Track Cheque, Savings, Credit Cards, Stokvels, TFSA, and offshore accounts in one synced total.',
  },
  {
    icon: CalendarClock,
    title: 'Auto-Recurring Debit Orders',
    body: 'Set rent, fibre, insurance, or salary once. FinFlow posts them on time every month automatically.',
  },
  {
    icon: FileSpreadsheet,
    title: 'SA Bank CSV Statement Import',
    body: 'Drop in CSVs from FNB, Capitec, Standard Bank, Absa, Nedbank, TymeBank, or Discovery with automatic local merchant tagging.',
  },
  {
    icon: TrendingUp,
    title: 'SARS TFSA, RA & Debt Tools',
    body: 'Stay under the R 36,000/yr TFSA cap, estimate your SARS RA tax-back refund, and simulate faster debt payoff.',
  },
  {
    icon: Lock,
    title: 'Private, Encrypted & 2FA Ready',
    body: 'No bank passwords needed. Protected with AES-256 encryption, Authenticator 2FA, and one-tap Privacy Blur.',
  },
  {
    icon: Smartphone,
    title: 'Fast on Phone & Desktop',
    body: 'Log cash or tap purchases in 3 taps on mobile, switch light or dark mode, and export to Excel anytime.',
  },
] as const;

const SA_BANKS = [
  'FNB',
  'Capitec',
  'Standard Bank',
  'Absa',
  'Nedbank',
  'Discovery Bank',
  'TymeBank',
  'EasyEquities',
] as const;

const FAQS = [
  {
    q: 'Do I have to share my online banking password?',
    a: 'No. FinFlow never asks for your bank login details. You add entries manually in seconds, automate monthly debit orders, or upload standard CSV bank statements.',
  },
  {
    q: 'Which South African banks are supported?',
    a: 'FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery Bank, TymeBank, and EasyEquities — plus multi-currency accounts in 63 world currencies.',
  },
  {
    q: 'How does billing work and can I cancel?',
    a: 'Choose R 49/month or R 490/year (2 months free) via Paystack South Africa using your debit card, credit card, or Instant EFT. You can cancel anytime from Settings.',
  },
  {
    q: 'Can I export my financial data?',
    a: 'Yes. Download a complete Excel/CSV spreadsheet or full JSON backup of your accounts, spending, budgets, and savings goals in one click.',
  },
] as const;

export function LandingPage({ onOpenAuth, onStartDemo }: LandingPageProps) {
  return (
    <div
      data-testid="finflow-landing-page"
      className="min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex flex-col overflow-x-hidden"
    >
      {/* Sticky Navigation Header */}
      <header className="sticky top-0 z-40 bg-[var(--rv-canvas)]/95 backdrop-blur-md border-b border-[var(--rv-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[70px] flex items-center justify-between gap-3">
          <a
            href="#top"
            className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] rounded-xl"
          >
            <SidebarBrandEmblem className="w-12 h-10" />
            <div>
              <span className="block font-display text-lg font-extrabold tracking-tight leading-none text-[var(--rv-ink)]">
                FinFlow
              </span>
              <span className="text-[11px] font-medium text-[var(--rv-ink-muted)]">
                Simple Money
              </span>
            </div>
          </a>

          <nav aria-label="Landing page navigation" className="hidden md:flex items-center gap-6 text-xs font-display font-bold text-[var(--rv-ink-muted)]">
            <a href="#features" className="hover:text-[var(--rv-ink)] transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-[var(--rv-ink)] transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[var(--rv-ink)] transition-colors">
              FAQ
            </a>
            <a href="#contact" className="hover:text-[var(--rv-ink)] transition-colors">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex text-xs font-display font-bold text-[var(--rv-ink)] hover:text-[#1F513F] transition-colors cursor-pointer px-2 py-1.5"
            >
              Sign In
            </button>
            <button
              type="button"
              data-testid="landing-nav-cta"
              onClick={() => onOpenAuth('register')}
              className="group inline-flex items-center gap-2 pl-4 pr-1.5 h-9 sm:h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.6)] cursor-pointer whitespace-nowrap"
            >
              <span>Get Started</span>
              <span className="w-6 h-6 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section with Botanical Watercolor Horizon */}
        <section className="relative pt-10 sm:pt-14 pb-16 sm:pb-24 overflow-hidden">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Built in South Africa · Private Personal Finance</span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[var(--rv-ink)]">
                  Simple money tracking built for South Africa.
                </h1>

                <p className="text-sm sm:text-base text-[var(--rv-ink-muted)] leading-relaxed max-w-xl">
                  See all your bank accounts, monthly debit orders, budgets, and SARS tax-free savings in one calm, private dashboard — without sharing your banking passwords.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    data-testid="landing-hero-start-btn"
                    onClick={() => onOpenAuth('register')}
                    className="group inline-flex items-center gap-3 pl-5 pr-1.5 h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs sm:text-sm font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_12px_24px_-10px_rgba(31,81,63,0.65)] cursor-pointer"
                  >
                    <span>Start Now — R 49/mo</span>
                    <span className="w-8 h-8 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
                    </span>
                  </button>

                  <a
                    href="https://wa.me/27608540006?text=Hi%20Heinrich%2C%20I%27d%20like%20to%20find%20out%20more%20about%20FinFlow."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 h-11 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs sm:text-sm font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7]" />
                    <span>WhatsApp Heinrich</span>
                  </a>
                </div>

                <div className="pt-0.5">
                  <button
                    type="button"
                    data-testid="landing-demo-btn"
                    onClick={() => void onStartDemo()}
                    className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                  >
                    <span>Try Live Demo</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>

              {/* Right UI Preview Card (Matches Exact FinFlow Dashboard UI) */}
              <div className="lg:col-span-6 relative">
                <ProteaCornerSprig
                  variant="top-right"
                  className="hidden sm:block absolute -top-9 -right-5 w-28 h-20 z-20 pointer-events-none"
                />
                <div className="rv-bezel-shell relative z-10">
                  <div className="rv-bezel-core overflow-hidden">
                    <NdebeleBeadStrip
                      orientation="horizontal"
                      className="!rounded-none !border-x-0 !border-t-0"
                    />
                    <div className="p-5 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={finflowLoginLogo}
                            alt="FinFlow Soaring Sunbird emblem"
                            width={48}
                            height={48}
                            fetchPriority="high"
                            className="w-11 h-11 object-contain"
                          />
                          <div>
                            <p className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                              Sawubona
                            </p>
                            <h2 className="font-display text-base font-extrabold text-[var(--rv-ink)] leading-tight">
                              Your Money Snapshot
                            </h2>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[10.5px] font-mono-num font-bold text-[var(--rv-ink-muted)]">
                          63 Currencies
                        </span>
                      </div>

                      {/* 4 Exact FinFlow KPI Tiles */}
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: 'Total Balance', value: 'R 148,450.00', bar: 'bg-[#1F513F]' },
                          { label: 'Money In (Month)', value: 'R 42,500.00', bar: 'bg-[#DDA234]' },
                          { label: 'Money Out (Month)', value: 'R 24,180.00', bar: 'bg-[#D65572]' },
                          { label: 'Tax-Free Left', value: 'R 18,000.00', bar: 'bg-[#2B629E]' },
                        ].map((kpi) => (
                          <div
                            key={kpi.label}
                            className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-3.5 relative overflow-hidden"
                          >
                            <div className={`absolute top-0 left-0 right-0 h-1 ${kpi.bar}`} />
                            <div className="text-[10.5px] font-semibold text-[var(--rv-ink-muted)]">
                              {kpi.label}
                            </div>
                            <div className="font-mono-num text-sm sm:text-base font-extrabold text-[var(--rv-ink)] mt-1">
                              {kpi.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Supported SA Banks Strip */}
                      <div className="pt-1 border-t border-[var(--rv-hairline)]">
                        <p className="text-[10.5px] font-mono-num font-bold text-[var(--rv-ink-muted)] mb-2">
                          Works with South African banks &amp; accounts
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {SA_BANKS.map((bank) => (
                            <span
                              key={bank}
                              className="px-2.5 py-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[10.5px] font-display font-bold text-[var(--rv-ink)]"
                            >
                              {bank}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Watercolor Table Mountain Horizon Backdrop */}
          <div className="mt-10 sm:mt-12 w-full overflow-hidden pointer-events-none select-none">
            <img
              src={mountainHorizonImg}
              alt="Table Mountain watercolor horizon"
              width={1600}
              height={584}
              fetchPriority="high"
              className="w-full max-h-[260px] object-cover object-top opacity-90"
            />
            <NdebeleBeadStrip
              orientation="horizontal"
              className="!rounded-none !border-x-0"
            />
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
              Everything Included
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
              Built for real South African budgets, debit orders, and SARS rules.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="rv-bezel-shell">
                  <div className="rv-bezel-core p-5 h-full flex flex-col gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#1F513F]/10 text-[#1F513F] dark:text-[#6EE7B7] inline-flex items-center justify-center">
                      <Icon className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                      {feat.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <p className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
              Simple Pricing
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
              One plan. Every feature included.
            </h2>
            <p className="text-xs sm:text-sm text-[var(--rv-ink-muted)]">
              Secured by Paystack South Africa (Debit Card, Credit Card &amp; Instant EFT). Cancel anytime.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Monthly Plan */}
            <div className="rv-bezel-shell">
              <div className="rv-bezel-core p-6 h-full flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <div className="text-xs font-display font-bold text-[var(--rv-ink-muted)]">
                    Monthly
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono-num text-3xl font-extrabold text-[var(--rv-ink)]">
                      R 49
                    </span>
                    <span className="text-xs text-[var(--rv-ink-muted)]">/ month</span>
                  </div>
                  <p className="text-xs text-[var(--rv-ink-muted)]">
                    Flexible month-to-month billing. Cancel whenever you want.
                  </p>
                </div>

                <ul className="space-y-2 text-xs text-[var(--rv-ink)]">
                  {[
                    'Unlimited bank accounts & 63 currencies',
                    'Auto-recurring monthly debit orders & salaries',
                    'SA Bank CSV import & duplicate guard',
                    'SARS TFSA tracker, RA calculator & debt planner',
                    'Full Excel / CSV / JSON data export',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="w-full h-11 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] hover:border-[#1F513F] font-display font-bold text-xs text-[var(--rv-ink)] transition-colors cursor-pointer"
                >
                  Choose Monthly — R 49/mo
                </button>
              </div>
            </div>

            {/* Annual Plan */}
            <div className="rv-bezel-shell">
              <div className="rv-bezel-core overflow-hidden h-full flex flex-col justify-between">
                <NdebeleBeadStrip
                  orientation="horizontal"
                  className="!rounded-none !border-x-0 !border-t-0"
                />
                <div className="p-6 flex-1 flex flex-col justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                        Annual
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E4A93C] text-[#1D2B22] text-[10.5px] font-display font-extrabold">
                        Save R 98 · 2 Months Free
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono-num text-3xl font-extrabold text-[var(--rv-ink)]">
                        R 490
                      </span>
                      <span className="text-xs text-[var(--rv-ink-muted)]">/ year (~R 41/mo)</span>
                    </div>
                    <p className="text-xs text-[var(--rv-ink-muted)]">
                      Best value for year-round budgeting, tax seasons, and savings goals.
                    </p>
                  </div>

                  <ul className="space-y-2 text-xs text-[var(--rv-ink)]">
                    {[
                      'Everything in Monthly included',
                      '2 months free compared to monthly billing',
                      'Priority WhatsApp support with the founder',
                      'Automatic SARS tax-year rule updates',
                      'Cancel anytime before renewal',
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="w-full h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] hover:bg-[#184132] font-display font-bold text-xs transition-colors shadow-[0_10px_22px_-10px_rgba(31,81,63,0.6)] cursor-pointer"
                  >
                    Choose Annual — R 490/yr
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Native Accordion FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
              Common Questions
            </p>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
              Quick answers before you start
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, i) => (
              <details
                key={item.q}
                name="finflow-landing-faq"
                open={i === 0}
                className="rv-accordion group"
              >
                <summary className="p-4 flex items-center justify-between gap-3 select-none cursor-pointer">
                  <span className="font-display font-bold text-sm text-[var(--rv-ink)]">
                    {item.q}
                  </span>
                  <ChevronDown className="w-4 h-4 text-[var(--rv-ink-muted)] shrink-0 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="px-4 pb-4 pt-1 text-xs text-[var(--rv-ink-muted)] leading-relaxed border-t border-[var(--rv-hairline)]">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Direct Contact Section — Heinrich van der Merwe */}
        <section id="contact" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 pb-16">
          <div className="rv-bezel-shell">
            <div className="rv-bezel-core overflow-hidden">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />
              <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <p className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                    Questions or Demo Request?
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rv-ink)]">
                    Talk directly to Heinrich van der Merwe
                  </h2>
                  <p className="text-xs text-[var(--rv-ink-muted)] max-w-md leading-relaxed">
                    Need help getting started, importing your bank statements, or setting up FinFlow for your household? Reach out directly on phone, WhatsApp, or email.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 shrink-0 min-w-[230px]">
                  <a
                    href="https://wa.me/27608540006?text=Hi%20Heinrich%2C%20I%20saw%20FinFlow%20and%20would%20like%20to%20chat."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center justify-center gap-2 hover:bg-[#184132] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#E4A93C]" />
                    <span>WhatsApp · 060 854 0006</span>
                  </a>
                  <a
                    href="tel:+27608540006"
                    className="h-10 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center justify-center gap-2 hover:border-[#1F513F] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                    <span>Call · 060 854 0006</span>
                  </a>
                  <a
                    href="mailto:Heinrichvandermerwe40@gmail.com"
                    className="h-10 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center justify-center gap-2 hover:border-[#1F513F] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                    <span>Heinrichvandermerwe40@gmail.com</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--rv-border)] bg-[var(--rv-surface)]/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--rv-ink-muted)]">
          <div className="font-display font-bold text-[var(--rv-ink)]">
            FinFlow · Simple Money · South Africa
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span>Heinrich van der Merwe</span>
            <a href="tel:+27608540006" className="font-mono-num hover:text-[var(--rv-ink)]">
              060 854 0006
            </a>
            <a
              href="mailto:Heinrichvandermerwe40@gmail.com"
              className="hover:text-[var(--rv-ink)]"
            >
              Heinrichvandermerwe40@gmail.com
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
