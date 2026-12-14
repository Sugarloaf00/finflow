import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { PasswordHashRecord } from './security.ts';
import type { RecoveryCodeHash } from './totp.ts';
import type {
  BankAccount,
  BudgetEnvelope,
  RecurringBill,
  SavingsGoal,
  TransactionRecord,
} from '../src/types/finance.ts';
import {
  isDeveloperAccount,
  type SubscriptionRecord,
} from '../src/config/subscriptionPlans.ts';

export interface StoredTwoFactorState {
  enabled: boolean;
  secretBase32: string | null;
  enabledAtIso: string | null;
  lastUsedStep: number | null;
  recoveryCodeHashes: RecoveryCodeHash[];
  pendingSecretBase32: string | null;
  pendingCreatedAtMs: number | null;
}

export interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: PasswordHashRecord;
  avatarId: string;
  theme: 'light' | 'dark';
  createdAtIso: string;
  twoFactor: StoredTwoFactorState;
}

export interface StoredEncryptedEnvelope {
  id: string;
  iv: string;
  ciphertext: string;
  keyVersion: number;
  aad: string;
  updatedAtIso: string;
}

export interface StoredEncryptedVault {
  ownerId: string;
  meta: {
    kdfSalt: string;
    kdfIterations: number;
    keyVerifier: { iv: string; ciphertext: string };
    keyVersion: number;
    isCustomPassphrase: boolean;
    currency: 'ZAR';
  };
  accounts: StoredEncryptedEnvelope[];
  transactions: StoredEncryptedEnvelope[];
  budgets: StoredEncryptedEnvelope[];
  goals: StoredEncryptedEnvelope[];
  digestSha256: string;
  syncedAtIso: string;
}

export type AuditEventName =
  | 'AUTH_REGISTER'
  | 'AUTH_LOGIN'
  | 'AUTH_LOGIN_FAILED'
  | 'AUTH_2FA_CHALLENGE'
  | 'AUTH_2FA_VERIFIED'
  | 'AUTH_2FA_FAILED'
  | 'AUTH_2FA_ENABLED'
  | 'AUTH_2FA_DISABLED'
  | 'AUTH_2FA_RECOVERY_USED'
  | 'AUTH_2FA_RECOVERY_REGEN'
  | 'JWT_REFRESH'
  | 'JWT_REVOKED'
  | 'VAULT_E2EE_SYNC'
  | 'VAULT_E2EE_FETCH'
  | 'WORKSPACE_MUTATION'
  | 'WORKSPACE_RESET'
  | 'BILLING_CHECKOUT'
  | 'BILLING_WEBHOOK';

export interface AuditLogEntry {
  id: string;
  timestampIso: string;
  event: AuditEventName;
  userId: string;
  detail: string;
  jtiPrefix?: string;
}

export function createEmptyTwoFactorState(): StoredTwoFactorState {
  return {
    enabled: false,
    secretBase32: null,
    enabledAtIso: null,
    lastUsedStep: null,
    recoveryCodeHashes: [],
    pendingSecretBase32: null,
    pendingCreatedAtMs: null,
  };
}

function computeBalanceDelta(tx: Pick<TransactionRecord, 'type' | 'amount'>, dir: 1 | -1): number {
  if (tx.type === 'transfer') return 0;
  const signed = tx.type === 'income' ? tx.amount : -tx.amount;
  return signed * dir;
}

export class FinFlowDatabase {
  public readonly db: DatabaseSync;
  public readonly dbPath: string;

