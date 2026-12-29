import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Trash2 } from 'lucide-react';
import type { BankAccount, LedgerFilterState } from '../types/finance';
import { BANK_LABELS, formatZAR, type PortfolioSummary, type TfsaProgress } from '../utils/finance';
import {
  BouldersBeachPenguinsScene,
  NdebeleCornerBracket,
  PerchedSunbirdIllustration,
  ProteaCornerSprig,
} from './BotanicalIllustrations';
import { BankBadgeIcon } from './SouthAfricanArt';

interface AccountsAndFocusgroupProps {
  accounts: BankAccount[];
  summary: PortfolioSummary;
  tfsa: TfsaProgress;
  filters: LedgerFilterState;
  onUpdateFilters: (patch: Partial<LedgerFilterState>) => void;
  onToggleAccountFilter: (accountId: string) => void;
  onUpdateAccountBalance?: (accountId: string, nextBalance: number) => void | Promise<void>;
  onDeleteAccount: (account: BankAccount) => void;
  onOpenAddAccount: () => void;
  onOpenAddTx: () => void;
  onOpenExport: () => void;
}

/**
 * Progressive roving-tabindex keyboard handler accompanying native HTML [focusgroup]
 * so ArrowLeft / ArrowRight / Home / End work across all browsers while opting into
 * CSS Wrapped 2026 declarative focusgroup="toolbar wrap" & "radiogroup wrap".
 */
function handleFocusgroupArrows(e: React.KeyboardEvent<HTMLDivElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const buttons = Array.from(
    e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([disabled])')
  );
  if (buttons.length === 0) return;
  const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (idx === -1) return;

  e.preventDefault();
  let nextIdx = idx;
  if (e.key === 'ArrowRight') nextIdx = (idx + 1) % buttons.length;
  else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + buttons.length) % buttons.length;
  else if (e.key === 'Home') nextIdx = 0;
  else if (e.key === 'End') nextIdx = buttons.length - 1;
  buttons[nextIdx]?.focus();
}

