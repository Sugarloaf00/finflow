import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import type { BankAccount, ExpenseCategory, TransactionRecord } from '../types/finance';
import { formatZAR, type PortfolioSummary } from '../utils/finance';
import {
  buildBankAllocationBreakdown,
  buildCategoryDonutSegments,
  buildMonthlyCashflowSeries,
  buildSmoothAreaPath,
  buildSmoothSvgPath,
  computeCashflowWindowStats,
  computeNiceAxisMax,
  computeNiceBalanceRange,
  computeNiceRateRange,
  formatAxisCurrency,
  formatMonthDisplay,
  formatMonthWindowLabel,
  shiftMonthKey,
} from '../utils/charts';
import { NdebeleDonutOrnament, ProteaCornerSprig } from './BotanicalIllustrations';
import { useI18n } from '../utils/i18n';

interface AnalyticsChartsDashboardProps {
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  summary: PortfolioSummary;
  selectedMonthKey: string;
  currentMonthKey: string;
  onChangeSelectedMonth: (monthKey: string) => void;
  onFilterByCategory: (category: ExpenseCategory) => void;
}

type CashflowChartMode = 'bars' | 'networth' | 'savings';
type WindowSpanMonths = 6 | 12;

function handleFocusgroupKeys(e: React.KeyboardEvent<HTMLDivElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const btns = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
  const idx = btns.indexOf(document.activeElement as HTMLButtonElement);
  if (idx === -1) return;
  e.preventDefault();
  const next =
    e.key === 'ArrowRight'
      ? (idx + 1) % btns.length
      : e.key === 'ArrowLeft'
        ? (idx - 1 + btns.length) % btns.length
        : e.key === 'Home'
          ? 0
          : btns.length - 1;
  btns[next]?.focus();
}

