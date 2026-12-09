import type {
  BankAccount,
  BudgetEnvelope,
  SavingsGoal,
  TransactionRecord,
} from '../types/finance';
import { BANK_LABELS, type PortfolioSummary } from './finance';

export interface ExportablePortfolioData {
  exportedAtIso: string;
  userName: string;
  userEmail: string;
  summary: PortfolioSummary;
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  budgets: BudgetEnvelope[];
  goals: SavingsGoal[];
}

export interface ReadableExportPayload {
  app: string;
  formatVersion: number;
  currency: 'ZAR';
  exportedAt: string;
  owner: {
    name: string;
    email: string;
  };
  summary: {
    totalBalance: number;
    totalAssets: number;
    totalDebt: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    monthlyCashflow: number;
    savingsRatePercent: number;
  };
  counts: {
    accounts: number;
    transactions: number;
    budgets: number;
    goals: number;
  };
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  budgets: BudgetEnvelope[];
  goals: SavingsGoal[];
}

/** Escape a single cell value safely for RFC-4180 CSV (Excel & Google Sheets compatible). */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  // Mitigate spreadsheet formula injection while preserving negative numbers
  const safe = /^[=+@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function csvRow(cells: Array<string | number | boolean | null | undefined>): string {
  return cells.map(escapeCsvCell).join(',');
}

/** Build a clean, human-readable JSON snapshot of all decrypted FinFlow data. */
export function buildReadableExportJson(data: ExportablePortfolioData): ReadableExportPayload {
  return {
    app: 'FinFlow South Africa',
    formatVersion: 1,
    currency: 'ZAR',
    exportedAt: data.exportedAtIso,
    owner: {
      name: data.userName,
      email: data.userEmail,
    },
    summary: {
      totalBalance: data.summary.netWorth,
      totalAssets: data.summary.totalAssets,
      totalDebt: data.summary.totalLiabilities,
      monthlyIncome: data.summary.monthlyIncome,
      monthlyExpenses: data.summary.monthlyExpenses,
      monthlyCashflow: data.summary.monthlyCashflow,
      savingsRatePercent: data.summary.savingsRatePercent,
    },
    counts: {
      accounts: data.accounts.length,
      transactions: data.transactions.length,
      budgets: data.budgets.length,
      goals: data.goals.length,
    },
    accounts: data.accounts,
    transactions: data.transactions,
    budgets: data.budgets,
    goals: data.goals,
  };
}

/** Build a clean multi-section CSV file containing all accounts, transactions, budgets, and goals. */
export function buildPortfolioCsv(data: ExportablePortfolioData): string {
  const accountNameById = new Map(data.accounts.map((a) => [a.id, a.name]));
  const lines: string[] = [];

  // Section 1: Summary
  lines.push(csvRow(['FINFLOW SOUTH AFRICA — FULL DATA EXPORT']));
  lines.push(csvRow(['Exported At', data.exportedAtIso]));
  lines.push(csvRow(['Account Holder', data.userName]));
  lines.push(csvRow(['Email', data.userEmail]));
  lines.push(csvRow(['Currency', 'ZAR']));
  lines.push(csvRow(['Total Balance (ZAR)', data.summary.netWorth.toFixed(2)]));
  lines.push(csvRow(['Monthly Income (ZAR)', data.summary.monthlyIncome.toFixed(2)]));
  lines.push(csvRow(['Monthly Expenses (ZAR)', data.summary.monthlyExpenses.toFixed(2)]));
  lines.push('');

  // Section 2: Bank Accounts
  lines.push(csvRow(['BANK ACCOUNTS']));
  lines.push(
    csvRow(['Account Name', 'Bank', 'Account Type', 'Last 4 Digits', 'Balance (ZAR)', 'Interest Rate (%)'])
  );
  if (data.accounts.length === 0) {
    lines.push(csvRow(['No bank accounts recorded']));
  } else {
    for (const acc of data.accounts) {
      lines.push(
        csvRow([
          acc.name,
          BANK_LABELS[acc.bank] ?? acc.bank,
          acc.kind,
          acc.last4,
          acc.balance.toFixed(2),
          acc.interestRate !== undefined ? acc.interestRate : '',
        ])
      );
    }
  }
  lines.push('');

  // Section 3: Transactions
  lines.push(csvRow(['TRANSACTIONS (MONEY IN & OUT)']));
  lines.push(
    csvRow(['Date', 'Merchant / Payee', 'Type', 'Category', 'Account', 'Amount (ZAR)', 'Note'])
  );
  if (data.transactions.length === 0) {
    lines.push(csvRow(['No transactions recorded']));
  } else {
    for (const tx of data.transactions) {
      const signedAmount = tx.type === 'expense' ? -Math.abs(tx.amount) : Math.abs(tx.amount);
      lines.push(
        csvRow([
          tx.date,
          tx.merchant,
          tx.type,
          tx.category,
          accountNameById.get(tx.accountId) ?? (tx.accountId === 'cash' ? 'Cash / General' : tx.accountId),
          signedAmount.toFixed(2),
          tx.note ?? '',
        ])
      );
    }
  }
  lines.push('');

  // Section 4: Monthly Budgets
  lines.push(csvRow(['MONTHLY BUDGETS']));
  lines.push(csvRow(['Category', 'Monthly Limit (ZAR)', 'Description']));
  if (data.budgets.length === 0) {
    lines.push(csvRow(['No budgets set']));
  } else {
    for (const b of data.budgets) {
      lines.push(csvRow([b.category, b.monthlyLimit.toFixed(2), b.description]));
    }
  }
  lines.push('');

  // Section 5: Savings Goals
  lines.push(csvRow(['SAVINGS GOALS']));
  lines.push(
    csvRow(['Goal Name', 'Kind', 'Bank / Platform', 'Saved So Far (ZAR)', 'Target Amount (ZAR)', 'Target Date'])
  );
  if (data.goals.length === 0) {
    lines.push(csvRow(['No savings goals recorded']));
  } else {
    for (const g of data.goals) {
      lines.push(
        csvRow([
          g.title,
          g.kind,
          g.institution,
          g.currentAmount.toFixed(2),
          g.targetAmount.toFixed(2),
          g.targetDate,
        ])
      );
    }
  }

  return lines.join('\r\n');
}
