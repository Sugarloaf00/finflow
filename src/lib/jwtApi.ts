import type {
  BankAccount,
  BudgetEnvelope,
  EncryptedEnvelope,
  RecurringBill,
  SavingsGoal,
  TransactionRecord,
  VaultMeta,
} from '../types/finance';
import {
  appendFirestoreAudit,
  firebaseBeginTwoFactorSetup,
  firebaseConfirmTwoFactorSetup,
  firebaseDisableTwoFactor,
  firebaseFetchSecurityAudit,
  firebaseFetchTwoFactorStatus,
  firebaseLoginAccount,
  firebaseRefreshSession,
  firebaseRegenerateRecoveryCodes,
  firebaseRegisterAccount,
  firebaseRevokeSession,
  firebaseSaveUserPreferences,
  firebaseSyncEncryptedVault,
  firebaseVerifyTwoFactorLogin,
} from './firebaseBackend';

export type BackendMode = 'rest' | 'firebase';

let resolvedMode: BackendMode | null = null;
let modeProbePromise: Promise<BackendMode> | null = null;

function isFirebaseHostedOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith('.web.app') || host.endsWith('.firebaseapp.com');
}

export async function resolveBackendMode(): Promise<BackendMode> {
  if (resolvedMode) return resolvedMode;

  const envMode = import.meta.env.VITE_BACKEND_MODE as string | undefined;
  if (envMode === 'firebase' || envMode === 'rest') {
    resolvedMode = envMode;
    return resolvedMode;
  }

  // Fast-path on live Firebase Hosting: zero probe latency
  if (isFirebaseHostedOrigin()) {
    resolvedMode = 'firebase';
    return 'firebase';
  }

  if (modeProbePromise) return modeProbePromise;

  modeProbePromise = (async () => {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), 450);
    try {
      const res = await fetch('/api/health', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (res.ok && (res.headers.get('content-type') ?? '').includes('application/json')) {
        const body = (await res.json()) as { ok?: boolean };
        if (body?.ok) {
          resolvedMode = 'rest';
          return 'rest';
        }
      }
    } catch {
      // Static preview or offline -> fall back to Firebase serverless backend
    } finally {
      globalThis.clearTimeout(timer);
    }
    resolvedMode = 'firebase';
    return 'firebase';
  })();

  return modeProbePromise;
}

export function getCachedBackendMode(): BackendMode {
  return resolvedMode ?? (isFirebaseHostedOrigin() ? 'firebase' : 'rest');
}

export interface JwtUserProfile {
  id: string;
  email: string;
  name: string;
  avatarId?: string;
  theme?: 'light' | 'dark';
  twoFactorEnabled?: boolean;
}

export interface JwtSessionState {
  user: JwtUserProfile;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  jti: string;
}

export interface TwoFactorChallengeResponse {
  requiresTwoFactor: true;
  challengeToken: string;
  expiresAt: number;
  method: 'totp';
  maskedEmail: string;
}

export type LoginJwtResult =
  | TwoFactorChallengeResponse
  | (JwtSessionState & { requiresTwoFactor?: false });

export interface TwoFactorStatusResponse {
  enabled: boolean;
  enabledAtIso: string | null;
  recoveryCodesRemaining: number;
}

export interface TwoFactorSetupResponse {
  secretFormatted: string;
  secretRaw: string;
  otpauthUri: string;
  qrCodeDataUrl: string;
  periodSeconds: number;
  digits: number;
}

export interface TwoFactorConfirmResponse {
  enabled: boolean;
  enabledAtIso: string;
  recoveryCodes: string[];
  recoveryCodesRemaining: number;
}

export interface TwoFactorVerifyLoginResponse extends JwtSessionState {
  usedRecoveryCode: boolean;
  recoveryCodesRemaining: number;
}

export interface SecurityAuditEntry {
  id: string;
  timestampIso: string;
  event: string;
  userId: string;
  detail: string;
  jtiPrefix?: string;
}

