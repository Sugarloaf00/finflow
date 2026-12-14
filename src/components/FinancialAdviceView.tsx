import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  Landmark,
  PiggyBank,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { formatZAR } from '../utils/finance';
import { estimateSarsRaTaxBack, simulateDebtPayoff } from '../utils/saBankImport';
import {
  PerchedSunbirdIllustration,
  ProteaCornerSprig,
} from './BotanicalIllustrations';

type RiskProfileId = 'safe' | 'balanced' | 'growth';
type TopicCategory = 'all' | 'tfsa' | 'etfs' | 'debt' | 'retirement' | 'stokvel';

interface PortfolioBucket {
  name: string;
  example: string;
  percent: number;
  color: string;
  why: string;
}

interface RiskProfile {
  id: RiskProfileId;
  title: string;
  tagline: string;
  horizon: string;
  estAnnualReturn: number;
  buckets: PortfolioBucket[];
}

const RISK_PROFILES: RiskProfile[] = [
  {
    id: 'safe',
    title: 'Safe & Steady',
    tagline: 'Best if you are just starting out or need your money within 1–3 years.',
    horizon: '1 – 3 Years',
    estAnnualReturn: 0.08,
    buckets: [
      {
        name: 'High-Interest SA Cash',
        example: 'TymeBank GoalSave, Capitec Notice, Money Market',
        percent: 60,
        color: '#1F513F',
        why: 'Safe emergency cash earning ~7–9% p.a. with quick access.',
      },
      {
        name: 'RSA Retail Savings Bonds',
        example: 'National Treasury 2–5 Year Fixed Rate Bonds',
        percent: 25,
        color: '#DDA234',
        why: 'Government-backed fixed interest with zero brokerage fees.',
      },
      {
        name: 'Local & Global Starter ETF',
        example: 'Satrix Top 40 or Satrix MSCI World (in a TFSA)',
        percent: 15,
        color: '#2B629E',
        why: 'Gentle first step into shares that beat inflation over time.',
      },
    ],
  },
  {
    id: 'balanced',
    title: 'Balanced Growth',
    tagline: 'Most popular mix for steady South African wealth building over 5+ years.',
    horizon: '5 – 10 Years',
    estAnnualReturn: 0.105,
    buckets: [
      {
        name: 'Global Equity ETFs (Rand Hedge)',
        example: 'Satrix MSCI World / Sygnia S&P 500 via TFSA',
        percent: 40,
        color: '#2B629E',
        why: 'Invests in top global companies and protects against a weaker Rand.',
      },
      {
        name: 'South African Shares (JSE)',
        example: 'Satrix Top 40 / CoreShares Top 50 ETF',
        percent: 30,
        color: '#1F513F',
        why: 'Strong local dividend payers and major JSE leaders.',
      },
      {
        name: 'SA Income & Bonds',
        example: 'RSA Retail Bonds / SA Bond ETF',
        percent: 20,
        color: '#DDA234',
        why: 'Smooths out market bumps with steady interest income.',
      },
      {
        name: 'Emergency Cash Buffer',
        example: 'Instant-access SA savings account',
        percent: 10,
        color: '#D65572',
        why: 'Keeps you from ever selling investments during an emergency.',
      },
    ],
  },
  {
    id: 'growth',
    title: 'Long-Term Wealth',
    tagline: 'Built for 10+ years of compounding — higher ups and downs, highest long-term growth.',
    horizon: '10+ Years',
    estAnnualReturn: 0.12,
    buckets: [
      {
        name: 'Global Equity ETFs (TFSA First)',
        example: 'MSCI World, S&P 500 & Emerging Markets ETFs',
        percent: 60,
        color: '#2B629E',
        why: 'Maximum long-term growth across thousands of global businesses.',
      },
      {
        name: 'JSE Equity & SA Property',
        example: 'JSE Top 40 + SA REIT Property ETF',
        percent: 25,
        color: '#1F513F',
        why: 'Captures local growth and tax-free dividend reinvestment.',
      },
      {
        name: 'Retirement Annuity (RA)',
        example: 'Low-cost Regulation 28 Index RA (Sygnia / 10X / Allan Gray)',
        percent: 10,
        color: '#DDA234',
        why: 'Reduces your annual SARS income tax bill while compounding for retirement.',
      },
      {
        name: 'Cash Opportunity Fund',
        example: 'High-interest money market account',
        percent: 5,
        color: '#D65572',
        why: 'Small safety cushion for unexpected bills.',
      },
    ],
  },
];

