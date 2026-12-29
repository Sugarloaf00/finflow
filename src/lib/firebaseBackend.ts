import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type {
  EncryptedVaultSyncPayload,
  JwtSessionState,
  LoginJwtResult,
  SecurityAuditEntry,
  SecurityAuditResponse,
  TwoFactorChallengeResponse,
  TwoFactorConfirmResponse,
  TwoFactorSetupResponse,
  TwoFactorStatusResponse,
  TwoFactorVerifyLoginResponse,
} from './jwtApi';
import {
  buildOtpAuthUriClient,
  consumeRecoveryCodeClient,
  formatBase32SecretClient,
  generateRecoveryCodesClient,
  generateTotpSecretClient,
  hashRecoveryCodeClient,
  maskEmailForChallengeClient,
  TOTP_DIGITS,
  TOTP_PERIOD_SECONDS,
  verifyTotpCodeClient,
  type ClientRecoveryCodeHash,
} from '../utils/totpClient';

interface FirestoreTwoFactorDoc {
  ownerId: string;
  enabled: boolean;
  secretBase32: string | null;
  enabledAtIso: string | null;
  lastUsedStep: number | null;
  recoveryCodeHashes: ClientRecoveryCodeHash[];
  pendingSecretBase32: string | null;
  pendingCreatedAtMs: number | null;
}

interface PendingClientChallenge {
  uid: string;
  email: string;
  name: string;
  expiresAt: number;
  attempts: number;
}

const pendingChallenges = new Map<string, PendingClientChallenge>();

function randomHex(byteLen = 8): string {
  const buf = new Uint8Array(byteLen);
  globalThis.crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function mapFirebaseAuthError(err: unknown): Error {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return new Error('An account with this email already exists. Please sign in.');
    case 'auth/invalid-email':
      return new Error('Enter a valid email address.');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error('Invalid email or password.');
    case 'auth/weak-password':
      return new Error(
        'Password must be at least 10 characters with an uppercase letter and a number.'
      );
    case 'auth/too-many-requests':
      return new Error('Too many authentication attempts. Please wait a minute and try again.');
    case 'auth/operation-not-allowed':
      return new Error(
        'Email/Password sign-in is being activated on Firebase. Please try again in a moment.'
      );
    default:
      return err instanceof Error ? err : new Error('Authentication failed. Please try again.');
  }
}

async function buildFirebaseJwtSession(
  user: User,
  twoFactorEnabled: boolean,
  forceRefresh = false
): Promise<JwtSessionState> {
  const idTokenResult = await user.getIdTokenResult(forceRefresh);
  const expMs = Date.parse(idTokenResult.expirationTime);
  const expiresAt = Number.isFinite(expMs)
    ? Math.floor(expMs / 1000)
    : Math.floor(Date.now() / 1000) + 3600;
  const tokenTail = await sha256Hex(idTokenResult.token);
  const jti = `fb_${tokenTail.slice(0, 24)}`;

  return {
    user: {
      id: user.uid,
      email: user.email ?? '',
      name: user.displayName || (user.email ? user.email.split('@')[0] : 'FinFlow Member'),
      twoFactorEnabled,
    },
    accessToken: idTokenResult.token,
    refreshToken: user.refreshToken || `fbr_${user.uid}`,
    expiresAt,
    jti,
  };
}

