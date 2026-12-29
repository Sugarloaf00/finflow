import type { BankAccount, ExpenseCategory, TransactionRecord } from '../types/finance';
import type { CategorySpendItem } from './finance';

export interface MonthlyCashflowPoint {
  monthKey: string; // YYYY-MM
  label: string;
  income: number;
  expenses: number;
  netCashflow: number;
  savingsRatePercent: number;
  netWorth: number;
}

export interface DonutSegment {
  category: ExpenseCategory;
  spent: number;
  limit: number;
  sharePercent: number;
  color: string;
  halftoneId: string;
  dashLength: number;
  dashOffset: number;
}

export interface BankAllocationSlice {
  kind: 'cheque' | 'savings' | 'tfsa' | 'stokvel';
  label: string;
  amount: number;
  sharePercent: number;
  color: string;
}

export interface CreditUtilizationSummary {
  used: number;
  limit: number;
  utilizationPercent: number;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function getCurrentMonthKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) {
    return { year: 2026, monthIndex: 11 };
  }
  const year = Number(match[1]);
  const month = Math.min(12, Math.max(1, Number(match[2])));
  return { year, monthIndex: month - 1 };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const totalMonths = year * 12 + monthIndex + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonthIndex = ((totalMonths % 12) + 12) % 12;
  return `${String(nextYear).padStart(4, '0')}-${String(nextMonthIndex + 1).padStart(2, '0')}`;
}

export function formatMonthDisplay(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return `${SHORT_MONTHS[monthIndex]} ${year}`;
}

export function formatMonthWindowLabel(points: Array<{ monthKey: string }>): string {
  if (points.length === 0) return '';
  const first = parseMonthKey(points[0].monthKey);
  const last = parseMonthKey(points[points.length - 1].monthKey);
  if (first.year === last.year) {
    return `${SHORT_MONTHS[first.monthIndex]} – ${SHORT_MONTHS[last.monthIndex]} ${last.year}`;
  }
  return `${SHORT_MONTHS[first.monthIndex]} ${first.year} – ${SHORT_MONTHS[last.monthIndex]} ${last.year}`;
}

export function buildSixMonthSlots(endMonthKey: string): Array<{
  monthKey: string;
  label: string;
  year: number;
}> {
  const slots: Array<{ monthKey: string; label: string; year: number }> = [];
  for (let offset = -5; offset <= 0; offset++) {
    const mk = shiftMonthKey(endMonthKey, offset);
    const { year, monthIndex } = parseMonthKey(mk);
    slots.push({
      monthKey: mk,
      label: SHORT_MONTHS[monthIndex],
      year,
    });
  }
  return slots;
}

export function buildMonthlyCashflowSeries(
  transactions: TransactionRecord[],
  currentNetWorth: number,
  endMonthKey = '2026-12'
): MonthlyCashflowPoint[] {
  const txByMonth = new Map<string, { income: number; expenses: number }>();

  for (const tx of transactions) {
    const key = tx.date.slice(0, 7);
    const current = txByMonth.get(key) ?? { income: 0, expenses: 0 };
    if (tx.type === 'income') current.income += tx.amount;
    if (tx.type === 'expense') current.expenses += tx.amount;
    txByMonth.set(key, current);
  }

  const slots = buildSixMonthSlots(endMonthKey);
  const spansMultipleYears = slots[0].year !== slots[slots.length - 1].year;

  const rawPoints = slots.map((slot, index) => {
    const live = txByMonth.get(slot.monthKey);
    const income = Math.round((live?.income ?? 0) * 100) / 100;
    const expenses = Math.round((live?.expenses ?? 0) * 100) / 100;
    const netCashflow = Math.round((income - expenses) * 100) / 100;
    const savingsRatePercent =
      income > 0 ? Math.max(-100, Math.min(100, Math.round((netCashflow / income) * 100))) : 0;

    const showShortYear =
      spansMultipleYears && (index === 0 || slot.label === 'Jan');

    return {
      monthKey: slot.monthKey,
      label: showShortYear ? `${slot.label} '${String(slot.year).slice(-2)}` : slot.label,
      income,
      expenses,
      netCashflow,
      savingsRatePercent,
      netWorth: 0,
    };
  });

  // Account for any net cashflow occurring strictly after endMonthKey so historical/future windows track accurately
  let cashflowAfterWindow = 0;
  for (const [mk, totals] of txByMonth.entries()) {
    if (mk > endMonthKey) {
      cashflowAfterWindow += totals.income - totals.expenses;
    }
  }

  // Back-calculate cumulative net worth trajectory ending cleanly at endMonthKey
  let runningNetWorth = Math.round((currentNetWorth - cashflowAfterWindow) * 100) / 100;
  for (let i = rawPoints.length - 1; i >= 0; i--) {
    rawPoints[i].netWorth = Math.round(runningNetWorth * 100) / 100;
    runningNetWorth -= rawPoints[i].netCashflow;
  }

  return rawPoints;
}