  constructor(customPath?: string) {
    this.dbPath =
      customPath ||
      process.env.FINFLOW_DB_PATH ||
      path.resolve(process.cwd(), 'data', 'finflow.sqlite');

    if (this.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }

    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA synchronous = NORMAL;');
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS server_secrets (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        salt_hex TEXT NOT NULL,
        hash_hex TEXT NOT NULL,
        avatar_id TEXT NOT NULL DEFAULT 'pebbles_penguin',
        theme TEXT NOT NULL DEFAULT 'light',
        created_at_iso TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS two_factor (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        enabled INTEGER NOT NULL DEFAULT 0,
        secret_base32 TEXT,
        enabled_at_iso TEXT,
        last_used_step INTEGER,
        recovery_hashes_json TEXT NOT NULL DEFAULT '[]',
        pending_secret_base32 TEXT,
        pending_created_at_ms INTEGER
      );

      CREATE TABLE IF NOT EXISTS revoked_jtis (
        jti TEXT PRIMARY KEY,
        expires_at_sec INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS subscriptions (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        tier TEXT NOT NULL DEFAULT 'beta',
        status TEXT NOT NULL DEFAULT 'active',
        interval TEXT,
        paystack_customer_code TEXT,
        paystack_subscription_code TEXT,
        next_billing_date_iso TEXT,
        cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
        updated_at_iso TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        timestamp_iso TEXT NOT NULL,
        event TEXT NOT NULL,
        detail TEXT NOT NULL,
        jti_prefix TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_audit_user_time ON audit_logs(user_id, timestamp_iso DESC);

      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        bank TEXT NOT NULL,
        kind TEXT NOT NULL,
        last4 TEXT NOT NULL,
        balance REAL NOT NULL DEFAULT 0,
        credit_limit REAL,
        interest_rate REAL,
        accent_color TEXT NOT NULL DEFAULT 'green',
        updated_at_iso TEXT NOT NULL,
        PRIMARY KEY (user_id, id)
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        merchant TEXT NOT NULL,
        category TEXT NOT NULL,
        account_id TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        cleared INTEGER NOT NULL DEFAULT 1,
        reference_code TEXT,
        created_at_iso TEXT NOT NULL,
        PRIMARY KEY (user_id, id)
      );
      CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions(user_id, date DESC);

      CREATE TABLE IF NOT EXISTS budgets (
        id TEXT NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category TEXT NOT NULL,
        monthly_limit REAL NOT NULL,
        accent TEXT NOT NULL DEFAULT 'green',
        description TEXT NOT NULL DEFAULT '',
        PRIMARY KEY (user_id, id)
      );

      CREATE TABLE IF NOT EXISTS goals (
        id TEXT NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        kind TEXT NOT NULL,
        current_amount REAL NOT NULL DEFAULT 0,
        target_amount REAL NOT NULL,
        monthly_contribution REAL NOT NULL DEFAULT 0,
        target_date TEXT NOT NULL,
        institution TEXT NOT NULL,
        accent TEXT NOT NULL DEFAULT 'green',
        PRIMARY KEY (user_id, id)
      );

      CREATE TABLE IF NOT EXISTS recurring_bills (
        id TEXT NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        provider TEXT NOT NULL,
        category TEXT NOT NULL,
        account_id TEXT NOT NULL,
        amount REAL NOT NULL,
        due_day INTEGER NOT NULL,
        frequency TEXT NOT NULL,
        paid_for_current_month INTEGER NOT NULL DEFAULT 0,
        reference TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        PRIMARY KEY (user_id, id)
      );

      CREATE TABLE IF NOT EXISTS encrypted_vaults (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        payload_json TEXT NOT NULL,
        digest_sha256 TEXT NOT NULL,
        synced_at_iso TEXT NOT NULL
      );
    `);
  }

  public getOrCreateJwtSecret(fallbackGenerator: () => string): string {
    const row = this.db
      .prepare('SELECT value FROM server_secrets WHERE key = ?')
      .get('jwt_secret') as { value: string } | undefined;
    if (row?.value && row.value.length >= 32) {
      return row.value;
    }
    const generated = fallbackGenerator();
    this.db
      .prepare('INSERT OR REPLACE INTO server_secrets (key, value) VALUES (?, ?)')
      .run('jwt_secret', generated);
    return generated;
  }

  private hydrateUser(row: Record<string, unknown> | undefined): StoredUser | null {
    if (!row) return null;
    const tfaRow = this.db
      .prepare('SELECT * FROM two_factor WHERE user_id = ?')
      .get(String(row.id)) as Record<string, unknown> | undefined;

    let recoveryHashes: RecoveryCodeHash[] = [];
    if (typeof tfaRow?.recovery_hashes_json === 'string') {
      try {
        recoveryHashes = JSON.parse(tfaRow.recovery_hashes_json) as RecoveryCodeHash[];
      } catch {
        recoveryHashes = [];
      }
    }

    return {
      id: String(row.id),
      email: String(row.email),
      name: String(row.name),
      passwordHash: {
        saltHex: String(row.salt_hex),
        hashHex: String(row.hash_hex),
      },
      avatarId: String(row.avatar_id || 'pebbles_penguin'),
      theme: row.theme === 'dark' ? 'dark' : 'light',
      createdAtIso: String(row.created_at_iso),
      twoFactor: tfaRow
        ? {
            enabled: Boolean(tfaRow.enabled),
            secretBase32: tfaRow.secret_base32 ? String(tfaRow.secret_base32) : null,
            enabledAtIso: tfaRow.enabled_at_iso ? String(tfaRow.enabled_at_iso) : null,
            lastUsedStep:
              typeof tfaRow.last_used_step === 'number' ? tfaRow.last_used_step : null,
            recoveryCodeHashes: recoveryHashes,
            pendingSecretBase32: tfaRow.pending_secret_base32
              ? String(tfaRow.pending_secret_base32)
              : null,
            pendingCreatedAtMs:
              typeof tfaRow.pending_created_at_ms === 'number'
                ? tfaRow.pending_created_at_ms
                : null,
          }
        : createEmptyTwoFactorState(),
    };
  }

  public getUserByEmail(email: string): StoredUser | null {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | Record<string, unknown>
      | undefined;
    return this.hydrateUser(row);
  }

  public getUserById(userId: string): StoredUser | null {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
      | Record<string, unknown>
      | undefined;
    return this.hydrateUser(row);
  }

  public createUser(input: {
    id: string;
    email: string;
    name: string;
    passwordHash: PasswordHashRecord;
    avatarId?: string;
    theme?: 'light' | 'dark';
    createdAtIso: string;
  }): StoredUser {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db
        .prepare(
          `INSERT INTO users (id, email, name, salt_hex, hash_hex, avatar_id, theme, created_at_iso)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          input.id,
          input.email,
          input.name,
          input.passwordHash.saltHex,
          input.passwordHash.hashHex,
          input.avatarId || 'pebbles_penguin',
          input.theme || 'light',
          input.createdAtIso
        );

      this.db
        .prepare(
          `INSERT INTO two_factor (user_id, enabled, recovery_hashes_json)
           VALUES (?, 0, '[]')`
        )
        .run(input.id);

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }

    return this.getUserById(input.id)!;
  }