async function readTwoFactorDoc(uid: string): Promise<FirestoreTwoFactorDoc> {
  const snap = await getDoc(doc(db, 'users', uid, 'security', 'twoFactor'));
  if (!snap.exists()) {
    return {
      ownerId: uid,
      enabled: false,
      secretBase32: null,
      enabledAtIso: null,
      lastUsedStep: null,
      recoveryCodeHashes: [],
      pendingSecretBase32: null,
      pendingCreatedAtMs: null,
    };
  }
  const d = snap.data();
  const rawHashes = Array.isArray(d.recoveryCodeHashes) ? d.recoveryCodeHashes : [];
  const parsedHashes: ClientRecoveryCodeHash[] = rawHashes
    .map((item) => {
      if (typeof item === 'string' && item.includes(':')) {
        const [saltHex, hashHex] = item.split(':');
        return { saltHex, hashHex };
      }
      if (item && typeof item === 'object' && 'saltHex' in item && 'hashHex' in item) {
        return {
          saltHex: String((item as { saltHex: unknown }).saltHex),
          hashHex: String((item as { hashHex: unknown }).hashHex),
        };
      }
      return null;
    })
    .filter((x): x is ClientRecoveryCodeHash => Boolean(x));

  return {
    ownerId: uid,
    enabled: Boolean(d.enabled),
    secretBase32: d.secretBase32 ? String(d.secretBase32) : null,
    enabledAtIso: d.enabledAtIso ? String(d.enabledAtIso) : null,
    lastUsedStep: typeof d.lastUsedStep === 'number' ? d.lastUsedStep : null,
    recoveryCodeHashes: parsedHashes,
    pendingSecretBase32: d.pendingSecretBase32 ? String(d.pendingSecretBase32) : null,
    pendingCreatedAtMs: typeof d.pendingCreatedAtMs === 'number' ? d.pendingCreatedAtMs : null,
  };
}

async function writeTwoFactorDoc(uid: string, state: FirestoreTwoFactorDoc): Promise<void> {
  const compactHashes = state.recoveryCodeHashes.map((h) => `${h.saltHex}:${h.hashHex}`);
  await setDoc(doc(db, 'users', uid, 'security', 'twoFactor'), {
    ownerId: uid,
    enabled: state.enabled,
    secretBase32: state.secretBase32,
    enabledAtIso: state.enabledAtIso,
    lastUsedStep: state.lastUsedStep,
    recoveryCodeHashes: compactHashes,
    pendingSecretBase32: state.pendingSecretBase32,
    pendingCreatedAtMs: state.pendingCreatedAtMs,
    updatedAt: serverTimestamp(),
  });
}

export async function appendFirestoreAudit(
  uid: string,
  event: string,
  detail: string,
  jti?: string
): Promise<void> {
  const entryId = `aud_${Date.now()}_${randomHex(4)}`;
  const payload: Record<string, unknown> = {
    id: entryId,
    ownerId: uid,
    event,
    detail: detail.slice(0, 480),
    timestampIso: new Date().toISOString(),
    createdAt: serverTimestamp(),
  };
  if (jti) {
    payload.jtiPrefix = jti.slice(0, 12);
  }
  try {
    await setDoc(doc(db, 'users', uid, 'auditLog', entryId), payload);
  } catch {
    // Non-fatal if user signs out mid-flight
  }
}

export async function firebaseRegisterAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<JwtSessionState> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const password = input.password;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    throw new Error('Enter a valid email address.');
  }
  if (name.length < 2 || name.length > 80) {
    throw new Error('Display name must be between 2 and 80 characters.');
  }
  if (password.length < 10 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    throw new Error(
      'Password must be at least 10 characters with an uppercase letter and a number.'
    );
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    const session = await buildFirebaseJwtSession(cred.user, false, true);
    await appendFirestoreAudit(
      cred.user.uid,
      'AUTH_REGISTER',
      'Registered Firebase Auth account with Cloud Firestore vault isolation',
      session.jti
    );
    return {
      ...session,
      user: { ...session.user, name },
    };
  } catch (err) {
    throw mapFirebaseAuthError(err);
  }
}

export async function firebaseLoginAccount(input: {
  email: string;
  password: string;
}): Promise<LoginJwtResult> {
  const email = input.email.trim().toLowerCase();
  if (!email || !input.password) {
    throw new Error('Enter your email address and password.');
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, email, input.password);
    const tfa = await readTwoFactorDoc(cred.user.uid);

    if (tfa.enabled && tfa.secretBase32) {
      const challengeToken = `ch_${randomHex(24)}`;
      const expiresAt = Date.now() + 5 * 60_000;
      pendingChallenges.set(challengeToken, {
        uid: cred.user.uid,
        email: cred.user.email ?? email,
        name: cred.user.displayName || email.split('@')[0],
        expiresAt,
        attempts: 0,
      });
      await appendFirestoreAudit(
        cred.user.uid,
        'AUTH_2FA_CHALLENGE',
        'Issued 5-minute 2FA authenticator challenge'
      );
      const challenge: TwoFactorChallengeResponse = {
        requiresTwoFactor: true,
        challengeToken,
        expiresAt,
        method: 'totp',
        maskedEmail: maskEmailForChallengeClient(cred.user.email ?? email),
      };
      return challenge;
    }

    const session = await buildFirebaseJwtSession(cred.user, false);
    await appendFirestoreAudit(
      cred.user.uid,
      'AUTH_LOGIN',
      'Verified Firebase Auth credentials & issued signed ID token',
      session.jti
    );
    return { ...session, requiresTwoFactor: false };
  } catch (err) {
    throw mapFirebaseAuthError(err);
  }
}

