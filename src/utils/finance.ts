import type {
  BankAccount,
  BudgetEnvelope,
  ExpenseCategory,
  LedgerFilterState,
  TransactionRecord,
  TransactionType,
} from '../types/finance';
import { DEFAULT_SA_TAX_RULES, type SaTaxRulesConfig } from '../config/saTaxRules';
import {
  convertCurrency,
  getActiveCurrencySymbol,
  getCurrencyOption,
  type CurrencyCode,
} from '../config/countryThemes';

export const SARS_TFSA_ANNUAL_LIMIT = DEFAULT_SA_TAX_RULES.tfsaAnnualLimit;
export const SARS_TFSA_LIFETIME_LIMIT = DEFAULT_SA_TAX_RULES.tfsaLifetimeLimit;

export const ALL_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Groceries',
  'Utilities & Eskom',
  'Fuel & Transport',
  'Housing & Levies',
  'Connectivity',
  'Medical Aid',
  'Stokvel & Savings',
  'Dining & Braai',
  'Shopping & Retail',
  'Subscriptions & Entertainment',
  'Bank Fees & Transfers',
  'Income & Salary',
  'SARS & Insurance',
  'Education',
  'Loans & Debt',
  'Other Expenses',
];

export const BANK_LABELS: Record<BankAccount['bank'], string> = {
  fnb: 'FNB',
  capitec: 'Capitec',
  standard: 'Standard Bank',
  absa: 'Absa',
  nedbank: 'Nedbank',
  discovery: 'Discovery Bank',
  tymebank: 'TymeBank',
  easyequities: 'EasyEquities',
};