  public updateUserPreferences(
    userId: string,
    patch: { avatarId?: string; theme?: 'light' | 'dark'; name?: string }
  ): void {
    const curr = this.getUserById(userId);
    if (!curr) return;
    this.db
      .prepare('UPDATE users SET avatar_id = ?, theme = ?, name = ? WHERE id = ?')
      .run(
        patch.avatarId ?? curr.avatarId,
        patch.theme ?? curr.theme,
        patch.name ?? curr.name,
        userId
      );
  }

  public saveTwoFactorState(userId: string, state: StoredTwoFactorState): void {
    this.db
      .prepare(
        `INSERT INTO two_factor (
           user_id, enabled, secret_base32, enabled_at_iso, last_used_step,
           recovery_hashes_json, pending_secret_base32, pending_created_at_ms
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           enabled = excluded.enabled,
           secret_base32 = excluded.secret_base32,
           enabled_at_iso = excluded.enabled_at_iso,
           last_used_step = excluded.last_used_step,
           recovery_hashes_json = excluded.recovery_hashes_json,
           pending_secret_base32 = excluded.pending_secret_base32,
           pending_created_at_ms = excluded.pending_created_at_ms`
      )
      .run(
        userId,
        state.enabled ? 1 : 0,
        state.secretBase32,
        state.enabledAtIso,
        state.lastUsedStep,
        JSON.stringify(state.recoveryCodeHashes),
        state.pendingSecretBase32,
        state.pendingCreatedAtMs
      );
  }

  public revokeJti(jti: string, expiresAtSec: number): void {
    const nowSec = Math.floor(Date.now() / 1000);
    this.db.prepare('DELETE FROM revoked_jtis WHERE expires_at_sec < ?').run(nowSec);
    this.db
      .prepare('INSERT OR REPLACE INTO revoked_jtis (jti, expires_at_sec) VALUES (?, ?)')
      .run(jti, expiresAtSec);
  }