export function AccountsAndFocusgroup({
  accounts,
  summary,
  tfsa,
  filters,
  onUpdateFilters,
  onToggleAccountFilter,
  onUpdateAccountBalance,
  onDeleteAccount,
  onOpenAddAccount,
  onOpenAddTx,
  onOpenExport,
}: AccountsAndFocusgroupProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [editingBalanceId, setEditingBalanceId] = useState<string | null>(null);
  const [balanceDraft, setBalanceDraft] = useState<string>('');

  const scrollCarousel = (dir: -1 | 1) => {
    carouselRef.current?.scrollBy({ left: dir * 305, behavior: 'smooth' });
  };

  const accentBorderMap: Record<BankAccount['accentColor'], string> = {
    green: 'bg-[#1F513F]',
    gold: 'bg-[#DDA234]',
    blue: 'bg-[#2B629E]',
    red: 'bg-[#D65572]',
  };

  return (
    <section id="accounts-overview" className="space-y-6">
      {/* Section Heading with Watercolor King Protea & Sunbird Accent */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--rv-border)] pb-4">
        <div className="flex items-end gap-2.5">
          <div>
            <p className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
              Your South African Accounts
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5 text-[var(--rv-ink)]">
              My Banks &amp; Cards
            </h2>
          </div>
          <div className="hidden sm:flex items-end -mb-2 -ml-1 pointer-events-none select-none">
            <ProteaCornerSprig variant="top-left" className="w-16 h-12 -rotate-12" />
            <PerchedSunbirdIllustration flip className="w-12 h-12 -ml-5 mb-0.5" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] cursor-pointer whitespace-nowrap shadow-[0_4px_12px_-6px_rgba(102,78,42,0.18)]"
          >
            <Download className="w-3.5 h-3.5 text-[var(--rv-ink-muted)]" strokeWidth={2.1} />
            <span>Export Data</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddAccount}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full border-[1.5px] border-[#C9AA72] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-gold-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" strokeWidth={2.3} />
            <span>Add Bank Account</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddTx}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#E4A93C]" strokeWidth={2.5} />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip with Soft Inset Botanical Corner Flourishes */}
      <div className="rv-bezel-shell">
        <div className="relative overflow-hidden rv-bezel-core p-4 sm:p-6 grid grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 rv-kpi-grid">
          <ProteaCornerSprig
            variant="top-left"
            className="hidden sm:block absolute -top-4 -left-5 w-24 h-20 opacity-40 dark:opacity-25 z-0"
          />
          <ProteaCornerSprig
            variant="bottom-right"
            className="hidden sm:block absolute -bottom-4 -right-5 w-24 h-20 opacity-40 dark:opacity-25 z-0"
          />
            <div className="space-y-1">
              <div className="text-xs font-display font-bold text-[var(--rv-ink-muted)]">Total Balance</div>
              <div
                data-testid="kpi-net-worth"
                className="font-mono-num text-2xl sm:text-[1.65rem] font-extrabold tracking-tight text-[var(--rv-ink)]"
              >
                {formatZAR(summary.netWorth)}
              </div>
              <div className="text-xs text-[var(--rv-ink-muted)] font-mono-num">
                You have {formatZAR(summary.totalAssets, { compact: true })} · You owe{' '}
                {formatZAR(summary.totalLiabilities, { compact: true })}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-display font-bold text-[var(--rv-ink-muted)]">
                Left Over This Month
              </div>
              <div
                data-testid="kpi-cashflow"
                className={`font-mono-num text-2xl sm:text-[1.65rem] font-extrabold tracking-tight ${
                  summary.monthlyCashflow >= 0
                    ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                    : 'text-[#C94A4A]'
                }`}
              >
                {formatZAR(summary.monthlyCashflow, { signed: summary.monthlyCashflow !== 0 })}
              </div>
              <div className="text-xs text-[var(--rv-ink-muted)] font-mono-num">
                Saved {summary.savingsRatePercent}% · Money in {formatZAR(summary.monthlyIncome, { compact: true })}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-display font-bold text-[var(--rv-ink-muted)]">
                Spent This Month
              </div>
              <div className="font-mono-num text-2xl sm:text-[1.65rem] font-extrabold tracking-tight text-[#D65572]">
                {formatZAR(summary.monthlyExpenses)}
              </div>
              <div className="text-xs text-[var(--rv-ink-muted)] font-mono-num">
                {summary.totalMonthlyBudget > 0
                  ? `${summary.budgetUtilizationPercent}% of ${formatZAR(summary.totalMonthlyBudget)} budget`
                  : 'No monthly budget limit set yet'}
              </div>
            </div>

            <div className="relative z-10 space-y-1">
              <div className="text-xs font-display font-bold text-[var(--rv-ink-muted)]">
                Tax-Free Room Left
              </div>
              <div className="font-mono-num text-2xl sm:text-[1.65rem] font-extrabold tracking-tight text-[#A5741A] dark:text-[#DDA234]">
                {formatZAR(tfsa.annualRemaining)}
              </div>
              <div className="text-xs text-[var(--rv-ink-muted)] font-mono-num">
                {tfsa.annualPercent}% used of R 36,000 yearly limit
              </div>
            </div>
          </div>
      </div>

      {/* Horizontal Scroll-Snap SA Bank Accounts Deck */}
      <div className="space-y-3 rv-accounts-deck-scope">
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm font-display font-extrabold text-[var(--rv-ink)]">
            Your Accounts{' '}
            {accounts.length > 0 && (
              <span className="font-normal text-[var(--rv-ink-muted)]">
                (click a card to filter spending)
              </span>
            )}
          </div>
          {accounts.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Scroll accounts left"
                onClick={() => scrollCarousel(-1)}
                className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll accounts right"
                onClick={() => scrollCarousel(1)}
                className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {accounts.length === 0 ? (
          <div className="relative overflow-hidden rv-dashed-parchment px-6 py-10 sm:px-10 sm:py-12 flex flex-col lg:flex-row items-center justify-between gap-6">
            {/* Traditional Ndebele Beadwork L-Brackets framing all 4 corners */}
            <NdebeleCornerBracket
              corner="top-left"
              className="hidden sm:block absolute top-2.5 left-2.5 opacity-95 z-0"
            />
            <NdebeleCornerBracket
              corner="top-right"
              className="hidden sm:block absolute top-2.5 right-2.5 opacity-95 z-0"
            />
            <NdebeleCornerBracket
              corner="bottom-left"
              className="hidden sm:block absolute bottom-2.5 left-2.5 opacity-95 z-0"
            />
            <NdebeleCornerBracket
              corner="bottom-right"
              className="hidden sm:block absolute bottom-2.5 right-2.5 opacity-95 z-0"
            />

            {/* Left: Boulders Beach Penguins + Blooming King Protea + Perched Sunbird coastal vignette */}
            <div className="relative flex items-end justify-center shrink-0 lg:w-72 pl-3">
              <PerchedSunbirdIllustration
                flip
                className="absolute left-5 top-1 w-14 h-14 z-20"
              />
              <ProteaCornerSprig
                variant="bottom-left"
                className="absolute left-1 bottom-0 w-24 h-20 z-20"
              />
              <BouldersBeachPenguinsScene className="relative z-10 w-56 h-40 sm:w-64 sm:h-44 ml-6" />
            </div>

            {/* Center: Clear empty state copy & primary button */}
            <div className="relative z-10 text-center space-y-2.5 max-w-md mx-auto">
              <p className="font-display text-lg sm:text-xl font-extrabold text-[var(--rv-ink)]">
                No bank accounts added yet
              </p>
              <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
                Add your FNB, Capitec, Standard Bank, Absa, Nedbank, TymeBank, Discovery, or
                EasyEquities account to track your total balance automatically.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenAddAccount}
                  className="inline-flex items-center gap-1.5 px-6 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#E4A93C]" strokeWidth={2.5} />
                  <span>Add Your First Bank</span>
                </button>
              </div>
            </div>

            {/* Right spacer balancing layout + bottom-right Protea & Sunbird tucked inside Ndebele bracket */}
            <div className="hidden lg:block w-48 shrink-0" aria-hidden="true" />
            <div className="hidden sm:flex items-end absolute bottom-3 right-3.5 pointer-events-none select-none z-10">
              <ProteaCornerSprig variant="bottom-right" className="w-24 h-20" />
              <PerchedSunbirdIllustration className="w-14 h-14 -ml-10 mb-3" />
            </div>
          </div>
        ) : (
          <div
            ref={carouselRef}
            aria-label="South African Bank Accounts Carousel"
            className="rv-accounts-carousel pb-2"
          >
            {accounts.map((acc) => {
              const isSelected = filters.accountIds.includes(acc.id);
              const isConfirmingRemove = confirmRemoveId === acc.id;
              return (
                <div
                  key={acc.id}
                  data-testid={`account-card-${acc.id}`}
                  className={`rv-account-slide text-left rounded-[1.25rem] border-[1.5px] overflow-hidden flex flex-col justify-between transition-all shadow-[0_8px_20px_-14px_rgba(102,78,42,0.22)] ${
                    isSelected
                      ? 'border-[#1F513F] ring-2 ring-[#1F513F]/25 bg-[var(--rv-green-soft)]'
                      : 'border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]'
                  }`}
                >
                  <div className={`h-2 w-full ${accentBorderMap[acc.accentColor]}`} />
                  <div className="p-4 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onToggleAccountFilter(acc.id)}
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer"
                      >
                        <BankBadgeIcon bank={acc.bank} className="w-9 h-9 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[var(--rv-ink)] truncate">
                            {acc.name}
                          </div>
                          <div className="text-xs text-[var(--rv-ink-muted)] font-mono-num">
                            {BANK_LABELS[acc.bank]} · •••• {acc.last4}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {onUpdateAccountBalance && (
                          <button
                            type="button"
                            aria-label={`Edit balance for ${acc.name}`}
                            onClick={() => {
                              if (editingBalanceId === acc.id) {
                                setEditingBalanceId(null);
                              } else {
                                setConfirmRemoveId(null);
                                setEditingBalanceId(acc.id);
                                setBalanceDraft(acc.balance.toFixed(2));
                              }
                            }}
                            className="w-8 h-8 rounded-full border border-[var(--rv-hairline)] text-[var(--rv-ink-muted)] hover:border-[#1F513F] hover:text-[#1F513F] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${acc.name}`}
                          onClick={() => {
                            setEditingBalanceId(null);
                            setConfirmRemoveId(isConfirmingRemove ? null : acc.id);
                          }}
                          className="w-8 h-8 rounded-full border border-[var(--rv-hairline)] text-[var(--rv-ink-muted)] hover:border-[#C94A4A] hover:text-[#C94A4A] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>

                    {editingBalanceId === acc.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const parsed = Number(balanceDraft.replace(/[,\s]/g, ''));
                          if (!Number.isFinite(parsed)) return;
                          void onUpdateAccountBalance?.(acc.id, Math.round(parsed * 100) / 100);
                          setEditingBalanceId(null);
                        }}
                        className="rounded-xl border border-[#C9AA72] bg-[var(--rv-surface)] p-2.5 space-y-2"
                      >
                        <label className="block text-[11px] font-display font-bold text-[var(--rv-ink-muted)]">
                          Current balance
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          autoFocus
                          aria-label={`New balance for ${acc.name}`}
                          value={balanceDraft}
                          onChange={(e) => setBalanceDraft(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] font-mono-num text-xs font-bold text-[var(--rv-ink)]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="flex-1 h-8 rounded-full bg-[#1F513F] text-[#FFFDF8] text-xs font-bold hover:bg-[#184132] cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBalanceId(null)}
                            className="px-3 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : isConfirmingRemove ? (
                      <div className="rounded-xl border border-[#C94A4A]/40 bg-[#C94A4A]/10 p-2.5 space-y-2">
                        <p className="text-xs font-bold text-[#C94A4A]">
                          Remove &ldquo;{acc.name}&rdquo;?
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteAccount(acc);
                              setConfirmRemoveId(null);
                            }}
                            className="flex-1 h-8 rounded-full bg-[#C94A4A] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                          >
                            Yes, Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="px-3 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onToggleAccountFilter(acc.id)}
                        className="w-full flex items-end justify-between gap-2 pt-1 text-left cursor-pointer"
                      >
                        <div>
                          <div className="text-[11px] text-[var(--rv-ink-muted)] uppercase tracking-wider font-semibold">
                            {acc.kind === 'credit' ? 'Amount Owed' : 'Current Balance'}
                          </div>
                          <div
                            className={`font-mono-num text-lg font-extrabold ${
                              acc.balance < 0 ? 'text-[#C94A4A]' : 'text-[var(--rv-ink)]'
                            }`}
                          >
                            {formatZAR(acc.balance)}
                          </div>
                        </div>
                        {acc.interestRate !== undefined && (
                          <span className="text-xs font-mono-num text-[var(--rv-ink-muted)]">
                            {acc.interestRate}% p.a.
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {accounts.length >= 2 && (
          <div
            aria-hidden="true"
            className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] border border-[var(--rv-hairline)] overflow-hidden"
          >
            <div className="rv-deck-progress-bar h-full w-full rounded-full bg-gradient-to-r from-[#1F513F] via-[#DDA234] to-[#2B629E]" />
          </div>
        )}
      </div>

      {/* Simple Quick Filters with Corner King Protea Flourish */}
      <div className="relative">
        <ProteaCornerSprig
          variant="bottom-right"
          className="hidden sm:block absolute -bottom-6 -right-4 w-24 h-20 z-20"
        />
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-4 sm:p-5 sm:pr-7 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs font-display font-extrabold text-[var(--rv-ink)]">
                Quick Filter
              </div>
              <p className="text-xs text-[var(--rv-ink-muted)]">
                Pick what type of money movement and time period you want to see.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Group 1: Transaction Type radiogroup */}
              <div
                {...({ focusgroup: 'radiogroup wrap' } as Record<string, string>)}
                role="radiogroup"
                aria-label="Filter transactions by type"
                onKeyDown={handleFocusgroupArrows}
                className="inline-flex flex-wrap items-center p-1 rounded-2xl sm:rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] gap-1 max-w-full"
              >
                {(['all', 'expense', 'income', 'transfer'] as const).map((typeOpt) => {
                  const active = filters.type === typeOpt;
                  const labels: Record<typeof typeOpt, string> = {
                    all: 'All',
                    expense: 'Expenses',
                    income: 'Income',
                    transfer: 'Transfers',
                  };
                  return (
                    <button
                      key={typeOpt}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateFilters({ type: typeOpt })}
                      className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-display font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#9F6F1D] text-[#FFFDF8] dark:bg-[#DDA234] dark:text-[#17211B]'
                          : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                      }`}
                    >
                      {labels[typeOpt]}
                    </button>
                  );
                })}
              </div>

              {/* Group 2: Timeframe toolbar */}
              <div
                {...({ focusgroup: 'toolbar wrap' } as Record<string, string>)}
                role="toolbar"
                aria-label="Filter transactions by time period"
                onKeyDown={handleFocusgroupArrows}
                className="inline-flex flex-wrap items-center p-1 rounded-2xl sm:rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] gap-1 max-w-full"
              >
                {([
                  { id: 'month', label: 'This Month' },
                  { id: 'quarter', label: '90 Days' },
                  { id: 'all', label: 'All Dates' },
                ] as const).map((p) => {
                  const active = filters.period === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateFilters({ period: p.id })}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-display font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#B48126] text-[#FFFDF8] dark:bg-[#DDA234] dark:text-[#17211B]'
                          : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
