import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFinanceInsights, getDaysInMonth } from './financeInsights';
import { calculateTfsaProgress, computePortfolioSummary } from './finance';
import type { BankAccount, BudgetEnvelope, TransactionRecord } from '../types/finance';

test('getDaysInMonth handles standard months and leap-year February accurately', () => {
  assert.equal(getDaysInMonth('2026-02'), 28);
  assert.equal(getDaysInMonth('2028-02'), 29);
  assert.equal(getDaysInMonth('2026-11'), 30);
  assert.equal(getDaysInMonth('2026-12'), 31);
});

test('computeFinanceInsights calculates exact month-over-month deltas, fees, transfers exclusion, and buffer', () => {
  const accounts: BankAccount[] = [
    {
      id: 'acc_1',
      name: 'Capitec Global One',
      bank: 'capitec',
      kind: 'cheque',
      last4: '1230',
      balance: 30_000,
      accentColor: 'blue',
      updatedAtIso: '2026-12-29T10:00:00Z',
    },
  ];

  const budgets: BudgetEnvelope[] = [
    {
      id: 'b_groc',
      category: 'Groceries',
      monthlyLimit: 4_000,
      accent: 'green',
      description: 'Groceries limit',
    },
  ];

  const transactions: TransactionRecord[] = [
    // November expenses: 10,000
    {
      id: 'tx_nov_1',
      accountId: 'acc_1',
      merchant: 'Checkers Sixty60',
      category: 'Groceries',
      type: 'expense',
      amount: 10_000,
      date: '2026-11-15',
      note: '',
      cleared: true,
    },
    // December income: 25,000
    {
      id: 'tx_dec_sal',
      accountId: 'acc_1',
      merchant: 'Salary',
      category: 'Income & Salary',
      type: 'income',
      amount: 25_000,
      date: '2026-12-25',
      note: '',
      cleared: true,
    },
    // December groceries: 5,000 across 2 visits (over 4,000 budget by 1,000)
    {
      id: 'tx_dec_g1',
      accountId: 'acc_1',
      merchant: 'Checkers Sixty60',
      category: 'Groceries',
      type: 'expense',
      amount: 3_000,
      date: '2026-12-05',
      note: '',
      cleared: true,
    },
    {
      id: 'tx_dec_g2',
      accountId: 'acc_1',
      merchant: 'Checkers Sixty60',
      category: 'Groceries',
      type: 'expense',
      amount: 2_000,
      date: '2026-12-12',
      note: '',
      cleared: true,
    },
    // December subscriptions: 429.99
    {
      id: 'tx_dec_sub',
      accountId: 'acc_1',
      merchant: 'Google One',
      category: 'Subscriptions & Entertainment',
      type: 'expense',
      amount: 429.99,
      date: '2026-12-27',
      note: '',
      cleared: true,
    },
    // December bank fee: 50.00 minus 0.50 fee refund = 49.50 net
    {
      id: 'tx_dec_fee',
      accountId: 'acc_1',
      merchant: 'Monthly Account Fee',
      category: 'Bank Fees & Transfers',
      type: 'expense',
      amount: 50,
      date: '2026-12-28',
      note: '',
      cleared: true,
    },
    {
      id: 'tx_dec_fee_refund',
      accountId: 'acc_1',
      merchant: 'Correction: Prepaid Mobile Purchase Fee',
      category: 'Bank Fees & Transfers',
      type: 'income',
      amount: 0.5,
      date: '2026-12-28',
      note: '',
      cleared: true,
    },
    // Internal savings transfer: 4,500 — MUST NOT inflate expenses or bank fees!
    {
      id: 'tx_dec_trf',
      accountId: 'acc_1',
      merchant: 'Transfer to Savings',
      category: 'Bank Fees & Transfers',
      type: 'transfer',
      amount: 4_500,
      date: '2026-12-27',
      note: '',
      cleared: true,
    },
  ];

  // Total Dec expenses = 5000 + 429.99 + 50 = 5479.99
  const summary = computePortfolioSummary(accounts, transactions, budgets, '2026-12', 'ZAR');
  const tfsa = calculateTfsaProgress(30_000, 120_000);

  const report = computeFinanceInsights({
    transactions,
    summary,
    tfsa,
    selectedMonthKey: '2026-12',
    currentMonthKey: '2026-12',
    todayIso: '2026-12-20', // 20 elapsed days in current month
  });

  assert.equal(report.isPartialCurrentMonth, true);
  assert.equal(report.activeDaysCount, 20);
  assert.equal(report.dailyAverageSpend, 274); // 5479.99 / 20 = 273.9995 -> 274.00
  assert.equal(report.prevMonthExpenses, 10_000);
  assert.equal(report.expenseDelta, -4520.01);
  assert.equal(report.expenseDeltaPercent, -45.2);

  assert.ok(report.topCategory);
  assert.equal(report.topCategory.category, 'Groceries');
  assert.equal(report.topCategory.spent, 5_000);
  assert.equal(report.topCategory.sharePercent, 91.2); // 5000 / 5479.99 = 91.24%

  assert.ok(report.topMerchant);
  assert.equal(report.topMerchant.merchant, 'Checkers Sixty60');
  assert.equal(report.topMerchant.spent, 5_000);
  assert.equal(report.topMerchant.txCount, 2);

  // Net bank fees = 50 - 0.50 = 49.50 (4,500 transfer strictly excluded!)
  assert.equal(report.netBankFees, 49.5);
  assert.equal(report.bankFeeCount, 1);
  assert.equal(report.subscriptionsSpent, 429.99);
  assert.equal(report.subscriptionsCount, 1);

  // Trailing average across Nov (10,000) and Dec (5,479.99) = 7,740.00 -> 30,000 / 7,740 = 3.9 months (~118 days)
  assert.equal(report.trailingMonthsUsed, 2);
  assert.equal(report.trailingAvgMonthlyExpenses, 7_740);
  assert.equal(report.cashBufferMonths, 3.9);
  assert.equal(report.cashBufferDays, 118);
  assert.equal(report.feesAndSubsSharePercent, 8.7); // (49.50 + 429.99) / 5479.99 = 8.7498% -> 8.7%

  // Sub-month cash buffer formats cleanly in days (e.g. R 4,207.01 vs R 20,597.39/mo -> 6 days)
  const smallAcc: BankAccount[] = [{ ...accounts[0], balance: 4207.01 }];
  const smallSummary = computePortfolioSummary(smallAcc, transactions, budgets, '2026-12', 'ZAR');
  const smallReport = computeFinanceInsights({
    transactions,
    summary: smallSummary,
    tfsa,
    selectedMonthKey: '2026-12',
    currentMonthKey: '2026-12',
    todayIso: '2026-12-20',
  });
  assert.equal(smallReport.cashBufferMonths, 0.5);
  assert.equal(smallReport.cashBufferDays, 17);

  // Budget overage detected cleanly
  assert.equal(report.overBudgetCategories.length, 1);
  assert.equal(report.overBudgetCategories[0].category, 'Groceries');
});
