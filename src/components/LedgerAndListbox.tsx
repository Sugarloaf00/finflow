import { useMemo, useState } from 'react';
import { ChevronDown, Plus, Search, Trash2, CheckCircle2, RotateCcw, Upload } from 'lucide-react';
import type {
  BankAccount,
  EncryptedEnvelope,
  ExpenseCategory,
  LedgerFilterState,
  RecurringBill,
  TransactionRecord,
  TransactionType,
} from '../types/finance';
import { ALL_EXPENSE_CATEGORIES, BANK_LABELS, formatZAR } from '../utils/finance';
import { useI18n } from '../utils/i18n';
import {
  AfricanPenguinProteaScene,
  NdebeleCornerBracket,
  ProteaCornerSprig,
} from './BotanicalIllustrations';

interface LedgerAndListboxProps {
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  envelopes: EncryptedEnvelope[];
  recurringBills: RecurringBill[];
  filters: LedgerFilterState;
  onUpdateFilters: (patch: Partial<LedgerFilterState>) => void;
  onResetFilters: () => void;
  onDeleteTransaction: (tx: TransactionRecord) => void;
  onOpenAddTx: () => void;
  onOpenImportCsv?: () => void;
  onOpenAddRecurring?: () => void;
  onToggleBillAutoPost?: (bill: RecurringBill) => void;
  onDeleteBill?: (bill: RecurringBill) => void;
  onMarkBillPaid: (bill: RecurringBill) => void;
}