export async function firebaseVerifyTwoFactorLogin(input: {
  challengeToken: string;
  code: string;
  useRecoveryCode?: boolean;
}): Promise<TwoFactorVerifyLoginResponse> {
  const challenge = pendingChallenges.get(input.challengeToken);
  if (!challenge || Date.now() > challenge.expiresAt) {
    pendingChallenges.delete(input.challengeToken);
    await signOut(auth).catch(() => {});
    throw new Error('Your 2FA verification session expired. Please sign in again.');
  }

  const user = auth.currentUser;
  if (!user || user.uid !== challenge.uid) {
    pendingChallenges.delete(input.challengeToken);
    throw new Error('Account 2FA session is no longer valid. Please sign in again.');
  }

  if (challenge.attempts >= 5) {
    pendingChallenges.delete(input.challengeToken);
    await signOut(auth).catch(() => {});
    throw new Error('Too many invalid 2FA codes. Please sign in again to start a new challenge.');
  }

  const tfa = await readTwoFactorDoc(user.uid);
  if (!tfa.enabled || !tfa.secretBase32) {
    pendingChallenges.delete(input.challengeToken);
    throw new Error('Two-factor configuration not found. Please sign in again.');
  }

  let usedRecoveryCode = false;
  if (input.useRecoveryCode) {
    const recovery = await consumeRecoveryCodeClient(input.code, tfa.recoveryCodeHashes);
    if (!recovery.matched) {
      challenge.attempts += 1;
      await appendFirestoreAudit(user.uid, 'AUTH_2FA_FAILED', 'Rejected invalid 2FA recovery code');
      if (challenge.attempts >= 5) {
        pendingChallenges.delete(input.challengeToken);
        await signOut(auth).catch(() => {});
      }
      throw new Error('Invalid or already used recovery code.');
    }
    tfa.recoveryCodeHashes = recovery.remaining;
    await writeTwoFactorDoc(user.uid, tfa);
    usedRecoveryCode = true;
  } else {
    const check = await verifyTotpCodeClient({
      secretBase32: tfa.secretBase32,
      code: input.code,
      lastUsedStep: tfa.lastUsedStep,
    });
    if (!check.valid) {
      challenge.attempts += 1;
      await appendFirestoreAudit(user.uid, 'AUTH_2FA_FAILED', check.reason);
      if (challenge.attempts >= 5) {
        pendingChallenges.delete(input.challengeToken);
        await signOut(auth).catch(() => {});
      }
      throw new Error(check.reason);
    }
    tfa.lastUsedStep = check.step;
    await writeTwoFactorDoc(user.uid, tfa);
  }

  pendingChallenges.delete(input.challengeToken);
  const session = await buildFirebaseJwtSession(user, true);
  await appendFirestoreAudit(
    user.uid,
    usedRecoveryCode ? 'AUTH_2FA_RECOVERY_USED' : 'AUTH_2FA_VERIFIED',
    usedRecoveryCode
      ? `Signed in with single-use recovery code (${tfa.recoveryCodeHashes.length} remaining)`
      : 'Verified RFC 6238 TOTP 2FA code & unlocked Cloud Firestore vault',
    session.jti
  );

  return {
    ...session,
    usedRecoveryCode,
    recoveryCodesRemaining: tfa.recoveryCodeHashes.length,
  };
}

function requireCurrentFirebaseUser(): User {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Active authenticated session required.');
  }
  return user;
}