interface AdviceGuide {
  id: string;
  topic: Exclude<TopicCategory, 'all'>;
  badge: string;
  title: string;
  summary: string;
  steps: string[];
  saTip: string;
}

const SA_ADVICE_GUIDES: AdviceGuide[] = [
  {
    id: 'tfsa-101',
    topic: 'tfsa',
    badge: 'Tax-Free (TFSA)',
    title: 'Start with a Tax-Free Savings Account (TFSA)',
    summary:
      'Every South African can invest up to R 36,000 per tax year (R 3,000/month) and R 500,000 over their lifetime without paying a cent of tax on profits or dividends.',
    steps: [
      'Open a low-cost investment TFSA (not a low-interest bank cash TFSA) so your money compounds in shares over 10+ years.',
      'Never withdraw from a TFSA lightly — withdrawn money does NOT restore your R 500,000 lifetime limit.',
      'Stay strictly under R 36,000 per SARS tax year (1 March – 28 Feb) to avoid the 40% SARS over-contribution penalty.',
    ],
    saTip: 'Even R 500/month inside a global ETF TFSA builds powerful tax-free wealth over time.',
  },
  {
    id: 'emergency-first',
    topic: 'debt',
    badge: 'Safety First',
    title: 'Build a 3-Month Emergency Fund Before Investing',
    summary:
      'Life happens — car repairs, load-shedding inverter batteries, or medical gaps. Keep 3 to 6 months of basic living costs in a separate high-interest savings account.',
    steps: [
      'Add up your essential monthly bills (rent/bond, groceries, transport, utilities).',
      'Start with a mini target of R 10,000 first so it feels achievable quickly.',
      'Keep it in a separate SA savings account earning 7%+ interest so you are not tempted to spend it.',
    ],
    saTip: 'Never put emergency money into the stock market — you want it safe and available the same day.',
  },
  {
    id: 'kill-expensive-debt',
    topic: 'debt',
    badge: 'Debt Freedom',
    title: 'Pay Off Store & Credit Card Debt Faster',
    summary:
      'Store accounts and credit cards in South Africa often charge 18%–24% interest. Paying those off is like earning a guaranteed 20%+ tax-free return.',
    steps: [
      'List all debts from highest interest rate to lowest (Avalanche method) or smallest balance first (Snowball method) for quick wins.',
      'Pay the minimum on every account, then throw every extra Rand at your #1 target debt.',
      'Keep your credit card usage below 30% of your limit to protect your SA credit score.',
    ],
    saTip: 'Once a debt is paid off, redirect that exact monthly debit order straight into savings or your TFSA.',
  },
  {
    id: 'etfs-rand-hedge',
    topic: 'etfs',
    badge: 'ETFs & JSE',
    title: 'Use Low-Cost ETFs & Protect Against a Weak Rand',
    summary:
      'Instead of guessing single stocks, one Exchange Traded Fund (ETF) lets you own hundreds of top local or global companies in one click with tiny fees.',
    steps: [
      'Check the Total Expense Ratio (TER) — aim for low-cost index ETFs under 0.40% per year.',
      'Combine JSE Top 40 ETFs with global ETFs (like MSCI World or S&P 500) traded in Rands on the JSE.',
      'Invest the same amount every month (debit order) so you buy automatically whether markets are up or down.',
    ],
    saTip: 'Global ETFs bought in Rands on the JSE automatically grow when global companies grow OR when the Rand weakens.',
  },
  {
    id: 'ra-tax-refund',
    topic: 'retirement',
    badge: 'Retirement (RA)',
    title: 'Use a Retirement Annuity (RA) to Cut Your SARS Tax',
    summary:
      'Contributions to a pension, provident fund, or RA are tax-deductible up to 27.5% of your taxable income (capped at R 350,000 per year).',
    steps: [
      'If you earn in a higher tax bracket, an RA lets SARS effectively help fund your retirement through annual tax refunds.',
      'Reinvest your annual SARS tax refund straight into your TFSA or emergency fund.',
      'Compare the Effective Annual Cost (EAC) — aim for modern low-fee index RAs under 1% total annual cost.',
    ],
    saTip: 'Remember: RA funds are locked until age 55 (outside the Two-Pot savings component), so keep short-term cash separate.',
  },
  {
    id: 'stokvels-bonds',
    topic: 'stokvel',
    badge: 'Stokvels & Bonds',
    title: 'Upgrade Your Stokvel & Explore RSA Retail Bonds',
    summary:
      'Stokvels are a proud South African saving superpower. Pairing group discipline with interest-bearing accounts or Retail Savings Bonds makes your money work harder.',
    steps: [
      'Keep group stokvel money in an interest-bearing club account (like FNB, Capitec, or Nedbank Stokvel accounts) rather than zero-interest cash.',
      'For safe personal medium-term goals (2–5 years), look at National Treasury RSA Retail Savings Bonds (from R 1,000 with zero fees).',
      'Always agree on a written stokvel constitution with two or more signatories before contributing.',
    ],
    saTip: 'Combining a short-term stokvel payout with a personal TFSA gives you both community support and long-term wealth.',
  },
];