export function AnalyticsChartsDashboard({
  accounts,
  transactions,
  summary,
  selectedMonthKey,
  currentMonthKey,
  onChangeSelectedMonth,
  onFilterByCategory,
}: AnalyticsChartsDashboardProps) {
  const { tx, tCategory, tAccountKind, tMonth } = useI18n();
  const [chartMode, setChartMode] = useState<CashflowChartMode>('bars');
  const [windowMonths, setWindowMonths] = useState<WindowSpanMonths>(6);
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(5);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<ExpenseCategory | null>(null);
  const [showAllCategories, setShowAllCategories] = useState<boolean>(false);
  const [hoveredSliceKind, setHoveredSliceKind] = useState<string | null>(null);
  const [hoveredCredit, setHoveredCredit] = useState<boolean>(false);

  // Focus the end month whenever selectedMonthKey or 6M/12M window changes
  useEffect(() => {
    setActiveMonthIdx(windowMonths - 1);
    setHoveredMonthIdx(null);
  }, [selectedMonthKey, windowMonths]);

  const monthlySeries = useMemo(
    () => buildMonthlyCashflowSeries(transactions, summary.netWorth, selectedMonthKey, windowMonths),
    [transactions, summary.netWorth, selectedMonthKey, windowMonths]
  );

  const windowStats = useMemo(
    () => computeCashflowWindowStats(monthlySeries),
    [monthlySeries]
  );

  const windowRangeLabel = useMemo(
    () => formatMonthWindowLabel(monthlySeries),
    [monthlySeries]
  );

  const donutRadius = 70;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const { totalSpent, segments } = useMemo(
    () => buildCategoryDonutSegments(summary.categoryBreakdown, donutCircumference),
    [summary.categoryBreakdown, donutCircumference]
  );

  const bankAllocation = useMemo(
    () => buildBankAllocationBreakdown(accounts),
    [accounts]
  );

  const safeActiveIdx = Math.min(monthlySeries.length - 1, Math.max(0, activeMonthIdx));
  const displayIdx = hoveredMonthIdx !== null ? hoveredMonthIdx : safeActiveIdx;
  const activePoint = monthlySeries[displayIdx] ?? monthlySeries[monthlySeries.length - 1];
  const hoveredPoint = hoveredMonthIdx !== null ? monthlySeries[hoveredMonthIdx] ?? null : null;

  const activeSegment =
    segments.find((s) => s.category === selectedCategory) ?? segments[0] ?? null;
  const hoveredSegment =
    hoveredCategory !== null ? segments.find((s) => s.category === hoveredCategory) ?? null : null;
  const visibleSegments = showAllCategories ? segments : segments.slice(0, 5);

  const hoveredSlice =
    hoveredSliceKind !== null
      ? bankAllocation.slices.find((s) => s.kind === hoveredSliceKind) ?? null
      : null;

  // Responsive SVG geometry with generous plot height and clean compact Y-axis margin
  const svgW = 640;
  const svgH = 258;
  const padL = 62;
  const padR = 18;
  const padT = 26;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const colW = plotW / Math.max(1, monthlySeries.length);

  const hasTxActivity = monthlySeries.some((p) => p.income > 0 || p.expenses > 0);

  const rawMaxBar = Math.max(
    0,
    ...monthlySeries.map((p) => Math.max(p.income, p.expenses))
  );
  const yMaxBars = hasTxActivity ? computeNiceAxisMax(rawMaxBar) : 1_000;

  const minNetWorth = Math.min(...monthlySeries.map((p) => p.netWorth));
  const maxNetWorth = Math.max(...monthlySeries.map((p) => p.netWorth));
  const { min: nwMin, max: nwMax } = computeNiceBalanceRange(minNetWorth, maxNetWorth);

  const { min: rateMin, max: rateMax } = useMemo(
    () => computeNiceRateRange(monthlySeries.map((p) => p.savingsRatePercent)),
    [monthlySeries]
  );

  const getX = (index: number) => padL + (plotW / monthlySeries.length) * (index + 0.5);
  const getBarY = (val: number) =>
    padT + plotH - (Math.max(0, Math.min(yMaxBars, val)) / yMaxBars) * plotH;
  const getNwY = (val: number) =>
    padT + plotH - ((val - nwMin) / Math.max(1, nwMax - nwMin)) * plotH;
  const getRateY = (pct: number) => {
    const clamped = Math.max(rateMin, Math.min(rateMax, pct));
    return padT + plotH - ((clamped - rateMin) / Math.max(1, rateMax - rateMin)) * plotH;
  };

  // Smooth monotone cubic Bezier curves for Balance, Savings %, and Spending Rhythm
  const netWorthCoords = useMemo(
    () => monthlySeries.map((pt, i) => ({ x: getX(i), y: getNwY(pt.netWorth) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [monthlySeries, nwMin, nwMax]
  );
  const netWorthSplinePath = useMemo(() => buildSmoothSvgPath(netWorthCoords), [netWorthCoords]);
  const netWorthAreaPath = useMemo(
    () => buildSmoothAreaPath(netWorthCoords, padT + plotH),
    [netWorthCoords, padT, plotH]
  );

  const rateZeroY = getRateY(0);
  const savingsCoords = useMemo(
    () => monthlySeries.map((pt, i) => ({ x: getX(i), y: getRateY(pt.savingsRatePercent) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [monthlySeries, rateMin, rateMax]
  );
  const savingsSplinePath = useMemo(() => buildSmoothSvgPath(savingsCoords), [savingsCoords]);
  const savingsAreaPath = useMemo(
    () => buildSmoothAreaPath(savingsCoords, rateZeroY),
    [savingsCoords, rateZeroY]
  );

  const avgExpenseY =
    hasTxActivity && windowStats.avgExpenses > 0 ? getBarY(windowStats.avgExpenses) : null;

  // Deltas for active month vs window average
  const incomeVsAvgPct =
    windowStats.avgIncome > 0 && activePoint.income > 0
      ? Math.round(((activePoint.income - windowStats.avgIncome) / windowStats.avgIncome) * 100)
      : null;
  const expenseVsAvgPct =
    windowStats.avgExpenses > 0 && activePoint.expenses > 0
      ? Math.round(((activePoint.expenses - windowStats.avgExpenses) / windowStats.avgExpenses) * 100)
      : null;

  const windowGrowth =
    monthlySeries.length >= 2
      ? Math.round((monthlySeries[monthlySeries.length - 1].netWorth - monthlySeries[0].netWorth) * 100) / 100
      : 0;

  return (
    <section id="analytics-charts" className="scroll-mt-24 space-y-5">
      {/* Top Row: Cashflow & Trend Studio (7 cols) + Ornate Ndebele Category Spend Card (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Chart 1: Multi-Mode Cashflow, Balance & Savings Studio */}
        <div className="lg:col-span-7 rv-bezel-shell flex flex-col">
          <div className="relative overflow-hidden rv-bezel-core px-5 pt-4 pb-4 sm:px-6 flex flex-col justify-between gap-3 flex-1">
            <ProteaCornerSprig
              variant="soft-bg"
              className="pointer-events-none absolute -right-5 -bottom-6 w-40 h-32 z-0"
            />

            {/* Header & Controls */}
            <div className="relative z-10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-bold text-[var(--rv-ink)]">
                    {chartMode === 'bars'
                      ? tx('Money in vs money out')
                      : chartMode === 'networth'
                        ? tx('Balance over time')
                        : tx('Monthly savings rate')}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {/* 6M / 12M Span Toggle */}
                  <div
                    role="group"
                    aria-label="Chart time span"
                    className="inline-flex items-center p-0.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]/80"
                  >
                    {([6, 12] as const).map((span) => {
                      const active = windowMonths === span;
                      return (
                        <button
                          key={span}
                          type="button"
                          onClick={() => setWindowMonths(span)}
                          className={`px-2 py-1 rounded-full text-[10.5px] font-mono-num font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#C9AA72]/30 text-[var(--rv-ink)]'
                              : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                          }`}
                        >
                          {span}M
                        </button>
                      );
                    })}
                  </div>

                  {/* Chart Mode Switcher */}
                  <div
                    {...({ focusgroup: 'radiogroup wrap' } as Record<string, string>)}
                    role="radiogroup"
                    aria-label="Select chart view"
                    onKeyDown={handleFocusgroupKeys}
                    className="inline-flex items-center p-0.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]/80 gap-0.5"
                  >
                    {(
                      [
                        { id: 'bars', label: tx('In vs Out') },
                        { id: 'networth', label: tx('Balance') },
                        { id: 'savings', label: tx('Saved %') },
                      ] as const
                    ).map((mode) => {
                      const active = chartMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setChartMode(mode.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#1F513F] text-[#FFFDF8]'
                              : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Date Range Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="chart-prev-month"
                    aria-label="Previous month"
                    onClick={() => onChangeSelectedMonth(shiftMonthKey(selectedMonthKey, -1))}
                    className="w-7 h-7 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[var(--rv-ink)] inline-flex items-center justify-center hover:bg-[#1F513F] hover:text-[#FFFDF8] hover:border-[#1F513F] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  <label className="relative inline-flex items-center h-7 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-mono-num font-bold text-[var(--rv-ink)] focus-within:border-[#1F513F] cursor-pointer">
                    <input
                      type="month"
                      data-testid="chart-month-picker"
                      aria-label="Jump to any month and year"
                      value={selectedMonthKey}
                      onChange={(e) => {
                        if (/^\d{4}-\d{2}$/.test(e.target.value)) {
                          onChangeSelectedMonth(e.target.value);
                        }
                      }}
                      className="bg-transparent text-[11px] font-mono-num font-bold text-[var(--rv-ink)] outline-none cursor-pointer"
                    />
                  </label>

                  <button
                    type="button"
                    data-testid="chart-next-month"
                    aria-label="Next month"
                    onClick={() => onChangeSelectedMonth(shiftMonthKey(selectedMonthKey, 1))}
                    className="w-7 h-7 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[var(--rv-ink)] inline-flex items-center justify-center hover:bg-[#1F513F] hover:text-[#FFFDF8] hover:border-[#1F513F] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  {selectedMonthKey !== currentMonthKey && (
                    <button
                      type="button"
                      data-testid="chart-today-btn"
                      onClick={() => onChangeSelectedMonth(currentMonthKey)}
                      className="h-7 px-2.5 rounded-full border border-[#C9AA72] bg-[#1F513F]/10 text-[#1F513F] dark:text-[#6EE7B7] text-[11px] font-display font-bold hover:bg-[#1F513F] hover:text-[#FFFDF8] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {tx('Current month')}
                    </button>
                  )}
                </div>

                <span
                  data-testid="chart-window-label"
                  className="text-[11px] font-mono-num font-semibold text-[var(--rv-ink-muted)]"
                >
                  {windowRangeLabel}
                </span>
              </div>

              {/* Active Month Live Readout & Window Benchmark Strip */}
              <div className="grid grid-cols-3 divide-x divide-[var(--rv-hairline)] border-y border-[var(--rv-hairline)] py-2.5">
                {chartMode === 'bars' && (
                  <>
                    <div className="pr-2.5 sm:pr-4 min-w-0">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)]">
                        <span className="w-2 h-2 rounded-full bg-[#2C6E54] shrink-0" />
                        <span className="truncate">In · {formatMonthDisplay(activePoint.monthKey)}</span>
                      </div>
                      <div className="font-mono-num text-xs sm:text-sm font-bold text-[var(--rv-ink)] mt-0.5 truncate">
                        {formatZAR(activePoint.income)}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        {incomeVsAvgPct !== null && windowStats.activeMonthsCount > 1
                          ? `${incomeVsAvgPct >= 0 ? '+' : ''}${incomeVsAvgPct}% vs ${windowMonths}M avg`
                          : `Avg ${formatAxisCurrency(windowStats.avgIncome)}`}
                      </div>
                    </div>

                    <div className="px-2.5 sm:px-4 min-w-0">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)]">
                        <span className="w-2 h-2 rounded-full bg-[#D65572] shrink-0" />
                        <span className="truncate">Out · {formatMonthDisplay(activePoint.monthKey)}</span>
                      </div>
                      <div className="font-mono-num text-xs sm:text-sm font-bold text-[var(--rv-ink)] mt-0.5 truncate">
                        {formatZAR(activePoint.expenses)}
                      </div>
                      <div
                        className={`text-[10px] font-mono-num truncate ${
                          expenseVsAvgPct !== null && expenseVsAvgPct <= 0
                            ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                            : 'text-[var(--rv-ink-muted)]'
                        }`}
                      >
                        {expenseVsAvgPct !== null && windowStats.activeMonthsCount > 1
                          ? `${expenseVsAvgPct > 0 ? '+' : ''}${expenseVsAvgPct}% vs ${windowMonths}M avg`
                          : `Avg ${formatAxisCurrency(windowStats.avgExpenses)}`}
                      </div>
                    </div>

                    <div className="pl-2.5 sm:pl-4 min-w-0">
                      <div className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] truncate">
                        {activePoint.netCashflow >= 0 ? tx('Kept') : tx('Overspent')}
                      </div>
                      <div
                        className={`font-mono-num text-xs sm:text-sm font-bold mt-0.5 truncate ${
                          activePoint.netCashflow >= 0
                            ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                            : 'text-[#C94A4A]'
                        }`}
                      >
                        {formatZAR(activePoint.netCashflow, {
                          signed: activePoint.netCashflow !== 0,
                        })}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        {activePoint.income > 0
                          ? `${activePoint.savingsRatePercent}% saved · ${activePoint.txCount} entries`
                          : `${activePoint.txCount} entries`}
                      </div>
                    </div>
                  </>
                )}

                {chartMode === 'networth' && (
                  <>
                    <div className="pr-2.5 sm:pr-4 min-w-0">
                      <div className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] truncate">
                        Balance · {formatMonthDisplay(activePoint.monthKey)}
                      </div>
                      <div className="font-mono-num text-xs sm:text-sm font-bold text-[var(--rv-ink)] mt-0.5 truncate">
                        {formatZAR(activePoint.netWorth)}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        End of month
                      </div>
                    </div>

                    <div className="px-2.5 sm:px-4 min-w-0">
                      <div className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] truncate">
                        Month change
                      </div>
                      <div
                        className={`font-mono-num text-xs sm:text-sm font-bold mt-0.5 truncate ${
                          activePoint.netCashflow >= 0
                            ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                            : 'text-[#C94A4A]'
                        }`}
                      >
                        {formatZAR(activePoint.netCashflow, {
                          signed: activePoint.netCashflow !== 0,
                        })}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        {activePoint.txCount} entries
                      </div>
                    </div>

                    <div className="pl-2.5 sm:pl-4 min-w-0">
                      <div className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] truncate">
                        {windowMonths}M net change
                      </div>
                      <div
                        className={`font-mono-num text-xs sm:text-sm font-bold mt-0.5 truncate ${
                          windowGrowth >= 0
                            ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                            : 'text-[#C94A4A]'
                        }`}
                      >
                        {formatZAR(windowGrowth, { signed: windowGrowth !== 0 })}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        Peak {formatAxisCurrency(monthlySeries[windowStats.peakNetWorthIdx]?.netWorth ?? 0)}
                      </div>
                    </div>
                  </>
                )}

                {chartMode === 'savings' && (
                  <>
                    <div className="pr-2.5 sm:pr-4 min-w-0">
                      <div className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] truncate">
                        Saved · {formatMonthDisplay(activePoint.monthKey)}
                      </div>
                      <div
                        className={`font-mono-num text-xs sm:text-sm font-bold mt-0.5 truncate ${
                          activePoint.savingsRatePercent >= 0
                            ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                            : 'text-[#C94A4A]'
                        }`}
                      >
                        {activePoint.savingsRatePercent}%
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        Target: 20%+
                      </div>
                    </div>

                    <div className="px-2.5 sm:px-4 min-w-0">
                      <div className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] truncate">
                        Amount kept
                      </div>
                      <div
                        className={`font-mono-num text-xs sm:text-sm font-bold mt-0.5 truncate ${
                          activePoint.netCashflow >= 0
                            ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                            : 'text-[#C94A4A]'
                        }`}
                      >
                        {formatZAR(activePoint.netCashflow, {
                          signed: activePoint.netCashflow !== 0,
                        })}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        of {formatAxisCurrency(activePoint.income)} in
                      </div>
                    </div>

                    <div className="pl-2.5 sm:pl-4 min-w-0">
                      <div className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] truncate">
                        Positive months
                      </div>
                      <div className="font-mono-num text-xs sm:text-sm font-bold text-[var(--rv-ink)] mt-0.5 truncate">
                        {windowStats.positiveMonthsCount} / {Math.max(1, windowStats.activeMonthsCount)}
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--rv-ink-muted)] truncate">
                        In {windowRangeLabel}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Interactive SVG Plot Canvas */}
            <div
              className="relative z-20 w-full my-auto"
              onMouseLeave={() => setHoveredMonthIdx(null)}
            >
              {hoveredPoint && hoveredMonthIdx !== null && (
                <div
                  role="tooltip"
                  data-testid="cashflow-hover-tooltip"
                  style={{
                    left: `${(getX(hoveredMonthIdx) / svgW) * 100}%`,
                    transform:
                      hoveredMonthIdx >= monthlySeries.length / 2
                        ? 'translateX(calc(-100% - 20px))'
                        : 'translateX(20px)',
                  }}
                  className="pointer-events-none absolute top-2 z-30 w-max min-w-[214px] rounded-xl border border-[#C9AA72] bg-[var(--rv-surface-elevated)] px-3.5 py-2.5 shadow-[0_14px_28px_-10px_rgba(31,81,63,0.32)] transition-all duration-150"
                >
                  <div className="font-display text-xs font-bold text-[var(--rv-ink)] border-b border-[var(--rv-hairline)] pb-1 mb-1.5 flex items-center justify-between gap-4 whitespace-nowrap">
                    <span>{formatMonthDisplay(hoveredPoint.monthKey)}</span>
                    <span className="font-mono-num text-[10px] font-semibold text-[var(--rv-ink-muted)]">
                      {hoveredPoint.txCount} {hoveredPoint.txCount === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                  {chartMode === 'bars' && (
                    <div className="space-y-1 text-[11px] font-mono-num">
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[var(--rv-ink-muted)] font-sans font-semibold">
                          <span className="w-2 h-2 rounded-full bg-[#2C6E54] shrink-0" />
                          Money in
                        </span>
                        <span className="font-bold text-[var(--rv-ink)]">
                          {formatZAR(hoveredPoint.income)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[var(--rv-ink-muted)] font-sans font-semibold">
                          <span className="w-2 h-2 rounded-full bg-[#D65572] shrink-0" />
                          Money out
                        </span>
                        <span className="font-bold text-[var(--rv-ink)]">
                          {formatZAR(hoveredPoint.expenses)}
                        </span>
                      </div>
                      <div className="pt-1 mt-1 border-t border-[var(--rv-hairline)] flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="text-[var(--rv-ink-muted)] font-sans font-semibold">
                          {hoveredPoint.netCashflow >= 0 ? 'Kept' : 'Overspent'}
                        </span>
                        <span
                          className={`font-bold ${
                            hoveredPoint.netCashflow >= 0
                              ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                              : 'text-[#C94A4A]'
                          }`}
                        >
                          {formatZAR(hoveredPoint.netCashflow, {
                            signed: hoveredPoint.netCashflow !== 0,
                          })}
                        </span>
                      </div>
                    </div>
                  )}
                  {chartMode === 'networth' && (
                    <div className="space-y-1 text-[11px] font-mono-num">
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[var(--rv-ink-muted)] font-sans font-semibold">
                          <span className="w-2 h-2 rounded-full bg-[#2B629E] shrink-0" />
                          Balance
                        </span>
                        <span className="font-bold text-[var(--rv-ink)]">
                          {formatZAR(hoveredPoint.netWorth)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="text-[var(--rv-ink-muted)] font-sans font-semibold">
                          Month net
                        </span>
                        <span
                          className={`font-bold ${
                            hoveredPoint.netCashflow >= 0
                              ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                              : 'text-[#C94A4A]'
                          }`}
                        >
                          {formatZAR(hoveredPoint.netCashflow, {
                            signed: hoveredPoint.netCashflow !== 0,
                          })}
                        </span>
                      </div>
                    </div>
                  )}
                  {chartMode === 'savings' && (
                    <div className="space-y-1 text-[11px] font-mono-num">
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[var(--rv-ink-muted)] font-sans font-semibold">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              hoveredPoint.savingsRatePercent >= 0 ? 'bg-[#1F513F]' : 'bg-[#C94A4A]'
                            }`}
                          />
                          Saved rate
                        </span>
                        <span
                          className={`font-bold ${
                            hoveredPoint.savingsRatePercent >= 0
                              ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                              : 'text-[#C94A4A]'
                          }`}
                        >
                          {hoveredPoint.savingsRatePercent}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="text-[var(--rv-ink-muted)] font-sans font-semibold">
                          Net amount
                        </span>
                        <span className="font-bold text-[var(--rv-ink)]">
                          {formatZAR(hoveredPoint.netCashflow, {
                            signed: hoveredPoint.netCashflow !== 0,
                          })}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                role="img"
                aria-label="Interactive cashflow, balance, and savings rate chart"
                className="w-full h-auto"
              >
                <defs>
                  <linearGradient id="rvBotanicalGreenBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3D8768" />
                    <stop offset="100%" stopColor="#1F513F" />
                  </linearGradient>
                  <linearGradient id="rvBotanicalRoseBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E66F88" />
                    <stop offset="100%" stopColor="#C44361" />
                  </linearGradient>
                  <linearGradient id="rvBalanceArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2B629E" stopOpacity="0.28" />
                    <stop offset="72%" stopColor="#DDA234" stopOpacity="0.10" />
                    <stop offset="100%" stopColor="#DDA234" stopOpacity="0.01" />
                  </linearGradient>
                  <linearGradient id="rvSavingsArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1F513F" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#1F513F" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Complete 5-Tick Y-Axis Grid (0%, 25%, 50%, 75%, 100% — no bars exceeding top line) */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  const labelVal =
                    chartMode === 'bars'
                      ? formatAxisCurrency(yMaxBars * frac)
                      : chartMode === 'networth'
                        ? formatAxisCurrency(nwMin + (nwMax - nwMin) * frac)
                        : `${Math.round(rateMin + (rateMax - rateMin) * frac)}%`;
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity={frac === 0 ? '0.24' : '0.13'}
                        strokeDasharray={frac === 0 ? undefined : '3 5'}
                      />
                      <text
                        x={padL - 9}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="currentColor"
                        fillOpacity="0.64"
                        fontSize="10.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {labelVal}
                      </text>
                    </g>
                  );
                })}

                {/* === MODE 1: GROUPED BARS + USUAL SPEND LINE + NET CALLOUT PILL === */}
                {chartMode === 'bars' && (
                  <>
                    {!hasTxActivity && (
                      <text
                        x={padL + plotW / 2}
                        y={padT + plotH * 0.48}
                        textAnchor="middle"
                        fill="currentColor"
                        fillOpacity="0.5"
                        fontSize="12"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        No entries in {windowRangeLabel} yet. Add one or pick another month.
                      </text>
                    )}

                    {monthlySeries.map((pt, i) => {
                      const cx = getX(i);
                      const isFocused = i === displayIdx;
                      const isHovered = i === hoveredMonthIdx;
                      const barW = windowMonths === 12 ? 12.5 : 21;
                      const barGap = windowMonths === 12 ? 2 : 3.5;
                      const barRx = windowMonths === 12 ? 4 : 6;
                      const incY = getBarY(pt.income);
                      const expY = getBarY(pt.expenses);
                      const incH = pt.income > 0 ? Math.max(4, padT + plotH - incY) : 0;
                      const expH = pt.expenses > 0 ? Math.max(4, padT + plotH - expY) : 0;
                      const topBarY = Math.min(
                        incH > 0 ? incY : padT + plotH,
                        expH > 0 ? expY : padT + plotH
                      );
                      const hasMonthData = pt.income > 0 || pt.expenses > 0;

                      return (
                        <g
                          key={pt.monthKey}
                          data-testid={`chart-col-${i}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${formatMonthDisplay(pt.monthKey)}: Money in ${formatZAR(pt.income)}, Money out ${formatZAR(pt.expenses)}, Net ${formatZAR(pt.netCashflow)}`}
                          onMouseEnter={() => {
                            setActiveMonthIdx(i);
                            setHoveredMonthIdx(i);
                          }}
                          onFocus={() => {
                            setActiveMonthIdx(i);
                            setHoveredMonthIdx(i);
                          }}
                          onBlur={() => setHoveredMonthIdx(null)}
                          onClick={() => {
                            setActiveMonthIdx(i);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActiveMonthIdx(i);
                            }
                          }}
                          className="cursor-pointer outline-none"
                        >
                          {/* Full-column hit target */}
                          <rect
                            x={cx - colW / 2}
                            y={4}
                            width={colW}
                            height={svgH - 8}
                            fill="transparent"
                          />

                          {/* Warm parchment spotlight capsule on active/hovered month */}
                          {isFocused && (
                            <rect
                              x={cx - barW - barGap - 7}
                              y={padT - 4}
                              width={(barW + barGap) * 2 + 14}
                              height={plotH + 8}
                              rx={10}
                              fill="#DDA234"
                              fillOpacity="0.11"
                              stroke="#C9AA72"
                              strokeOpacity="0.55"
                              strokeWidth="1"
                            />
                          )}

                          {/* Subtle recessed meter tracks */}
                          {hasTxActivity && (
                            <>
                              <rect
                                x={cx - barW - barGap / 2}
                                y={padT}
                                width={barW}
                                height={plotH}
                                rx={barRx}
                                fill="currentColor"
                                fillOpacity="0.035"
                              />
                              <rect
                                x={cx + barGap / 2}
                                y={padT}
                                width={barW}
                                height={plotH}
                                rx={barRx}
                                fill="currentColor"
                                fillOpacity="0.035"
                              />
                            </>
                          )}

                          {/* Money In Bar (Fynbos Emerald) */}
                          {incH > 0 ? (
                            <rect
                              x={cx - barW - barGap / 2}
                              y={incY}
                              width={barW}
                              height={incH}
                              rx={barRx}
                              fill="url(#rvBotanicalGreenBar)"
                              opacity={hoveredMonthIdx !== null && !isHovered ? 0.68 : 1}
                              className="transition-opacity duration-150"
                            />
                          ) : (
                            <rect
                              x={cx - barW - barGap / 2}
                              y={padT + plotH - 2}
                              width={barW}
                              height={2}
                              rx={1}
                              fill="currentColor"
                              fillOpacity={isFocused ? 0.32 : 0.14}
                            />
                          )}

                          {/* Money Out Bar (King Protea Rose — strictly consistent across all months) */}
                          {expH > 0 ? (
                            <rect
                              x={cx + barGap / 2}
                              y={expY}
                              width={barW}
                              height={expH}
                              rx={barRx}
                              fill="url(#rvBotanicalRoseBar)"
                              opacity={hoveredMonthIdx !== null && !isHovered ? 0.68 : 1}
                              className="transition-opacity duration-150"
                            />
                          ) : (
                            <rect
                              x={cx + barGap / 2}
                              y={padT + plotH - 2}
                              width={barW}
                              height={2}
                              rx={1}
                              fill="currentColor"
                              fillOpacity={isFocused ? 0.32 : 0.14}
                            />
                          )}

                          {/* Floating Net Kept / Overspent Pill on Focused Month (when not covered by hover tooltip) */}
                          {isFocused && hoveredMonthIdx === null && hasMonthData && (
                            <g
                              transform={`translate(${cx}, ${Math.max(15, topBarY - 12)})`}
                              pointerEvents="none"
                            >
                              <rect
                                x={-31}
                                y={-9}
                                width={62}
                                height={17}
                                rx={8.5}
                                fill={pt.netCashflow >= 0 ? '#E2EFE7' : '#F8E5E6'}
                                stroke={pt.netCashflow >= 0 ? '#1F513F' : '#C94A4A'}
                                strokeOpacity="0.45"
                                strokeWidth="1"
                              />
                              <text
                                x={0}
                                y={3}
                                textAnchor="middle"
                                fill={pt.netCashflow >= 0 ? '#1F513F' : '#B83A3A'}
                                fontSize="9.5"
                                fontWeight="700"
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {formatAxisCurrency(pt.netCashflow, { signed: pt.netCashflow !== 0 })}
                              </text>
                            </g>
                          )}

                          {/* Month X-Axis Label + Positive/Negative Balance Pip */}
                          <text
                            x={cx}
                            y={svgH - 15}
                            textAnchor="middle"
                            fill={isFocused ? '#1F513F' : 'currentColor'}
                            fillOpacity={isFocused ? 1 : 0.8}
                            fontWeight={isFocused ? '800' : '600'}
                            fontSize={windowMonths === 12 ? '10.5' : '12'}
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {tMonth(pt.monthKey, false)}
                          </text>
                          {hasMonthData && (
                            <circle
                              cx={cx}
                              cy={svgH - 6}
                              r={2.4}
                              fill={pt.netCashflow >= 0 ? '#2C6E54' : '#D65572'}
                              opacity={isFocused ? 1 : 0.65}
                            />
                          )}
                        </g>
                      );
                    })}

                    {/* Dashed Usual-Spend Benchmark Line */}
                    {avgExpenseY !== null && windowStats.activeMonthsCount > 1 && (
                      <g pointerEvents="none">
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={avgExpenseY}
                          y2={avgExpenseY}
                          stroke="#C88A22"
                          strokeWidth="1.35"
                          strokeDasharray="4 4"
                          strokeOpacity="0.85"
                        />
                        <rect
                          x={svgW - padR - 86}
                          y={avgExpenseY - 9}
                          width={86}
                          height={16}
                          rx={8}
                          fill="#F9EFD8"
                          stroke="#D4BF98"
                          strokeWidth="0.9"
                        />
                        <text
                          x={svgW - padR - 43}
                          y={avgExpenseY + 2.5}
                          textAnchor="middle"
                          fill="#8A5D10"
                          fontSize="9"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          Avg {formatAxisCurrency(windowStats.avgExpenses)}
                        </text>
                      </g>
                    )}
                  </>
                )}

                {/* === MODE 2: SMOOTH MONOTONE BALANCE SPLINE + GRADIENT AREA === */}
                {chartMode === 'networth' && (
                  <>
                    <path d={netWorthAreaPath} fill="url(#rvBalanceArea)" />

                    {/* Crosshair guide on active/hovered month */}
                    <line
                      x1={getX(displayIdx)}
                      x2={getX(displayIdx)}
                      y1={padT}
                      y2={padT + plotH}
                      stroke="#C9AA72"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />

                    <path
                      d={netWorthSplinePath}
                      fill="none"
                      stroke="#2B629E"
                      strokeWidth="3"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />

                    {monthlySeries.map((pt, i) => {
                      const cx = getX(i);
                      const cy = getNwY(pt.netWorth);
                      const isFocused = i === displayIdx;
                      const isPeak =
                        i === windowStats.peakNetWorthIdx &&
                        monthlySeries.some((m) => m.netWorth !== pt.netWorth);
                      return (
                        <g
                          key={pt.monthKey}
                          data-testid={`chart-col-${i}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${formatMonthDisplay(pt.monthKey)} Balance ${formatZAR(pt.netWorth)}`}
                          onMouseEnter={() => {
                            setActiveMonthIdx(i);
                            setHoveredMonthIdx(i);
                          }}
                          onFocus={() => {
                            setActiveMonthIdx(i);
                            setHoveredMonthIdx(i);
                          }}
                          onBlur={() => setHoveredMonthIdx(null)}
                          onClick={() => setActiveMonthIdx(i)}
                          className="cursor-pointer outline-none"
                        >
                          <rect
                            x={cx - colW / 2}
                            y={padT}
                            width={colW}
                            height={plotH + padB}
                            fill="transparent"
                          />
                          {isFocused && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={11}
                              fill="#2B629E"
                              fillOpacity="0.15"
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isFocused ? 6.5 : 4.2}
                            fill={isFocused ? '#DDA234' : '#FFFDF8'}
                            stroke="#2B629E"
                            strokeWidth="2.3"
                          />
                          {(isFocused || isPeak) && hoveredMonthIdx === null && (
                            <text
                              x={cx}
                              y={Math.max(14, cy - 12)}
                              textAnchor="middle"
                              fill="currentColor"
                              fontSize="9.5"
                              fontWeight="700"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {formatAxisCurrency(pt.netWorth)}
                            </text>
                          )}
                          <text
                            x={cx}
                            y={svgH - 12}
                            textAnchor="middle"
                            fill={isFocused ? '#1F513F' : 'currentColor'}
                            fontWeight={isFocused ? '800' : '600'}
                            fontSize={windowMonths === 12 ? '10.5' : '11.5'}
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {tMonth(pt.monthKey, false)}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}

                {/* === MODE 3: SMOOTH SAVINGS RATE % SPLINE + 0% & 20% BENCHMARKS === */}
                {chartMode === 'savings' && (
                  <>
                    {/* 0% breakeven baseline when negative months exist */}
                    {rateMin < 0 && (
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={rateZeroY}
                        y2={rateZeroY}
                        stroke="currentColor"
                        strokeOpacity="0.32"
                        strokeWidth="1.2"
                      />
                    )}

                    {/* 20% healthy savings target line */}
                    {rateMax >= 25 && (
                      <g pointerEvents="none">
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={getRateY(20)}
                          y2={getRateY(20)}
                          stroke="#1F513F"
                          strokeOpacity="0.35"
                          strokeWidth="1.2"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={svgW - padR - 4}
                          y={getRateY(20) - 4}
                          textAnchor="end"
                          fill="#1F513F"
                          fillOpacity="0.75"
                          fontSize="9"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          20% goal
                        </text>
                      </g>
                    )}

                    <path d={savingsAreaPath} fill="url(#rvSavingsArea)" />

                    <line
                      x1={getX(displayIdx)}
                      x2={getX(displayIdx)}
                      y1={padT}
                      y2={padT + plotH}
                      stroke="#C9AA72"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />

                    <path
                      d={savingsSplinePath}
                      fill="none"
                      stroke="#1F513F"
                      strokeWidth="3"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />

                    {monthlySeries.map((pt, i) => {
                      const cx = getX(i);
                      const cy = getRateY(pt.savingsRatePercent);
                      const isFocused = i === displayIdx;
                      const isNeg = pt.savingsRatePercent < 0;
                      const showLabel = windowMonths === 6 || isFocused || i % 2 === 1;
                      return (
                        <g
                          key={pt.monthKey}
                          data-testid={`chart-col-${i}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${formatMonthDisplay(pt.monthKey)} Savings rate ${pt.savingsRatePercent}%`}
                          onMouseEnter={() => {
                            setActiveMonthIdx(i);
                            setHoveredMonthIdx(i);
                          }}
                          onFocus={() => {
                            setActiveMonthIdx(i);
                            setHoveredMonthIdx(i);
                          }}
                          onBlur={() => setHoveredMonthIdx(null)}
                          onClick={() => setActiveMonthIdx(i)}
                          className="cursor-pointer outline-none"
                        >
                          <rect
                            x={cx - colW / 2}
                            y={padT}
                            width={colW}
                            height={plotH + padB}
                            fill="transparent"
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isFocused ? 6.8 : 4.6}
                            fill={isFocused ? '#DDA234' : isNeg ? '#C94A4A' : '#1F513F'}
                            stroke="#FFFDF8"
                            strokeWidth="2"
                          />
                          {showLabel && hoveredMonthIdx === null && (
                            <text
                              x={cx}
                              y={Math.max(14, cy - 10)}
                              textAnchor="middle"
                              fill={isNeg ? '#C94A4A' : 'currentColor'}
                              fontSize="9.5"
                              fontWeight="700"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {pt.savingsRatePercent}%
                            </text>
                          )}
                          <text
                            x={cx}
                            y={svgH - 12}
                            textAnchor="middle"
                            fill={isFocused ? '#1F513F' : 'currentColor'}
                            fontWeight={isFocused ? '800' : '600'}
                            fontSize={windowMonths === 12 ? '10.5' : '11.5'}
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {tMonth(pt.monthKey, false)}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>
            </div>

            {/* Clean Legend & Quick Month Jump Footer */}
            <div className="relative z-10 pt-2.5 border-t border-[var(--rv-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3.5 text-[var(--rv-ink-muted)]">
                {chartMode === 'bars' ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rv-ink)]">
                      <span className="w-2.5 h-2.5 rounded-[3px] bg-[#2C6E54]" />
                      {tx('Money in')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rv-ink)]">
                      <span className="w-2.5 h-2.5 rounded-[3px] bg-[#D65572]" />
                      {tx('Money out')}
                    </span>
                    {windowStats.activeMonthsCount > 1 && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
                        <span className="w-3.5 border-t-2 border-dashed border-[#C88A22]" />
                        {windowMonths}M avg out
                      </span>
                    )}
                  </>
                ) : chartMode === 'networth' ? (
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2B629E]" />
                    {windowMonths}M change:{' '}
                    <strong className="text-[var(--rv-ink)]">
                      {formatZAR(windowGrowth, { signed: windowGrowth !== 0 })}
                    </strong>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1F513F]" />
                    {windowMonths}M total kept:{' '}
                    <strong className="text-[var(--rv-ink)]">
                      {formatZAR(windowStats.totalNetCashflow, {
                        signed: windowStats.totalNetCashflow !== 0,
                      })}
                    </strong>
                  </span>
                )}
              </div>

              <div className="inline-flex items-center gap-2">
                <span className="font-mono-num text-[11px] text-[var(--rv-ink-muted)]">
                  {tx('Showing {month}', { month: tMonth(activePoint.monthKey, true) })}
                </span>
                {activePoint.monthKey !== selectedMonthKey && (
                  <button
                    type="button"
                    onClick={() => onChangeSelectedMonth(activePoint.monthKey)}
                    className="px-2 py-0.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[10.5px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[#1F513F] hover:text-[#FFFDF8] transition-colors cursor-pointer"
                  >
                    Inspect {activePoint.label}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Chart 2: Ornate Ndebele-Framed Category Spend Donut + Ranked Micro-Bar Breakdown */}
        <div className="lg:col-span-5 rv-ndebele-frame flex flex-col">
          <div className="bg-[var(--rv-surface-elevated)] rounded-[calc(1.25rem-5.5px)] px-5 py-4 flex flex-col justify-between gap-3 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--rv-ink)]">
                  {tx('Where your money goes')}
                </h3>
                <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                  {tMonth(selectedMonthKey, true)} · {segments.length}
                </p>
              </div>
              {totalSpent > 0 && (
                <span className="font-mono-num text-xs font-bold text-[var(--rv-ink)]">
                  {formatZAR(totalSpent)}
                </span>
              )}
            </div>

            <div
              className="relative flex flex-col items-center gap-3.5 my-auto"
              onMouseLeave={() => setHoveredCategory(null)}
            >
              {hoveredSegment && (
                <div
                  role="tooltip"
                  data-testid="donut-hover-tooltip"
                  className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-30 w-max min-w-[208px] rounded-xl border border-[#C9AA72] bg-[var(--rv-surface-elevated)] px-3.5 py-2 shadow-[0_14px_28px_-10px_rgba(31,81,63,0.32)]"
                >
                  <div className="flex items-center justify-between gap-4 text-xs font-display font-bold text-[var(--rv-ink)] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: hoveredSegment.color }}
                      />
                      <span>{tCategory(hoveredSegment.category)}</span>
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-[#1F513F] dark:text-[#6EE7B7] shrink-0">
                      {hoveredSegment.sharePercent}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-4 text-[11px] font-mono-num text-[var(--rv-ink-muted)] whitespace-nowrap">
                    <span className="font-bold text-[var(--rv-ink)]">
                      {formatZAR(hoveredSegment.spent)}
                    </span>
                    <span>
                      {hoveredSegment.limit > 0
                        ? `of ${formatZAR(hoveredSegment.limit)}`
                        : 'No budget limit'}
                    </span>
                  </div>
                </div>
              )}

              {/* Hand-Painted Ndebele Beadwork Ring + Peeking Penguin + Concentric Live Donut */}
              <div
                data-testid="where-money-goes-donut"
                onMouseEnter={() => {
                  if (activeSegment && !hoveredCategory) {
                    setHoveredCategory(activeSegment.category);
                  }
                }}
                className="relative w-[244px] h-[244px] shrink-0 flex items-center justify-center"
              >
                <NdebeleDonutOrnament className="absolute inset-0 w-full h-full z-0" />

                <svg
                  viewBox="0 0 162 162"
                  role="img"
                  aria-label="Category spend distribution ring chart"
                  className="relative z-10 w-[150px] h-[150px] -rotate-90 -translate-y-[0.5px]"
                >
                  {segments.length === 0 ? (
                    <circle
                      cx="81"
                      cy="81"
                      r={68}
                      fill="var(--rv-surface-elevated)"
                      stroke="var(--rv-border)"
                      strokeWidth="1.5"
                      strokeOpacity="0.85"
                    />
                  ) : (
                    <>
                      <circle
                        cx="81"
                        cy="81"
                        r={donutRadius}
                        fill="var(--rv-surface-elevated)"
                        stroke="var(--rv-hairline)"
                        strokeWidth="9.5"
                      />
                      {segments.map((seg) => {
                        const isFocused = activeSegment?.category === seg.category;
                        const isSingle = segments.length === 1;
                        const arcLen = isSingle
                          ? donutCircumference
                          : Math.max(0, seg.dashLength - 2.2);
                        return (
                          <circle
                            key={seg.category}
                            cx="81"
                            cy="81"
                            r={donutRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={isFocused ? 11.5 : 8.5}
                            strokeOpacity={
                              hoveredCategory && hoveredCategory !== seg.category ? 0.55 : 1
                            }
                            strokeDasharray={
                              isSingle
                                ? `${donutCircumference} 0`
                                : `${arcLen} ${donutCircumference}`
                            }
                            strokeDashoffset={seg.dashOffset}
                            role="button"
                            tabIndex={0}
                            aria-label={`${seg.category}: ${formatZAR(seg.spent)} (${seg.sharePercent}%)`}
                            onMouseEnter={() => {
                              setSelectedCategory(seg.category);
                              setHoveredCategory(seg.category);
                            }}
                            onFocus={() => {
                              setSelectedCategory(seg.category);
                              setHoveredCategory(seg.category);
                            }}
                            onBlur={() => setHoveredCategory(null)}
                            onClick={() => setSelectedCategory(seg.category)}
                            className="cursor-pointer transition-all duration-200 outline-none"
                          />
                        );
                      })}
                      <circle
                        cx="81"
                        cy="81"
                        r={donutRadius - 7.5}
                        fill="var(--rv-surface-elevated)"
                        pointerEvents="none"
                      />
                    </>
                  )}
                </svg>

                {/* Center Readout */}
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center pointer-events-none">
                  <div className="w-[102px] flex flex-col items-center justify-center gap-0.5">
                    <span className="text-[9.5px] font-display font-semibold leading-[1.2] text-[var(--rv-ink-muted)] line-clamp-2">
                      {activeSegment ? tCategory(activeSegment.category) : tx('No spend yet')}
                    </span>
                    <span className="font-mono-num text-[15px] font-bold leading-tight text-[var(--rv-ink)] mt-0.5">
                      {activeSegment
                        ? formatZAR(activeSegment.spent, { compact: true })
                        : formatZAR(0)}
                    </span>
                    {activeSegment && (
                      <span className="font-mono-num text-[10px] font-bold text-[#1F513F] dark:text-[#6EE7B7] leading-tight">
                        {tx('{pct}% of spend', { pct: activeSegment.sharePercent })}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Ranked Micro-Bar Category Rows */}
              {segments.length > 0 && (
                <div className="w-full space-y-1.5">
                  {visibleSegments.map((seg) => {
                    const isFocused = activeSegment?.category === seg.category;
                    const overLimit = seg.limit > 0 && seg.spent > seg.limit;
                    return (
                      <button
                        key={seg.category}
                        type="button"
                        onMouseEnter={() => {
                          setSelectedCategory(seg.category);
                          setHoveredCategory(seg.category);
                        }}
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() => setSelectedCategory(seg.category)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-[var(--rv-surface)] ring-1 ring-[var(--rv-border)]'
                            : 'hover:bg-[var(--rv-surface)]/65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: seg.color }}
                            />
                            <span
                              className={`truncate ${
                                isFocused
                                  ? 'font-bold text-[var(--rv-ink)]'
                                  : 'font-medium text-[var(--rv-ink)]'
                              }`}
                            >
                              {tCategory(seg.category)}
                            </span>
                            {overLimit && (
                              <span className="px-1.5 py-0.2 rounded-full bg-[#F8E5E6] text-[#C94A4A] text-[9.5px] font-bold shrink-0">
                                Over
                              </span>
                            )}
                          </span>
                          <span className="font-mono-num text-[11px] shrink-0 flex items-center gap-1.5">
                            <span className="font-semibold text-[var(--rv-ink)]">
                              {formatZAR(seg.spent, { compact: seg.spent >= 100_000 })}
                            </span>
                            <span className="text-[var(--rv-ink-muted)] w-10 text-right">
                              {seg.sharePercent}%
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 h-1 w-full rounded-full bg-[var(--rv-canvas)] overflow-hidden">
                          <div
                            style={{
                              width: `${Math.max(3, seg.sharePercent)}%`,
                              backgroundColor: overLimit ? '#C94A4A' : seg.color,
                            }}
                            className="h-full rounded-full transition-all duration-200"
                          />
                        </div>
                      </button>
                    );
                  })}

                  {segments.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCategories((v) => !v)}
                      className="w-full pt-0.5 inline-flex items-center justify-center gap-1 text-[11px] font-display font-semibold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] cursor-pointer"
                    >
                      {showAllCategories ? (
                        <>
                          <span>{tx('Show top 5')}</span>
                          <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <span>{tx('Show all {count} categories', { count: segments.length })}</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>

            {activeSegment && (
              <div className="pt-2.5 border-t border-[var(--rv-hairline)] flex items-center justify-between gap-3">
                <div className="text-xs font-mono-num text-[var(--rv-ink-muted)] truncate">
                  {activeSegment.limit > 0
                    ? tx('{spent} of {limit} limit', {
                        spent: formatZAR(activeSegment.spent),
                        limit: formatZAR(activeSegment.limit),
                      })
                    : tx('{spent} · no limit set', { spent: formatZAR(activeSegment.spent) })}
                </div>
                <button
                  type="button"
                  onClick={() => onFilterByCategory(activeSegment.category)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold hover:bg-[#1F513F] hover:text-white hover:border-[#1F513F] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{tx('See entries')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Protea-Framed Account Allocation & Credit Card Gauge */}
      <div className="relative">
        <ProteaCornerSprig
          variant="top-left"
          className="pointer-events-none hidden sm:block absolute -top-8 -left-7 w-36 h-28 z-20"
        />
        <ProteaCornerSprig
          variant="bottom-right"
          className="pointer-events-none hidden sm:block absolute -bottom-9 -right-7 w-36 h-28 z-20"
        />

        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:px-7 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div
              className="relative lg:col-span-8 space-y-3"
              onMouseLeave={() => setHoveredSliceKind(null)}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[var(--rv-ink)]">
                  {tx('Where your money sits')}
                </h3>
                <span className="font-mono-num text-xs font-bold text-[var(--rv-ink-muted)]">
                  {tx('Positive balances: {amount}', {
                    amount: formatZAR(bankAllocation.totalPositiveAssets),
                  })}
                </span>
              </div>

              <div className="relative">
                {hoveredSlice && (
                  <div
                    role="tooltip"
                    data-testid="allocation-hover-tooltip"
                    className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 z-30 rounded-xl border border-[#C9AA72] bg-[var(--rv-surface-elevated)] px-3.5 py-1.5 shadow-[0_12px_24px_-8px_rgba(31,81,63,0.3)] whitespace-nowrap flex items-center gap-2.5 text-xs"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: hoveredSlice.color }}
                    />
                    <span className="font-display font-bold text-[var(--rv-ink)]">
                      {tAccountKind(hoveredSlice.kind)}
                    </span>
                    <span className="font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                      {formatZAR(hoveredSlice.amount)} ({hoveredSlice.sharePercent}%)
                    </span>
                  </div>
                )}

                <div
                  role="img"
                  aria-label="How your money is split across account types"
                  className="h-7 rounded-full border-[1.5px] border-[var(--rv-border)] overflow-hidden flex bg-[var(--rv-surface)] shadow-inner"
                >
                  {bankAllocation.slices.map((slice, idx) => (
                    <div
                      key={slice.kind}
                      onMouseEnter={() => setHoveredSliceKind(slice.kind)}
                      onMouseLeave={() => setHoveredSliceKind(null)}
                      style={{
                        width: `${slice.sharePercent}%`,
                        backgroundColor: slice.color,
                      }}
                      className={`h-full transition-all duration-200 cursor-pointer ${
                        idx > 0 ? 'border-l border-[var(--rv-surface-elevated)]' : ''
                      } ${
                        hoveredSliceKind && hoveredSliceKind !== slice.kind
                          ? 'opacity-55'
                          : 'opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {bankAllocation.slices.length === 0 ? (
                <p className="text-xs text-[var(--rv-ink-muted)]">
                  {tx('Add a bank or savings account to see how your positive balances are split.')}
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {bankAllocation.slices.map((slice) => (
                    <div
                      key={slice.kind}
                      onMouseEnter={() => setHoveredSliceKind(slice.kind)}
                      onMouseLeave={() => setHoveredSliceKind(null)}
                      className={`space-y-1 rounded-xl px-2.5 py-1.5 -mx-1 transition-colors cursor-pointer ${
                        hoveredSliceKind === slice.kind
                          ? 'bg-[var(--rv-surface)] ring-1 ring-[var(--rv-border)]'
                          : 'hover:bg-[var(--rv-surface)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 text-xs font-semibold text-[var(--rv-ink)]">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: slice.color }}
                          />
                          <span className="truncate">{tAccountKind(slice.kind)}</span>
                        </span>
                        <span className="font-mono-num text-[10.5px] text-[var(--rv-ink-muted)] shrink-0">
                          {slice.sharePercent}%
                        </span>
                      </div>
                      <div className="font-mono-num text-xs font-bold text-[var(--rv-ink)]">
                        {formatZAR(slice.amount, { compact: slice.amount >= 100_000 })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Credit Card Used Panel with 30% Healthy Threshold Marker */}
            <div
              className="relative lg:col-span-4 lg:border-l lg:border-[var(--rv-hairline)] lg:pl-6 space-y-2.5"
              onMouseEnter={() => setHoveredCredit(true)}
              onMouseLeave={() => setHoveredCredit(false)}
            >
              {hoveredCredit && (
                <div
                  role="tooltip"
                  data-testid="credit-hover-tooltip"
                  className="pointer-events-none absolute -top-11 right-0 z-30 rounded-xl border border-[#C9AA72] bg-[var(--rv-surface-elevated)] px-3.5 py-2 shadow-[0_12px_24px_-8px_rgba(31,81,63,0.3)] text-[11px] font-mono-num whitespace-nowrap"
                >
                  <span className="font-display font-bold text-[var(--rv-ink)]">Used: </span>
                  <span className="font-bold text-[var(--rv-ink)]">
                    {formatZAR(bankAllocation.credit.used)}
                  </span>
                  <span className="text-[var(--rv-ink-muted)]">
                    {' '}
                    / {formatZAR(bankAllocation.credit.limit)} ({bankAllocation.credit.utilizationPercent}%)
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-bold text-[var(--rv-ink)]">
                  {tx('Credit card used')}
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    bankAllocation.credit.utilizationPercent > 30
                      ? 'text-[#C94A4A]'
                      : 'text-[#1F513F] dark:text-[#6EE7B7]'
                  }`}
                >
                  {bankAllocation.credit.utilizationPercent}% ·{' '}
                  {bankAllocation.credit.utilizationPercent <= 30 ? tx('Healthy') : tx('High')}
                </span>
              </div>

              <div className="relative h-3.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] overflow-hidden p-0.5 cursor-pointer">
                {/* 30% recommended cap tick */}
                <div
                  style={{ left: '30%' }}
                  title="30% recommended limit"
                  className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-[var(--rv-ink)]/35 z-10"
                />
                <div
                  style={{
                    width: `${
                      bankAllocation.credit.limit > 0
                        ? Math.max(
                            bankAllocation.credit.utilizationPercent > 0 ? 6 : 0,
                            bankAllocation.credit.utilizationPercent
                          )
                        : 0
                    }%`,
                    background:
                      bankAllocation.credit.utilizationPercent > 30
                        ? 'linear-gradient(90deg, #D95E73, #C94A4A)'
                        : 'linear-gradient(90deg, #2C6E54 0%, #DDA234 100%)',
                  }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>

              <div className="font-mono-num text-xs text-[var(--rv-ink-muted)] leading-relaxed sm:pr-8">
                {bankAllocation.credit.limit > 0
                  ? `${formatZAR(bankAllocation.credit.used)} / ${formatZAR(bankAllocation.credit.limit)}`
                  : tx('No credit card accounts linked.')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
