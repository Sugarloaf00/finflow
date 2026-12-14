import { useState } from 'react';
import { Info, Plus, TrendingUp } from 'lucide-react';
import type { BudgetEnvelope, SavingsGoal } from '../types/finance';
import {
  formatZAR,
  getSarsTaxYear,
  type CategorySpendItem,
  type TfsaProgress,
} from '../utils/finance';
import { DEFAULT_SA_TAX_RULES, type SaTaxRulesConfig } from '../config/saTaxRules';
import type { TaxRulesSource } from '../lib/saTaxConfigService';
import {
  CategorySugarbirdBasketScene,
  PerchedSunbirdIllustration,
  ProteaCornerSprig,
  SavingsGoalsPenguinSignpostScene,
} from './BotanicalIllustrations';

interface BudgetsAndTfsaProps {
  budgets: BudgetEnvelope[];
  categoryBreakdown: CategorySpendItem[];
  tfsa: TfsaProgress;
  goals: SavingsGoal[];
  saTaxRules?: SaTaxRulesConfig;
  taxRulesSource?: TaxRulesSource;
  onUpdateBudgetLimit: (budgetId: string, newLimit: number) => void;
  onContributeToGoal: (goalId: string, amount: number) => void;
  onOpenAddGoal: () => void;
}

export function BudgetsAndTfsa({
  budgets,
  categoryBreakdown,
  tfsa,
  goals,
  saTaxRules = DEFAULT_SA_TAX_RULES,
  taxRulesSource = 'bundled',
  onUpdateBudgetLimit,
  onContributeToGoal,
  onOpenAddGoal,
}: BudgetsAndTfsaProps) {
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [activeInfoCategory, setActiveInfoCategory] = useState<string | null>(null);

  const taxYear = getSarsTaxYear(new Date().toISOString().slice(0, 10));
  const budgetIdByCategory = new Map(budgets.map((b) => [b.category, b.id]));

  const accentFill: Record<'green' | 'gold' | 'blue' | 'red', string> = {
    green: 'bg-[#1F513F]',
    gold: 'bg-[#DDA234]',
    blue: 'bg-[#2B629E]',
    red: 'bg-[#D65572]',
  };

  const startEdit = (item: CategorySpendItem) => {
    const id = budgetIdByCategory.get(item.category);
    if (!id) return;
    setEditingBudgetId(id);
    setEditValue(String(item.limit));
  };

  const commitEdit = (budgetId: string) => {
    const parsed = Number(editValue.replace(/[,\s]/g, ''));
    if (Number.isFinite(parsed) && parsed >= 100 && parsed <= 1_000_000) {
      onUpdateBudgetLimit(budgetId, Math.round(parsed));
    }
    setEditingBudgetId(null);
  };

  return (
    <section id="budgets-tfsa" className="space-y-7">
      {/* Section Header Flanked by King Protea & Perched Sunbird */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--rv-border)] pb-4">
        <div className="flex items-end gap-1.5">
          <ProteaCornerSprig
            variant="top-left"
            className="hidden sm:block w-12 h-10 -mb-1 -ml-2 -rotate-12 shrink-0"
          />
          <div>
            <p className="text-xs font-mono-num font-bold text-[#A56A14] dark:text-[#DDA234]">
              Monthly Limits &amp; Tax-Free Savings
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5 text-[var(--rv-ink)]">
              Budgets &amp; Savings Goals
            </h2>
          </div>
          <PerchedSunbirdIllustration
            flip
            className="hidden sm:block w-12 h-12 -mb-1.5 -ml-0.5 shrink-0"
          />
        </div>
        <button
          type="button"
          onClick={onOpenAddGoal}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5 text-[#E4A93C]" strokeWidth={2.5} />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* South African Tax-Free Savings Card with Soft Inset Botanical Corners */}
      <div className="rv-bezel-shell">
        <div className="relative overflow-hidden rv-bezel-core p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <ProteaCornerSprig
            variant="bottom-left"
            className="hidden sm:block absolute -bottom-4 -left-5 w-28 h-22 opacity-35 dark:opacity-20 z-0"
          />
          <ProteaCornerSprig
            variant="top-right"
            className="hidden sm:block absolute -top-4 -right-5 w-28 h-22 opacity-35 dark:opacity-20 z-0"
          />
          <div className="relative z-10 lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num text-[var(--rv-ink-muted)]">
                <span className="font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                  SA Tax Year {taxYear.label}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {taxYear.startIso} to {taxYear.endIso}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1F513F]/10 dark:bg-[#6EE7B7]/15 text-[#1F513F] dark:text-[#6EE7B7] text-[10.5px] font-bold">
                  {taxRulesSource === 'live-firestore' || taxRulesSource === 'live-rest'
                    ? `SARS ${saTaxRules.version} · Live`
                    : `SARS ${saTaxRules.version}`}
                </span>
              </div>
              <h3 className="font-display text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                Your Tax-Free Savings (TFSA) Allowance
              </h3>
              <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
                Every South African can put up to{' '}
                <strong>{formatZAR(saTaxRules.tfsaAnnualLimit)} per year</strong> (and{' '}
                <strong>{formatZAR(saTaxRules.tfsaLifetimeLimit)} over your lifetime</strong>) into a
                Tax-Free Savings Account and never pay tax on the growth. Stay under{' '}
                {formatZAR(saTaxRules.tfsaAnnualLimit)} each year so SARS does not charge a{' '}
                {Math.round(saTaxRules.tfsaPenaltyRate * 100)}% penalty.
              </p>
            </div>

            <div className="relative z-10 lg:col-span-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono-num">
                  <span className="font-bold text-[var(--rv-ink)]">Annual Used ({tfsa.annualPercent}%)</span>
                  <span className="text-[var(--rv-ink-muted)]">
                    {formatZAR(tfsa.annualContributed)} / {formatZAR(tfsa.annualLimit)}
                  </span>
                </div>
                <div className="h-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] overflow-hidden p-0.5">
                  <div
                    style={{ width: `${tfsa.annualPercent}%` }}
                    className={`rv-scroll-progress-fill h-full rounded-full ${
                      tfsa.overAnnualLimit > 0 ? 'bg-[#C94A4A]' : 'bg-gradient-to-r from-[#D65572] to-[#DDA234]'
                    }`}
                  />
                </div>
                <div className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
                  {tfsa.overAnnualLimit > 0 ? (
                    <span className="text-[#C94A4A] font-bold">
                      Warning: Over limit by {formatZAR(tfsa.overAnnualLimit)} (Estimated 40% SARS
                      penalty: {formatZAR(tfsa.potentialSarsPenalty)})
                    </span>
                  ) : (
                    <span>
                      Remaining tax-free room before {taxYear.endIso}:{' '}
                      <strong className="text-[var(--rv-ink)]">{formatZAR(tfsa.annualRemaining)}</strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[var(--rv-hairline)]">
                <div className="flex items-center justify-between text-xs font-mono-num">
                  <span className="font-semibold text-[var(--rv-ink)]">
                    Lifetime Cap ({tfsa.lifetimePercent}%)
                  </span>
                  <span className="text-[var(--rv-ink-muted)]">
                    {formatZAR(tfsa.lifetimeContributed)} / {formatZAR(tfsa.lifetimeLimit)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--rv-surface)] border border-[var(--rv-hairline)] overflow-hidden">
                  <div
                    style={{ width: `${tfsa.lifetimePercent}%` }}
                    className="rv-scroll-progress-fill h-full bg-[#1F513F] dark:bg-[#6EE7B7] rounded-full"
                  />
                </div>
              </div>
            </div>
        </div>
      </div>

      {/* Monthly Spending Breakdown */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
            Monthly Category Spending
          </h3>
          {categoryBreakdown.length > 0 && (
            <span className="text-xs text-[var(--rv-ink-muted)]">
              Tracks every Rand you spend by category
            </span>
          )}
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="rv-parchment-double-frame">
            <div className="relative overflow-hidden rv-parchment-double-inner min-h-[156px] sm:min-h-[168px] flex flex-col sm:flex-row items-center">
              <ProteaCornerSprig
                variant="top-left"
                className="pointer-events-none absolute top-1 left-1 w-13 h-10 sm:w-16 sm:h-12 opacity-90 z-10"
              />
              <ProteaCornerSprig
                variant="top-right"
                className="pointer-events-none absolute top-1 right-1 w-13 h-10 sm:w-16 sm:h-12 opacity-90 z-10"
              />
              <ProteaCornerSprig
                variant="bottom-right"
                className="pointer-events-none absolute bottom-1 right-1 w-13 h-10 sm:w-16 sm:h-12 opacity-90 z-10"
              />

              <div className="relative z-10 w-full sm:w-[34%] lg:w-[33%] flex items-end justify-center sm:justify-start self-end pt-4 sm:pt-2 pl-1 sm:pl-2">
                <CategorySugarbirdBasketScene className="w-68 sm:w-full max-w-[330px] h-auto object-contain object-bottom -mb-1" />
              </div>

              <div className="relative z-10 flex-1 px-6 py-5 sm:py-6 sm:pr-16 lg:pr-28 text-center space-y-1.5">
                <p className="font-display text-base sm:text-[17px] font-extrabold text-[var(--rv-ink)]">
                  No category spending yet
                </p>
                <p className="text-xs sm:text-[13.5px] text-[var(--rv-ink-muted)] leading-relaxed max-w-md mx-auto">
                  As soon as you add an expense (like groceries, petrol, or electricity),
                  <br className="hidden md:inline" /> your monthly category bars will appear here automatically.
                </p>
              </div>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {categoryBreakdown.map((item) => {
            const budgetId = budgetIdByCategory.get(item.category) ?? '';
            const isEditing = editingBudgetId === budgetId;
            const isInfoOpen = activeInfoCategory === item.category;
            const statusText =
              item.status === 'over'
                ? 'Over Budget'
                : item.status === 'warning'
                  ? 'Near Limit'
                  : 'On Track';
            const statusColor =
              item.status === 'over'
                ? 'text-[#C94A4A]'
                : item.status === 'warning'
                  ? 'text-[#A56A14] dark:text-[#DDA234]'
                  : 'text-[#1F513F] dark:text-[#6EE7B7]';

            return (
              <div
                key={item.category}
                className="rv-scroll-goal-card rv-bezel-shell"
              >
                <div className="rv-bezel-core p-4 space-y-3 h-full">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-[var(--rv-ink)]">
                          {item.category}
                        </span>
                        <button
                          type="button"
                          aria-label={`Details for ${item.category}`}
                          aria-expanded={isInfoOpen}
                          onClick={() =>
                            setActiveInfoCategory(isInfoOpen ? null : item.category)
                          }
                          className="text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-xs font-mono-num text-[var(--rv-ink-muted)] mt-0.5">
                        {item.limit > 0
                          ? `${formatZAR(item.spent)} spent of ${formatZAR(item.limit)}`
                          : `${formatZAR(item.spent)} spent · No cap set`}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={`text-xs font-bold ${item.limit > 0 ? statusColor : 'text-[var(--rv-ink-muted)]'}`}>
                        {item.limit > 0 ? `${statusText} · ${item.utilizationPercent}%` : 'Uncapped'}
                      </div>
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitEdit(budgetId);
                          }}
                          className="mt-1 flex items-center gap-1.5"
                        >
                          <label htmlFor={`edit-budget-${budgetId}`} className="sr-only">
                            New monthly limit for {item.category}
                          </label>
                          <input
                            id={`edit-budget-${budgetId}`}
                            type="number"
                            min={100}
                            step={50}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-24 h-7 px-2 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-mono-num"
                          />
                          <button
                            type="submit"
                            className="px-2.5 h-7 rounded-lg bg-[#1F513F] text-[#FFFDF8] text-xs font-bold cursor-pointer"
                          >
                            Save
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="text-xs text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] underline mt-0.5 cursor-pointer"
                        >
                          Edit cap
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="h-2.5 rounded-full bg-[var(--rv-surface)] border border-[var(--rv-hairline)] overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, item.utilizationPercent)}%` }}
                      className={`rv-scroll-progress-fill h-full rounded-full ${
                        item.status === 'over' ? 'bg-[#C94A4A]' : accentFill[item.accent]
                      }`}
                    />
                  </div>

                  {isInfoOpen && (
                    <p className="text-xs text-[var(--rv-ink-muted)] bg-[var(--rv-surface)] p-2.5 rounded-xl border border-[var(--rv-hairline)]">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Savings Goals */}
      <div className="space-y-4 pb-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
            My Savings Goals
          </h3>
          <span className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
            {goals.length} {goals.length === 1 ? 'goal' : 'goals'}
          </span>
        </div>

        {goals.length === 0 ? (
          <div className="rv-ndebele-triangle-outer">
            <div className="rv-ndebele-triangle-band">
              <div className="relative overflow-hidden rv-ndebele-triangle-inner min-h-[196px] sm:min-h-[214px] flex flex-col md:flex-row items-center">
                <ProteaCornerSprig
                  variant="top-right"
                  className="pointer-events-none absolute top-1 right-1 w-13 h-10 sm:w-16 sm:h-12 opacity-90 z-10"
                />
                <ProteaCornerSprig
                  variant="bottom-right"
                  className="pointer-events-none absolute bottom-1 right-1 w-13 h-10 sm:w-16 sm:h-12 opacity-90 z-10"
                />

                <div className="relative z-10 w-full md:w-[36%] lg:w-[35%] flex items-end justify-center md:justify-start self-stretch">
                  <SavingsGoalsPenguinSignpostScene className="w-76 sm:w-84 md:w-full max-w-[365px] h-auto object-contain object-left-bottom self-end" />
                </div>

                <div className="relative z-10 flex-1 px-6 py-6 md:py-7 md:pr-16 lg:pr-28 text-center space-y-2.5">
                  <p className="font-display text-base sm:text-[17.5px] font-extrabold text-[var(--rv-ink)]">
                    No savings goals yet
                  </p>
                  <p className="text-xs sm:text-[13.5px] text-[var(--rv-ink-muted)] leading-relaxed max-w-lg mx-auto">
                    Create a goal for your emergency fund, tax-free savings, stokvel, or
                    <br className="hidden md:inline" /> holiday and track your progress step by step.
                  </p>
                  <div className="pt-1.5">
                    <button
                      type="button"
                      onClick={onOpenAddGoal}
                      className="inline-flex items-center justify-center gap-1.5 px-6 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-sm cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                      <span>Create Savings Goal</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const pct = Math.min(
              100,
              goal.targetAmount > 0 ? Math.round((goal.currentAmount / goal.targetAmount) * 100) : 0
            );
            return (
              <div
                key={goal.id}
                data-testid={`goal-card-${goal.id}`}
                className="rv-scroll-goal-card rv-bezel-shell"
              >
                <div className="rv-bezel-core p-5 flex flex-col justify-between gap-4 h-full">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display font-bold text-base text-[var(--rv-ink)]">
                          {goal.title}
                        </h4>
                        <div className="text-xs text-[var(--rv-ink-muted)]">
                          {goal.institution} · Target {goal.targetDate}
                        </div>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-[var(--rv-ink)]">
                        {pct}%
                      </span>
                    </div>

                    <div className="h-3 rounded-full bg-[var(--rv-surface)] border border-[var(--rv-hairline)] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`rv-scroll-progress-fill h-full rounded-full ${accentFill[goal.accent]}`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="font-mono-num text-xs text-[var(--rv-ink-muted)]">
                      <strong className="text-sm text-[var(--rv-ink)]">
                        {formatZAR(goal.currentAmount)}
                      </strong>{' '}
                      / {formatZAR(goal.targetAmount)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onContributeToGoal(goal.id, 500)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-[1.5px] border-[#DDA234] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] hover:bg-[#1F513F] hover:text-[#FFFDF8] hover:border-[#C9AA72] transition-colors cursor-pointer"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>+ R 500</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </section>
  );
}
