export type SouthAfricanBankCode =
  | 'fnb'
  | 'capitec'
  | 'standard'
  | 'absa'
  | 'nedbank'
  | 'discovery'
  | 'tymebank'
  | 'easyequities';

export type AccountKind = 'cheque' | 'savings' | 'credit' | 'tfsa' | 'stokvel';
export type AccountCurrency = string;

export type TransactionType = 'expense' | 'income' | 'transfer';

export type ExpenseCategory =
  | 'Groceries'
  | 'Utilities & Eskom'
  | 'Fuel & Transport'
  | 'Housing & Levies'
  | 'Connectivity'
  | 'Medical Aid'
  | 'Stokvel & Savings'
  | 'Dining & Braai'
  | 'Shopping & Retail'
  | 'Subscriptions & Entertainment'
  | 'Bank Fees & Transfers'
  | 'Income & Salary'
  | 'SARS & Insurance'
  | 'Education'
  | 'Loans & Debt'
  | 'Other Expenses';

export interface BankAccount {
  id: string;
  name: string;
  bank: SouthAfricanBankCode;
  kind: AccountKind;
  last4: string;
  balance: number;
  currency?: AccountCurrency;
  creditLimit?: number;
  interestRate?: number;
  accentColor: 'green' | 'gold' | 'blue' | 'red';
  updatedAtIso: string;
}

export interface TransactionRecord {
  id: string;
  merchant: string;
  category: ExpenseCategory;
  accountId: string;
  toAccountId?: string;
  type: TransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  note: string;
  cleared: boolean;
  referenceCode?: string;
}

export interface BudgetEnvelope {
  id: string;
  category: ExpenseCategory;
  monthlyLimit: number;
  accent: 'green' | 'gold' | 'blue' | 'red';
  description: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  kind: 'tfsa' | 'stokvel' | 'emergency' | 'travel';
  currentAmount: number;
  targetAmount: number;
  monthlyContribution: number;
  targetDate: string;
  institution: string;
  accent: 'green' | 'gold' | 'blue' | 'red';
}

export interface RecurringBill {
  id: string;
  title: string;
  provider: string;
  category: ExpenseCategory;
  accountId: string;
  amount: number;
  dueDay: number;
  frequency: 'Monthly' | 'Prepaid Top-Up';
  type?: 'expense' | 'income';
  autoPost?: boolean;
  lastAutoPostedMonth?: string; // YYYY-MM (prevents duplicate auto-posting)
  paidForCurrentMonth: boolean;
  reference: string;
  description: string;
}

export interface EncryptedEnvelope {
  id: string;
  iv: string;
  ciphertext: string;
  keyVersion: number;
  aad: string;
  updatedAtIso: string;
}

export interface VaultMeta {
  kdfSalt: string;
  kdfIterations: number;
  keyVerifier: {
    iv: string;
    ciphertext: string;
  };
  keyVersion: number;
  isCustomPassphrase: boolean;
  currency: 'ZAR';
}

export interface VaultSnapshotExport {
  format: 'randvault-e2ee-v1';
  exportedAt: string;
  meta: VaultMeta;
  accounts: EncryptedEnvelope[];
  transactions: EncryptedEnvelope[];
  budgets: EncryptedEnvelope[];
  goals: EncryptedEnvelope[];
}

export interface LedgerFilterState {
  type: 'all' | TransactionType;
  accountIds: string[];
  categories: ExpenseCategory[];
  search: string;
  sortBy: 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';
  period: 'all' | 'month' | 'quarter';
}