// South African flag-inspired editorial palette for chart categories
const CATEGORY_COLORS: Record<ExpenseCategory, { color: string; halftoneId: string }> = {
  'Housing & Levies': { color: '#1A73E8', halftoneId: 'chartDotBlue' },
  Groceries: { color: '#007749', halftoneId: 'chartDotGreen' },
  'Medical Aid': { color: '#DE3831', halftoneId: 'chartDotRed' },
  'Stokvel & Savings': { color: '#2EA859', halftoneId: 'chartDotGreen' },
  'Utilities & Eskom': { color: '#FFB81C', halftoneId: 'chartDotGold' },
  'Fuel & Transport': { color: '#F59E0B', halftoneId: 'chartDotGold' },
  Connectivity: { color: '#002395', halftoneId: 'chartDotBlue' },
  'Dining & Braai': { color: '#EA580C', halftoneId: 'chartDotRed' },
  'Shopping & Retail': { color: '#D65572', halftoneId: 'chartDotRed' },
  'Subscriptions & Entertainment': { color: '#7C3AED', halftoneId: 'chartDotBlue' },
  'Bank Fees & Transfers': { color: '#64748B', halftoneId: 'chartDotGold' },
  'SARS & Insurance': { color: '#6366F1', halftoneId: 'chartDotBlue' },
  'Income & Salary': { color: '#16A34A', halftoneId: 'chartDotGreen' },
  Education: { color: '#0EA5E9', halftoneId: 'chartDotBlue' },
  'Loans & Debt': { color: '#B45309', halftoneId: 'chartDotRed' },
  'Other Expenses': { color: '#8C7A5B', halftoneId: 'chartDotGold' },
};