export function formatZAR(
  amount: number,
  options: { signed?: boolean; compact?: boolean; currencySymbol?: string } = {}
): string {
  const { signed = false, compact = false, currencySymbol } = options;
  const sym = currencySymbol ?? getActiveCurrencySymbol();
  const isNegative = amount < 0;
  const abs = Math.abs(amount);

  let formatted: string;
  if (compact && abs >= 1_000_000) {
    formatted = `${(abs / 1_000_000).toFixed(2)}M`;
  } else if (compact && abs >= 10_000) {
    formatted = `${(abs / 1_000).toFixed(1)}k`;
  } else {
    formatted = abs.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  const gap = sym === 'R' || sym.length > 1 ? ' ' : '';
  if (isNegative) {
    return `-${sym}${gap}${formatted}`;
  }
  if (signed && amount > 0) {
    return `+${sym}${gap}${formatted}`;
  }
  return `${sym}${gap}${formatted}`;
}

export function getSarsTaxYear(dateIso: string): {
  label: string;
  startIso: string;
  endIso: string;
} {
  const parsed = new Date(`${dateIso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      label: 'FY 2026/27',
      startIso: '2026-03-01',
      endIso: '2027-02-28',
    };
  }
  const year = parsed.getUTCFullYear();
  const month = parsed.getUTCMonth() + 1; // 1..12
  // SA tax year starts 1 March and ends last day of February
  const startYear = month >= 3 ? year : year - 1;
  const endYear = startYear + 1;
  const isLeap = (endYear % 4 === 0 && endYear % 100 !== 0) || endYear % 400 === 0;
  return {
    label: `FY ${startYear}/${String(endYear).slice(-2)}`,
    startIso: `${startYear}-03-01`,
    endIso: `${endYear}-02-${isLeap ? '29' : '28'}`,
  };
}

export interface TfsaProgress {
  annualContributed: number;
  annualLimit: number;
  annualRemaining: number;
  annualPercent: number;
  overAnnualLimit: number;
  overLifetimeLimit: number;
  lifetimeContributed: number;
  lifetimeLimit: number;
  lifetimePercent: number;
  potentialSarsPenalty: number;
}

export function calculateTfsaProgress(
  annualContributed: number,
  lifetimeContributed: number,
  rules: Pick<
    SaTaxRulesConfig,
    'tfsaAnnualLimit' | 'tfsaLifetimeLimit' | 'tfsaPenaltyRate'
  > = DEFAULT_SA_TAX_RULES
): TfsaProgress {
  const annualLimit = rules.tfsaAnnualLimit;
  const lifetimeLimit = rules.tfsaLifetimeLimit;
  const penaltyRate = rules.tfsaPenaltyRate;

  const safeAnnual = Math.max(0, Math.round(annualContributed * 100) / 100);
  const safeLifetime = Math.max(safeAnnual, Math.max(0, Math.round(lifetimeContributed * 100) / 100));
  const overAnnualLimit = Math.max(0, Math.round((safeAnnual - annualLimit) * 100) / 100);
  const overLifetimeLimit = Math.max(
    0,
    Math.round((safeLifetime - lifetimeLimit) * 100) / 100
  );
  const lifetimeRemaining = Math.max(0, Math.round((lifetimeLimit - safeLifetime) * 100) / 100);
  const annualRemaining = Math.min(
    Math.max(0, Math.round((annualLimit - safeAnnual) * 100) / 100),
    lifetimeRemaining
  );
  const annualPercent =
    annualLimit > 0 ? Math.min(100, Math.round((safeAnnual / annualLimit) * 100)) : 0;
  const lifetimePercent =
    lifetimeLimit > 0 ? Math.min(100, Math.round((safeLifetime / lifetimeLimit) * 100)) : 0;
  // SARS imposes a penalty (currently 40%) on TFSA contributions exceeding annual or lifetime cap
  const taxableExcess = Math.max(overAnnualLimit, overLifetimeLimit);
  const potentialSarsPenalty = Math.round(taxableExcess * penaltyRate * 100) / 100;

  return {
    annualContributed: safeAnnual,
    annualLimit,
    annualRemaining,
    annualPercent,
    overAnnualLimit,
    overLifetimeLimit,
    lifetimeContributed: safeLifetime,
    lifetimeLimit,
    lifetimePercent,
    potentialSarsPenalty,
  };
}

export interface CategorySpendItem {
  category: ExpenseCategory;
  spent: number;
  limit: number;
  utilizationPercent: number;
  status: 'healthy' | 'warning' | 'over';
  accent: 'green' | 'gold' | 'blue' | 'red';
  description: string;
}

export interface PortfolioSummary {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyCashflow: number;
  savingsRatePercent: number;
  totalMonthlyBudget: number;
  budgetUtilizationPercent: number;
  categoryBreakdown: CategorySpendItem[];
}

export function computePortfolioSummary(
  accounts: BankAccount[],
  transactions: TransactionRecord[],
  budgets: BudgetEnvelope[],
  referenceMonthPrefix: string, // e.g. '2026-12'
  homeCurrencyOverride?: CurrencyCode,
  dateWindowOverride?: { startIso: string; endIso: string }
): PortfolioSummary {
  let totalAssets = 0;
  let totalLiabilities = 0;
  const homeCurrency: CurrencyCode = homeCurrencyOverride ?? getCurrencyOption().code;

  for (const acc of accounts) {
    const accCurrency: CurrencyCode = acc.currency ?? homeCurrency;
    const normalizedBalance =
      accCurrency === homeCurrency
        ? acc.balance
        : convertCurrency(acc.balance, accCurrency, homeCurrency);
    if (normalizedBalance >= 0) {
      totalAssets += normalizedBalance;
    } else {
      totalLiabilities += Math.abs(normalizedBalance);
    }
  }

  const netWorth = Math.round((totalAssets - totalLiabilities) * 100) / 100;

  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  const spendByCategory = new Map<ExpenseCategory, number>();

  for (const tx of transactions) {
    const inWindow = dateWindowOverride
      ? tx.date >= dateWindowOverride.startIso && tx.date <= dateWindowOverride.endIso
      : tx.date.startsWith(referenceMonthPrefix);
    if (!inWindow) continue;
    if (tx.type === 'income') {
      monthlyIncome += tx.amount;
    } else if (tx.type === 'expense') {
      monthlyExpenses += tx.amount;
      spendByCategory.set(tx.category, (spendByCategory.get(tx.category) ?? 0) + tx.amount);
    }
  }

  monthlyIncome = Math.round(monthlyIncome * 100) / 100;
  monthlyExpenses = Math.round(monthlyExpenses * 100) / 100;
  const monthlyCashflow = Math.round((monthlyIncome - monthlyExpenses) * 100) / 100;
  const savingsRatePercent =
    monthlyIncome > 0
      ? Math.max(-100, Math.min(100, Math.round((monthlyCashflow / monthlyIncome) * 100)))
      : 0;

  const totalMonthlyBudget =
    Math.round(budgets.reduce((sum, b) => sum + b.monthlyLimit, 0) * 100) / 100;
  const budgetUtilizationPercent =
    totalMonthlyBudget > 0 ? Math.round((monthlyExpenses / totalMonthlyBudget) * 100) : 0;

  const budgetedCategories = new Set(budgets.map((b) => b.category));
  const categoryBreakdown: CategorySpendItem[] = budgets.map((b) => {
    const spent = Math.round((spendByCategory.get(b.category) ?? 0) * 100) / 100;
    const utilizationPercent =
      b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;
    const status: CategorySpendItem['status'] =
      b.monthlyLimit > 0 && spent > b.monthlyLimit
        ? 'over'
        : b.monthlyLimit > 0 && spent / b.monthlyLimit >= 0.8
          ? 'warning'
          : 'healthy';

    return {
      category: b.category,
      spent,
      limit: b.monthlyLimit,
      utilizationPercent,
      status,
      accent: b.accent,
      description: b.description,
    };
  });

  for (const [category, rawSpent] of spendByCategory.entries()) {
    if (budgetedCategories.has(category)) continue;
    const spent = Math.round(rawSpent * 100) / 100;
    if (spent <= 0) continue;
    categoryBreakdown.push({
      category,
      spent,
      limit: 0,
      utilizationPercent: 0,
      status: 'healthy',
      accent: 'green',
      description: 'Tracked automatically from your recorded expenses.',
    });
  }

  return {
    totalAssets: Math.round(totalAssets * 100) / 100,
    totalLiabilities: Math.round(totalLiabilities * 100) / 100,
    netWorth,
    monthlyIncome,
    monthlyExpenses,
    monthlyCashflow,
    savingsRatePercent,
    totalMonthlyBudget,
    budgetUtilizationPercent,
    categoryBreakdown,
  };
}

export function filterTransactions(
  transactions: TransactionRecord[],
  filters: LedgerFilterState,
  referenceDateIso = '2026-12-08'
): TransactionRecord[] {
  const queryLower = filters.search.trim().toLowerCase();
  const refPrefix = referenceDateIso.slice(0, 7);
  const refTime = new Date(`${referenceDateIso}T00:00:00Z`).getTime();
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  const filtered = transactions.filter((tx) => {
    if (filters.type !== 'all' && tx.type !== filters.type) {
      return false;
    }
    if (filters.accountIds.length > 0 && !filters.accountIds.includes(tx.accountId)) {
      return false;
    }
    if (filters.categories.length > 0 && !filters.categories.includes(tx.category)) {
      return false;
    }
    if (filters.period === 'month' && !tx.date.startsWith(refPrefix)) {
      return false;
    }
    if (filters.period === 'quarter') {
      const txTime = new Date(`${tx.date}T00:00:00Z`).getTime();
      if (Number.isNaN(txTime) || txTime > refTime || refTime - txTime > ninetyDaysMs) {
        return false;
      }
    }
    if (queryLower) {
      const hay = `${tx.merchant} ${tx.category} ${tx.note} ${tx.referenceCode ?? ''}`.toLowerCase();
      if (!hay.includes(queryLower)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'date-asc':
        return a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
      case 'amount-desc':
        return b.amount - a.amount;
      case 'amount-asc':
        return a.amount - b.amount;
      case 'date-desc':
      default:
        return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
    }
  });
}

export interface TransactionDraftInput {
  merchant: string;
  amount: string;
  type: TransactionType;
  category: ExpenseCategory;
  accountId: string;
  toAccountId?: string;
  date: string;
  note: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  errors: Record<string, string>;
  value?: T;
}

export function validateTransactionInput(
  draft: TransactionDraftInput
): ValidationResult<Omit<TransactionRecord, 'id' | 'cleared'>> {
  const errors: Record<string, string> = {};
  const merchant = draft.merchant.trim();
  if (!merchant) {
    errors.merchant = 'Merchant or payee name is required.';
  } else if (merchant.length > 80) {
    errors.merchant = 'Merchant name must be 80 characters or fewer.';
  }

  const parsedAmount = Number(draft.amount.replace(/[,\s]/g, ''));
  if (!draft.amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    errors.amount = 'Enter a valid ZAR amount greater than R 0.00.';
  } else if (parsedAmount > 50_000_000) {
    errors.amount = 'Amount exceeds single-entry safety ceiling (R 50,000,000).';
  }

  if (!draft.accountId.trim()) {
    errors.accountId = 'Add and select a bank account first.';
  }

  if (
    draft.type === 'transfer' &&
    draft.toAccountId &&
    draft.toAccountId === draft.accountId
  ) {
    errors.toAccountId = 'Choose a different destination account.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
    errors.date = 'Choose a valid transaction date (YYYY-MM-DD).';
  }

  const note = draft.note.trim();
  if (note.length > 240) {
    errors.note = 'Encrypted note must be 240 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    value: {
      merchant,
      amount: Math.round(parsedAmount * 100) / 100,
      type: draft.type,
      category: draft.category,
      accountId: draft.accountId,
      ...(draft.type === 'transfer' && draft.toAccountId
        ? { toAccountId: draft.toAccountId }
        : {}),
      date: draft.date,
      note,
    },
  };
}

export function applyTransactionToBalance(
  accounts: BankAccount[],
  tx: Pick<TransactionRecord, 'accountId' | 'toAccountId' | 'type' | 'amount'>,
  direction: 1 | -1
): BankAccount[] {
  if (tx.type === 'transfer') {
    if (!tx.toAccountId || tx.toAccountId === tx.accountId) {
      return accounts;
    }
    return accounts.map((acc) => {
      if (acc.id === tx.accountId) {
        return {
          ...acc,
          balance: Math.round((acc.balance - tx.amount * direction) * 100) / 100,
        };
      }
      if (acc.id === tx.toAccountId) {
        return {
          ...acc,
          balance: Math.round((acc.balance + tx.amount * direction) * 100) / 100,
        };
      }
      return acc;
    });
  }
  return accounts.map((acc) => {
    if (acc.id !== tx.accountId) return acc;
    const delta = tx.type === 'income' ? tx.amount * direction : -tx.amount * direction;
    return {
      ...acc,
      balance: Math.round((acc.balance + delta) * 100) / 100,
    };
  });
}
