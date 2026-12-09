import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTransactionToBalance,
  calculateTfsaProgress,
  computePortfolioSummary,
  filterTransactions,
  formatZAR,
  getSarsTaxYear,
  validateTransactionInput,
} from './finance';
import { SEED_ACCOUNTS, SEED_BUDGETS, SEED_TRANSACTIONS } from '../data/saSeedData';

test('formatZAR renders South African Rand with positive, negative, signed, and compact formats', () => {
  assert.equal(formatZAR(12450.5), 'R 12,450.50');
  assert.equal(formatZAR(-4890.5), '-R 4,890.50');
  assert.equal(formatZAR(3000, { signed: true }), '+R 3,000.00');
  assert.equal(formatZAR(1_250_000, { compact: true }), 'R 1.25M');
});

test('getSarsTaxYear follows South Africa 1 March – 28/29 February tax year', () => {
  assert.equal(getSarsTaxYear('2026-12-08').label, 'FY 2026/27');
  assert.equal(getSarsTaxYear('2027-02-15').label, 'FY 2026/27');
  assert.equal(getSarsTaxYear('2027-03-01').label, 'FY 2027/28');
  assert.equal(getSarsTaxYear('2027-03-01').endIso, '2028-02-29'); // leap year
});

test('calculateTfsaProgress tracks R36,000 annual limit and 40% SARS over-contribution penalty', () => {
  const normal = calculateTfsaProgress(30_000, 164_200);
  assert.equal(normal.annualRemaining, 6_000);
  assert.equal(normal.overAnnualLimit, 0);
  assert.equal(normal.potentialSarsPenalty, 0);

  const over = calculateTfsaProgress(40_000, 200_000);
  assert.equal(over.overAnnualLimit, 4_000);
  assert.equal(over.potentialSarsPenalty, 1_600);
});

test('computePortfolioSummary aggregates assets, credit liabilities, net worth, and monthly cashflow', () => {
  const summary = computePortfolioSummary(SEED_ACCOUNTS, SEED_TRANSACTIONS, SEED_BUDGETS, '2026-12');
  assert.ok(summary.totalAssets > 250_000);
  assert.equal(summary.totalLiabilities, 4890.5);
  assert.equal(summary.netWorth, Math.round((summary.totalAssets - summary.totalLiabilities) * 100) / 100);
  assert.equal(summary.monthlyIncome, 54800);
  assert.ok(summary.monthlyExpenses > 20_000);
  assert.equal(
    summary.monthlyCashflow,
    Math.round((summary.monthlyIncome - summary.monthlyExpenses) * 100) / 100
  );
});

test('filterTransactions filters by type, bank account, multi-category, and search query', () => {
  const onlyGroceries = filterTransactions(SEED_TRANSACTIONS, {
    type: 'expense',
    accountIds: [],
    categories: ['Groceries'],
    search: '',
    sortBy: 'date-desc',
    period: 'all',
  });
  assert.equal(onlyGroceries.length, 2);
  assert.ok(onlyGroceries.every((tx) => tx.category === 'Groceries'));

  const searchEskom = filterTransactions(SEED_TRANSACTIONS, {
    type: 'all',
    accountIds: ['acc_fnb_cheque'],
    categories: [],
    search: 'prepaid',
    sortBy: 'date-desc',
    period: 'month',
  });
  assert.equal(searchEskom.length, 1);
  assert.equal(searchEskom[0].id, 'tx_eskom_prepaid');
});

test('validateTransactionInput rejects invalid inputs and accepts valid South African entries', () => {
  const bad = validateTransactionInput({
    merchant: '   ',
    amount: '-50',
    type: 'expense',
    category: 'Groceries',
    accountId: '',
    date: 'not-a-date',
    note: '',
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.merchant);
  assert.ok(bad.errors.amount);
  assert.ok(bad.errors.accountId);
  assert.ok(bad.errors.date);

  const good = validateTransactionInput({
    merchant: 'Checkers Sixty60',
    amount: '845.50',
    type: 'expense',
    category: 'Groceries',
    accountId: 'acc_fnb_cheque',
    date: '2026-12-08',
    note: 'Weekly delivery',
  });
  assert.equal(good.ok, true);
  assert.equal(good.value?.amount, 845.5);
});

test('applyTransactionToBalance updates target bank balance cleanly on add and revert', () => {
  const afterExpense = applyTransactionToBalance(
    SEED_ACCOUNTS,
    { accountId: 'acc_fnb_cheque', type: 'expense', amount: 1000 },
    1
  );
  const fnbAfter = afterExpense.find((a) => a.id === 'acc_fnb_cheque')!;
  assert.equal(fnbAfter.balance, 47650.4);

  const reverted = applyTransactionToBalance(
    afterExpense,
    { accountId: 'acc_fnb_cheque', type: 'expense', amount: 1000 },
    -1
  );
  assert.equal(reverted.find((a) => a.id === 'acc_fnb_cheque')!.balance, 48650.4);
});