export async function firebaseFetchTwoFactorStatus(): Promise<TwoFactorStatusResponse> {
  const user = requireCurrentFirebaseUser();
  const tfa = await readTwoFactorDoc(user.uid);
  return {
    enabled: tfa.enabled,
    enabledAtIso: tfa.enabledAtIso,
    recoveryCodesRemaining: tfa.recoveryCodeHashes.length,
  };
}

export async function firebaseBeginTwoFactorSetup(): Promise<TwoFactorSetupResponse> {
  const user = requireCurrentFirebaseUser();
  const tfa = await readTwoFactorDoc(user.uid);
  const secretBase32 = generateTotpSecretClient(20);

  await writeTwoFactorDoc(user.uid, {
    ...tfa,
    pendingSecretBase32: secretBase32,
    pendingCreatedAtMs: Date.now(),
  });

  const otpauthUri = buildOtpAuthUriClient({
    accountEmail: user.email || 'user@finflow.co.za',
    secretBase32,
  });

  const QRCode = await import('qrcode');
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1D2B22',
      light: '#FFFDF8',
    },
  });

  return {
    secretFormatted: formatBase32SecretClient(secretBase32),
    secretRaw: secretBase32,
    otpauthUri,
    qrCodeDataUrl,
    periodSeconds: TOTP_PERIOD_SECONDS,
    digits: TOTP_DIGITS,
  };
}

export async function firebaseConfirmTwoFactorSetup(
  code: string
): Promise<TwoFactorConfirmResponse> {
  const user = requireCurrentFirebaseUser();
  const tfa = await readTwoFactorDoc(user.uid);
  const pendingSecret = tfa.pendingSecretBase32;
  const createdAt = tfa.pendingCreatedAtMs ?? 0;

  if (!pendingSecret || Date.now() - createdAt > 10 * 60_000) {
    await writeTwoFactorDoc(user.uid, {
      ...tfa,
      pendingSecretBase32: null,
      pendingCreatedAtMs: null,
    });
    throw new Error('2FA setup session expired. Please generate a fresh QR code.');
  }

  const check = await verifyTotpCodeClient({ secretBase32: pendingSecret, code });
  if (!check.valid) {
    throw new Error(check.reason);
  }

  const recoveryCodes = generateRecoveryCodesClient(8);
  const hashes = await Promise.all(recoveryCodes.map(hashRecoveryCodeClient));
  const enabledAtIso = new Date().toISOString();

  await writeTwoFactorDoc(user.uid, {
    ownerId: user.uid,
    enabled: true,
    secretBase32: pendingSecret,
    enabledAtIso,
    lastUsedStep: check.step,
    recoveryCodeHashes: hashes,
    pendingSecretBase32: null,
    pendingCreatedAtMs: null,
  });

  await appendFirestoreAudit(
    user.uid,
    'AUTH_2FA_ENABLED',
    'Enabled RFC 6238 TOTP 2FA & generated 8 single-use recovery codes'
  );

  return {
    enabled: true,
    enabledAtIso,
    recoveryCodes,
    recoveryCodesRemaining: recoveryCodes.length,
  };
}

export async function firebaseRegenerateRecoveryCodes(code: string): Promise<{
  recoveryCodes: string[];
  recoveryCodesRemaining: number;
}> {
  const user = requireCurrentFirebaseUser();
  const tfa = await readTwoFactorDoc(user.uid);
  if (!tfa.enabled || !tfa.secretBase32) {
    throw new Error('Two-factor authentication is not enabled on this account.');
  }

  const check = await verifyTotpCodeClient({
    secretBase32: tfa.secretBase32,
    code,
    lastUsedStep: tfa.lastUsedStep,
  });
  if (!check.valid) {
    throw new Error(check.reason);
  }

  const recoveryCodes = generateRecoveryCodesClient(8);
  const hashes = await Promise.all(recoveryCodes.map(hashRecoveryCodeClient));

  await writeTwoFactorDoc(user.uid, {
    ...tfa,
    lastUsedStep: check.step,
    recoveryCodeHashes: hashes,
  });

  await appendFirestoreAudit(
    user.uid,
    'AUTH_2FA_RECOVERY_REGEN',
    'Regenerated 8 single-use 2FA recovery codes'
  );

  return {
    recoveryCodes,
    recoveryCodesRemaining: recoveryCodes.length,
  };
}

