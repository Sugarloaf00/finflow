import type { BankAccount, RecurringBill, TransactionRecord } from '../types/finance';
import { applyTransactionToBalance } from './finance';

export interface AutoPostResult {
  dueTransactions: TransactionRecord[];
  updatedBills: RecurringBill[];
  updatedAccounts: BankAccount[];
  autoPostedCount: number;
}

/**
 * Clamp a recurring due day (1..31) to the last valid calendar day of the given YYYY-MM month.
 */
export function clampDueDayForMonth(monthKey: string, dueDay: number): number {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return Math.max(1, Math.min(28, Math.round(dueDay)));
  }
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Math.max(1, Math.min(daysInMonth, Math.round(dueDay)));
}

/**
 * Automatically evaluates all recurring bills/debit orders and salaries against `todayIso` (YYYY-MM-DD).
 * - Resets `paidForCurrentMonth` when rolling into a new month.
 * - For any bill with `autoPost === true` whose clamped `dueDay` has arrived (or passed) in the current month
 *   and has not yet been posted for this month (`lastAutoPostedMonth !== currentMonth`), generates a real
 *   TransactionRecord and updates the linked account balance atomically.
 * - Strictly idempotent: running it twice on the same day produces 0 duplicate transactions.
 */
export function processDueRecurringBills(
  bills: RecurringBill[],
  accounts: BankAccount[],
  todayIso: string
): AutoPostResult {
  if (bills.length === 0) {
    return {
      dueTransactions: [],
      updatedBills: bills,
      updatedAccounts: accounts,
      autoPostedCount: 0,
    };
  }

  const currentMonth = todayIso.slice(0, 7); // YYYY-MM
  const todayDay = Number(todayIso.slice(8, 10));
  const accountIds = new Set(accounts.map((a) => a.id));

  const dueTransactions: TransactionRecord[] = [];
  let workingAccounts = accounts;

  const updatedBills = bills.map((bill) => {
    // If bill was auto-posted in a previous month, reset paidForCurrentMonth for the new month
    const rolledOver =
      bill.lastAutoPostedMonth !== undefined && bill.lastAutoPostedMonth !== currentMonth;
    const isPaidThisMonth = rolledOver ? false : bill.paidForCurrentMonth;

    if (!bill.autoPost) {
      return rolledOver ? { ...bill, paidForCurrentMonth: false } : bill;
    }

    // Already posted this month — strict idempotency
    if (bill.lastAutoPostedMonth === currentMonth || isPaidThisMonth) {
      return bill;
    }

    // Never post to a non-existent account (keeps balances 100% synced)
    if (!accountIds.has(bill.accountId)) {
      return bill;
    }

    const clampedDay = clampDueDayForMonth(currentMonth, bill.dueDay);
    if (!Number.isFinite(todayDay) || todayDay < clampedDay) {
      return rolledOver ? { ...bill, paidForCurrentMonth: false } : bill;
    }

    const postDate = `${currentMonth}-${String(clampedDay).padStart(2, '0')}`;
    const txType = bill.type === 'income' ? 'income' : 'expense';
    const tx: TransactionRecord = {
      id: `tx_auto_${bill.id}_${currentMonth.replace('-', '')}`,
      merchant: bill.provider || bill.title,
      category: bill.category,
      accountId: bill.accountId,
      type: txType,
      amount: Math.round(Math.abs(bill.amount) * 100) / 100,
      date: postDate,
      note: `Auto-recurring ${txType === 'income' ? 'income' : 'debit order'}: ${bill.title}`,
      cleared: true,
      referenceCode: bill.reference || `AUTO-${currentMonth}`,
    };

    dueTransactions.push(tx);
    workingAccounts = applyTransactionToBalance(workingAccounts, tx, 1);

    return {
      ...bill,
      paidForCurrentMonth: true,
      lastAutoPostedMonth: currentMonth,
    };
  });

  return {
    dueTransactions,
    updatedBills,
    updatedAccounts: workingAccounts,
    autoPostedCount: dueTransactions.length,
  };
}
