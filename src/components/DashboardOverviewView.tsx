import { ArrowRight, Plus } from 'lucide-react';
import type {
  BankAccount,
  ExpenseCategory,
  SavingsGoal,
  TransactionRecord,
} from '../types/finance';
import { BANK_LABELS, formatZAR, type PortfolioSummary, type TfsaProgress } from '../utils/finance';
import { AnalyticsChartsDashboard } from './AnalyticsChartsDashboard';
import { FinanceInsightsPanel } from './FinanceInsightsPanel';
import { useI18n } from '../utils/i18n';
import { useTermsAgreement } from '../utils/termsAgreement';
import {
  AfricanPenguinProteaScene,
  BouldersBeachPenguinsScene,
  PerchedSunbirdIllustration,
  ProteaCornerSprig,
} from './BotanicalIllustrations';
import type { DashboardTab } from './DashboardShell';

interface DashboardOverviewViewProps {
  userName: string;
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  goals: SavingsGoal[];
  summary: PortfolioSummary;
  tfsa: TfsaProgress;
  selectedMonthKey: string;
  currentMonthKey: string;
  paydayWindow?: { startIso: string; endIso: string; label?: string };
  onChangeSelectedMonth: (monthKey: string) => void;
  onNavigateTab: (tab: DashboardTab) => void;
  onFilterByCategory: (category: ExpenseCategory) => void;
  onOpenAddTx: () => void;
  onOpenAddAccount: () => void;
  onOpenAddGoal: () => void;
  onOpenTerms?: () => void;
  hideTermsNotice?: boolean;
}

