import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, Check } from 'lucide-react';
import type { ExpenseCategory, TransactionRecord } from '../types/finance';
import { formatZAR, type PortfolioSummary, type TfsaProgress } from '../utils/finance';
import { computeFinanceInsights } from '../utils/financeInsights';
import { useI18n } from '../utils/i18n';
import { useTermsAgreement } from '../utils/termsAgreement';
import { ProteaCornerSprig } from './BotanicalIllustrations';

interface FinanceInsightsPanelProps {
  transactions: TransactionRecord[];
  summary: PortfolioSummary;
  tfsa: TfsaProgress;
  selectedMonthKey: string;
  currentMonthKey: string;
  paydayWindow?: { startIso: string; endIso: string; label?: string };
  onFilterByCategory: (category: ExpenseCategory) => void;
  onOpenTerms: () => void;
  hideTermsNotice?: boolean;
}

export function FinanceInsightsPanel({
  transactions,
  summary,
  tfsa,
  selectedMonthKey,
  currentMonthKey,
  paydayWindow,
  onFilterByCategory,
  onOpenTerms,
  hideTermsNotice = false,
}: FinanceInsightsPanelProps) {
  const { agreed, agree } = useTermsAgreement();
  const { t, tx, tCategory, tMonth } = useI18n();

  const insights = useMemo(
    () =>
      computeFinanceInsights({
        transactions,
        summary,
        tfsa,
        selectedMonthKey,
        currentMonthKey,
        dateWindowOverride: paydayWindow,
      }),
    [transactions, summary, tfsa, selectedMonthKey, currentMonthKey, paydayWindow]
  );

  if (transactions.length === 0) {
    return null;
  }

  const feesAndSubsTotal =
    Math.round((insights.netBankFees + insights.subscriptionsSpent) * 100) / 100;

  // Progress toward a 3-month emergency buffer target
  const bufferBarPercent =
    insights.cashBufferMonths !== null
      ? Math.min(100, Math.max(4, Math.round((insights.cashBufferMonths / 3) * 100)))
      : 0;

  const paceBarPercent =
    insights.prevMonthExpenses > 0
      ? Math.min(
          100,
          Math.max(6, Math.round((summary.monthlyExpenses / insights.prevMonthExpenses) * 100))
        )
      : summary.monthlyIncome > 0
        ? Math.min(
            100,
            Math.max(6, Math.round((summary.monthlyExpenses / summary.monthlyIncome) * 100))
          )
        : 35;

  return (
    <section
      aria-label="Quick insights"
      data-testid="finance-insights-panel"
      className="space-y-1.5"
    >
      <div className="rv-parchment-double-frame">
        <div className="relative overflow-hidden rv-parchment-double-inner px-4 py-4 sm:px-6 sm:py-4">
          <ProteaCornerSprig
            variant="top-right"
            className="pointer-events-none hidden sm:block absolute -top-2 -right-2 w-16 h-12 opacity-65 z-0"
          />

          <div className="relative z-10 flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--rv-hairline)]">
            <h3 className="font-display text-sm sm:text-[15px] font-bold text-[var(--rv-ink)]">
              {t.atAGlance} · {tMonth(selectedMonthKey, true)}
            </h3>
            {summary.monthlyIncome > 0 && (
              <span className="text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
                {summary.monthlyCashflow >= 0
                  ? tx('Saved {pct}% ({amount} kept)', {
                      pct: summary.savingsRatePercent,
                      amount: formatZAR(summary.monthlyCashflow),
                    })
                  : tx('Spent {amount} more than income', {
                      amount: formatZAR(Math.abs(summary.monthlyCashflow)),
                    })}
              </span>
            )}
          </div>

          {/* Flat 4-column editorial strip separated by soft warm hairlines (zero nested boxes) */}
          <div className="relative z-10 pt-3.5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-0 sm:divide-x sm:divide-[var(--rv-hairline)]">
            {/* Column 1: Daily spending pace */}
            <div className="sm:pr-5 space-y-1.5">
              <div className="text-[11px] font-display font-semibold text-[var(--rv-ink-muted)]">
                {t.dailyAverage}
              </div>
              <div className="font-mono-num text-base sm:text-lg font-bold text-[var(--rv-ink)]">
                {formatZAR(insights.dailyAverageSpend)}
                <span className="text-xs font-normal text-[var(--rv-ink-muted)]"> {tx('/ day')}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden">
                <div
                  style={{ width: `${paceBarPercent}%` }}
                  className={`h-full rounded-full ${
                    insights.expenseDelta !== null && insights.expenseDelta > 0
                      ? 'bg-[#C94A4A]'
                      : 'bg-[#1F513F] dark:bg-[#6EE7B7]'
                  }`}
                />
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
                      <strong className="font-mono-num text-[var(--rv-ink)]">
                        {Math.abs(insights.expenseDeltaPercent)}%
                      </strong>{' '}
                      {insights.expenseDelta <= 0 ? tx('less') : tx('more')} {tx('than')}{' '}
                      {insights.prevMonthLabel} ({formatZAR(Math.abs(insights.expenseDelta))})
                    </span>
                  </span>
                ) : (
                  <span>
                    {insights.isPartialCurrentMonth
                      ? tx('Across {count} days so far', { count: insights.activeDaysCount })
                      : tx('Across {count} days', { count: insights.activeDaysCount })}
                  </span>
                )}
              </p>
            </div>

            {/* Column 2: Biggest category */}
            <div className="sm:px-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-display font-semibold text-[var(--rv-ink-muted)]">
                  {t.biggestSpend}
                </span>
                {insights.topCategory && (
                  <button
                    type="button"
                    onClick={() => onFilterByCategory(insights.topCategory!.category)}
                    className="font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                  >
                    {tx('See {count}', { count: insights.topCategory.txCount })}
                  </button>
                )}
              </div>
              {insights.topCategory ? (
                <>
                  <div className="font-display text-sm sm:text-base font-bold text-[var(--rv-ink)] truncate">
                    {tCategory(insights.topCategory.category)}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden">
                    <div
                      style={{ width: `${Math.max(6, insights.topCategory.sharePercent)}%` }}
                      className="h-full rounded-full bg-[#D65572]"
                    />
                  </div>
                  <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug truncate">
                    <strong className="font-mono-num text-[var(--rv-ink)]">
                      {formatZAR(insights.topCategory.spent)}
                    </strong>{' '}
                    ({Math.round(insights.topCategory.sharePercent)}%)
                    {insights.topMerchant ? ` · ${insights.topMerchant.merchant}` : ''}
                  </p>
                </>
              ) : (
                <>
                  <div className="font-display text-sm font-bold text-[var(--rv-ink)]">
                    {tx('No expenses yet')}
                  </div>
                  <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                    {tx('Add an entry or switch months to compare categories.')}
                  </p>
                </>
              )}
            </div>

            {/* Column 3: Subscriptions & bank fees */}
            <div className="sm:px-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--rv-hairline)] xl:pt-0 space-y-1.5">
              <div className="text-[11px] font-display font-semibold text-[var(--rv-ink-muted)]">
                {t.subscriptionsAndFees}
              </div>
              <div className="font-mono-num text-base sm:text-lg font-bold text-[var(--rv-ink)]">
                {formatZAR(feesAndSubsTotal)}
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden">
                <div
                  style={{
                    width: `${feesAndSubsTotal > 0 ? Math.max(6, insights.feesAndSubsSharePercent) : 0}%`,
                  }}
                  className="h-full rounded-full bg-[#DDA234]"
                />
              </div>
              <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                {tx('{subsCount} subs ({subsAmount}) · {feeCount} fees ({feeAmount})', {
                  subsCount: insights.subscriptionsCount,
                  subsAmount: formatZAR(insights.subscriptionsSpent),
                  feeCount: insights.bankFeeCount,
                  feeAmount: formatZAR(insights.netBankFees),
                })}
              </p>
            </div>

            {/* Column 4: Safety buffer (human days/months) or active budget/SARS warning */}
            <div className="sm:pl-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--rv-hairline)] xl:pt-0 space-y-1.5">
              <div className="text-[11px] font-display font-semibold text-[var(--rv-ink-muted)]">
                {insights.tfsaPenaltyWarning > 0
                  ? tx('SARS cap exceeded')
                  : insights.overBudgetCategories.length > 0
                    ? tx('Over budget')
                    : t.safetyBuffer}
              </div>

              {insights.tfsaPenaltyWarning > 0 ? (
                <>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-[#C94A4A]">
                    {formatZAR(insights.tfsaPenaltyWarning)} tax risk
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden">
                    <div className="h-full w-full rounded-full bg-[#C94A4A]" />
                  </div>
                  <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                    Over the SARS TFSA cap (40% penalty on excess).
                  </p>
                </>
              ) : insights.overBudgetCategories.length > 0 ? (
                <>
                  <div className="font-display text-sm sm:text-base font-bold text-[#C94A4A] truncate">
                    {tCategory(insights.overBudgetCategories[0].category)}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden">
                    <div className="h-full w-full rounded-full bg-[#C94A4A]" />
                  </div>
                  <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                    {tx('{spent} spent of {limit} limit', {
                      spent: formatZAR(insights.overBudgetCategories[0].spent),
                      limit: formatZAR(insights.overBudgetCategories[0].limit),
                    })}
                  </p>
                </>
              ) : insights.cashBufferMonths !== null && insights.cashBufferDays !== null ? (
                <>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-[var(--rv-ink)]">
                    {insights.cashBufferMonths >= 1
                      ? tx('{count} months', { count: insights.cashBufferMonths.toFixed(1) })
                      : tx('~{count} days', { count: insights.cashBufferDays })}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden">
                    <div
                      style={{ width: `${bufferBarPercent}%` }}
                      className="h-full rounded-full bg-[#2B629E] dark:bg-[#7DD3FC]"
                    />
                  </div>
                  <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                    {tx('{balance} balance at {spend}/mo usual spend', {
                      balance: formatZAR(summary.totalAssets, { compact: true }),
                      spend: formatZAR(insights.trailingAvgMonthlyExpenses, { compact: true }),
                    })}
                  </p>
                </>
              ) : (
                <>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-[var(--rv-ink)]">
                    {formatZAR(tfsa.annualRemaining)}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden">
                    <div
                      style={{ width: `${Math.max(6, 100 - tfsa.annualPercent)}%` }}
                      className="h-full rounded-full bg-[#2B629E]"
                    />
                  </div>
                  <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                    {tx('Tax-free contribution room left this year')}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Small-text Terms & Accuracy Line — disappears once the user agrees */}
      {!agreed && !hideTermsNotice && (
        <div
          data-testid="insights-terms-small-notice"
          className="px-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--rv-ink-muted)]"
        >
          <span>
            {tx(
              'Summaries and statement categories can contain errors, so double-check figures against your bank and SARS. Not financial advice.'
            )}{' '}
            <button
              type="button"
              onClick={onOpenTerms}
              className="font-semibold text-[var(--rv-ink)] underline underline-offset-2 hover:text-[#1F513F] dark:hover:text-[#6EE7B7] cursor-pointer"
            >
              {t.termsAndConditions}
            </button>
          </span>
          <button
            type="button"
            data-testid="agree-hide-terms-btn"
            onClick={agree}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[10.5px] font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[#1F513F] hover:text-[#FFFDF8] transition-colors cursor-pointer shrink-0"
          >
            <Check className="w-3 h-3" />
            <span>{tx('I agree')}</span>
          </button>
        </div>
      )}
    </section>
  );
}