  public isJtiRevoked(jti: string): boolean {
    const row = this.db
      .prepare('SELECT jti FROM revoked_jtis WHERE jti = ?')
      .get(jti) as { jti: string } | undefined;
    return Boolean(row);
  }

  public appendAudit(entry: AuditLogEntry): AuditLogEntry {
    const existingUser = this.db
      .prepare('SELECT id FROM users WHERE id = ?')
      .get(entry.userId) as { id: string } | undefined;
    if (!existingUser) return entry;

    this.db
      .prepare(
        `INSERT INTO audit_logs (id, user_id, timestamp_iso, event, detail, jti_prefix)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        entry.id,
        entry.userId,
        entry.timestampIso,
        entry.event,
        entry.detail,
        entry.jtiPrefix ?? null
      );

    // Keep latest 60 audit logs per user for bounded query latency
    this.db
      .prepare(
        `DELETE FROM audit_logs
         WHERE user_id = ? AND id NOT IN (
           SELECT id FROM audit_logs WHERE user_id = ? ORDER BY timestamp_iso DESC LIMIT 60
         )`
      )
      .run(entry.userId, entry.userId);

    return entry;
  }

  public listAuditLogs(userId: string, maxRows = 40): AuditLogEntry[] {
    const rows = this.db
      .prepare(
        `SELECT id, user_id, timestamp_iso, event, detail, jti_prefix
         FROM audit_logs
         WHERE user_id = ?
         ORDER BY timestamp_iso DESC
         LIMIT ?`
      )
      .all(userId, maxRows) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      timestampIso: String(r.timestamp_iso),
      event: String(r.event) as AuditEventName,
      detail: String(r.detail),
      jtiPrefix: r.jti_prefix ? String(r.jti_prefix) : undefined,
    }));
  }

  // --- Financial CRUD (Structured Authenticated Banking Records) ---

  public listAccounts(userId: string): BankAccount[] {
    const rows = this.db
      .prepare('SELECT * FROM accounts WHERE user_id = ? ORDER BY updated_at_iso ASC')
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      bank: String(r.bank) as BankAccount['bank'],
      kind: String(r.kind) as BankAccount['kind'],
      last4: String(r.last4),
      balance: Number(r.balance),
      creditLimit: r.credit_limit != null ? Number(r.credit_limit) : undefined,
      interestRate: r.interest_rate != null ? Number(r.interest_rate) : undefined,
      accentColor: String(r.accent_color) as BankAccount['accentColor'],
      updatedAtIso: String(r.updated_at_iso),
    }));
  }

  public upsertAccount(userId: string, account: BankAccount): BankAccount {
    this.db
      .prepare(
        `INSERT INTO accounts (
           id, user_id, name, bank, kind, last4, balance, credit_limit, interest_rate, accent_color, updated_at_iso
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           name = excluded.name,
           bank = excluded.bank,
           kind = excluded.kind,
           last4 = excluded.last4,
           balance = excluded.balance,
           credit_limit = excluded.credit_limit,
           interest_rate = excluded.interest_rate,
           accent_color = excluded.accent_color,
           updated_at_iso = excluded.updated_at_iso`
      )
      .run(
        account.id,
        userId,
        account.name,
        account.bank,
        account.kind,
        account.last4,
        account.balance,
        account.creditLimit ?? null,
        account.interestRate ?? null,
        account.accentColor,
        account.updatedAtIso
      );
    return account;
  }

  public deleteAccount(userId: string, accountId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM accounts WHERE user_id = ? AND id = ?')
      .run(userId, accountId);
    return res.changes > 0;
  }

  public listTransactions(userId: string): TransactionRecord[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC, created_at_iso DESC'
      )
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      merchant: String(r.merchant),
      category: String(r.category) as TransactionRecord['category'],
      accountId: String(r.account_id),
      type: String(r.type) as TransactionRecord['type'],
      amount: Number(r.amount),
      date: String(r.date),
      note: String(r.note ?? ''),
      cleared: Boolean(r.cleared),
      referenceCode: r.reference_code ? String(r.reference_code) : undefined,
    }));
  }

  public addTransactionAtomic(
    userId: string,
    tx: TransactionRecord
  ): { transaction: TransactionRecord; updatedAccount: BankAccount | null } {
    const nowIso = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db
        .prepare(
          `INSERT OR REPLACE INTO transactions (
             id, user_id, merchant, category, account_id, type, amount, date, note, cleared, reference_code, created_at_iso
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          tx.id,
          userId,
          tx.merchant,
          tx.category,
          tx.accountId,
          tx.type,
          tx.amount,
          tx.date,
          tx.note ?? '',
          tx.cleared ? 1 : 0,
          tx.referenceCode ?? null,
          nowIso
        );

      const delta = computeBalanceDelta(tx, 1);
      this.db
        .prepare(
          `UPDATE accounts
           SET balance = ROUND((balance + ?) * 100.0) / 100.0,
               updated_at_iso = ?
           WHERE user_id = ? AND id = ?`
        )
        .run(delta, nowIso, userId, tx.accountId);

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }

    const updatedAccount =
      this.listAccounts(userId).find((a) => a.id === tx.accountId) ?? null;
    return { transaction: tx, updatedAccount };
  }

  public deleteTransactionAtomic(
    userId: string,
    txId: string
  ): { deleted: boolean; updatedAccount: BankAccount | null } {
    const existingRow = this.db
      .prepare('SELECT account_id, type, amount FROM transactions WHERE user_id = ? AND id = ?')
      .get(userId, txId) as
      | { account_id: string; type: TransactionRecord['type']; amount: number }
      | undefined;

    if (!existingRow) {
      return { deleted: false, updatedAccount: null };
    }

    const nowIso = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db
        .prepare('DELETE FROM transactions WHERE user_id = ? AND id = ?')
        .run(userId, txId);

      const delta = computeBalanceDelta(
        { type: existingRow.type, amount: Number(existingRow.amount) },
        -1
      );
      this.db
        .prepare(
          `UPDATE accounts
           SET balance = ROUND((balance + ?) * 100.0) / 100.0,
               updated_at_iso = ?
           WHERE user_id = ? AND id = ?`
        )
        .run(delta, nowIso, userId, existingRow.account_id);

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }

    const updatedAccount =
      this.listAccounts(userId).find((a) => a.id === existingRow.account_id) ?? null;
    return { deleted: true, updatedAccount };
  }

