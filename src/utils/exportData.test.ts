import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPortfolioCsv,
  buildReadableExportJson,
  escapeCsvCell,
  type ExportablePortfolioData,
} from './exportData';
import { computePortfolioSummary } from './finance';
import {
  SEED_ACCOUNTS,
  SEED_BUDGETS,
  SEED_GOALS,
  SEED_TRANSACTIONS,
} from '../data/saSeedData';

function makeFixture(): ExportablePortfolioData {
  const summary = computePortfolioSummary(
    SEED_ACCOUNTS,
    SEED_TRANSACTIONS,
    SEED_BUDGETS,
    '2026-12'
  );
  return {
    exportedAtIso: '2026-12-08T10:00:00.000Z',
    userName: 'Heinrich van der Merwe',
    userEmail: 'heinrich@finflow.co.za',
    summary,
    accounts: SEED_ACCOUNTS,
    transactions: SEED_TRANSACTIONS,
    budgets: SEED_BUDGETS,
    goals: SEED_GOALS,
  };
}

test('escapeCsvCell handles commas, quotes, newlines, and spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('Woolworths, Food'), '"Woolworths, Food"');
  assert.equal(escapeCsvCell('Said "Sharp"'), '"Said ""Sharp"""');
  assert.equal(escapeCsvCell('Line1\nLine2'), '"Line1\nLine2"');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('-450.00'), '-450.00');
});

test('buildReadableExportJson includes owner, ZAR summary, counts, and all collections', () => {
  const fixture = makeFixture();
  const payload = buildReadableExportJson(fixture);

  assert.equal(payload.currency, 'ZAR');
  assert.equal(payload.owner.name, 'Heinrich van der Merwe');
  assert.equal(payload.counts.accounts, SEED_ACCOUNTS.length);
  assert.equal(payload.counts.transactions, SEED_TRANSACTIONS.length);
  assert.equal(payload.counts.budgets, SEED_BUDGETS.length);
  assert.equal(payload.counts.goals, SEED_GOALS.length);
  assert.equal(payload.summary.totalBalance, fixture.summary.netWorth);
});

test('buildPortfolioCsv outputs all sections with accurate rows and handles empty portfolios', () => {
  const fixture = makeFixture();
  const csv = buildPortfolioCsv(fixture);

  assert.ok(csv.includes('BANK ACCOUNTS'));
  assert.ok(csv.includes('TRANSACTIONS (MONEY IN & OUT)'));
  assert.ok(csv.includes('MONTHLY BUDGETS'));
  assert.ok(csv.includes('SAVINGS GOALS'));
  assert.ok(csv.includes(SEED_ACCOUNTS[0].name));
  assert.ok(csv.includes(SEED_TRANSACTIONS[0].merchant));

  const emptySummary = computePortfolioSummary([], [], [], '2026-12');
  const emptyCsv = buildPortfolioCsv({
    exportedAtIso: '2026-12-08T10:00:00.000Z',
    userName: 'Test User',
    userEmail: 'test@finflow.co.za',
    summary: emptySummary,
    accounts: [],
    transactions: [],
    budgets: [],
    goals: [],
  });
  assert.ok(emptyCsv.includes('No bank accounts recorded'));
  assert.ok(emptyCsv.includes('No transactions recorded'));
});