export function buildCategoryDonutSegments(
  categoryBreakdown: CategorySpendItem[],
  circumference = 2 * Math.PI * 76
): { totalSpent: number; segments: DonutSegment[] } {
  const active = categoryBreakdown
    .filter((item) => item.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  const totalSpent = Math.round(active.reduce((sum, item) => sum + item.spent, 0) * 100) / 100;
  if (totalSpent <= 0) {
    return { totalSpent: 0, segments: [] };
  }

  let consumedLength = 0;
  const segments: DonutSegment[] = active.map((item) => {
    const exactFraction = item.spent / totalSpent;
    const sharePercent = Math.round(exactFraction * 1000) / 10;
    const dashLength = exactFraction * circumference;
    const dashOffset = -consumedLength;
    consumedLength += dashLength;

    const palette = CATEGORY_COLORS[item.category] ?? {
      color: '#007749',
      halftoneId: 'chartDotGreen',
    };

    return {
      category: item.category,
      spent: item.spent,
      limit: item.limit,
      sharePercent,
      color: palette.color,
      halftoneId: palette.halftoneId,
      dashLength,
      dashOffset,
    };
  });

  return { totalSpent, segments };
}

export function buildBankAllocationBreakdown(accounts: BankAccount[]): {
  totalPositiveAssets: number;
  slices: BankAllocationSlice[];
  credit: CreditUtilizationSummary;
} {
  const buckets: Record<BankAllocationSlice['kind'], number> = {
    cheque: 0,
    savings: 0,
    tfsa: 0,
    stokvel: 0,
  };

  let creditUsed = 0;
  let creditLimit = 0;

  for (const acc of accounts) {
    if (acc.kind === 'credit') {
      creditUsed += acc.balance < 0 ? Math.abs(acc.balance) : 0;
      creditLimit += acc.creditLimit ?? 0;
    } else if (acc.balance > 0) {
      buckets[acc.kind] += acc.balance;
    }
  }

  const totalPositiveAssets =
    Math.round(
      (buckets.cheque + buckets.savings + buckets.tfsa + buckets.stokvel) * 100
    ) / 100;

  const meta: Array<{
    kind: BankAllocationSlice['kind'];
    label: string;
    color: string;
  }> = [
    { kind: 'tfsa', label: 'Tax-Free Savings', color: '#FFB81C' },
    { kind: 'cheque', label: 'Everyday Bank', color: '#007749' },
    { kind: 'stokvel', label: 'Stokvel & Goals', color: '#2EA859' },
    { kind: 'savings', label: 'Savings Account', color: '#1A73E8' },
  ];

  const slices: BankAllocationSlice[] = meta
    .map((m) => {
      const amount = Math.round(buckets[m.kind] * 100) / 100;
      const sharePercent =
        totalPositiveAssets > 0 ? Math.round((amount / totalPositiveAssets) * 1000) / 10 : 0;
      return {
        kind: m.kind,
        label: m.label,
        amount,
        sharePercent,
        color: m.color,
      };
    })
    .filter((s) => s.amount > 0);

  const utilizationPercent =
    creditLimit > 0 ? Math.min(100, Math.round((creditUsed / creditLimit) * 100)) : 0;

  return {
    totalPositiveAssets,
    slices,
    credit: {
      used: Math.round(creditUsed * 100) / 100,
      limit: Math.round(creditLimit * 100) / 100,
      utilizationPercent,
    },
  };
}

/**
 * Computes a clean, human-friendly upper Y-axis ceiling that adapts proportionally
 * from small amounts (e.g. R 50 -> R 60, R 250 -> R 300) up to large balances
 * (e.g. R 54,800 -> R 60,000, R 420,000 -> R 500,000).
 */
export function computeNiceAxisMax(rawMax: number): number {
  if (!Number.isFinite(rawMax) || rawMax <= 0) {
    return 1_000;
  }
  const padded = rawMax * 1.12;
  const magnitude = Math.pow(10, Math.floor(Math.log10(padded)));
  const normalized = padded / magnitude;
  const niceSteps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const step = niceSteps.find((s) => normalized <= s) ?? 10;
  return Math.round(step * magnitude * 100) / 100;
}

/**
 * Computes a clean, proportional [min, max] Y-axis range for balance/net-worth lines,
 * working smoothly for small balances (R 100), negative debt, and large portfolios.
 */
export function computeNiceBalanceRange(
  minVal: number,
  maxVal: number
): { min: number; max: number } {
  const safeMin = Number.isFinite(minVal) ? minVal : 0;
  const safeMax = Number.isFinite(maxVal) ? maxVal : 0;

  if (safeMin === 0 && safeMax === 0) {
    return { min: 0, max: 1_000 };
  }

  const span = Math.abs(safeMax - safeMin);
  const scaleRef = span > 0 ? span : Math.max(Math.abs(safeMax), Math.abs(safeMin), 100);
  const magnitude = Math.pow(10, Math.floor(Math.log10(scaleRef)));
  const rawStep = scaleRef / 4;
  const stepNorm = rawStep / magnitude;
  const stepBase =
    stepNorm <= 0.25 ? 0.25 : stepNorm <= 0.5 ? 0.5 : stepNorm <= 1 ? 1 : stepNorm <= 2 ? 2 : 5;
  const niceStep = Math.max(10, stepBase * magnitude);

  let min = Math.floor((safeMin - niceStep * 0.5) / niceStep) * niceStep;
  if (safeMin >= 0 && min < 0) {
    min = 0;
  }
  let max = Math.ceil((safeMax + niceStep * 0.5) / niceStep) * niceStep;
  if (max <= min) {
    max = min + niceStep * 4;
  }
  return {
    min: Math.round(min * 100) / 100,
    max: Math.round(max * 100) / 100,
  };
}
