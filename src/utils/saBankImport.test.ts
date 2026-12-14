import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autoCategorizeSaMerchant,
  estimateSarsRaTaxBack,
  parseSaBankCsv,
  simulateDebtPayoff,
} from './saBankImport';
import type { TransactionRecord } from '../types/finance';

test('autoCategorizeSaMerchant recognizes South African retailers and custom rules', () => {
  assert.equal(autoCategorizeSaMerchant('CHECKERS SIXTY60 CAPE TOWN', 'expense'), 'Groceries');
  assert.equal(autoCategorizeSaMerchant('ENGEN QUICKSHOP SANDTON', 'expense'), 'Fuel & Transport');
  assert.equal(autoCategorizeSaMerchant('ESKOM PREPAID TOKEN', 'expense'), 'Utilities & Eskom');
  assert.equal(autoCategorizeSaMerchant('VODACOM FIBRE MONTHLY', 'expense'), 'Connectivity');
  assert.equal(autoCategorizeSaMerchant('SALARY ACME PTY LTD', 'income'), 'Income & Salary');

  // Custom rule overrides default
  assert.equal(
    autoCategorizeSaMerchant('TAKEALOT ORDER 9921', 'expense', [
      { id: 'r1', keyword: 'TAKEALOT', category: 'Dining & Braai' },
    ]),
    'Dining & Braai'
  );
});

test('parseSaBankCsv parses SA bank CSVs and detects duplicates accurately', () => {
  const fnbCsv = [
    'FNB Cheque Account Statement',
    'Date,Description,Amount,Balance',
    '2026/12/05,"WOOLWORTHS FOOD CLAREMONT",-642.50,48000.00',
    '2026/12/06,"ENGEN FUEL",-980.00,47020.00',
    '2026/12/01,"SALARY PAYMENT",38500.00,48642.50',
  ].join('\n');

  const existing: TransactionRecord[] = [
    {
      id: 'tx_existing',
      accountId: 'acc_fnb',
      merchant: 'Woolworths Food Claremont',
      category: 'Groceries',
      type: 'expense',
      amount: 642.5,
      date: '2026-12-05',
      note: '',
      cleared: true,
    },
  ];

  const preview = parseSaBankCsv(fnbCsv, existing);
  assert.equal(preview.detectedBank, 'FNB');
  assert.equal(preview.rows.length, 3);
  assert.equal(preview.duplicateCount, 1);
  assert.equal(preview.newCount, 2);
  assert.equal(preview.rows[0].isDuplicate, true);
  assert.equal(preview.rows[1].category, 'Fuel & Transport');
  assert.equal(preview.rows[2].type, 'income');
});

test('estimateSarsRaTaxBack calculates marginal SARS refund and 27.5% cap cleanly', () => {
  const res = estimateSarsRaTaxBack(40_000, 3_000);
  // Annual salary R480,000 -> 31% bracket; annual RA R36,000 -> refund R11,160
  assert.equal(res.marginalRatePercent, 31);
  assert.equal(res.estimatedAnnualTaxBack, 11_160);
  assert.ok(res.netMonthlyCost < 3_000);
});

test('simulateDebtPayoff shows real months & interest saved when adding extra payment', () => {
  const sim = simulateDebtPayoff(25_000, 21, 1_000, 500);
  assert.equal(sim.paymentTooLow, false);
  assert.ok(sim.monthsSaved >= 10);
  assert.ok(sim.interestSaved > 3_000);
});