export function DashboardOverviewView({
  userName,
  accounts,
  transactions,
  goals,
  summary,
  tfsa,
  selectedMonthKey,
  currentMonthKey,
  paydayWindow,
  onChangeSelectedMonth,
  onNavigateTab,
  onFilterByCategory,
  onOpenAddTx,
  onOpenAddAccount,
  onOpenAddGoal,
  onOpenTerms,
  hideTermsNotice = false,
}: DashboardOverviewViewProps) {
  const firstName = userName.trim().split(' ')[0] || 'Friend';
  const recentTx = transactions.slice(0, 5);
  const { agreed: termsAgreed, agree: agreeToTerms } = useTermsAgreement();
  const { t, tx, tCategory } = useI18n();

  return (
    <div className="space-y-5">
      {/* Row 1 (Original Top Position): South African Money Snapshot & 4 Quick KPIs */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
              {t.greeting}, {firstName}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[var(--rv-ink)]">
              {t.moneySnapshot}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              testId: 'kpi-total-balance',
              label: t.kpiTotalBalance,
              value: formatZAR(summary.netWorth),
              sub:
                summary.totalLiabilities > 0
                  ? t.kpiTotalBalanceDebtSub
                  : t.kpiTotalBalanceSub,
              barColor: 'bg-[#1F513F]',
            },
            {
              testId: 'kpi-money-in-month-',
              label: t.kpiMoneyIn,
              value: formatZAR(summary.monthlyIncome),
              sub: t.kpiMoneyInSub,
              barColor: 'bg-[#DDA234]',
            },
            {
              testId: 'kpi-money-out-month-',
              label: t.kpiMoneyOut,
              value: formatZAR(summary.monthlyExpenses),
              sub:
                summary.monthlyIncome > 0
                  ? summary.monthlyCashflow >= 0
                    ? `${t.kpiLeftOver}: ${formatZAR(summary.monthlyCashflow)}`
                    : `${t.kpiOverBy} ${formatZAR(Math.abs(summary.monthlyCashflow))}`
                  : t.kpiMoneyOutSub,
              barColor: 'bg-[#D65572]',
            },
            {
              testId: 'kpi-tax-free-left',
              label: t.kpiTaxFreeLeft,
              value: formatZAR(tfsa.annualRemaining),
              sub: `${tfsa.annualPercent}% / ${formatZAR(tfsa.annualLimit)}`,
              barColor: 'bg-[#2B629E]',
            },
          ].map((kpi) => (
            <div key={kpi.testId} className="rv-bezel-shell">
              <div className="rv-bezel-core overflow-hidden h-full flex flex-col">
                <div className={`h-1.5 w-full ${kpi.barColor}`} />
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-1.5">
                  <div className="text-[11px] sm:text-xs font-display font-bold text-[var(--rv-ink-muted)] leading-snug">
                    {kpi.label}
                  </div>
                  <div
                    data-testid={kpi.testId}
                    className="font-mono-num text-base sm:text-xl font-extrabold tracking-tight text-[var(--rv-ink)] break-words"
                  >
                    {kpi.value}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                    {kpi.sub}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Row 1.5: Verified Finance Insights (100% Deterministic Math + Accuracy Notice) */}
      {onOpenTerms && (
        <FinanceInsightsPanel
          transactions={transactions}
          summary={summary}
          tfsa={tfsaProgressSafe(tfsa)}
          selectedMonthKey={selectedMonthKey}
          currentMonthKey={currentMonthKey}
          paydayWindow={paydayWindow}
          onFilterByCategory={onFilterByCategory}
          onOpenTerms={onOpenTerms}
          hideTermsNotice={hideTermsNotice}
        />
      )}

      {/* Row 2 & Row 3: Botanical Visual Charts + Protea-Framed "Where Your Money Sits" */}
      <AnalyticsChartsDashboard
        accounts={accounts}
        transactions={transactions}
        summary={summary}
        selectedMonthKey={selectedMonthKey}
        currentMonthKey={currentMonthKey}
        onChangeSelectedMonth={onChangeSelectedMonth}
        onFilterByCategory={onFilterByCategory}
      />

      {/* Row 4: Illustrated Recent Activity + My Banks & Main Goal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-3">
        {/* Recent Activity */}
        <div className="lg:col-span-7 rv-bezel-shell rv-scroll-reveal-card">
          <div className="rv-bezel-core p-5 sm:px-6 sm:py-5 space-y-3.5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                  {t.recentActivity}
                </h3>
                <p className="text-xs text-[var(--rv-ink-muted)]">
                  {t.recentActivitySub}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('transactions')}
                className="inline-flex items-center gap-1 text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>{t.seeAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentTx.length === 0 ? (
              <div className="relative rv-woven-inset px-3 py-5 sm:px-4 sm:py-6 flex flex-col sm:flex-row items-center justify-between gap-2">
                {/* Left Watercolor African Penguin & King Proteas */}
                <AfricanPenguinProteaScene className="w-40 h-32 sm:w-44 sm:h-36 shrink-0 -ml-3 -mb-4 sm:-my-4 relative z-10" />

                {/* Center Empty Copy & Primary Green CTA */}
                <div className="relative z-10 text-center space-y-2 flex-1 px-1">
                  <p className="font-display text-sm sm:text-[15px] font-extrabold text-[var(--rv-ink)] sm:whitespace-nowrap">
                    {t.noActivityYet}
                  </p>
                  <p className="text-xs text-[var(--rv-ink-muted)]">
                    {t.tapToRecordFirst}
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={onOpenAddTx}
                      className="inline-flex items-center gap-1.5 px-5 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.6)] cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#E4A93C]" strokeWidth={2.5} />
                      <span>{t.addFirstEntry}</span>
                    </button>
                  </div>
                </div>

                {/* Right Perched Sunbird */}
                <PerchedSunbirdIllustration className="hidden sm:block w-24 h-24 sm:w-28 sm:h-28 shrink-0 -mr-3 -my-4 relative z-10" />
              </div>
            ) : (
              <div className="divide-y divide-[var(--rv-hairline)]">
                {recentTx.map((tx) => {
                  const account = accounts.find((a) => a.id === tx.accountId);
                  return (
                    <div
                      key={tx.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-display font-bold text-[var(--rv-ink)] truncate">
                          {tx.merchant}
                        </div>
                        <div className="text-xs text-[var(--rv-ink-muted)] flex items-center gap-2">
                          <span>{tCategory(tx.category)}</span>
                          <span>·</span>
                          <span className="truncate">
                            {account ? BANK_LABELS[account.bank] : 'Cash / General'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`font-mono-num text-sm font-bold ${
                            tx.type === 'income'
                              ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                              : 'text-[var(--rv-ink)]'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatZAR(tx.amount)}
                        </div>
                        <div className="font-mono-num text-[11px] text-[var(--rv-ink-muted)]">
                          {tx.date}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* My Banks & Top Goal with Sunbird + Protea Corner Flourishes */}
        <div className="relative lg:col-span-5 rv-scroll-reveal-card">
          <PerchedSunbirdIllustration
            flip
            className="hidden sm:block absolute -bottom-7 -left-6 w-24 h-24 z-20"
          />
          <ProteaCornerSprig
            variant="bottom-right"
            className="hidden sm:block absolute -bottom-8 -right-6 w-32 h-24 z-20"
          />

          <div className="rv-bezel-shell h-full">
            <div className="rv-bezel-core p-5 sm:px-6 sm:pt-5 sm:pb-6 space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                    {t.navBanks}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('accounts')}
                    className="inline-flex items-center gap-1 text-xs font-display font-bold text-[#2B629E] dark:text-[#7DD3FC] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <span>{tx('Manage')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {accounts.length === 0 ? (
                  <div className="rv-dashed-parchment px-3.5 py-3 flex items-center justify-between gap-2 overflow-hidden">
                    <BouldersBeachPenguinsScene className="w-36 h-26 sm:w-40 sm:h-28 shrink-0 -ml-3 -mb-3 -mt-1" />
                    <div className="flex-1 text-center space-y-2 pr-1">
                      <p className="text-xs font-bold text-[var(--rv-ink)]">{tx('No banks added yet')}</p>
                      <button
                        type="button"
                        onClick={onOpenAddAccount}
                        className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full border-[1.5px] border-[#DDA234] bg-[var(--rv-surface-elevated)] text-xs font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-gold-soft)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                        <span>{tx('Add Bank')}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {accounts.slice(0, 3).map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)]/55 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[var(--rv-ink)] truncate">
                            {acc.name}
                          </div>
                          <div className="text-[11px] text-[var(--rv-ink-muted)] truncate">
                            {BANK_LABELS[acc.bank]}
                          </div>
                        </div>
                        <span
                          className={`font-mono-num font-bold shrink-0 ${
                            acc.balance < 0 ? 'text-[#C94A4A]' : 'text-[var(--rv-ink)]'
                          }`}
                        >
                          {formatZAR(acc.balance)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Main Savings Goal */}
              <div className="pt-3 border-t border-[var(--rv-hairline)] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-extrabold text-[var(--rv-ink)]">
                    {tx('Main Savings Goal')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('budgets')}
                    className="inline-flex items-center gap-1 font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <span>{tx('All Goals')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {goals.length === 0 ? (
                  <button
                    type="button"
                    onClick={onOpenAddGoal}
                    className="w-full py-3.5 px-3 rounded-xl border-[1.5px] border-dashed border-[#D6BA8A] bg-[var(--rv-surface)]/45 text-xs font-bold text-[var(--rv-ink-muted)] hover:border-[#1F513F] hover:text-[var(--rv-ink)] transition-colors cursor-pointer"
                  >
                    {tx('+ Set your first savings goal')}
                  </button>
                ) : (
                  (() => {
                    const topGoal = goals[0];
                    const pct = Math.min(
                      100,
                      Math.round((topGoal.currentAmount / Math.max(1, topGoal.targetAmount)) * 100)
                    );
                    return (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[var(--rv-ink)] truncate">
                            {topGoal.title}
                          </span>
                          <span className="font-mono-num text-[var(--rv-ink-muted)] shrink-0">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full bg-[#1F513F] dark:bg-[#DDA234]"
                          />
                        </div>
                        <div className="font-mono-num text-[11px] text-[var(--rv-ink-muted)]">
                          {tx('{current} of {target}', {
                            current: formatZAR(topGoal.currentAmount),
                            target: formatZAR(topGoal.targetAmount),
                          })}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {transactions.length === 0 && onOpenTerms && !termsAgreed && !hideTermsNotice && (
        <div className="px-1.5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[var(--rv-ink-muted)] pb-1">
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
            onClick={agreeToTerms}
            className="px-2.5 py-0.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[10.5px] font-display font-semibold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[#1F513F] hover:text-[#FFFDF8] transition-colors cursor-pointer"
          >
            {tx('I agree')}
          </button>
        </div>
      )}
    </div>
  );
}

function tfsaProgressSafe(tfsa: TfsaProgress): TfsaProgress {
  return tfsa;
}