export interface SecurityAuditResponse {
  user: JwtUserProfile;
  jti: string;
  expiresAt: number;
  twoFactorEnabled?: boolean;
  hasEncryptedBackup: boolean;
  lastSyncedAtIso: string | null;
  lastDigestSha256: string | null;
  auditLog: SecurityAuditEntry[];
}

export interface EncryptedVaultSyncPayload {
  meta: VaultMeta;
  accounts: EncryptedEnvelope[];
  transactions: EncryptedEnvelope[];
  budgets: EncryptedEnvelope[];
  goals: EncryptedEnvelope[];
}

export interface RestWorkspacePayload {
  preferences: {
    avatarId: string;
    theme: 'light' | 'dark';
    name: string;
    email: string;
  };
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  budgets: BudgetEnvelope[];
  goals: SavingsGoal[];
  bills: RecurringBill[];
}

async function computeSha256HexClient(rawText: string): Promise<string> {
  const bytes = new TextEncoder().encode(rawText);
  const digestBuffer = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digestBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errObj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    const message =
      typeof errObj?.error === 'string'
        ? errObj.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  if (!data || typeof data !== 'object') {
    throw new Error('Authentication server returned an unexpected response. Please try again.');
  }
  return data as T;
}

function assertValidJwtSession<T extends JwtSessionState>(data: T): T {
  if (
    !data ||
    typeof data.accessToken !== 'string' ||
    !data.accessToken ||
    !data.user ||
    typeof data.user.name !== 'string' ||
    typeof data.user.email !== 'string'
  ) {
    throw new Error('Invalid session payload received from server. Please try again.');
  }
  return data;
}

export async function registerJwtAccount(input: {
  name: string;
  email: string;
  password: string;
  avatarId?: string;
}): Promise<JwtSessionState> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseRegisterAccount(input);
  }
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return assertValidJwtSession(await parseJsonOrThrow<JwtSessionState>(res));
}

export async function loginJwtAccount(input: {
  email: string;
  password: string;
}): Promise<LoginJwtResult> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseLoginAccount(input);
  }
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const payload = await parseJsonOrThrow<LoginJwtResult>(res);
  if ('requiresTwoFactor' in payload && payload.requiresTwoFactor === true) {
    return payload;
  }
  return assertValidJwtSession(payload as JwtSessionState);
}

export async function verifyTwoFactorLogin(input: {
  challengeToken: string;
  code: string;
  useRecoveryCode?: boolean;
}): Promise<TwoFactorVerifyLoginResponse> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseVerifyTwoFactorLogin(input);
  }
  const res = await fetch('/api/auth/2fa/verify-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return assertValidJwtSession(await parseJsonOrThrow<TwoFactorVerifyLoginResponse>(res));
}

export async function fetchTwoFactorStatus(accessToken: string): Promise<TwoFactorStatusResponse> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseFetchTwoFactorStatus();
  }
  const res = await fetch('/api/auth/2fa/status', {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseJsonOrThrow<TwoFactorStatusResponse>(res);
}

export async function beginTwoFactorSetup(accessToken: string): Promise<TwoFactorSetupResponse> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseBeginTwoFactorSetup();
  }
  const res = await fetch('/api/auth/2fa/setup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return parseJsonOrThrow<TwoFactorSetupResponse>(res);
}

export async function confirmTwoFactorSetup(
  accessToken: string,
  code: string
): Promise<TwoFactorConfirmResponse> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseConfirmTwoFactorSetup(code);
  }
  const res = await fetch('/api/auth/2fa/confirm', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ code }),
  });
  return parseJsonOrThrow<TwoFactorConfirmResponse>(res);
}

export async function regenerateTwoFactorRecoveryCodes(
  accessToken: string,
  code: string
): Promise<{ recoveryCodes: string[]; recoveryCodesRemaining: number }> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseRegenerateRecoveryCodes(code);
  }
  const res = await fetch('/api/auth/2fa/recovery-codes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ code }),
  });
  return parseJsonOrThrow(res);
}

export async function disableTwoFactorAuth(
  accessToken: string,
  code: string
): Promise<TwoFactorStatusResponse> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseDisableTwoFactor(code);
  }
  const res = await fetch('/api/auth/2fa/disable', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ code }),
  });
  return parseJsonOrThrow<TwoFactorStatusResponse>(res);
}