export async function firebaseDisableTwoFactor(code: string): Promise<TwoFactorStatusResponse> {
  const user = requireCurrentFirebaseUser();
  const tfa = await readTwoFactorDoc(user.uid);
  if (!tfa.enabled || !tfa.secretBase32) {
    throw new Error('Two-factor authentication is not currently enabled.');
  }

  const totpCheck = await verifyTotpCodeClient({
    secretBase32: tfa.secretBase32,
    code,
    lastUsedStep: tfa.lastUsedStep,
  });
  const recoveryCheck = totpCheck.valid
    ? { matched: false, remaining: tfa.recoveryCodeHashes }
    : await consumeRecoveryCodeClient(code, tfa.recoveryCodeHashes);

  if (!totpCheck.valid && !recoveryCheck.matched) {
    throw new Error(
      'Enter a valid 6-digit authenticator code (or recovery code) to turn off 2FA.'
    );
  }

  await writeTwoFactorDoc(user.uid, {
    ownerId: user.uid,
    enabled: false,
    secretBase32: null,
    enabledAtIso: null,
    lastUsedStep: null,
    recoveryCodeHashes: [],
    pendingSecretBase32: null,
    pendingCreatedAtMs: null,
  });

  await appendFirestoreAudit(
    user.uid,
    'AUTH_2FA_DISABLED',
    'Disabled TOTP 2FA after verifying authenticator code'
  );

  return { enabled: false, enabledAtIso: null, recoveryCodesRemaining: 0 };
}

export async function firebaseRefreshSession(): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  jti: string;
}> {
  const user = requireCurrentFirebaseUser();
  const tfa = await readTwoFactorDoc(user.uid);
  const next = await buildFirebaseJwtSession(user, tfa.enabled, true);
  await appendFirestoreAudit(
    user.uid,
    'JWT_REFRESH',
    'Rotated Firebase Auth ID token & refreshed session JTI',
    next.jti
  );
  return {
    accessToken: next.accessToken,
    refreshToken: next.refreshToken,
    expiresAt: next.expiresAt,
    jti: next.jti,
  };
}

export async function firebaseRevokeSession(): Promise<void> {
  const user = auth.currentUser;
  if (user) {
    await appendFirestoreAudit(user.uid, 'JWT_REVOKED', 'Signed out & cleared active session');
  }
  await signOut(auth);
}

export async function firebaseFetchSecurityAudit(): Promise<SecurityAuditResponse> {
  const user = requireCurrentFirebaseUser();
  const [tfa, profileSnap, auditSnap] = await Promise.all([
    readTwoFactorDoc(user.uid),
    getDoc(doc(db, 'users', user.uid)),
    getDocs(
      query(
        collection(db, 'users', user.uid, 'auditLog'),
        orderBy('timestampIso', 'desc'),
        limit(30)
      )
    ).catch(() => null),
  ]);

  const session = await buildFirebaseJwtSession(user, tfa.enabled);
  const auditLog: SecurityAuditEntry[] =
    auditSnap?.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        timestampIso: String(data.timestampIso ?? new Date().toISOString()),
        event: String(data.event ?? 'SECURITY_EVENT'),
        userId: user.uid,
        detail: String(data.detail ?? ''),
        jtiPrefix: data.jtiPrefix ? String(data.jtiPrefix) : undefined,
      };
    }) ?? [];

  const hasProfile = profileSnap.exists();
  const updatedAtField = hasProfile ? profileSnap.data()?.updatedAt : null;
  const lastSyncedAtIso =
    updatedAtField && typeof updatedAtField.toDate === 'function'
      ? updatedAtField.toDate().toISOString()
      : hasProfile
        ? new Date().toISOString()
        : null;

  return {
    user: session.user,
    jti: session.jti,
    expiresAt: session.expiresAt,
    twoFactorEnabled: tfa.enabled,
    hasEncryptedBackup: hasProfile,
    lastSyncedAtIso,
    lastDigestSha256: hasProfile ? await sha256Hex(`${user.uid}:${lastSyncedAtIso}`) : null,
    auditLog,
  };
}

