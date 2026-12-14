import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBankAllocationBreakdown,
  buildCategoryDonutSegments,
  buildMonthlyCashflowSeries,
  computeNiceAxisMax,
  computeNiceBalanceRange,
  shiftMonthKey,
} from './charts';
import { computePortfolioSummary } from './finance';
import { SEED_ACCOUNTS, SEED_BUDGETS, SEED_TRANSACTIONS } from '../data/saSeedData';

test('buildMonthlyCashflowSeries returns 6 months ending at live December net worth', () => {
  const summary = computePortfolioSummary(SEED_ACCOUNTS, SEED_TRANSACTIONS, SEED_BUDGETS, '2026-12');
  const series = buildMonthlyCashflowSeries(SEED_TRANSACTIONS, summary.netWorth);

  assert.equal(series.length, 6);
  assert.equal(series[5].monthKey, '2026-12');
  assert.equal(series[5].income, summary.monthlyIncome);
  assert.equal(series[5].expenses, summary.monthlyExpenses);
  assert.equal(series[5].netWorth, summary.netWorth);
  assert.ok(series[0].netWorth < series[5].netWorth);
});

test('buildMonthlyCashflowSeries supports arbitrary 2023 past and 2028 future date windows', () => {
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  assert.equal(shiftMonthKey('2027-11', 5), '2028-04');

  const customTx = [
    {
      id: 'tx_2023',
      date: '2023-05-14',
      merchant: 'Checkers 2023',
      category: 'Groceries' as const,
      amount: 1250,
      type: 'expense' as const,
      accountId: 'cash',
      note: '',
      cleared: true,
    },
    {
      id: 'tx_2028',
      date: '2028-04-20',
      merchant: 'Future Bonus 2028',
      category: 'Income & Salary' as const,
      amount: 18500,
      type: 'income' as const,
      accountId: 'cash',
      note: '',
      cleared: true,
    },
  ];

  const pastSeries = buildMonthlyCashflowSeries(customTx, 10000, '2023-05');
  assert.equal(pastSeries[0].monthKey, '2022-12');
  assert.equal(pastSeries[5].monthKey, '2023-05');
  assert.equal(pastSeries[5].expenses, 1250);

  const futureSeries = buildMonthlyCashflowSeries(customTx, 10000, '2028-04');
  assert.equal(futureSeries[0].monthKey, '2027-11');
  assert.equal(futureSeries[5].monthKey, '2028-04');
  assert.equal(futureSeries[5].income, 18500);
});

test('buildCategoryDonutSegments computes accurate proportional shares summing to ~100%', () => {
  const summary = computePortfolioSummary(SEED_ACCOUNTS, SEED_TRANSACTIONS, SEED_BUDGETS, '2026-12');
  const { totalSpent, segments } = buildCategoryDonutSegments(summary.categoryBreakdown);

  assert.ok(totalSpent > 0);
  assert.ok(segments.length >= 6);
  const sumPercent = segments.reduce((acc, s) => acc + s.sharePercent, 0);
  assert.ok(sumPercent >= 99.5 && sumPercent <= 100.5, `Expected ~100%, got ${sumPercent}`);
  assert.ok(segments[0].spent >= segments[1].spent);
});

test('buildBankAllocationBreakdown separates positive SA assets from Discovery credit utilization', () => {
  const alloc = buildBankAllocationBreakdown(SEED_ACCOUNTS);
  assert.ok(alloc.totalPositiveAssets > 250_000);
  assert.equal(alloc.slices.length, 4);
  assert.equal(alloc.credit.used, 4890.5);
  assert.equal(alloc.credit.limit, 45000);
  assert.equal(alloc.credit.utilizationPercent, 11);
});

test('computeNiceAxisMax and computeNiceBalanceRange scale proportionally from small to large amounts', () => {
  assert.equal(computeNiceAxisMax(0), 1_000);
  assert.equal(computeNiceAxisMax(50), 60);
  assert.equal(computeNiceAxisMax(250), 300);
  assert.equal(computeNiceAxisMax(1_800), 2_500);
  assert.equal(computeNiceAxisMax(54_800), 80_000);
  assert.equal(computeNiceAxisMax(320_000), 400_000);

  const smallRange = computeNiceBalanceRange(120, 480);
  assert.ok(smallRange.min >= 0 && smallRange.min <= 120);
  assert.ok(smallRange.max >= 480 && smallRange.max <= 1_000);

  const largeRange = computeNiceBalanceRange(220_000, 265_000);
  assert.ok(largeRange.min >= 180_000 && largeRange.min <= 220_000);
  assert.ok(largeRange.max >= 265_000 && largeRange.max <= 300_000);
});