export async function refreshJwtSession(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  jti: string;
}> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseRefreshSession();
  }
  const res = await fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  return parseJsonOrThrow(res);
}

export async function revokeJwtSession(accessToken: string, refreshToken: string): Promise<void> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    await firebaseRevokeSession();
    return;
  }
  const res = await fetch('/api/auth/logout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ refreshToken }),
  });
  await parseJsonOrThrow(res);
}

export async function fetchSecurityAudit(accessToken: string): Promise<SecurityAuditResponse> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseFetchSecurityAudit();
  }
  const res = await fetch('/api/security/audit', {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseJsonOrThrow<SecurityAuditResponse>(res);
}

export async function syncEncryptedVaultViaJwt(
  accessToken: string,
  payload: EncryptedVaultSyncPayload
): Promise<{ ok: boolean; syncedAtIso: string; digestSha256: string; envelopeCount: number }> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    return firebaseSyncEncryptedVault(payload);
  }
  const bodyString = JSON.stringify(payload);
  const digestHex = await computeSha256HexClient(bodyString);

  const res = await fetch('/api/vault/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Vault-Digest': digestHex,
    },
    body: bodyString,
  });
  return parseJsonOrThrow(res);
}

// --- Persistent Workspace REST Helpers (Used when BackendMode === 'rest') ---

export async function restFetchWorkspace(accessToken: string): Promise<RestWorkspacePayload | null> {
  const mode = await resolveBackendMode();
  if (mode !== 'rest') return null;
  const res = await fetch('/api/workspace', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  return parseJsonOrThrow<RestWorkspacePayload>(res);
}

export async function restSavePreferences(
  accessToken: string | null,
  patch: { avatarId?: string; theme?: 'light' | 'dark' }
): Promise<void> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    await firebaseSaveUserPreferences(patch);
    return;
  }
  if (!accessToken) return;
  await fetch('/api/preferences', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(patch),
  }).catch(() => {});
}

export async function restCreateAccount(accessToken: string, account: BankAccount): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch('/api/accounts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(account),
  });
}

export async function restDeleteAccount(accessToken: string, accountId: string): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch(`/api/accounts/${encodeURIComponent(accountId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export async function restCreateTransaction(
  accessToken: string,
  tx: TransactionRecord
): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch('/api/transactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(tx),
  });
}

export async function restDeleteTransaction(accessToken: string, txId: string): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch(`/api/transactions/${encodeURIComponent(txId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export async function restUpsertBudget(accessToken: string, budget: BudgetEnvelope): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch(`/api/budgets/${encodeURIComponent(budget.id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(budget),
  });
}

export async function restCreateGoal(accessToken: string, goal: SavingsGoal): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch('/api/goals', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(goal),
  });
}

export async function restContributeGoal(
  accessToken: string,
  goalId: string,
  amount: number
): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch(`/api/goals/${encodeURIComponent(goalId)}/contribute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ amount }),
  });
}

export async function restPayBill(accessToken: string, bill: RecurringBill): Promise<void> {
  const mode = await resolveBackendMode();
  if (mode === 'firebase') {
    if (bill.id) {
      await appendFirestoreAudit(
        'self',
        'WORKSPACE_MUTATION',
        `Paid recurring debit order: ${bill.title}`
      ).catch(() => {});
    }
    return;
  }
  await fetch(`/api/bills/${encodeURIComponent(bill.id)}/pay`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export async function restSyncWorkspaceBulk(
  accessToken: string,
  data: {
    accounts: BankAccount[];
    transactions: TransactionRecord[];
    budgets: BudgetEnvelope[];
    goals: SavingsGoal[];
    bills: RecurringBill[];
  }
): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch('/api/workspace/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(data),
  });
}

export async function restResetWorkspace(accessToken: string): Promise<void> {
  if ((await resolveBackendMode()) !== 'rest') return;
  await fetch('/api/workspace/reset', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}