const SIMPLE_ROADMAP = [
  {
    step: '1',
    title: 'Save a R 10k Starter Buffer',
    desc: 'Stop small emergencies from pushing you into debt.',
    color: 'bg-[#1F513F] text-[#FFFDF8]',
  },
  {
    step: '2',
    title: 'Clear High-Interest Debt',
    desc: 'Knock out credit cards & store accounts charging 18%+.',
    color: 'bg-[#D65572] text-[#FFFDF8]',
  },
  {
    step: '3',
    title: 'Grow 3–6 Months Cash',
    desc: 'Park your full emergency fund in a high-interest SA account.',
    color: 'bg-[#DDA234] text-[#1D2B22]',
  },
  {
    step: '4',
    title: 'Invest Tax-Free (TFSA)',
    desc: 'Build up to R 3,000/month in low-cost global & JSE ETFs.',
    color: 'bg-[#2B629E] text-[#FFFDF8]',
  },
  {
    step: '5',
    title: 'Boost Retirement (RA)',
    desc: 'Claim SARS tax deductions and compound for the long run.',
    color: 'bg-[#26231F] text-[#FFFDF8] dark:bg-[#6EE7B7] dark:text-[#17211B]',
  },
];

function estimateFutureValue(monthlyZar: number, annualRate: number, years: number): number {
  const r = annualRate / 12;
  const n = years * 12;
  if (r <= 0) return monthlyZar * n;
  return Math.round(monthlyZar * ((Math.pow(1 + r, n) - 1) / r));
}