  public listBudgets(userId: string): BudgetEnvelope[] {
    const rows = this.db
      .prepare('SELECT * FROM budgets WHERE user_id = ? ORDER BY id ASC')
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      category: String(r.category) as BudgetEnvelope['category'],
      monthlyLimit: Number(r.monthly_limit),
      accent: String(r.accent) as BudgetEnvelope['accent'],
      description: String(r.description ?? ''),
    }));
  }

  public upsertBudget(userId: string, budget: BudgetEnvelope): BudgetEnvelope {
    this.db
      .prepare(
        `INSERT INTO budgets (id, user_id, category, monthly_limit, accent, description)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           category = excluded.category,
           monthly_limit = excluded.monthly_limit,
           accent = excluded.accent,
           description = excluded.description`
      )
      .run(
        budget.id,
        userId,
        budget.category,
        budget.monthlyLimit,
        budget.accent,
        budget.description
      );
    return budget;
  }

  public deleteBudget(userId: string, budgetId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM budgets WHERE user_id = ? AND id = ?')
      .run(userId, budgetId);
    return res.changes > 0;
  }

  public listGoals(userId: string): SavingsGoal[] {
    const rows = this.db
      .prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY id ASC')
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      kind: String(r.kind) as SavingsGoal['kind'],
      currentAmount: Number(r.current_amount),
      targetAmount: Number(r.target_amount),
      monthlyContribution: Number(r.monthly_contribution),
      targetDate: String(r.target_date),
      institution: String(r.institution),
      accent: String(r.accent) as SavingsGoal['accent'],
    }));
  }

  public upsertGoal(userId: string, goal: SavingsGoal): SavingsGoal {
    this.db
      .prepare(
        `INSERT INTO goals (
           id, user_id, title, kind, current_amount, target_amount,
           monthly_contribution, target_date, institution, accent
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           title = excluded.title,
           kind = excluded.kind,
           current_amount = excluded.current_amount,
           target_amount = excluded.target_amount,
           monthly_contribution = excluded.monthly_contribution,
           target_date = excluded.target_date,
           institution = excluded.institution,
           accent = excluded.accent`
      )
      .run(
        goal.id,
        userId,
        goal.title,
        goal.kind,
        goal.currentAmount,
        goal.targetAmount,
        goal.monthlyContribution,
        goal.targetDate,
        goal.institution,
        goal.accent
      );
    return goal;
  }

  public contributeToGoal(userId: string, goalId: string, amount: number): SavingsGoal | null {
    this.db
      .prepare(
        `UPDATE goals
         SET current_amount = ROUND((current_amount + ?) * 100.0) / 100.0
         WHERE user_id = ? AND id = ?`
      )
      .run(amount, userId, goalId);
    return this.listGoals(userId).find((g) => g.id === goalId) ?? null;
  }

  public deleteGoal(userId: string, goalId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM goals WHERE user_id = ? AND id = ?')
      .run(userId, goalId);
    return res.changes > 0;
  }

  public listBills(userId: string): RecurringBill[] {
    const rows = this.db
      .prepare('SELECT * FROM recurring_bills WHERE user_id = ? ORDER BY due_day ASC')
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      provider: String(r.provider),
      category: String(r.category) as RecurringBill['category'],
      accountId: String(r.account_id),
      amount: Number(r.amount),
      dueDay: Number(r.due_day),
      frequency: String(r.frequency) as RecurringBill['frequency'],
      paidForCurrentMonth: Boolean(r.paid_for_current_month),
      reference: String(r.reference),
      description: String(r.description ?? ''),
    }));
  }

  public upsertBill(userId: string, bill: RecurringBill): RecurringBill {
    this.db
      .prepare(
        `INSERT INTO recurring_bills (
           id, user_id, title, provider, category, account_id, amount,
           due_day, frequency, paid_for_current_month, reference, description
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           title = excluded.title,
           provider = excluded.provider,
           category = excluded.category,
           account_id = excluded.account_id,
           amount = excluded.amount,
           due_day = excluded.due_day,
           frequency = excluded.frequency,
           paid_for_current_month = excluded.paid_for_current_month,
           reference = excluded.reference,
           description = excluded.description`
      )
      .run(
        bill.id,
        userId,
        bill.title,
        bill.provider,
        bill.category,
        bill.accountId,
        bill.amount,
        bill.dueDay,
        bill.frequency,
        bill.paidForCurrentMonth ? 1 : 0,
        bill.reference,
        bill.description
      );
    return bill;
  }

  public deleteBill(userId: string, billId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM recurring_bills WHERE user_id = ? AND id = ?')
      .run(userId, billId);
    return res.changes > 0;
  }

  public replaceWorkspaceData(
    userId: string,
    data: {
      accounts: BankAccount[];
      transactions: TransactionRecord[];
      budgets: BudgetEnvelope[];
      goals: SavingsGoal[];
      bills: RecurringBill[];
    }
  ): void {
    const nowIso = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db.prepare('DELETE FROM accounts WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM budgets WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM goals WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM recurring_bills WHERE user_id = ?').run(userId);

      for (const acc of data.accounts) {
        this.upsertAccount(userId, acc);
      }
      for (const tx of data.transactions) {
        this.db
          .prepare(
            `INSERT INTO transactions (
               id, user_id, merchant, category, account_id, type, amount, date, note, cleared, reference_code, created_at_iso
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            tx.id,
            userId,
            tx.merchant,
            tx.category,
            tx.accountId,
            tx.type,
            tx.amount,
            tx.date,
            tx.note ?? '',
            tx.cleared ? 1 : 0,
            tx.referenceCode ?? null,
            nowIso
          );
      }
      for (const bud of data.budgets) {
        this.upsertBudget(userId, bud);
      }
      for (const goal of data.goals) {
        this.upsertGoal(userId, goal);
      }
      for (const bill of data.bills) {
        this.upsertBill(userId, bill);
      }
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  public resetWorkspace(userId: string): void {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db.prepare('DELETE FROM accounts WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM budgets WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM goals WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM recurring_bills WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM encrypted_vaults WHERE user_id = ?').run(userId);
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  // --- Encrypted Vault Snapshot Storage ---

  public saveEncryptedVault(userId: string, vault: StoredEncryptedVault): void {
    this.db
      .prepare(
        `INSERT INTO encrypted_vaults (user_id, payload_json, digest_sha256, synced_at_iso)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           payload_json = excluded.payload_json,
           digest_sha256 = excluded.digest_sha256,
           synced_at_iso = excluded.synced_at_iso`
      )
      .run(userId, JSON.stringify(vault), vault.digestSha256, vault.syncedAtIso);
  }

  public getEncryptedVault(userId: string): StoredEncryptedVault | null {
    const row = this.db
      .prepare('SELECT payload_json FROM encrypted_vaults WHERE user_id = ?')
      .get(userId) as { payload_json: string } | undefined;
    if (!row) return null;
    try {
      return JSON.parse(row.payload_json) as StoredEncryptedVault;
    } catch {
      return null;
    }
  }

  // --- Subscription & Paystack Billing Storage ---

  public getSubscription(userId: string): SubscriptionRecord {
    const row = this.db
      .prepare('SELECT * FROM subscriptions WHERE user_id = ?')
      .get(userId) as
      | {
          tier: SubscriptionRecord['tier'];
          status: SubscriptionRecord['status'];
          interval: SubscriptionRecord['interval'];
          paystack_customer_code: string | null;
          paystack_subscription_code: string | null;
          next_billing_date_iso: string | null;
          cancel_at_period_end: number;
          updated_at_iso: string;
        }
      | undefined;

    if (!row) {
      const user = this.getUserById(userId);
      if (isDeveloperAccount(user?.email)) {
        return {
          tier: 'pro',
          status: 'active',
          interval: 'annual',
          updatedAtIso: new Date().toISOString(),
        };
      }
      return {
        tier: 'free',
        status: 'none',
        interval: null,
        updatedAtIso: new Date().toISOString(),
      };
    }

    return {
      tier: row.tier,
      status: row.status,
      interval: row.interval,
      paystackCustomerCode: row.paystack_customer_code,
      paystackSubscriptionCode: row.paystack_subscription_code,
      nextBillingDateIso: row.next_billing_date_iso,
      cancelAtPeriodEnd: row.cancel_at_period_end === 1,
      updatedAtIso: row.updated_at_iso,
    };
  }

  public upsertSubscription(userId: string, patch: Partial<SubscriptionRecord>): SubscriptionRecord {
    const current = this.getSubscription(userId);
    const merged: SubscriptionRecord = {
      ...current,
      ...patch,
      updatedAtIso: patch.updatedAtIso || new Date().toISOString(),
    };

    this.db
      .prepare(
        `INSERT INTO subscriptions (
           user_id, tier, status, interval, paystack_customer_code,
           paystack_subscription_code, next_billing_date_iso, cancel_at_period_end, updated_at_iso
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           tier = excluded.tier,
           status = excluded.status,
           interval = excluded.interval,
           paystack_customer_code = excluded.paystack_customer_code,
           paystack_subscription_code = excluded.paystack_subscription_code,
           next_billing_date_iso = excluded.next_billing_date_iso,
           cancel_at_period_end = excluded.cancel_at_period_end,
           updated_at_iso = excluded.updated_at_iso`
      )
      .run(
        userId,
        merged.tier,
        merged.status,
        merged.interval ?? null,
        merged.paystackCustomerCode ?? null,
        merged.paystackSubscriptionCode ?? null,
        merged.nextBillingDateIso ?? null,
        merged.cancelAtPeriodEnd ? 1 : 0,
        merged.updatedAtIso
      );

    return merged;
  }

  public findUserIdForPaystack(customerCode?: string, email?: string): string | null {
    if (customerCode) {
      const subRow = this.db
        .prepare('SELECT user_id FROM subscriptions WHERE paystack_customer_code = ?')
        .get(customerCode) as { user_id: string } | undefined;
      if (subRow) return subRow.user_id;
    }
    if (email) {
      const user = this.getUserByEmail(email);
      if (user) return user.id;
    }
    return null;
  }

  public close(): void {
    this.db.close();
  }
}
