import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BankAccount, ExpenseCategory, TransactionRecord } from '../types/finance';
import { formatZAR, type PortfolioSummary } from '../utils/finance';
import {
  buildBankAllocationBreakdown,
  buildCategoryDonutSegments,
  buildMonthlyCashflowSeries,
  computeNiceAxisMax,
  computeNiceBalanceRange,
  formatMonthDisplay,
  formatMonthWindowLabel,
  shiftMonthKey,
} from '../utils/charts';
import { NdebeleDonutOrnament, ProteaCornerSprig } from './BotanicalIllustrations';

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
  const [chartMode, setChartMode] = useState<CashflowChartMode>('bars');
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(5);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<ExpenseCategory | null>(null);
  const [hoveredSliceKind, setHoveredSliceKind] = useState<string | null>(null);
  const [hoveredCredit, setHoveredCredit] = useState<boolean>(false);

  // Whenever the user jumps to a new month window (or adds a 2023/2028 entry), focus the selected end month
  useEffect(() => {
    setActiveMonthIdx(5);
    setHoveredMonthIdx(null);
  }, [selectedMonthKey]);

  const monthlySeries = useMemo(
    () => buildMonthlyCashflowSeries(transactions, summary.netWorth, selectedMonthKey),
    [transactions, summary.netWorth, selectedMonthKey]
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

  const activePoint = monthlySeries[activeMonthIdx] ?? monthlySeries[monthlySeries.length - 1];
  const hoveredPoint = hoveredMonthIdx !== null ? monthlySeries[hoveredMonthIdx] ?? null : null;
  const activeSegment =
    segments.find((s) => s.category === selectedCategory) ?? segments[0] ?? null;
  const hoveredSegment =
    hoveredCategory !== null ? segments.find((s) => s.category === hoveredCategory) ?? null : null;
  const hoveredSlice =
    hoveredSliceKind !== null
      ? bankAllocation.slices.find((s) => s.kind === hoveredSliceKind) ?? null
      : null;

  // Geometry for responsive 6-month SVG chart
  const svgW = 620;
  const svgH = 210;
  const padL = 82;
  const padR = 20;
  const padT = 16;
  const padB = 30;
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

  const maxSavingsRate = Math.max(0, ...monthlySeries.map((p) => p.savingsRatePercent));
  const yMaxRate = maxSavingsRate > 55 ? 100 : 60;

  const getX = (index: number) => padL + (plotW / monthlySeries.length) * (index + 0.5);
  const getBarY = (val: number) => padT + plotH - (val / yMaxBars) * plotH;
  const getNwY = (val: number) => padT + plotH - ((val - nwMin) / (nwMax - nwMin)) * plotH;
  const getRateY = (pct: number) =>
    padT + plotH - (Math.max(0, Math.min(yMaxRate, pct)) / yMaxRate) * plotH;

  const netWorthLinePoints = monthlySeries
    .map((pt, i) => `${getX(i)},${getNwY(pt.netWorth)}`)
    .join(' ');

  const netWorthAreaPath =
    monthlySeries.length > 0
      ? `M ${getX(0)},${padT + plotH} ${monthlySeries
          .map((pt, i) => `L ${getX(i)},${getNwY(pt.netWorth)}`)
          .join(' ')} L ${getX(monthlySeries.length - 1)},${padT + plotH} Z`
      : '';

  const savingsLinePoints = monthlySeries
    .map((pt, i) => `${getX(i)},${getRateY(pt.savingsRatePercent)}`)
    .join(' ');

  return (
    <section id="analytics-charts" className="scroll-mt-24 space-y-5">
      {/* Top Row: 6-Month Money In vs Out (7 cols) + Ornate Ndebele Total Spend Card (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Chart 1: 6-Month Money In vs Out */}
        <div className="lg:col-span-7 rv-bezel-shell flex flex-col">
          <div className="relative overflow-hidden rv-bezel-core px-5 pt-4 pb-4 sm:px-6 flex flex-col justify-between gap-2 flex-1">
            {/* Soft watercolor protea accent tucked into bottom-right of chart card */}
            <ProteaCornerSprig
              variant="soft-bg"
              className="absolute -right-5 -bottom-6 w-40 h-32 z-0"
            />

            <div className="relative z-10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rv-ink)]">
                    {chartMode === 'bars'
                      ? 'Money In vs Money Out'
                      : chartMode === 'networth'
                        ? 'Your Total Balance Over Time'
                        : 'How Much You Save Each Month'}
                  </h2>
                </div>

                {/* Compact Botanical Chart View Switcher */}
                <div
                  {...({ focusgroup: 'radiogroup wrap' } as Record<string, string>)}
                  role="radiogroup"
                  aria-label="Select chart view"
                  onKeyDown={handleFocusgroupKeys}
                  className="inline-flex items-center p-0.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]/80 gap-0.5 shrink-0"
                >
                  {(
                    [
                      { id: 'bars', label: 'In vs Out' },
                      { id: 'networth', label: 'Balance' },
                      { id: 'savings', label: 'Saved %' },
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

              {/* Full Interactive Date Range Navigation: Back/Forward Arrows + Any-Year Month Picker + Today Reset */}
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
                      className="h-7 px-2.5 rounded-full border border-[#C9AA72] bg-[#1F513F]/10 text-[#1F513F] text-[11px] font-display font-bold hover:bg-[#1F513F] hover:text-[#FFFDF8] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Current Month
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
            </div>

            {/* Responsive Accessible SVG Chart with Floating Hover Result Tooltip */}
            <div
              className="relative z-20 w-full"
              onMouseLeave={() => setHoveredMonthIdx(null)}
            >
              {hoveredPoint && hoveredMonthIdx !== null && (
                <div
                  role="tooltip"
                  data-testid="cashflow-hover-tooltip"
                  style={{
                    left: `${(getX(hoveredMonthIdx) / svgW) * 100}%`,
                    transform:
                      hoveredMonthIdx >= 3
                        ? 'translateX(calc(-100% - 28px))'
                        : 'translateX(28px)',
                  }}
                  className="pointer-events-none absolute top-3 z-30 w-max min-w-[214px] rounded-xl border border-[#C9AA72] bg-[#FFFDF8]/98 px-3.5 py-2.5 shadow-[0_14px_28px_-10px_rgba(31,81,63,0.32)] transition-all duration-150"
                >
                  <div className="font-display text-xs font-extrabold text-[var(--rv-ink)] border-b border-[var(--rv-hairline)] pb-1 mb-1.5 flex items-center justify-between gap-4 whitespace-nowrap">
                    <span>{formatMonthDisplay(hoveredPoint.monthKey)}</span>
                    <span className="font-mono-num text-[10px] font-bold text-[#1F513F]">
                      {chartMode === 'bars'
                        ? 'Cashflow'
                        : chartMode === 'networth'
                          ? 'Balance'
                          : 'Saved %'}
                    </span>
                  </div>
                  {chartMode === 'bars' && (
                    <div className="space-y-1 text-[11px] font-mono-num">
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[var(--rv-ink-muted)] font-sans font-semibold">
                          <span className="w-2 h-2 rounded-full bg-[#2C6E54] shrink-0" />
                          Money In
                        </span>
                        <span className="font-bold text-[var(--rv-ink)]">
                          {formatZAR(hoveredPoint.income)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[var(--rv-ink-muted)] font-sans font-semibold">
                          <span className="w-2 h-2 rounded-full bg-[#D65572] shrink-0" />
                          Money Out
                        </span>
                        <span className="font-bold text-[var(--rv-ink)]">
                          {formatZAR(hoveredPoint.expenses)}
                        </span>
                      </div>
                      <div className="pt-1 mt-1 border-t border-[var(--rv-hairline)] flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="text-[var(--rv-ink-muted)] font-sans font-semibold">
                          Net
                        </span>
                        <span
                          className={`font-extrabold ${
                            hoveredPoint.netCashflow >= 0 ? 'text-[#1F513F]' : 'text-[#C94A4A]'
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
                          Total Balance
                        </span>
                        <span className="font-extrabold text-[var(--rv-ink)]">
                          {formatZAR(hoveredPoint.netWorth)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="text-[var(--rv-ink-muted)] font-sans font-semibold">
                          Month Net
                        </span>
                        <span
                          className={`font-bold ${
                            hoveredPoint.netCashflow >= 0 ? 'text-[#1F513F]' : 'text-[#C94A4A]'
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
                          <span className="w-2 h-2 rounded-full bg-[#1F513F] shrink-0" />
                          Saved Rate
                        </span>
                        <span className="font-extrabold text-[#1F513F]">
                          {hoveredPoint.savingsRatePercent}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                        <span className="text-[var(--rv-ink-muted)] font-sans font-semibold">
                          Saved Amount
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
                aria-label="6-month South African Rand cashflow and net worth visualization"
                className="w-full h-auto"
              >
                <defs>
                  <linearGradient id="rvBotanicalGreenBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B8265" />
                    <stop offset="100%" stopColor="#1F513F" />
                  </linearGradient>
                  <linearGradient id="rvBotanicalRoseBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E46B84" />
                    <stop offset="100%" stopColor="#C84664" />
                  </linearGradient>
                  <linearGradient id="rvBotanicalGoldBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F0B74A" />
                    <stop offset="100%" stopColor="#D69224" />
                  </linearGradient>
                  <linearGradient id="rvGoldArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#DDA234" stopOpacity="0.42" />
                    <stop offset="100%" stopColor="#DDA234" stopOpacity="0.03" />
                  </linearGradient>
                </defs>

                {/* Soft Warm Dotted Grid Lines */}
                {[0, 0.25, 0.5, 0.75].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  const barVal = yMaxBars * frac;
                  const labelVal =
                    chartMode === 'bars'
                      ? formatZAR(barVal, { compact: yMaxBars >= 100_000 && barVal > 0 })
                      : chartMode === 'networth'
                        ? formatZAR(nwMin + (nwMax - nwMin) * frac, {
                            compact: Math.max(Math.abs(nwMax), Math.abs(nwMin)) >= 10_000,
                          })
                        : `${Math.round(yMaxRate * frac)}%`;
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.14"
                        strokeDasharray="3 5"
                      />
                      <text
                        x={padL - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill="currentColor"
                        fillOpacity="0.62"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {labelVal}
                      </text>
                    </g>
                  );
                })}

                {/* Mode 1: Grouped Botanical Cashflow Bars (True live data, R 0.00 when empty) */}
                {chartMode === 'bars' && (
                  <>
                    {!hasTxActivity && (
                      <text
                        x={padL + plotW / 2}
                        y={padT + plotH * 0.45}
                        textAnchor="middle"
                        fill="currentColor"
                        fillOpacity="0.45"
                        fontSize="12"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        No entries in {windowRangeLabel} yet — add one or pick another month
                      </text>
                    )}
                    {monthlySeries.map((pt, i) => {
                      const cx = getX(i);
                      const isFocused = i === activeMonthIdx;
                      const isHovered = i === hoveredMonthIdx;
                      const barW = 20;
                      const incY = getBarY(pt.income);
                      const expY = getBarY(pt.expenses);
                      const incH = pt.income > 0 ? Math.max(4, padT + plotH - incY) : 0;
                      const expH = pt.expenses > 0 ? Math.max(4, padT + plotH - expY) : 0;
                      const expFill =
                        i === 2 || i === 5 ? 'url(#rvBotanicalGoldBar)' : 'url(#rvBotanicalRoseBar)';

                      return (
                        <g
                          key={pt.monthKey}
                          data-testid={`chart-col-${i}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${formatMonthDisplay(pt.monthKey)}: Income ${formatZAR(pt.income)}, Expenses ${formatZAR(pt.expenses)}, Net ${formatZAR(pt.netCashflow)}`}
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
                            setHoveredMonthIdx(i);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActiveMonthIdx(i);
                              setHoveredMonthIdx(i);
                            }
                          }}
                          className="cursor-pointer outline-none"
                        >
                          {/* Full-column transparent hit target for effortless hovering */}
                          <rect
                            x={cx - colW / 2}
                            y={padT}
                            width={colW}
                            height={plotH + padB}
                            fill="transparent"
                          />
                          {incH > 0 ? (
                            <rect
                              x={cx - barW - 3}
                              y={incY}
                              width={barW}
                              height={incH}
                              rx={6}
                              fill="url(#rvBotanicalGreenBar)"
                              opacity={hoveredMonthIdx !== null && !isHovered ? 0.65 : 1}
                              className="transition-opacity duration-150"
                            />
                          ) : (
                            <rect
                              x={cx - barW - 3}
                              y={padT + plotH - 2}
                              width={barW}
                              height={2}
                              rx={1}
                              fill="currentColor"
                              fillOpacity={isHovered ? 0.35 : 0.16}
                            />
                          )}
                          {expH > 0 ? (
                            <rect
                              x={cx + 3}
                              y={expY}
                              width={barW}
                              height={expH}
                              rx={6}
                              fill={expFill}
                              opacity={hoveredMonthIdx !== null && !isHovered ? 0.65 : 1}
                              className="transition-opacity duration-150"
                            />
                          ) : (
                            <rect
                              x={cx + 3}
                              y={padT + plotH - 2}
                              width={barW}
                              height={2}
                              rx={1}
                              fill="currentColor"
                              fillOpacity={isHovered ? 0.35 : 0.16}
                            />
                          )}
                          <text
                            x={cx}
                            y={svgH - 10}
                            textAnchor="middle"
                            fill={isHovered ? '#1F513F' : 'currentColor'}
                            fontWeight={isFocused || isHovered ? '800' : '600'}
                            fontSize="12.5"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}

                {/* Mode 2: Cumulative Net Worth Curve */}
                {chartMode === 'networth' && (
                  <>
                    <path d={netWorthAreaPath} fill="url(#rvGoldArea)" />
                    <polyline
                      fill="none"
                      stroke="#2B629E"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={netWorthLinePoints}
                    />
                    {monthlySeries.map((pt, i) => {
                      const cx = getX(i);
                      const cy = getNwY(pt.netWorth);
                      const isFocused = i === activeMonthIdx;
                      const isHovered = i === hoveredMonthIdx;
                      return (
                        <g
                          key={pt.monthKey}
                          data-testid={`chart-col-${i}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${formatMonthDisplay(pt.monthKey)} Net Worth ${formatZAR(pt.netWorth)}`}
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
                            setHoveredMonthIdx(i);
                          }}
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
                            r={isFocused || isHovered ? 7.5 : 5}
                            fill={isFocused || isHovered ? '#DDA234' : '#FFFDF8'}
                            stroke="#1F513F"
                            strokeWidth="2.2"
                          />
                          <text
                            x={cx}
                            y={svgH - 10}
                            textAnchor="middle"
                            fill={isHovered ? '#1F513F' : 'currentColor'}
                            fontWeight={isFocused || isHovered ? '800' : '600'}
                            fontSize="11.5"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}

                {/* Mode 3: Savings Rate % Trend */}
                {chartMode === 'savings' && (
                  <>
                    <polyline
                      fill="none"
                      stroke="#1F513F"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={savingsLinePoints}
                    />
                    {monthlySeries.map((pt, i) => {
                      const cx = getX(i);
                      const cy = getRateY(pt.savingsRatePercent);
                      const isFocused = i === activeMonthIdx;
                      const isHovered = i === hoveredMonthIdx;
                      return (
                        <g
                          key={pt.monthKey}
                          data-testid={`chart-col-${i}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`${formatMonthDisplay(pt.monthKey)} Savings Rate ${pt.savingsRatePercent}%`}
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
                            setHoveredMonthIdx(i);
                          }}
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
                            r={isFocused || isHovered ? 7.5 : 5.5}
                            fill={isFocused || isHovered ? '#DDA234' : '#2E785B'}
                            stroke="#FFFDF8"
                            strokeWidth="2"
                          />
                          <text
                            x={cx}
                            y={cy - 12}
                            textAnchor="middle"
                            fill="currentColor"
                            fontSize="10.5"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {pt.savingsRatePercent}%
                          </text>
                          <text
                            x={cx}
                            y={svgH - 10}
                            textAnchor="middle"
                            fill={isHovered ? '#1F513F' : 'currentColor'}
                            fontWeight={isFocused || isHovered ? '800' : '600'}
                            fontSize="11.5"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>
            </div>

            {/* Clean Legend & Active Month Breakdown */}
            <div className="relative z-10 pt-3 border-t border-[var(--rv-hairline)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-[var(--rv-ink-muted)]">
                {chartMode === 'bars' ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rv-ink)]">
                      <span className="w-3 h-3 rounded-[4px] bg-[#2C6E54]" />
                      Income ({formatZAR(activePoint.income)})
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rv-ink)]">
                      <span className="w-3 h-3 rounded-[4px] bg-[#D65572]" />
                      Expenses ({formatZAR(activePoint.expenses)})
                    </span>
                  </>
                ) : (
                  <span className="font-mono-num">
                    6-Month Growth: {formatZAR(monthlySeries[5].netWorth - monthlySeries[0].netWorth, { signed: true })}
                  </span>
                )}
              </div>
              <span className="font-mono-num text-[var(--rv-ink-muted)]">
                Showing {formatMonthDisplay(activePoint.monthKey)}
              </span>
            </div>
          </div>
        </div>

        {/* Chart 2: Ornate Ndebele-Framed Total Spend Donut with Peeking Penguin & Protea */}
        <div className="lg:col-span-5 rv-ndebele-frame flex flex-col">
          <div className="bg-[var(--rv-surface-elevated)] rounded-[calc(1.25rem-5.5px)] px-5 py-4 flex flex-col justify-center gap-3 flex-1">
            {segments.length > 0 && (
              <div>
                <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                  Where Your Money Goes
                </h3>
                <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                  Tap any category to see those expenses.
                </p>
              </div>
            )}

            <div
              className="relative flex flex-col items-center gap-4 my-auto"
              onMouseLeave={() => setHoveredCategory(null)}
            >
              {/* Floating Hover Result Tooltip for Donut Categories */}
              {hoveredSegment && (
                <div
                  role="tooltip"
                  data-testid="donut-hover-tooltip"
                  className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-30 w-max min-w-[208px] rounded-xl border border-[#C9AA72] bg-[#FFFDF8]/98 px-3.5 py-2 shadow-[0_14px_28px_-10px_rgba(31,81,63,0.32)]"
                >
                  <div className="flex items-center justify-between gap-4 text-xs font-display font-extrabold text-[var(--rv-ink)] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: hoveredSegment.color }}
                      />
                      <span>{hoveredSegment.category}</span>
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-[#1F513F] shrink-0">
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
                className="relative w-[264px] h-[264px] shrink-0 flex items-center justify-center"
              >
                <NdebeleDonutOrnament className="absolute inset-0 w-full h-full z-0" />

                {/* Live Interactive Category Arcs nested concentrically inside the 61.7% Ndebele inner opening */}
                <svg
                  viewBox="0 0 162 162"
                  role="img"
                  aria-label="Category spend distribution ring chart"
                  className="relative z-10 w-[162px] h-[162px] -rotate-90 -translate-y-[0.5px]"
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
                        strokeWidth="9"
                      />
                      {segments.map((seg) => {
                        const isFocused = activeSegment?.category === seg.category;
                        const isSingle = segments.length === 1;
                        const arcLen = isSingle
                          ? donutCircumference
                          : Math.max(0, seg.dashLength - 2.5);
                        return (
                          <circle
                            key={seg.category}
                            cx="81"
                            cy="81"
                            r={donutRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={isFocused ? 10.5 : 8.5}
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

                {/* Generously Padded Center Readout (strictly inside 125px clear inner circle — zero ring overlap) */}
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center pointer-events-none">
                  <div className="w-[106px] flex flex-col items-center justify-center gap-0.5">
                    <span className="text-[9.5px] font-display font-bold uppercase tracking-[0.08em] leading-[1.2] text-[var(--rv-ink-muted)] line-clamp-2">
                      {activeSegment ? activeSegment.category : 'Total Spend'}
                    </span>
                    <span className="font-mono-num text-[16px] font-extrabold leading-tight text-[var(--rv-ink)] mt-0.5">
                      {activeSegment
                        ? formatZAR(activeSegment.spent, { compact: true })
                        : formatZAR(totalSpent)}
                    </span>
                    {activeSegment && (
                      <span className="font-mono-num text-[10.5px] font-bold text-[#1F513F] leading-tight">
                        {activeSegment.sharePercent}% share
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Interactive Legend Grid (only shown when categories exist) */}
              {segments.length > 0 && (
                <div
                  className={`w-full grid gap-1.5 ${
                    segments.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {segments.slice(0, 6).map((seg) => {
                    const isFocused = activeSegment?.category === seg.category;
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
                        className={`w-full min-w-0 flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-[var(--rv-surface)] font-bold text-[var(--rv-ink)] ring-1 ring-[var(--rv-border)]'
                            : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:bg-[var(--rv-surface)]/60'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="truncate">{seg.category}</span>
                        </span>
                        <span className="font-mono-num text-[11px] shrink-0">{seg.sharePercent}%</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {activeSegment && (
              <div className="pt-3 border-t border-[var(--rv-hairline)] flex items-center justify-between gap-3">
                <div className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
                  {activeSegment.limit > 0
                    ? `${formatZAR(activeSegment.spent)} of ${formatZAR(activeSegment.limit)} limit`
                    : `${formatZAR(activeSegment.spent)} spent (no limit set)`}
                </div>
                <button
                  type="button"
                  onClick={() => onFilterByCategory(activeSegment.category)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold hover:bg-[#1F513F] hover:text-white hover:border-[#1F513F] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>See Expenses</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Protea-Framed "Where Your Money Sits" & "Credit Card Used" */}
      <div className="relative">
        {/* Watercolor King Protea Corner Sprigs overlapping card edges */}
        <ProteaCornerSprig
          variant="top-left"
          className="hidden sm:block absolute -top-8 -left-7 w-36 h-28 z-20"
        />
        <ProteaCornerSprig
          variant="bottom-right"
          className="hidden sm:block absolute -bottom-9 -right-7 w-36 h-28 z-20"
        />

        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:px-7 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div
              className="relative lg:col-span-8 space-y-3"
              onMouseLeave={() => setHoveredSliceKind(null)}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                  Where Your Money Sits
                </h3>
                <span className="font-mono-num text-xs font-bold text-[var(--rv-ink-muted)]">
                  Total Cash &amp; Savings: {formatZAR(bankAllocation.totalPositiveAssets)}
                </span>
              </div>

              {/* Warm Champagne-Gold Pill Allocation Track with Hover Tooltip */}
              <div className="relative">
                {hoveredSlice && (
                  <div
                    role="tooltip"
                    data-testid="allocation-hover-tooltip"
                    className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 z-30 rounded-xl border border-[#C9AA72] bg-[#FFFDF8]/98 px-3.5 py-1.5 shadow-[0_12px_24px_-8px_rgba(31,81,63,0.3)] whitespace-nowrap flex items-center gap-2.5 text-xs"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: hoveredSlice.color }}
                    />
                    <span className="font-display font-bold text-[var(--rv-ink)]">
                      {hoveredSlice.label}
                    </span>
                    <span className="font-mono-num font-extrabold text-[#1F513F]">
                      {formatZAR(hoveredSlice.amount)} ({hoveredSlice.sharePercent}%)
                    </span>
                  </div>
                )}

                <div
                  role="img"
                  aria-label="How your money is split across account types"
                  className="h-7 rounded-full border-[1.5px] border-[var(--rv-border)] overflow-hidden flex bg-[#F6EDD9] shadow-inner"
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
                        hoveredSliceKind && hoveredSliceKind !== slice.kind ? 'opacity-60' : 'opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {bankAllocation.slices.length === 0 ? (
                <p className="text-xs text-[var(--rv-ink-muted)]">
                  Add your first South African bank account to see how your savings and cash are split.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {bankAllocation.slices.map((slice) => (
                    <div
                      key={slice.kind}
                      onMouseEnter={() => setHoveredSliceKind(slice.kind)}
                      onMouseLeave={() => setHoveredSliceKind(null)}
                      className={`space-y-0.5 rounded-lg px-2 py-1 -mx-2 transition-colors cursor-pointer ${
                        hoveredSliceKind === slice.kind ? 'bg-[var(--rv-surface)]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--rv-ink)]">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="truncate">{slice.label}</span>
                      </div>
                      <div className="font-mono-num text-xs text-[var(--rv-ink-muted)]">
                        {formatZAR(slice.amount, { compact: true })} · {slice.sharePercent}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Credit Card Used Panel with Warm Coral-to-Gold Meter & Hover Tooltip */}
            <div
              className="relative lg:col-span-4 lg:border-l lg:border-[var(--rv-hairline)] lg:pl-6 space-y-2.5"
              onMouseEnter={() => setHoveredCredit(true)}
              onMouseLeave={() => setHoveredCredit(false)}
            >
              {hoveredCredit && (
                <div
                  role="tooltip"
                  data-testid="credit-hover-tooltip"
                  className="pointer-events-none absolute -top-12 right-0 z-30 rounded-xl border border-[#C9AA72] bg-[#FFFDF8]/98 px-3.5 py-2 shadow-[0_12px_24px_-8px_rgba(31,81,63,0.3)] text-[11px] font-mono-num whitespace-nowrap"
                >
                  <span className="font-display font-bold text-[var(--rv-ink)]">Used: </span>
                  <span className="font-extrabold text-[var(--rv-ink)]">
                    {formatZAR(bankAllocation.credit.used)}
                  </span>
                  <span className="text-[var(--rv-ink-muted)]">
                    {' '}
                    / {formatZAR(bankAllocation.credit.limit)} ({bankAllocation.credit.utilizationPercent}%)
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-extrabold text-[var(--rv-ink)]">
                  Credit Card Used
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    bankAllocation.credit.utilizationPercent > 30
                      ? 'text-[#C94A4A]'
                      : 'text-[#1F513F]'
                  }`}
                >
                  {bankAllocation.credit.utilizationPercent}% ·{' '}
                  {bankAllocation.credit.utilizationPercent <= 30 ? 'Good' : 'High'}
                </span>
              </div>
              <div className="h-3.5 rounded-full border border-[var(--rv-border)] bg-[#F6EDD9] overflow-hidden p-0.5 cursor-pointer">
                <div
                  style={{
                    width: `${
                      bankAllocation.credit.limit > 0
                        ? Math.max(bankAllocation.credit.utilizationPercent > 0 ? 8 : 0, bankAllocation.credit.utilizationPercent)
                        : 0
                    }%`,
                    background:
                      bankAllocation.credit.utilizationPercent > 30
                        ? 'linear-gradient(90deg, #D95E73, #C94A4A)'
                        : 'linear-gradient(90deg, #D96979 0%, #E69C3B 68%, #EEBD4E 100%)',
                  }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>
              <div className="font-mono-num text-xs text-[var(--rv-ink-muted)] leading-relaxed sm:pr-10">
                {formatZAR(bankAllocation.credit.used)} used of{' '}
                {formatZAR(bankAllocation.credit.limit)} limit (try to stay under 30%).
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