export function FinancialAdviceView() {
  const [selectedProfileId, setSelectedProfileId] = useState<RiskProfileId>('balanced');
  const [monthlyAmount, setMonthlyAmount] = useState<number>(2000);
  const [activeTopic, setActiveTopic] = useState<TopicCategory>('all');
  const [openGuideId, setOpenGuideId] = useState<string>('tfsa-101');

  // Simple SARS RA Tax-Back calculator state
  const [raSalary, setRaSalary] = useState<number>(35000);
  const [raMonthly, setRaMonthly] = useState<number>(2500);
  const raEstimate = estimateSarsRaTaxBack(raSalary, raMonthly);

  // Simple Debt Payoff Helper state
  const [debtBalance, setDebtBalance] = useState<number>(25000);
  const [debtRate, setDebtRate] = useState<number>(20);
  const [debtPayment, setDebtPayment] = useState<number>(1000);
  const [debtExtra, setDebtExtra] = useState<number>(500);
  const debtSim = simulateDebtPayoff(debtBalance, debtRate, debtPayment, debtExtra);

  const activeProfile =
    RISK_PROFILES.find((p) => p.id === selectedProfileId) ?? RISK_PROFILES[1];

  const projected10Yr = estimateFutureValue(monthlyAmount, activeProfile.estAnnualReturn, 10);
  const totalContributed10Yr = monthlyAmount * 120;

  const visibleGuides =
    activeTopic === 'all'
      ? SA_ADVICE_GUIDES
      : SA_ADVICE_GUIDES.filter((g) => g.topic === activeTopic);

  return (
    <div className="space-y-7">
      {/* Friendly Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--rv-border)] pb-4">
        <div>
          <p className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
            Plain-English South African Money Guide
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5 text-[var(--rv-ink)]">
            Build Your South African Portfolio
          </h2>
          <p className="text-sm text-[var(--rv-ink-muted)] mt-1 max-w-2xl">
            No confusing finance jargon. Follow 5 simple steps, test a monthly Rand plan below, and
            explore bite-sized South African investing guides.
          </p>
        </div>
      </div>

      {/* 5-Step Simple Money Ladder */}
      <div className="relative">
        <ProteaCornerSprig
          variant="bottom-right"
          className="hidden sm:block absolute -bottom-7 -right-5 w-28 h-22 z-20"
        />
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                The 5-Step Mzansi Money Roadmap
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
              {SIMPLE_ROADMAP.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)]/80 p-4 flex flex-col gap-2"
                >
                  <span
                    className={`w-7 h-7 rounded-full border border-[#C9AA72] font-display font-extrabold text-xs inline-flex items-center justify-center ${item.color}`}
                  >
                    {item.step}
                  </span>
                  <div className="font-display text-sm font-extrabold text-[var(--rv-ink)] leading-snug">
                    {item.title}
                  </div>
                  <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive South African Portfolio Builder */}
      <div className="relative">
        <ProteaCornerSprig
          variant="top-left"
          className="hidden sm:block absolute -top-7 -left-5 w-28 h-22 z-20"
        />
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:p-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
                    Interactive Portfolio Planner
                  </h3>
                  <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                    Pick your comfort level and monthly Rand amount to see how a simple SA portfolio
                    splits your money.
                  </p>
                </div>
              </div>

              {/* 3 Simple Risk Style Buttons */}
              <div
                role="radiogroup"
                aria-label="Choose portfolio risk style"
                className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl sm:rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] self-start"
              >
                {RISK_PROFILES.map((profile) => {
                  const active = profile.id === selectedProfileId;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedProfileId(profile.id)}
                      className={`px-4 py-1.5 rounded-full text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#1F513F] text-[#FFFDF8] dark:bg-[#DDA234] dark:text-[#17211B]'
                          : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                      }`}
                    >
                      {profile.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Monthly Contribution Picker */}
            <div className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)]/80 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="advice-monthly-slider"
                    className="font-display text-sm font-extrabold text-[var(--rv-ink)]"
                  >
                    Monthly Amount to Invest
                  </label>
                  <span className="font-mono-num text-xl font-extrabold text-[#1F513F] dark:text-[#6EE7B7]">
                    {formatZAR(monthlyAmount)} / mo
                  </span>
                </div>
                <input
                  id="advice-monthly-slider"
                  type="range"
                  min={250}
                  max={15000}
                  step={250}
                  value={monthlyAmount}
                  onChange={(e) => setMonthlyAmount(Number(e.target.value))}
                  className="w-full accent-[#1F513F] cursor-pointer"
                />
                <div className="flex flex-wrap gap-2">
                  {[500, 1000, 2000, 3000, 5000, 10000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMonthlyAmount(preset)}
                      className={`px-3 py-1 rounded-full text-xs font-mono-num font-bold border transition-colors cursor-pointer ${
                        monthlyAmount === preset
                          ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72]'
                          : 'bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] border-[var(--rv-border)] hover:text-[var(--rv-ink)]'
                      }`}
                    >
                      R {preset.toLocaleString('en-ZA')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 lg:border-l lg:border-[var(--rv-hairline)] lg:pl-5 space-y-2 relative">
                <div className="text-xs font-display font-bold text-[var(--rv-ink-muted)]">
                  Estimated 10-Year Value ({Math.round(activeProfile.estAnnualReturn * 1000) / 10}% avg
                  p.a.)
                </div>
                <div
                  data-testid="advice-projected-value"
                  className="font-mono-num text-2xl sm:text-3xl font-extrabold text-[var(--rv-ink)]"
                >
                  {formatZAR(projected10Yr)}
                </div>
                <div className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
                  Your deposits: {formatZAR(totalContributed10Yr)} · Est. growth:{' '}
                  <strong className="text-[#1F513F] dark:text-[#6EE7B7]">
                    +{formatZAR(Math.max(0, projected10Yr - totalContributed10Yr))}
                  </strong>
                </div>
              </div>
            </div>

            {/* Visual Allocation Split Bar */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-display font-bold text-[var(--rv-ink)]">
                  {activeProfile.title} Split · Recommended Timeframe: {activeProfile.horizon}
                </span>
                <span className="text-[var(--rv-ink-muted)]">{activeProfile.tagline}</span>
              </div>

              <div className="h-7 rounded-full border-[1.5px] border-[var(--rv-border)] overflow-hidden flex bg-[var(--rv-surface)] p-0.5 gap-0.5">
                {activeProfile.buckets.map((bucket) => (
                  <div
                    key={bucket.name}
                    style={{ width: `${bucket.percent}%`, backgroundColor: bucket.color }}
                    title={`${bucket.name}: ${bucket.percent}%`}
                    className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
                  />
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                {activeProfile.buckets.map((bucket) => {
                  const randShare = Math.round((monthlyAmount * bucket.percent) / 100);
                  return (
                    <div
                      key={bucket.name}
                      className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)]/80 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: bucket.color }}
                          />
                          <span className="font-display text-sm font-extrabold text-[var(--rv-ink)] truncate">
                            {bucket.name}
                          </span>
                        </div>
                        <span className="font-mono-num text-xs font-extrabold text-[var(--rv-ink)] whitespace-nowrap">
                          {bucket.percent}% · {formatZAR(randShare)}/mo
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#1F513F] dark:text-[#6EE7B7]">
                        Examples: {bucket.example}
                      </div>
                      <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                        {bucket.why}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filterable Bite-Sized South African Advice Guides */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#2B629E] dark:text-[#7DD3FC]" />
            <h3 className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
              Explore South African Money Guides
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Topics' },
                { id: 'tfsa', label: 'Tax-Free (TFSA)' },
                { id: 'etfs', label: 'ETFs & JSE' },
                { id: 'debt', label: 'Safety & Debt' },
                { id: 'retirement', label: 'Retirement (RA)' },
                { id: 'stokvel', label: 'Stokvels & Bonds' },
              ] as const
            ).map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => setActiveTopic(topic.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-display font-bold border-[1.5px] transition-colors cursor-pointer ${
                  activeTopic === topic.id
                    ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72]'
                    : 'bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] border-[var(--rv-border)] hover:text-[var(--rv-ink)]'
                }`}
              >
                {topic.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-4">
          {visibleGuides.map((guide) => {
            const isOpen = openGuideId === guide.id;
            return (
              <div
                key={guide.id}
                className="rv-bezel-shell"
              >
                <div className="rv-bezel-core overflow-hidden flex flex-col">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenGuideId(isOpen ? '' : guide.id)}
                    className="p-5 text-left flex items-start justify-between gap-3 cursor-pointer hover:bg-[var(--rv-surface)]/60 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                        {guide.topic === 'tfsa' ? (
                          <PiggyBank className="w-3.5 h-3.5" />
                        ) : guide.topic === 'etfs' ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : guide.topic === 'debt' ? (
                          <Shield className="w-3.5 h-3.5" />
                        ) : (
                          <Landmark className="w-3.5 h-3.5" />
                        )}
                        {guide.badge}
                      </span>
                      <h4 className="font-display text-base font-extrabold text-[var(--rv-ink)] leading-snug">
                        {guide.title}
                      </h4>
                      <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                        {guide.summary}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 text-[var(--rv-ink-muted)] transition-transform duration-200 mt-1 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-[var(--rv-hairline)] bg-[var(--rv-surface)]/60 space-y-3">
                      <div className="text-xs font-display font-bold text-[var(--rv-ink)]">
                        Simple Action Steps:
                      </div>
                      <ul className="space-y-2">
                        {guide.steps.map((step, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-xs text-[var(--rv-ink-muted)] leading-relaxed"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="p-3 rounded-xl bg-[var(--rv-surface-elevated)] border border-[var(--rv-hairline)] text-xs text-[var(--rv-ink)]">
                        <strong>Mzansi Tip:</strong> {guide.saTip}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Simple South African Calculators ("For Dummies") */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Calculator 1: SARS Retirement (RA) Tax-Back Estimator */}
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:p-6 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                SARS Tax-Back Estimator
              </p>
              <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                How Much Could SARS Pay You Back?
              </h3>
              <p className="text-xs text-[var(--rv-ink-muted)]">
                Putting money into a Retirement Annuity (RA) lowers your tax bill. Slide below to see your estimated yearly refund.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Monthly Salary (Before Tax)</span>
                  <span className="font-mono-num text-[#1F513F] dark:text-[#6EE7B7]">
                    {formatZAR(raSalary)}
                  </span>
                </div>
                <input
                  type="range"
                  min={10000}
                  max={120000}
                  step={2500}
                  value={raSalary}
                  onChange={(e) => setRaSalary(Number(e.target.value))}
                  className="w-full accent-[#1F513F] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Monthly RA Savings</span>
                  <span className="font-mono-num text-[#1F513F] dark:text-[#6EE7B7]">
                    {formatZAR(raMonthly)}
                  </span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={15000}
                  step={250}
                  value={raMonthly}
                  onChange={(e) => setRaMonthly(Number(e.target.value))}
                  className="w-full accent-[#1F513F] cursor-pointer"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#1F513F] text-[#FFFDF8] p-4 space-y-1">
              <div className="text-[11px] opacity-85 font-semibold">
                Estimated SARS Refund Every Year ({raEstimate.marginalRatePercent}% tax bracket)
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-[#F7C96B]">
                ~{formatZAR(raEstimate.estimatedAnnualTaxBack)} / year
              </div>
              <div className="text-xs opacity-90">
                Real cost to your pocket after tax back:{' '}
                <strong className="font-mono-num">{formatZAR(raEstimate.netMonthlyCost)}/month</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Calculator 2: Debt Payoff Helper */}
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:p-6 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-mono-num font-bold text-[#D65572]">
                Debt Freedom Helper
              </p>
              <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                Crush Credit Card or Store Debt Faster
              </h3>
              <p className="text-xs text-[var(--rv-ink-muted)]">
                See how much interest and time you save by adding even a small extra amount each month.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold block">Amount Owed (R)</span>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={debtBalance}
                  onChange={(e) => setDebtBalance(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] font-mono-num font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold block">Interest Rate (% / yr)</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  step={0.5}
                  value={debtRate}
                  onChange={(e) => setDebtRate(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] font-mono-num font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold block">Normal Payment (R/mo)</span>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={debtPayment}
                  onChange={(e) => setDebtPayment(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] font-mono-num font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold block">Extra Boost (R/mo)</span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={debtExtra}
                  onChange={(e) => setDebtExtra(Math.max(0, Number(e.target.value)))}
                  className="w-full h-9 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] font-mono-num font-bold"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-4 space-y-1">
              {debtSim.paymentTooLow ? (
                <p className="text-xs font-bold text-[#C94A4A]">
                  Your monthly payment is too low to cover the monthly interest — try increasing it slightly.
                </p>
              ) : (
                <>
                  <div className="text-xs text-[var(--rv-ink-muted)] font-semibold">
                    Debt-free in <strong className="text-[var(--rv-ink)]">{debtSim.boostedMonths} months</strong>{' '}
                    ({debtSim.monthsSaved} months sooner!)
                  </div>
                  <div className="font-mono-num text-xl font-extrabold text-[#1F513F] dark:text-[#6EE7B7]">
                    Save {formatZAR(debtSim.interestSaved)} in interest
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Clear Educational Disclaimer with Subtle Sunbird */}
      <div className="flex items-center justify-center gap-3 pt-2">
        <PerchedSunbirdIllustration flip className="hidden sm:block w-14 h-14 shrink-0 opacity-85" />
        <p className="text-xs text-[var(--rv-ink-muted)] text-center max-w-2xl">
          Educational guide only — not licensed FAIS financial advice. Always verify current SARS tax
          rules and consult an FSCA-registered financial advisor for personal investment decisions.
        </p>
      </div>
    </div>
  );
}