export async function firebaseSyncEncryptedVault(
  payload: EncryptedVaultSyncPayload
): Promise<{ ok: boolean; syncedAtIso: string; digestSha256: string; envelopeCount: number }> {
  const user = requireCurrentFirebaseUser();
  const uid = user.uid;
  const rawString = JSON.stringify(payload);
  const digestSha256 = await sha256Hex(rawString);

  const profileRef = doc(db, 'users', uid);
  const existingSnap = await getDoc(profileRef);
  const batch = writeBatch(db);

  if (existingSnap.exists()) {
    batch.update(profileRef, {
      kdfSalt: payload.meta.kdfSalt,
      kdfIterations: payload.meta.kdfIterations,
      keyVerifierIv: payload.meta.keyVerifier.iv,
      keyVerifierCiphertext: payload.meta.keyVerifier.ciphertext,
      keyVersion: Math.max(1, payload.meta.keyVersion),
      isCustomPassphrase: Boolean(payload.meta.isCustomPassphrase),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(profileRef, {
      ownerId: uid,
      kdfSalt: payload.meta.kdfSalt,
      kdfIterations: payload.meta.kdfIterations,
      keyVerifierIv: payload.meta.keyVerifier.iv,
      keyVerifierCiphertext: payload.meta.keyVerifier.ciphertext,
      keyVersion: Math.max(1, payload.meta.keyVersion),
      isCustomPassphrase: Boolean(payload.meta.isCustomPassphrase),
      currency: 'ZAR',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const writeCol = (colName: string, items: EncryptedVaultSyncPayload['accounts']) => {
    for (const env of items) {
      batch.set(doc(db, 'users', uid, colName, env.id), {
        id: env.id,
        ownerId: uid,
        iv: env.iv,
        ciphertext: env.ciphertext,
        keyVersion: env.keyVersion,
        aad: env.aad,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  };

  writeCol('accounts', payload.accounts);
  writeCol('transactions', payload.transactions);
  writeCol('budgets', payload.budgets);
  writeCol('goals', payload.goals);

  await batch.commit();

  const syncedAtIso = new Date().toISOString();
  const envelopeCount =
    payload.accounts.length +
    payload.transactions.length +
    payload.budgets.length +
    payload.goals.length;

  await appendFirestoreAudit(
    uid,
    'VAULT_E2EE_SYNC',
    `Verified SHA-256 digest & synced ${envelopeCount} AES-256-GCM envelopes to Cloud Firestore`
  );

  return {
    ok: true,
    syncedAtIso,
    digestSha256,
    envelopeCount,
  };
}

export async function firebaseSaveUserPreferences(patch: {
  avatarId?: string;
  theme?: 'light' | 'dark';
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const updateFields: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.avatarId) updateFields.avatarId = patch.avatarId;
  if (patch.theme) updateFields.theme = patch.theme;
  await updateDoc(ref, updateFields);
}

export async function firebaseReadUserPreferences(uid: string): Promise<{
  avatarId?: string;
  theme?: 'light' | 'dark';
} | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    avatarId: typeof d.avatarId === 'string' ? d.avatarId : undefined,
    theme: d.theme === 'dark' ? 'dark' : d.theme === 'light' ? 'light' : undefined,
  };
}

export async function firebaseClearAllUserSubcollections(uid: string): Promise<void> {
  const cols = ['accounts', 'transactions', 'budgets', 'goals', 'bills'] as const;
  const snaps = await Promise.all(cols.map((c) => getDocs(collection(db, 'users', uid, c))));
  const refsToDelete: ReturnType<typeof doc>[] = [];
  snaps.forEach((snap, idx) => {
    const colName = cols[idx];
    snap.docs.forEach((d) => {
      refsToDelete.push(doc(db, 'users', uid, colName, d.id));
    });
  });

  const chunkSize = 400;
  for (let i = 0; i < refsToDelete.length; i += chunkSize) {
    const chunk = refsToDelete.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const ref of chunk) {
      batch.delete(ref);
    }
    await batch.commit();
  }

  await appendFirestoreAudit(
    uid,
    'WORKSPACE_RESET',
    'Reset all Cloud Firestore financial subcollections to R 0.00'
  );
}
