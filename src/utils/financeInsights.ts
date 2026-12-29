import type {
  ExpenseCategory,
  TransactionRecord,
} from '../types/finance';
import type { CategorySpendItem, PortfolioSummary, TfsaProgress } from './finance';
import { formatMonthDisplay, parseMonthKey, shiftMonthKey } from './charts';

export interface TopCategoryInsight {
  category: ExpenseCategory;
  spent: number;
  sharePercent: number;
  txCount: number;
}

export interface TopMerchantInsight {
  merchant: string;
  spent: number;
  txCount: number;
  category: ExpenseCategory;
}

export interface FinanceInsightsReport {
  monthKey: string;
  monthLabel: string;
  prevMonthKey: string;
  prevMonthLabel: string;
  hasMonthTransactions: boolean;
  monthTxCount: number;
  activeDaysCount: number;
  daysInMonth: number;
  isPartialCurrentMonth: boolean;
  dailyAverageSpend: number;
  prevMonthExpenses: number;
  prevMonthIncome: number;
  expenseDelta: number | null;
  expenseDeltaPercent: number | null;
  topCategory: TopCategoryInsight | null;
  topMerchant: TopMerchantInsight | null;
  netBankFees: number;
  bankFeeCount: number;
  subscriptionsSpent: number;
  subscriptionsCount: number;
  trailingAvgMonthlyExpenses: number;
  trailingMonthsUsed: number;
  cashBufferMonths: number | null;
  cashBufferDays: number | null;
  feesAndSubsSharePercent: number;
  overBudgetCategories: CategorySpendItem[];
  warningBudgetCategories: CategorySpendItem[];
  tfsaPenaltyWarning: number;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function getDaysInMonth(monthKey: string): number {
  const { year, monthIndex } = parseMonthKey(monthKey);
  // Day 0 of next month in UTC gives exact calendar days (handles 28/29/30/31)
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Computes deterministic, 100% auditable financial insights strictly from the user's
 * recorded accounts, transactions, budgets, and SARS TFSA limits.
 * Transfers (type === 'transfer') are never counted as income, expenses, or bank fees.
 */
export function computeFinanceInsights(input: {
  transactions: TransactionRecord[];
  summary: PortfolioSummary;
  tfsa: TfsaProgress;
  selectedMonthKey: string;
  currentMonthKey: string;
  todayIso?: string;
  dateWindowOverride?: { startIso: string; endIso: string; label?: string };
}): FinanceInsightsReport {
  const {
    transactions,
    summary,
    tfsa,
    selectedMonthKey,
    currentMonthKey,
    todayIso = new Date().toISOString().slice(0, 10),
    dateWindowOverride,
  } = input;

  const daysInMonth = getDaysInMonth(selectedMonthKey);
  const isPartialCurrentMonth =
    selectedMonthKey === currentMonthKey && todayIso.startsWith(currentMonthKey);
  const parsedTodayDay = isPartialCurrentMonth ? Number(todayIso.slice(8, 10)) : NaN;
  const activeDaysCount =
    isPartialCurrentMonth && Number.isInteger(parsedTodayDay) && parsedTodayDay >= 1
      ? Math.min(daysInMonth, parsedTodayDay)
      : daysInMonth;

  const prevMonthKey = shiftMonthKey(selectedMonthKey, -1);

  let monthTxCount = 0;
  let prevMonthExpenses = 0;
  let prevMonthIncome = 0;
  let grossBankFees = 0;
  let feeRefunds = 0;
  let bankFeeCount = 0;
  let subscriptionsSpent = 0;
  let subscriptionsCount = 0;

  const categoryTotals = new Map<ExpenseCategory, { spent: number; count: number }>();
  const merchantTotals = new Map<
    string,
    { display: string; spent: number; count: number; category: ExpenseCategory }
  >();
  const expensesByMonth = new Map<string, number>();

  for (const tx of transactions) {
    if (!tx.date || tx.date.length < 7) continue;
    const mk = tx.date.slice(0, 7);

    if (tx.type === 'expense') {
      expensesByMonth.set(mk, (expensesByMonth.get(mk) ?? 0) + tx.amount);
    }

    if (mk === prevMonthKey) {
      if (tx.type === 'expense') prevMonthExpenses += tx.amount;
      else if (tx.type === 'income') prevMonthIncome += tx.amount;
    }

    const inSelectedWindow = dateWindowOverride
      ? tx.date >= dateWindowOverride.startIso && tx.date <= dateWindowOverride.endIso
      : mk === selectedMonthKey;
    if (!inSelectedWindow) continue;
    if (tx.type === 'expense' || tx.type === 'income') {
      monthTxCount += 1;
    }

    if (tx.category === 'Bank Fees & Transfers') {
      if (tx.type === 'expense') {
        grossBankFees += tx.amount;
        bankFeeCount += 1;
      } else if (tx.type === 'income') {
        feeRefunds += tx.amount;
      }
    }

    if (tx.type !== 'expense') continue;

    if (tx.category === 'Subscriptions & Entertainment') {
      subscriptionsSpent += tx.amount;
      subscriptionsCount += 1;
    }

    const catCur = categoryTotals.get(tx.category) ?? { spent: 0, count: 0 };
    catCur.spent += tx.amount;
    catCur.count += 1;
    categoryTotals.set(tx.category, catCur);

    const trimmedMerchant = tx.merchant.trim() || 'Recorded Expense';
    const mKey = trimmedMerchant.toLowerCase();
    const mCur = merchantTotals.get(mKey);
    if (mCur) {
      mCur.spent += tx.amount;
      mCur.count += 1;
    } else {
      merchantTotals.set(mKey, {
        display: trimmedMerchant,
        spent: tx.amount,
        count: 1,
        category: tx.category,
      });
    }
  }

  prevMonthExpenses = round2(prevMonthExpenses);
  prevMonthIncome = round2(prevMonthIncome);
  const netBankFees = Math.max(0, round2(grossBankFees - feeRefunds));
  subscriptionsSpent = round2(subscriptionsSpent);

  const dailyAverageSpend =
    activeDaysCount > 0 ? round2(summary.monthlyExpenses / activeDaysCount) : 0;

  const expenseDelta =
    prevMonthExpenses > 0 ? round2(summary.monthlyExpenses - prevMonthExpenses) : null;
  const expenseDeltaPercent =
    prevMonthExpenses > 0
      ? Math.round(((summary.monthlyExpenses - prevMonthExpenses) / prevMonthExpenses) * 1000) / 10
      : null;

  let topCategory: TopCategoryInsight | null = null;
  for (const [category, info] of categoryTotals.entries()) {
    const spent = round2(info.spent);
    if (spent <= 0) continue;
    if (!topCategory || spent > topCategory.spent) {
      const sharePercent =
        summary.monthlyExpenses > 0
          ? Math.min(100, Math.round((spent / summary.monthlyExpenses) * 1000) / 10)
          : 0;
      topCategory = {
        category,
        spent,
        sharePercent,
        txCount: info.count,
      };
    }
  }

  let topMerchant: TopMerchantInsight | null = null;
  for (const info of merchantTotals.values()) {
    const spent = round2(info.spent);
    if (spent <= 0) continue;
    if (!topMerchant || spent > topMerchant.spent) {
      topMerchant = {
        merchant: info.display,
        spent,
        txCount: info.count,
        category: info.category,
      };
    }
  }

  // Trailing average monthly expenses across up to 3 most recent active months <= selectedMonthKey
  const activeRecentMonths = Array.from(expensesByMonth.entries())
    .filter(([mk, total]) => mk <= selectedMonthKey && total > 0)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 3);

  const trailingMonthsUsed = activeRecentMonths.length;
  const trailingAvgMonthlyExpenses =
    trailingMonthsUsed > 0
      ? round2(
          activeRecentMonths.reduce((sum, [, total]) => sum + total, 0) / trailingMonthsUsed
        )
      : 0;

  const cashBufferMonths =
    trailingAvgMonthlyExpenses > 0
      ? summary.totalAssets > 0
        ? Math.round((summary.totalAssets / trailingAvgMonthlyExpenses) * 10) / 10
        : 0
      : null;

  const cashBufferDays =
    trailingAvgMonthlyExpenses > 0
      ? summary.totalAssets > 0
        ? Math.max(1, Math.round((summary.totalAssets / trailingAvgMonthlyExpenses) * 30.4375))
        : 0
      : null;

  const feesAndSubsTotal = round2(netBankFees + subscriptionsSpent);
  const feesAndSubsSharePercent =
    summary.monthlyExpenses > 0 && feesAndSubsTotal > 0
      ? Math.min(100, Math.round((feesAndSubsTotal / summary.monthlyExpenses) * 1000) / 10)
      : 0;

  const overBudgetCategories = summary.categoryBreakdown
    .filter((b) => b.limit > 0 && b.spent > b.limit)
    .sort((a, b) => b.spent - b.limit - (a.spent - a.limit));

  const warningBudgetCategories = summary.categoryBreakdown
    .filter((b) => b.limit > 0 && b.spent <= b.limit && b.spent / b.limit >= 0.8)
    .sort((a, b) => b.utilizationPercent - a.utilizationPercent);

  return {
    monthKey: selectedMonthKey,
    monthLabel: dateWindowOverride?.label ?? formatMonthDisplay(selectedMonthKey),
    prevMonthKey,
    prevMonthLabel: formatMonthDisplay(prevMonthKey),
    hasMonthTransactions: monthTxCount > 0,
    monthTxCount,
    activeDaysCount,
    daysInMonth,
    isPartialCurrentMonth,
    dailyAverageSpend,
    prevMonthExpenses,
    prevMonthIncome,
    expenseDelta,
    expenseDeltaPercent,
    topCategory,
    topMerchant,
    netBankFees,
    bankFeeCount,
    subscriptionsSpent,
    subscriptionsCount,
    trailingAvgMonthlyExpenses,
    trailingMonthsUsed,
    cashBufferMonths,
    cashBufferDays,
    feesAndSubsSharePercent,
    overBudgetCategories,
    warningBudgetCategories,
    tfsaPenaltyWarning: tfsa.potentialSarsPenalty,
  };
}