export function LedgerAndListbox({
  accounts,
  transactions,
  recurringBills,
  filters,
  onUpdateFilters,
  onResetFilters,
  onDeleteTransaction,
  onOpenAddTx,
  onOpenImportCsv,
  onOpenAddRecurring,
  onToggleBillAutoPost,
  onDeleteBill,
  onMarkBillPaid,
}: LedgerAndListboxProps) {
  const { t, tx, tCategory } = useI18n();
  const accountMap = new Map(accounts.map((a) => [a.id, a]));
  const [visibleLimit, setVisibleLimit] = useState<number>(100);

  const hasActiveFilters =
    filters.type !== 'all' ||
    filters.accountIds.length > 0 ||
    filters.categories.length > 0 ||
    filters.search.trim().length > 0 ||
    filters.period !== 'all';

  const visibleTransactions = useMemo(
    () => transactions.slice(0, visibleLimit),
    [transactions, visibleLimit]
  );

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const tx of transactions) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expenses += tx.amount;
    }
    return {
      income: Math.round(income * 100) / 100,
      expenses: Math.round(expenses * 100) / 100,
    };
  }, [transactions]);

  const handleSingleBankListbox = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setVisibleLimit(100);
    if (val === '__all__') {
      onUpdateFilters({ accountIds: [], period: 'all' });
    } else {
      onUpdateFilters({ accountIds: [val], period: 'all' });
    }
  };

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextType = e.target.value as 'all' | TransactionType;
    setVisibleLimit(100);
    const activeCat = filters.categories[0];
    let nextCategories = filters.categories;
    if (activeCat) {
      if (
        nextType === 'income' &&
        activeCat !== 'Income & Salary' &&
        activeCat !== 'Bank Fees & Transfers'
      ) {
        nextCategories = [];
      } else if (nextType === 'expense' && activeCat === 'Income & Salary') {
        nextCategories = [];
      } else if (nextType === 'transfer' && activeCat !== 'Bank Fees & Transfers') {
        nextCategories = [];
      }
    }
    onUpdateFilters({ type: nextType, categories: nextCategories, period: 'all' });
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setVisibleLimit(100);
    if (val === '__all__') {
      onUpdateFilters({ categories: [], period: 'all' });
      return;
    }
    const chosen = val as ExpenseCategory;
    let nextType = filters.type;
    // Prevent contradictory hidden type locks (e.g. Income & Salary while type === 'expense')
    if (chosen === 'Income & Salary' && (nextType === 'expense' || nextType === 'transfer')) {
      nextType = 'all';
    } else if (
      chosen !== 'Income & Salary' &&
      chosen !== 'Bank Fees & Transfers' &&
      (nextType === 'income' || nextType === 'transfer')
    ) {
      nextType = 'all';
    } else if (chosen === 'Bank Fees & Transfers' && nextType !== 'all') {
      nextType = 'all';
    }
    onUpdateFilters({ categories: [chosen], type: nextType, period: 'all' });
  };

  return (
    <section id="encrypted-ledger" className="space-y-6">
      {/* Section Header with Deep Botanical Green Title & Flanking King Proteas */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--rv-border)] pb-4">
        <div className="flex items-end gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F513F] dark:text-[var(--rv-ink)]">
              {t.titleSpending}
            </h2>
          </div>
          <ProteaCornerSprig
            variant="top-left"
            className="hidden sm:block w-14 h-11 -mb-1.5 -rotate-12"
          />
        </div>
        <div className="flex items-center gap-2.5">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tx('Clear Filters')}</span>
            </button>
          )}
          <ProteaCornerSprig
            variant="top-right"
            className="hidden sm:block w-14 h-11 -mb-1.5 -mr-1.5 rotate-12"
          />
          {onOpenImportCsv && (
            <button
              type="button"
              data-testid="open-csv-import-btn"
              onClick={onOpenImportCsv}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
              <span>{tx('Import Bank CSV')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddTx}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#E4A93C]" strokeWidth={2.5} />
            <span>{t.addEntry}</span>
          </button>
        </div>
      </div>

      {/* 3-Dropdown Filter Row (Bank Account, Movement Type, Category) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="rv-bank-listbox"
            className="block font-display text-xs font-bold text-[var(--rv-ink)]"
          >
            {tx('Bank account')}
          </label>
          <select
            id="rv-bank-listbox"
            value={filters.accountIds[0] ?? '__all__'}
            onChange={handleSingleBankListbox}
            className="w-full h-11 px-3.5 rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-sm font-medium text-[var(--rv-ink)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1F513F]/30"
          >
            <option value="__all__">{tx('All accounts ({count})', { count: accounts.length })}</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({formatZAR(acc.balance, { compact: true })})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="rv-type-listbox"
            className="block font-display text-xs font-bold text-[var(--rv-ink)]"
          >
            {tx('Movement type')}
          </label>
          <select
            id="rv-type-listbox"
            value={filters.type}
            onChange={handleTypeChange}
            className="w-full h-11 px-3.5 rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-sm font-medium text-[var(--rv-ink)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1F513F]/30"
          >
            <option value="all">{tx('All movements')}</option>
            <option value="income">{tx('Money in (Income)')}</option>
            <option value="expense">{tx('Money out (Expenses)')}</option>
            <option value="transfer">{tx('Transfers')}</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="rv-category-listbox"
            className="block font-display text-xs font-bold text-[var(--rv-ink)]"
          >
            {tx('Category')}
          </label>
          <select
            id="rv-category-listbox"
            value={filters.categories[0] ?? '__all__'}
            onChange={handleCategoryChange}
            className="w-full h-11 px-3.5 rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-sm font-medium text-[var(--rv-ink)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1F513F]/30"
          >
            <option value="__all__">{tx('All categories')}</option>
            {ALL_EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {tCategory(cat)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Ledger Toolbar (Search + Sort) & High-Density Table */}
      <div className="rv-bezel-shell">
        <div className="rv-bezel-core overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[var(--rv-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[var(--rv-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2}
              />
              <label htmlFor="rv-ledger-search" className="sr-only">
                Search encrypted transactions
              </label>
              <input
                id="rv-ledger-search"
                type="search"
                value={filters.search}
                onChange={(e) => onUpdateFilters({ search: e.target.value })}
                placeholder={tx('Search Woolworths, Eskom, Checkers, reference...')}
                className="w-full h-10 pl-10 pr-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm text-[var(--rv-ink)] placeholder:text-[var(--rv-ink-muted)] focus:outline-none focus:ring-2 focus:ring-[#1F513F]/30"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                data-testid="ledger-count"
                className="text-xs font-mono-num text-[var(--rv-ink-muted)] whitespace-nowrap"
              >
                {transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}
                {filteredTotals.income > 0 && (
                  <span className="ml-2 font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                    +{formatZAR(filteredTotals.income, { compact: filteredTotals.income >= 100_000 })}
                  </span>
                )}
                {filteredTotals.expenses > 0 && (
                  <span className="ml-2 font-bold text-[#C94A4A]">
                    -{formatZAR(filteredTotals.expenses, { compact: filteredTotals.expenses >= 100_000 })}
                  </span>
                )}
              </span>
              <label htmlFor="rv-ledger-sort" className="sr-only">
                Sort transactions
              </label>
              <select
                id="rv-ledger-sort"
                value={filters.sortBy}
                onChange={(e) =>
                  onUpdateFilters({ sortBy: e.target.value as LedgerFilterState['sortBy'] })
                }
                className="h-10 px-3.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] cursor-pointer"
              >
                <option value="date-desc">{tx('Newest first')}</option>
                <option value="date-asc">{tx('Oldest first')}</option>
                <option value="amount-desc">{tx('Highest amount')}</option>
                <option value="amount-asc">{tx('Lowest amount')}</option>
              </select>
            </div>
          </div>

          {/* Empty State vs Populated Ledger */}
          {transactions.length === 0 ? (
            <div className="relative overflow-hidden px-6 py-10 sm:px-10 sm:py-12 flex flex-col items-center justify-center text-center">
              {/* Top Ndebele Geometric L-Corner Brackets */}
              <NdebeleCornerBracket
                corner="top-left"
                className="hidden sm:block absolute top-3.5 left-3.5"
              />
              <NdebeleCornerBracket
                corner="top-right"
                className="hidden sm:block absolute top-3.5 right-3.5"
              />
              {/* Bottom Lush Watercolor King Protea Corner Bouquets */}
              <ProteaCornerSprig
                variant="bottom-left"
                className="hidden sm:block absolute -bottom-4 -left-4 w-36 h-28 z-0"
              />
              <ProteaCornerSprig
                variant="bottom-right"
                className="hidden sm:block absolute -bottom-4 -right-4 w-36 h-28 z-0"
              />

              {/* Centered African Penguin + King Protea Illustration */}
              <div className="relative z-10 flex items-center justify-center mb-3">
                <AfricanPenguinProteaScene className="w-44 h-36 sm:w-52 sm:h-40" />
              </div>

              <div className="relative z-10 space-y-2.5 max-w-md">
                <p className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                  {hasActiveFilters
                    ? tx('No entries match your filter')
                    : tx('No spending or income recorded yet')}
                </p>
                <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
                  {hasActiveFilters
                    ? tx('Clear your filters to see everything, or add a new entry.')
                    : tx('Start by recording a salary, grocery shop, or bill to see where your money goes.')}
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="px-5 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold hover:bg-[var(--rv-surface)] cursor-pointer"
                    >
                      {tx('Clear Filters')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenAddTx}
                    className="inline-flex items-center gap-1.5 px-6 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#E4A93C]" strokeWidth={2.5} />
                    <span>{t.addFirstEntry}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Phone Card List (< md) — zero horizontal table scrolling */}
              <div className="md:hidden divide-y divide-[var(--rv-hairline)]">
                {visibleTransactions.map((tx) => {
                  const acc = accountMap.get(tx.accountId);
                  const amountDisplay =
                    tx.type === 'income'
                      ? formatZAR(tx.amount, { signed: true })
                      : tx.type === 'transfer'
                        ? formatZAR(tx.amount)
                        : formatZAR(-tx.amount);

                  return (
                    <div
                      key={tx.id}
                      className="p-4 flex items-start justify-between gap-3 hover:bg-[var(--rv-surface)]/75 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-display font-bold text-sm text-[var(--rv-ink)] truncate">
                          {tx.merchant}
                        </div>
                        <div className="text-xs font-semibold text-[var(--rv-ink-muted)] truncate">
                          {tCategory(tx.category)} · {acc ? BANK_LABELS[acc.bank] : 'Cash'}
                        </div>
                        {tx.note && (
                          <div className="text-xs text-[var(--rv-ink-muted)] line-clamp-1">
                            {tx.note}
                          </div>
                        )}
                        <div className="font-mono-num text-[11px] text-[var(--rv-ink-muted)] pt-0.5">
                          {tx.date}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div
                          className={`font-mono-num text-sm font-bold whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                              : tx.type === 'transfer'
                                ? 'text-[#2B629E] dark:text-[#7DD3FC]'
                                : 'text-[var(--rv-ink)]'
                          }`}
                        >
                          {amountDisplay}
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete '${tx.merchant}'`}
                          onClick={() => onDeleteTransaction(tx)}
                          className="w-8 h-8 rounded-lg border border-[var(--rv-hairline)] text-[var(--rv-ink-muted)] hover:border-[#C94A4A] hover:text-[#C94A4A] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tablet & Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--rv-hairline)] bg-[var(--rv-surface)] text-[11px] font-display font-bold uppercase tracking-wider text-[var(--rv-ink-muted)]">
                      <th className="py-3 px-4">{tx('Date')}</th>
                      <th className="py-3 px-4">{tx('Where / Note')}</th>
                      <th className="py-3 px-4">{tx('Category / Account')}</th>
                      <th className="py-3 px-4 text-right">{tx('Amount')}</th>
                      <th className="py-3 px-4 text-right">{tx('Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--rv-hairline)] text-sm">
                    {visibleTransactions.map((tx) => {
                      const acc = accountMap.get(tx.accountId);
                      const amountDisplay =
                        tx.type === 'income'
                          ? formatZAR(tx.amount, { signed: true })
                          : tx.type === 'transfer'
                            ? formatZAR(tx.amount)
                            : formatZAR(-tx.amount);

                      return (
                        <tr
                          key={tx.id}
                          className="hover:bg-[var(--rv-surface)]/75 transition-colors align-top"
                        >
                          <td className="py-3.5 px-4 font-mono-num text-xs text-[var(--rv-ink-muted)] whitespace-nowrap">
                            {tx.date}
                          </td>
                          <td className="py-3.5 px-4 min-w-[180px]">
                            <div className="font-display font-bold text-[var(--rv-ink)]">
                              {tx.merchant}
                            </div>
                            {tx.note && (
                              <div className="text-xs text-[var(--rv-ink-muted)] mt-0.5 line-clamp-1">
                                {tx.note}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="text-xs font-semibold text-[var(--rv-ink)]">
                              {tCategory(tx.category)}
                            </div>
                            <div className="text-xs text-[var(--rv-ink-muted)]">
                              {acc ? `${BANK_LABELS[acc.bank]} · ${acc.name}` : 'Cash / General'}
                            </div>
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-mono-num font-bold whitespace-nowrap ${
                              tx.type === 'income'
                                ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                                : tx.type === 'transfer'
                                  ? 'text-[#2B629E] dark:text-[#7DD3FC]'
                                  : 'text-[var(--rv-ink)]'
                            }`}
                          >
                            {amountDisplay}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Delete '${tx.merchant}'`}
                              onClick={() => onDeleteTransaction(tx)}
                              className="w-8 h-8 rounded-lg border border-[var(--rv-hairline)] text-[var(--rv-ink-muted)] hover:border-[#C94A4A] hover:text-[#C94A4A] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {transactions.length > visibleTransactions.length && (
                <div className="p-3.5 border-t border-[var(--rv-hairline)] bg-[var(--rv-surface)] text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + 100)}
                    className="h-9 px-5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:border-[#1F513F] cursor-pointer"
                  >
                    Show 100 more ({transactions.length - visibleTransactions.length} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Upcoming Monthly Bills & Auto-Recurring Debit Orders */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
              {tx('Auto-Recurring Bills & Debit Orders')}
            </h3>
            <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
              {tx(
                'Automate monthly debit orders (rent, fibre, insurance) or salary so they post on time every month.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {recurringBills.length > 0 && (
              <span className="font-mono-num text-xs font-bold text-[var(--rv-ink-muted)]">
                {recurringBills.filter((b) => !b.paidForCurrentMonth).length} left this month
              </span>
            )}
            {onOpenAddRecurring && (
              <button
                type="button"
                data-testid="add-recurring-bill-btn"
                onClick={onOpenAddRecurring}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#E4A93C]" strokeWidth={2.5} />
                <span>{tx('Add Auto-Recurring')}</span>
              </button>
            )}
          </div>
        </div>

        {recurringBills.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--rv-border)] bg-[var(--rv-surface)]/50 p-5 text-center space-y-2">
            <p className="text-xs text-[var(--rv-ink-muted)]">
              {tx(
                'No recurring debit orders or salaries set up yet. Add one to automate your monthly tracking.'
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
            {recurringBills.map((bill, idx) => (
              <details
                key={bill.id}
                name="sa-bills"
                open={idx === 0}
                className="rv-accordion group"
              >
                <summary className="p-4 flex items-center justify-between gap-3 select-none">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm text-[var(--rv-ink)] truncate">
                        {bill.title}
                      </span>
                      {bill.autoPost && (
                        <span className="px-2 py-0.5 rounded-full bg-[#1F513F]/12 text-[#1F513F] dark:text-[#6EE7B7] text-[10px] font-display font-extrabold shrink-0">
                          Auto-Post
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                      {bill.provider} · Day {bill.dueDay} ·{' '}
                      <span
                        className={
                          bill.paidForCurrentMonth
                            ? 'text-[#1F513F] dark:text-[#6EE7B7] font-semibold'
                            : 'font-semibold'
                        }
                      >
                        {bill.paidForCurrentMonth ? 'Posted this month' : bill.frequency}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono-num text-sm font-bold ${
                        bill.type === 'income'
                          ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                          : 'text-[var(--rv-ink)]'
                      }`}
                    >
                      {bill.type === 'income' ? '+' : ''}
                      {formatZAR(bill.amount)}
                    </span>
                    <ChevronDown
                      className="w-4 h-4 text-[var(--rv-ink-muted)] transition-transform duration-300 group-open:rotate-180"
                      strokeWidth={2.25}
                    />
                  </div>
                </summary>

                <div className="px-4 pb-4 pt-2 border-t border-[var(--rv-hairline)] space-y-3 bg-[var(--rv-surface)]/60">
                  <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                    {bill.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
                    <div className="flex items-center gap-2">
                      {onToggleBillAutoPost && (
                        <button
                          type="button"
                          onClick={() => onToggleBillAutoPost(bill)}
                          className={`px-3 py-1 rounded-full border font-display font-bold text-[11px] cursor-pointer ${
                            bill.autoPost
                              ? 'bg-[#1F513F]/12 border-[#1F513F]/30 text-[#1F513F] dark:text-[#6EE7B7]'
                              : 'bg-[var(--rv-surface-elevated)] border-[var(--rv-border)] text-[var(--rv-ink-muted)]'
                          }`}
                        >
                          {bill.autoPost ? '✓ Auto-Post ON' : 'Auto-Post OFF'}
                        </button>
                      )}
                      {onDeleteBill && (
                        <button
                          type="button"
                          aria-label={`Remove recurring ${bill.title}`}
                          onClick={() => onDeleteBill(bill)}
                          className="p-1.5 rounded-lg border border-[var(--rv-hairline)] text-[var(--rv-ink-muted)] hover:text-[#C94A4A] hover:border-[#C94A4A] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {bill.paidForCurrentMonth ? (
                      <span className="inline-flex items-center gap-1.5 text-[#1F513F] dark:text-[#6EE7B7] font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        {tx('Recorded')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMarkBillPaid(bill)}
                        className="px-4 py-1.5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-bold text-xs hover:bg-[#184132] cursor-pointer"
                      >
                        {bill.type === 'income' ? tx('Post Income Now') : tx('Mark as Paid')}
                      </button>
                    )}
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
