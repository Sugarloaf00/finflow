import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  FileText,
  Receipt,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type { ExpenseCategory, TransactionRecord } from '../types/finance';
import { formatZAR, type PortfolioSummary, type TfsaProgress } from '../utils/finance';
import { computeFinanceInsights } from '../utils/financeInsights';

interface FinanceInsightsPanelProps {
  transactions: TransactionRecord[];
  summary: PortfolioSummary;
  tfsa: TfsaProgress;
  selectedMonthKey: string;
  currentMonthKey: string;
  onFilterByCategory: (category: ExpenseCategory) => void;
  onOpenTerms: () => void;
}

export function FinanceInsightsPanel({
  transactions,
  summary,
  tfsa,
  selectedMonthKey,
  currentMonthKey,
  onFilterByCategory,
  onOpenTerms,
}: FinanceInsightsPanelProps) {
  const insights = useMemo(
    () =>
      computeFinanceInsights({
        transactions,
        summary,
        tfsa,
        selectedMonthKey,
        currentMonthKey,
      }),
    [transactions, summary, tfsa, selectedMonthKey, currentMonthKey]
  );

  if (transactions.length === 0) {
    return null;
  }

  const feesAndSubsTotal =
    Math.round((insights.netBankFees + insights.subscriptionsSpent) * 100) / 100;

  return (
    <section
      aria-label="Finance Insights"
      data-testid="finance-insights-panel"
      className="rv-bezel-shell"
    >
      <div className="rv-bezel-core p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
              Verified Math · {insights.monthLabel}
            </p>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--rv-ink)]">
              Finance Insights
            </h3>
          </div>
          <button
            type="button"
            onClick={onOpenTerms}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-display font-bold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:border-[#1F513F] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
            <span>Terms &amp; Accuracy Note</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Card 1: Spending Pace & Month-over-Month */}
          <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold text-[var(--rv-ink-muted)]">
              <span>Daily Spend Pace</span>
              <TrendingUp className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
            </div>
            <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--rv-ink)]">
              {formatZAR(insights.dailyAverageSpend)}
              <span className="text-xs font-normal text-[var(--rv-ink-muted)]"> / day</span>
            </div>
            <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
              {insights.expenseDelta !== null && insights.expenseDeltaPercent !== null ? (
                <span className="inline-flex items-center gap-1 flex-wrap">
                  {insights.expenseDelta <= 0 ? (
                    <ArrowDownRight className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#C94A4A] shrink-0" />
                  )}
                  <span>
                    {insights.expenseDelta <= 0 ? 'Down ' : 'Up '}
                    <strong className="font-mono-num text-[var(--rv-ink)]">
                      {Math.abs(insights.expenseDeltaPercent)}%
                    </strong>{' '}
                    ({formatZAR(Math.abs(insights.expenseDelta))}) vs {insights.prevMonthLabel}
                  </span>
                </span>
              ) : (
                <span>
                  Averaged across {insights.activeDaysCount}{' '}
                  {insights.isPartialCurrentMonth ? 'days so far' : 'days'} in{' '}
                  {insights.monthLabel}.
                </span>
              )}
            </p>
          </div>

          {/* Card 2: Top Category & Biggest Merchant */}
          <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold text-[var(--rv-ink-muted)]">
              <span>Biggest Spend Driver</span>
              {insights.topCategory && (
                <button
                  type="button"
                  onClick={() => onFilterByCategory(insights.topCategory!.category)}
                  className="text-[10.5px] font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                >
                  View entries
                </button>
              )}
            </div>
            {insights.topCategory ? (
              <>
                <div className="font-display text-sm sm:text-base font-extrabold text-[var(--rv-ink)] truncate">
                  {insights.topCategory.category}
                </div>
                <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                  <strong className="font-mono-num text-[var(--rv-ink)]">
                    {formatZAR(insights.topCategory.spent)}
                  </strong>{' '}
                  ({insights.topCategory.sharePercent}% of {insights.monthLabel} spending)
                  {insights.topMerchant
                    ? ` · Top payee: ${insights.topMerchant.merchant} (${formatZAR(insights.topMerchant.spent)})`
                    : ''}
                </p>
              </>
            ) : (
              <>
                <div className="font-display text-sm font-bold text-[var(--rv-ink)]">
                  No expenses in {insights.monthLabel}
                </div>
                <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                  Switch months or add an expense to see your top category and merchant.
                </p>
              </>
            )}
          </div>

          {/* Card 3: Bank Fees & Subscriptions Check */}
          <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold text-[var(--rv-ink-muted)]">
              <span>Fees &amp; Subscriptions</span>
              <Receipt className="w-3.5 h-3.5 text-[#A56A14] dark:text-[#DDA234]" />
            </div>
            <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--rv-ink)]">
              {formatZAR(feesAndSubsTotal)}
            </div>
            <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
              Bank fees:{' '}
              <strong className="font-mono-num text-[var(--rv-ink)]">
                {formatZAR(insights.netBankFees)}
              </strong>{' '}
              ({insights.bankFeeCount}) · Subscriptions:{' '}
              <strong className="font-mono-num text-[var(--rv-ink)]">
                {formatZAR(insights.subscriptionsSpent)}
              </strong>{' '}
              ({insights.subscriptionsCount}). Transfers excluded.
            </p>
          </div>

          {/* Card 4: Cash Buffer / Budget & SARS Alert */}
          <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold text-[var(--rv-ink-muted)]">
              <span>
                {insights.tfsaPenaltyWarning > 0
                  ? 'SARS TFSA Penalty Alert'
                  : insights.overBudgetCategories.length > 0
                    ? 'Budget Limit Watch'
                    : 'Cash Buffer'}
              </span>
              <ShieldCheck className="w-3.5 h-3.5 text-[#2B629E] dark:text-[#7DD3FC]" />
            </div>

            {insights.tfsaPenaltyWarning > 0 ? (
              <>
                <div className="font-mono-num text-base sm:text-lg font-extrabold text-[#C94A4A]">
                  {formatZAR(insights.tfsaPenaltyWarning)} penalty risk
                </div>
                <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                  Recorded TFSA contributions exceed the SARS cap (40% tax on excess). Double-check
                  your provider totals.
                </p>
              </>
            ) : insights.overBudgetCategories.length > 0 ? (
              <>
                <div className="font-display text-sm sm:text-base font-extrabold text-[#C94A4A] truncate">
                  {insights.overBudgetCategories[0].category} over limit
                </div>
                <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                  Spent{' '}
                  <strong className="font-mono-num text-[var(--rv-ink)]">
                    {formatZAR(insights.overBudgetCategories[0].spent)}
                  </strong>{' '}
                  on a {formatZAR(insights.overBudgetCategories[0].limit)} limit
                  {insights.overBudgetCategories.length > 1
                    ? ` (+${insights.overBudgetCategories.length - 1} other over)`
                    : '.'}
                </p>
              </>
            ) : insights.cashBufferMonths !== null ? (
              <>
                <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--rv-ink)]">
                  {insights.cashBufferMonths.toFixed(1)} months
                </div>
                <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                  Positive balances ({formatZAR(summary.totalAssets, { compact: true })}) vs your{' '}
                  {formatZAR(insights.trailingAvgMonthlyExpenses, { compact: true })}/mo average
                  spend.
                </p>
              </>
            ) : (
              <>
                <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--rv-ink)]">
                  {formatZAR(tfsa.annualRemaining)}
                </div>
                <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                  Remaining SARS tax-free contribution room for this tax year.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Always-Visible Accuracy & Double-Check Disclaimer Strip */}
        <div className="rounded-xl border border-[#C9AA72]/55 bg-[#F9EFD8]/45 dark:bg-[#1F513F]/15 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--rv-ink-muted)]">
          <div className="flex items-start sm:items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-[#8A5D12] dark:text-[#F4C76E] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              Calculated strictly from your uploaded CSVs and logged entries. Imported statements
              and auto-categories can contain inaccuracies — always double-check against your bank
              and SARS. Not financial advice.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenTerms}
            className="font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer whitespace-nowrap"
          >
            Read Terms &amp; Conditions →
          </button>
        </div>
      </div>
    </section>
  );
}
