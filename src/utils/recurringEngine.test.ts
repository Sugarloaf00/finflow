import test from 'node:test';
import assert from 'node:assert/strict';
import { clampDueDayForMonth, processDueRecurringBills } from './recurringEngine';
import type { BankAccount, RecurringBill } from '../types/finance';

const sampleAccounts: BankAccount[] = [
  {
    id: 'acc_cheque',
    name: 'FNB Cheque',
    bank: 'fnb',
    kind: 'cheque',
    last4: '4821',
    balance: 10000,
    currency: 'ZAR',
    accentColor: 'green',
    updatedAtIso: '2026-12-01T00:00:00Z',
  },
];

test('clampDueDayForMonth clamps 31st to 28th in February', () => {
  assert.equal(clampDueDayForMonth('2026-02', 31), 28);
  assert.equal(clampDueDayForMonth('2026-04', 31), 30);
  assert.equal(clampDueDayForMonth('2026-12', 25), 25);
});

test('processDueRecurringBills auto-posts due expense & income once and updates balances idempotently', () => {
  const bills: RecurringBill[] = [
    {
      id: 'bill_fibre',
      title: 'Home Fibre',
      provider: 'Afrihost',
      category: 'Connectivity',
      accountId: 'acc_cheque',
      amount: 899,
      dueDay: 1,
      frequency: 'Monthly',
      type: 'expense',
      autoPost: true,
      paidForCurrentMonth: false,
      reference: 'AUTO-1',
      description: 'Monthly fibre',
    },
    {
      id: 'bill_salary',
      title: 'Monthly Salary',
      provider: 'Employer',
      category: 'Income & Salary',
      accountId: 'acc_cheque',
      amount: 25000,
      dueDay: 10,
      frequency: 'Monthly',
      type: 'income',
      autoPost: true,
      paidForCurrentMonth: false,
      reference: 'SAL-10',
      description: 'Salary',
    },
    {
      id: 'bill_future',
      title: 'Insurance',
      provider: 'OUTsurance',
      category: 'SARS & Insurance',
      accountId: 'acc_cheque',
      amount: 1200,
      dueDay: 28,
      frequency: 'Monthly',
      type: 'expense',
      autoPost: true,
      paidForCurrentMonth: false,
      reference: 'INS-28',
      description: 'Future debit order',
    },
  ];

  // Run on 14 Dec 2026: Fibre (day 1) & Salary (day 10) should post; Insurance (day 28) waits
  const first = processDueRecurringBills(bills, sampleAccounts, '2026-12-14');
  assert.equal(first.autoPostedCount, 2);
  assert.equal(first.dueTransactions.length, 2);
  // 10,000 - 899 + 25,000 = 34,101
  assert.equal(first.updatedAccounts[0].balance, 34101);
  assert.equal(first.updatedBills[0].paidForCurrentMonth, true);
  assert.equal(first.updatedBills[0].lastAutoPostedMonth, '2026-12');
  assert.equal(first.updatedBills[2].paidForCurrentMonth, false);

  // Re-running on the same day must be strictly idempotent (0 duplicates!)
  const second = processDueRecurringBills(
    first.updatedBills,
    first.updatedAccounts,
    '2026-12-14'
  );
  assert.equal(second.autoPostedCount, 0);
  assert.equal(second.updatedAccounts[0].balance, 34101);

  // Rolling over to 2 Jan 2027 resets and posts Fibre again
  const nextMonth = processDueRecurringBills(
    second.updatedBills,
    second.updatedAccounts,
    '2027-01-02'
  );
  assert.equal(nextMonth.autoPostedCount, 1);
  assert.equal(nextMonth.dueTransactions[0].date, '2027-01-01');
  assert.equal(nextMonth.updatedAccounts[0].balance, 33202);
});
