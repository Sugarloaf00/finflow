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

test('calculateTfsaProgress tracks FY 2026/27 R46,000 annual limit and 40% SARS over-contribution penalty', () => {
  const normal = calculateTfsaProgress(30_000, 164_200);
  assert.equal(normal.annualLimit, 46_000);
  assert.equal(normal.annualRemaining, 16_000);
  assert.equal(normal.overAnnualLimit, 0);
  assert.equal(normal.potentialSarsPenalty, 0);

  const over = calculateTfsaProgress(50_000, 200_000);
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

  // Regression: filtering by Income & Salary with type: 'all' returns all salary/income entries
  const incomeByCategory = filterTransactions(SEED_TRANSACTIONS, {
    type: 'all',
    accountIds: [],
    categories: ['Income & Salary'],
    search: '',
    sortBy: 'amount-desc',
    period: 'all',
  });
  assert.ok(incomeByCategory.length >= 1);
  assert.ok(incomeByCategory.every((tx) => tx.category === 'Income & Salary' && tx.type === 'income'));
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

  // Transfers must remain net-worth neutral
  const afterTransfer = applyTransactionToBalance(
    SEED_ACCOUNTS,
    { accountId: 'acc_easy_tfsa', type: 'transfer', amount: 3000 },
    1
  );
  assert.equal(afterTransfer.find((a) => a.id === 'acc_easy_tfsa')!.balance, 164200);
});

test('math audit regressions: lifetime TFSA penalty, negative savings rate, and quarter future-date guard', () => {
  // Lifetime TFSA excess > R500,000 triggers 40% penalty even when annual <= R46,000
  const overLifetime = calculateTfsaProgress(20_000, 510_000);
  assert.equal(overLifetime.overAnnualLimit, 0);
  assert.equal(overLifetime.overLifetimeLimit, 10_000);
  assert.equal(overLifetime.potentialSarsPenalty, 4_000);

  // Lifetime contributed never falls below annual contributed
  const floorCheck = calculateTfsaProgress(15_000, 0);
  assert.equal(floorCheck.lifetimeContributed, 15_000);

  // Negative monthly savings rate stays consistent with charts (-100%..100%)
  const deficitSummary = computePortfolioSummary(
    SEED_ACCOUNTS,
    [
      {
        id: 'tx_inc',
        merchant: 'Salary',
        category: 'Income & Salary',
        accountId: 'acc_fnb_cheque',
        type: 'income',
        amount: 10_000,
        date: '2026-12-01',
        note: '',
        cleared: true,
      },
      {
        id: 'tx_exp',
        merchant: 'Emergency Repair',
        category: 'Housing & Levies',
        accountId: 'acc_fnb_cheque',
        type: 'expense',
        amount: 12_500,
        date: '2026-12-02',
        note: '',
        cleared: true,
      },
    ],
    SEED_BUDGETS,
    '2026-12'
  );
  assert.equal(deficitSummary.monthlyCashflow, -2500);
  assert.equal(deficitSummary.savingsRatePercent, -25);

  // 90-day quarter filter excludes future-dated transactions
  const quarterFiltered = filterTransactions(
    [
      {
        id: 'tx_recent',
        merchant: 'Recent',
        category: 'Groceries',
        accountId: 'acc_fnb_cheque',
        type: 'expense',
        amount: 200,
        date: '2026-11-20',
        note: '',
        cleared: true,
      },
      {
        id: 'tx_future',
        merchant: 'Future 2028',
        category: 'Groceries',
        accountId: 'acc_fnb_cheque',
        type: 'expense',
        amount: 500,
        date: '2028-06-01',
        note: '',
        cleared: true,
      },
    ],
    {
      type: 'all',
      accountIds: [],
      categories: [],
      search: '',
      sortBy: 'date-desc',
      period: 'quarter',
    },
    '2026-12-08'
  );
  assert.equal(quarterFiltered.length, 1);
  assert.equal(quarterFiltered[0].id, 'tx_recent');

  // Dynamic live SARS rules update (e.g. if Budget Speech raises TFSA cap to R46,000)
  const updatedBudgetRules = calculateTfsaProgress(40_000, 120_000, {
    tfsaAnnualLimit: 46_000,
    tfsaLifetimeLimit: 600_000,
    tfsaPenaltyRate: 0.4,
  });
  assert.equal(updatedBudgetRules.annualLimit, 46_000);
  assert.equal(updatedBudgetRules.annualRemaining, 6_000);
  assert.equal(updatedBudgetRules.overAnnualLimit, 0);
  assert.equal(updatedBudgetRules.potentialSarsPenalty, 0);

  // TFSA annualRemaining must never exceed remaining lifetime room (e.g. R490k used of R500k lifetime -> max R10k left)
  const nearLifetimeCap = calculateTfsaProgress(0, 490_000);
  assert.equal(nearLifetimeCap.annualRemaining, 10_000);

  // Over-budget check must trigger even for small overages where Math.round(spent/limit*100) === 100
  const tinyOverSummary = computePortfolioSummary(
    SEED_ACCOUNTS,
    [
      {
        id: 'tx_tiny_over',
        accountId: 'acc_fnb_cheque',
        merchant: 'Checkers',
        category: 'Groceries',
        type: 'expense',
        amount: 1002,
        date: '2026-12-05',
        note: '',
        cleared: true,
      },
    ],
    [
      {
        id: 'bud_groc',
        category: 'Groceries',
        monthlyLimit: 1000,
        accent: 'green',
        description: 'Groceries',
      },
    ],
    '2026-12'
  );
  assert.equal(tinyOverSummary.categoryBreakdown[0].status, 'over');

  // Paired transfer moves money cleanly between accounts without changing net worth or monthly income/expense
  const startTotal = SEED_ACCOUNTS.reduce((s, a) => s + a.balance, 0);
  const afterTransfer = applyTransactionToBalance(
    SEED_ACCOUNTS,
    {
      accountId: 'acc_fnb_cheque',
      toAccountId: 'acc_capitec_global',
      type: 'transfer',
      amount: 2_500,
    },
    1
  );
  const fnbBefore = SEED_ACCOUNTS.find((a) => a.id === 'acc_fnb_cheque')!.balance;
  const capBefore = SEED_ACCOUNTS.find((a) => a.id === 'acc_capitec_global')!.balance;
  assert.equal(
    afterTransfer.find((a) => a.id === 'acc_fnb_cheque')!.balance,
    Math.round((fnbBefore - 2_500) * 100) / 100
  );
  assert.equal(
    afterTransfer.find((a) => a.id === 'acc_capitec_global')!.balance,
    Math.round((capBefore + 2_500) * 100) / 100
  );
  assert.equal(
    Math.round(afterTransfer.reduce((s, a) => s + a.balance, 0) * 100) / 100,
    Math.round(startTotal * 100) / 100
  );
});
