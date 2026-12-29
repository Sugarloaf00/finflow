import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { GoogleGenAI } from '@google/genai';
import { ALL_EXPENSE_CATEGORIES } from './src/utils/finance.ts';
import {
  createEmptyTwoFactorState,
  FinFlowDatabase,
  type AuditEventName,
  type AuditLogEntry,
  type StoredEncryptedEnvelope,
} from './server/db.ts';
import {
  ACCESS_TOKEN_TTL_SEC,
  hashPasswordScrypt,
  isValidBase64Ciphertext,
  type JwtClaims,
  REFRESH_TOKEN_TTL_SEC,
  resolveJwtSecret,
  signJwt,
  verifyJwt,
  verifyPasswordScrypt,
  verifyPayloadDigest,
} from './server/security.ts';
import {
  buildOtpAuthUri,
  consumeRecoveryCode,
  formatBase32Secret,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  maskEmailForChallenge,
  TOTP_DIGITS,
  TOTP_PERIOD_SECONDS,
  verifyTotpCode,
} from './server/totp.ts';
import {
  SEED_ACCOUNTS,
  SEED_BUDGETS,
  SEED_GOALS,
  SEED_RECURRING_BILLS,
  SEED_TRANSACTIONS,
} from './src/data/saSeedData.ts';
import {
  fetchPaystackManageLink,
  initializePaystackCheckout,
  mapPaystackWebhookEvent,
  verifyPaystackSignature,
} from './server/paystack.ts';
import { FINFLOW_PLANS, type BillingInterval } from './src/config/subscriptionPlans.ts';
import type {
  BankAccount,
  BudgetEnvelope,
  RecurringBill,
  SavingsGoal,
  TransactionRecord,
} from './src/types/finance.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DIST_DIR = path.resolve(__dirname, 'dist');
const DIST_INDEX_PATH = path.join(DIST_DIR, 'index.html');

interface PendingTwoFactorChallenge {
  userId: string;
  expiresAt: number;
  attempts: number;
}

interface AuthenticatedRequest extends Request {
  jwtClaims?: JwtClaims;
  rawBodyString?: string;
}

function validateEnvelopeArray(items: unknown, maxItems = 300): items is StoredEncryptedEnvelope[] {
  if (!Array.isArray(items) || items.length > maxItems) return false;
  return items.every(
    (item) =>
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) &&
      isValidBase64Ciphertext(item.iv, 12, 64) &&
      isValidBase64Ciphertext(item.ciphertext, 16, 16384) &&
      typeof item.keyVersion === 'number' &&
      item.keyVersion >= 1 &&
      typeof item.aad === 'string' &&
      item.aad.length <= 256
  );
}

export interface CreateAppOptions {
  dbPath?: string;
  skipFrontendMiddleware?: boolean;
  jwtSecretOverride?: string;
}

export async function createApp(options: CreateAppOptions = {}) {
  const store = new FinFlowDatabase(options.dbPath);
  const jwtSecret =
    options.jwtSecretOverride ||
    (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 32
      ? process.env.JWT_SECRET.trim()
      : store.getOrCreateJwtSecret(() => resolveJwtSecret(undefined)));

  const twoFactorChallenges = new Map<string, PendingTwoFactorChallenge>();
  const rateBucket = new Map<string, { count: number; windowStart: number }>();

  function rateLimitAuth(req: Request, res: Response, next: NextFunction) {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const windowMs = 60_000;
    const maxRequests = 60;
    const entry = rateBucket.get(ip);
    if (!entry || now - entry.windowStart > windowMs) {
      rateBucket.set(ip, { count: 1, windowStart: now });
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > maxRequests) {
      res.status(429).json({ error: 'Too many authentication requests. Please wait a minute.' });
      return;
    }
    next();
  }

  function appendAudit(
    userId: string,
    event: AuditEventName,
    detail: string,
    jti?: string
  ): AuditLogEntry {
    return store.appendAudit({
      id: `aud_${crypto.randomBytes(6).toString('hex')}`,
      timestampIso: new Date().toISOString(),
      event,
      userId,
      detail,
      jtiPrefix: jti ? jti.slice(0, 8) : undefined,
    });
  }

  function requireBearerJwt(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Authorization Bearer token.' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const verified = verifyJwt(token, jwtSecret, {
      expectedType: 'access',
    });
    if (!verified.valid) {
      res.status(401).json({ error: `Unauthorized: ${verified.reason}` });
      return;
    }
    if (store.isJtiRevoked(verified.claims.jti)) {
      res.status(401).json({ error: 'Unauthorized: Token has been revoked' });
      return;
    }
    req.jwtClaims = verified.claims;
    next();
  }

  const app = express();
  app.disable('x-powered-by');
  app.locals.store = store;

  // Banking-level HTTP security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    next();
  });

  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as AuthenticatedRequest).rawBodyString = buf.toString('utf8');
      },
    })
  );

  // --- API: Health & Backend Discovery ---
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'node-sqlite',
      service: 'finflow-za-backend',
      timestampIso: new Date().toISOString(),
    });
  });

  // --- API: Live South African SARS Tax & Regulatory Rules (Hot-Reloaded from config/sa-tax-rules.json) ---
  app.get('/api/config/sa-tax-rules', (_req, res) => {
    try {
      const rulesPath = path.resolve(__dirname, 'config', 'sa-tax-rules.json');
      const raw = fs.readFileSync(rulesPath, 'utf8');
      res.setHeader('Content-Type', 'application/json');
      res.send(raw);
    } catch {
      res.status(500).json({ error: 'Unable to load SARS tax rules config.' });
    }
  });

  // --- API: Security Posture ---
  app.get('/api/security/status', (_req, res) => {
    res.json({
      protocol: 'AES-256-GCM + HS256 JWT + RFC 6238 TOTP 2FA + SHA-256 Digest + SQLite WAL',
      jwtIssuer: 'randvault-za-auth',
      accessTokenTtlSeconds: ACCESS_TOKEN_TTL_SEC,
      refreshTokenTtlSeconds: REFRESH_TOKEN_TTL_SEC,
      passwordKdf: 'scrypt (N=16384, r=8, p=1)',
      clientVaultKdf: 'PBKDF2-HMAC-SHA256 (310,000 rounds)',
      twoFactorProtocol: 'TOTP RFC 6238 (SHA-1, 6 digits, 30s) + Single-Use Recovery Codes',
      zeroKnowledgeEnforced: true,
      persistentStorage: 'SQLite WAL',
    });
  });

  // --- API: Register Banking Session Account ---
  app.post('/api/auth/register', rateLimitAuth, (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const avatarId =
      typeof req.body?.avatarId === 'string' && req.body.avatarId.length <= 64
        ? req.body.avatarId
        : 'pebbles_penguin';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Display name must be between 2 and 80 characters.' });
      return;
    }
    if (password.length < 10 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      res.status(400).json({
        error: 'Password must be at least 10 characters with an uppercase letter and a number.',
      });
      return;
    }
    if (store.getUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const user = store.createUser({
      id: `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
      email,
      name,
      passwordHash: hashPasswordScrypt(password),
      avatarId,
      createdAtIso: new Date().toISOString(),
    });

    const access = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'access' },
      jwtSecret,
      ACCESS_TOKEN_TTL_SEC
    );
    const refresh = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'refresh' },
      jwtSecret,
      REFRESH_TOKEN_TTL_SEC
    );

    appendAudit(
      user.id,
      'AUTH_REGISTER',
      'Registered persistent scrypt-hashed banking account',
      access.claims.jti
    );

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarId: user.avatarId,
        theme: user.theme,
        twoFactorEnabled: user.twoFactor.enabled,
      },
      accessToken: access.token,
      refreshToken: refresh.token,
      expiresAt: access.claims.exp,
      jti: access.claims.jti,
    });
  });

  // --- API: Login (Password -> Optional RFC 6238 TOTP 2FA Challenge) ---
  app.post('/api/auth/login', rateLimitAuth, (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const user = store.getUserByEmail(email);
    if (!user || !verifyPasswordScrypt(password, user.passwordHash)) {
      if (user) {
        appendAudit(user.id, 'AUTH_LOGIN_FAILED', 'Rejected invalid credentials');
      }
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.twoFactor.enabled && user.twoFactor.secretBase32) {
      const challengeToken = crypto.randomBytes(32).toString('base64url');
      const expiresAt = Date.now() + 5 * 60_000;
      twoFactorChallenges.set(challengeToken, {
        userId: user.id,
        expiresAt,
        attempts: 0,
      });
      appendAudit(user.id, 'AUTH_2FA_CHALLENGE', 'Issued 5-minute 2FA authenticator challenge');
      res.json({
        requiresTwoFactor: true,
        challengeToken,
        expiresAt,
        method: 'totp',
        maskedEmail: maskEmailForChallenge(user.email),
      });
      return;
    }

    const access = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'access' },
      jwtSecret,
      ACCESS_TOKEN_TTL_SEC
    );
    const refresh = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'refresh' },
      jwtSecret,
      REFRESH_TOKEN_TTL_SEC
    );

    appendAudit(user.id, 'AUTH_LOGIN', 'Issued fresh HS256 JWT pair', access.claims.jti);

    res.json({
      requiresTwoFactor: false,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarId: user.avatarId,
        theme: user.theme,
        twoFactorEnabled: false,
      },
      accessToken: access.token,
      refreshToken: refresh.token,
      expiresAt: access.claims.exp,
      jti: access.claims.jti,
    });
  });

  // --- API: Verify 2FA Login Challenge ---
  app.post('/api/auth/2fa/verify-login', rateLimitAuth, (req: Request, res: Response) => {
    const challengeToken =
      typeof req.body?.challengeToken === 'string' ? req.body.challengeToken.trim() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const useRecoveryCode = Boolean(req.body?.useRecoveryCode);

    const challenge = twoFactorChallenges.get(challengeToken);
    if (!challenge || Date.now() > challenge.expiresAt) {
      twoFactorChallenges.delete(challengeToken);
      res.status(401).json({
        error: 'Your 2FA verification session expired. Please sign in again.',
      });
      return;
    }

    const user = store.getUserById(challenge.userId);
    if (!user || !user.twoFactor.enabled || !user.twoFactor.secretBase32) {
      twoFactorChallenges.delete(challengeToken);
      res
        .status(401)
        .json({ error: 'Account 2FA session is no longer valid. Please sign in again.' });
      return;
    }

    if (challenge.attempts >= 5) {
      twoFactorChallenges.delete(challengeToken);
      res.status(429).json({
        error: 'Too many invalid 2FA codes. Please sign in again to start a new challenge.',
      });
      return;
    }

    let usedRecoveryCode = false;
    const nextTwoFactor = { ...user.twoFactor };

    if (useRecoveryCode) {
      const recovery = consumeRecoveryCode(code, user.twoFactor.recoveryCodeHashes);
      if (!recovery.matched) {
        challenge.attempts += 1;
        appendAudit(user.id, 'AUTH_2FA_FAILED', 'Rejected invalid 2FA recovery code');
        if (challenge.attempts >= 5) {
          twoFactorChallenges.delete(challengeToken);
        }
        res.status(401).json({ error: 'Invalid or already used recovery code.' });
        return;
      }
      nextTwoFactor.recoveryCodeHashes = recovery.remaining;
      store.saveTwoFactorState(user.id, nextTwoFactor);
      usedRecoveryCode = true;
    } else {
      const check = verifyTotpCode({
        secretBase32: user.twoFactor.secretBase32,
        code,
        lastUsedStep: user.twoFactor.lastUsedStep,
      });
      if (!check.valid) {
        challenge.attempts += 1;
        appendAudit(user.id, 'AUTH_2FA_FAILED', check.reason);
        if (challenge.attempts >= 5) {
          twoFactorChallenges.delete(challengeToken);
        }
        res.status(401).json({ error: check.reason });
        return;
      }
      nextTwoFactor.lastUsedStep = check.step;
      store.saveTwoFactorState(user.id, nextTwoFactor);
    }

    twoFactorChallenges.delete(challengeToken);

    const access = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'access' },
      jwtSecret,
      ACCESS_TOKEN_TTL_SEC
    );
    const refresh = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'refresh' },
      jwtSecret,
      REFRESH_TOKEN_TTL_SEC
    );

    appendAudit(
      user.id,
      usedRecoveryCode ? 'AUTH_2FA_RECOVERY_USED' : 'AUTH_2FA_VERIFIED',
      usedRecoveryCode
        ? `Signed in with single-use recovery code (${nextTwoFactor.recoveryCodeHashes.length} remaining)`
        : 'Verified RFC 6238 TOTP 2FA code & issued HS256 JWT pair',
      access.claims.jti
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarId: user.avatarId,
        theme: user.theme,
        twoFactorEnabled: true,
      },
      accessToken: access.token,
      refreshToken: refresh.token,
      expiresAt: access.claims.exp,
      jti: access.claims.jti,
      usedRecoveryCode,
      recoveryCodesRemaining: nextTwoFactor.recoveryCodeHashes.length,
    });
  });

  // --- API: Authenticated 2FA Status ---
  app.get('/api/auth/2fa/status', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    const user = store.getUserById(claims.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({
      enabled: user.twoFactor.enabled,
      enabledAtIso: user.twoFactor.enabledAtIso,
      recoveryCodesRemaining: user.twoFactor.recoveryCodeHashes.length,
    });
  });

  // --- API: Start 2FA Authenticator Setup ---
  app.post(
    '/api/auth/2fa/setup',
    requireBearerJwt,
    rateLimitAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const claims = req.jwtClaims!;
      const user = store.getUserById(claims.sub);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const secretBase32 = generateTotpSecret(20);
      store.saveTwoFactorState(user.id, {
        ...user.twoFactor,
        pendingSecretBase32: secretBase32,
        pendingCreatedAtMs: Date.now(),
      });

      const otpauthUri = buildOtpAuthUri({
        accountEmail: user.email,
        secretBase32,
      });

      const qrCodeDataUrl = await QRCode.toDataURL(otpauthUri, {
        width: 220,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#1D2B22',
          light: '#FFFDF8',
        },
      });

      res.json({
        secretFormatted: formatBase32Secret(secretBase32),
        secretRaw: secretBase32,
        otpauthUri,
        qrCodeDataUrl,
        periodSeconds: TOTP_PERIOD_SECONDS,
        digits: TOTP_DIGITS,
      });
    }
  );

  // --- API: Confirm & Activate 2FA Setup ---
  app.post(
    '/api/auth/2fa/confirm',
    requireBearerJwt,
    rateLimitAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const claims = req.jwtClaims!;
      const user = store.getUserById(claims.sub);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const pendingSecret = user.twoFactor.pendingSecretBase32;
      const createdAt = user.twoFactor.pendingCreatedAtMs ?? 0;
      if (!pendingSecret || Date.now() - createdAt > 10 * 60_000) {
        store.saveTwoFactorState(user.id, {
          ...user.twoFactor,
          pendingSecretBase32: null,
          pendingCreatedAtMs: null,
        });
        res.status(400).json({
          error: '2FA setup session expired. Please generate a fresh QR code.',
        });
        return;
      }

      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      const check = verifyTotpCode({ secretBase32: pendingSecret, code });
      if (!check.valid) {
        res.status(400).json({ error: check.reason });
        return;
      }

      const recoveryCodes = generateRecoveryCodes(8);
      const enabledAtIso = new Date().toISOString();

      store.saveTwoFactorState(user.id, {
        enabled: true,
        secretBase32: pendingSecret,
        enabledAtIso,
        lastUsedStep: check.step,
        recoveryCodeHashes: recoveryCodes.map(hashRecoveryCode),
        pendingSecretBase32: null,
        pendingCreatedAtMs: null,
      });

      appendAudit(
        user.id,
        'AUTH_2FA_ENABLED',
        'Enabled RFC 6238 TOTP 2FA & generated 8 recovery codes',
        claims.jti
      );

      res.json({
        enabled: true,
        enabledAtIso,
        recoveryCodes,
        recoveryCodesRemaining: recoveryCodes.length,
      });
    }
  );

  // --- API: Regenerate Single-Use Recovery Codes ---
  app.post(
    '/api/auth/2fa/recovery-codes',
    requireBearerJwt,
    rateLimitAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const claims = req.jwtClaims!;
      const user = store.getUserById(claims.sub);
      if (!user || !user.twoFactor.enabled || !user.twoFactor.secretBase32) {
        res
          .status(400)
          .json({ error: 'Two-factor authentication is not enabled on this account.' });
        return;
      }

      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      const check = verifyTotpCode({
        secretBase32: user.twoFactor.secretBase32,
        code,
        lastUsedStep: user.twoFactor.lastUsedStep,
      });
      if (!check.valid) {
        res.status(401).json({ error: check.reason });
        return;
      }

      const recoveryCodes = generateRecoveryCodes(8);
      store.saveTwoFactorState(user.id, {
        ...user.twoFactor,
        lastUsedStep: check.step,
        recoveryCodeHashes: recoveryCodes.map(hashRecoveryCode),
      });

      appendAudit(
        user.id,
        'AUTH_2FA_RECOVERY_REGEN',
        'Regenerated 8 single-use 2FA recovery codes',
        claims.jti
      );

      res.json({
        recoveryCodes,
        recoveryCodesRemaining: recoveryCodes.length,
      });
    }
  );

  // --- API: Disable 2FA ---
  app.post(
    '/api/auth/2fa/disable',
    requireBearerJwt,
    rateLimitAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const claims = req.jwtClaims!;
      const user = store.getUserById(claims.sub);
      if (!user || !user.twoFactor.enabled || !user.twoFactor.secretBase32) {
        res.status(400).json({ error: 'Two-factor authentication is not currently enabled.' });
        return;
      }

      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      const totpCheck = verifyTotpCode({
        secretBase32: user.twoFactor.secretBase32,
        code,
        lastUsedStep: user.twoFactor.lastUsedStep,
      });
      const recoveryCheck = totpCheck.valid
        ? { matched: false, remaining: user.twoFactor.recoveryCodeHashes }
        : consumeRecoveryCode(code, user.twoFactor.recoveryCodeHashes);

      if (!totpCheck.valid && !recoveryCheck.matched) {
        res.status(401).json({
          error:
            'Enter a valid 6-digit authenticator code (or recovery code) to turn off 2FA.',
        });
        return;
      }

      store.saveTwoFactorState(user.id, createEmptyTwoFactorState());
      appendAudit(
        user.id,
        'AUTH_2FA_DISABLED',
        'Disabled TOTP 2FA after verifying authenticator code',
        claims.jti
      );

      res.json({ enabled: false, enabledAtIso: null, recoveryCodesRemaining: 0 });
    }
  );

  // --- API: Rotate Refresh & Access JWT ---
  app.post('/api/auth/refresh', rateLimitAuth, (req: Request, res: Response) => {
    const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    const verified = verifyJwt(refreshToken, jwtSecret, {
      expectedType: 'refresh',
    });
    if (!verified.valid) {
      res.status(401).json({ error: `Refresh rejected: ${verified.reason}` });
      return;
    }
    if (store.isJtiRevoked(verified.claims.jti)) {
      res.status(401).json({ error: 'Refresh rejected: Token has been revoked' });
      return;
    }

    const user = store.getUserById(verified.claims.sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }

    store.revokeJti(verified.claims.jti, verified.claims.exp);

    const nextAccess = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'access' },
      jwtSecret,
      ACCESS_TOKEN_TTL_SEC
    );
    const nextRefresh = signJwt(
      { sub: user.id, email: user.email, name: user.name, typ: 'refresh' },
      jwtSecret,
      REFRESH_TOKEN_TTL_SEC
    );

    appendAudit(
      user.id,
      'JWT_REFRESH',
      'Rotated HS256 JWT & revoked prior refresh JTI',
      nextAccess.claims.jti
    );

    res.json({
      accessToken: nextAccess.token,
      refreshToken: nextRefresh.token,
      expiresAt: nextAccess.claims.exp,
      jti: nextAccess.claims.jti,
    });
  });

  // --- API: Revoke Active JWT & Logout ---
  app.post('/api/auth/logout', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    store.revokeJti(claims.jti, claims.exp);
    const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    if (refreshToken) {
      const refCheck = verifyJwt(refreshToken, jwtSecret, { expectedType: 'refresh' });
      if (refCheck.valid && refCheck.claims.sub === claims.sub) {
        store.revokeJti(refCheck.claims.jti, refCheck.claims.exp);
      }
    }
    appendAudit(claims.sub, 'JWT_REVOKED', 'Revoked active JWT session tokens', claims.jti);
    res.json({ ok: true });
  });

  // --- API: Verify Current JWT Session & Read Audit Trail ---
  app.get('/api/security/audit', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    const user = store.getUserById(claims.sub);
    const entries = store.listAuditLogs(claims.sub);
    const vault = store.getEncryptedVault(claims.sub);
    res.json({
      user: {
        id: claims.sub,
        email: claims.email,
        name: claims.name,
        twoFactorEnabled: Boolean(user?.twoFactor.enabled),
      },
      jti: claims.jti,
      expiresAt: claims.exp,
      twoFactorEnabled: Boolean(user?.twoFactor.enabled),
      hasEncryptedBackup: Boolean(vault),
      lastSyncedAtIso: vault?.syncedAtIso ?? null,
      lastDigestSha256: vault?.digestSha256 ?? null,
      auditLog: entries,
    });
  });

  // =========================================================================
  // FULL PERSISTENT FINANCIAL REST API (Accounts, Transactions, Budgets, Goals, Bills)
  // =========================================================================

  app.get('/api/workspace', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const user = store.getUserById(userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    res.json({
      preferences: {
        avatarId: user.avatarId,
        theme: user.theme,
        name: user.name,
        email: user.email,
      },
      accounts: store.listAccounts(userId),
      transactions: store.listTransactions(userId),
      budgets: store.listBudgets(userId),
      goals: store.listGoals(userId),
      bills: store.listBills(userId),
      encryptedVault: store.getEncryptedVault(userId),
    });
  });

  app.put('/api/preferences', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const avatarId =
      typeof req.body?.avatarId === 'string' && req.body.avatarId.length <= 64
        ? req.body.avatarId
        : undefined;
    const theme =
      req.body?.theme === 'dark' ? 'dark' : req.body?.theme === 'light' ? 'light' : undefined;
    const name =
      typeof req.body?.name === 'string' && req.body.name.trim().length >= 2
        ? req.body.name.trim().slice(0, 80)
        : undefined;

    store.updateUserPreferences(userId, { avatarId, theme, name });
    const updated = store.getUserById(userId);
    res.json({
      ok: true,
      preferences: {
        avatarId: updated?.avatarId ?? 'pebbles_penguin',
        theme: updated?.theme ?? 'light',
        name: updated?.name ?? '',
      },
    });
  });

  // --- Accounts CRUD ---
  app.get('/api/accounts', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    res.json({ accounts: store.listAccounts(req.jwtClaims!.sub) });
  });

  app.post('/api/accounts', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Account name is required (1–80 characters).' });
      return;
    }
    const account: BankAccount = {
      id:
        typeof body.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(body.id)
          ? body.id
          : `acc_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      name,
      bank: body.bank || 'fnb',
      kind: body.kind || 'cheque',
      last4: typeof body.last4 === 'string' ? body.last4.slice(-4).padStart(4, '0') : '0000',
      balance: Number.isFinite(Number(body.balance)) ? Number(body.balance) : 0,
      creditLimit:
        body.creditLimit != null && Number.isFinite(Number(body.creditLimit))
          ? Number(body.creditLimit)
          : undefined,
      interestRate:
        body.interestRate != null && Number.isFinite(Number(body.interestRate))
          ? Number(body.interestRate)
          : undefined,
      accentColor: body.accentColor || 'green',
      updatedAtIso: new Date().toISOString(),
    };
    store.upsertAccount(userId, account);
    appendAudit(userId, 'WORKSPACE_MUTATION', `Saved bank account "${account.name}"`, req.jwtClaims!.jti);
    res.status(201).json({ account });
  });

  app.put('/api/accounts/:id', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const id = String(req.params.id);
    const existing = store.listAccounts(userId).find((a) => a.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const body = req.body ?? {};
    const updated: BankAccount = {
      ...existing,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
      balance: Number.isFinite(Number(body.balance)) ? Number(body.balance) : existing.balance,
      creditLimit:
        body.creditLimit !== undefined
          ? body.creditLimit === null
            ? undefined
            : Number(body.creditLimit)
          : existing.creditLimit,
      interestRate:
        body.interestRate !== undefined
          ? body.interestRate === null
            ? undefined
            : Number(body.interestRate)
          : existing.interestRate,
      accentColor: body.accentColor || existing.accentColor,
      updatedAtIso: new Date().toISOString(),
    };
    store.upsertAccount(userId, updated);
    res.json({ account: updated });
  });

  app.delete('/api/accounts/:id', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const deleted = store.deleteAccount(userId, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Transactions CRUD (Atomic Balance Sync) ---
  app.get('/api/transactions', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    res.json({ transactions: store.listTransactions(req.jwtClaims!.sub) });
  });

  app.post('/api/transactions', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const body = req.body ?? {};
    const merchant = typeof body.merchant === 'string' ? body.merchant.trim() : '';
    const amount = Number(body.amount);
    if (!merchant || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Valid merchant name and positive ZAR amount are required.' });
      return;
    }

    const tx: TransactionRecord = {
      id:
        typeof body.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(body.id)
          ? body.id
          : `tx_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      merchant,
      category: body.category || 'Groceries',
      accountId: String(body.accountId || ''),
      type: body.type === 'income' || body.type === 'transfer' ? body.type : 'expense',
      amount: Math.round(amount * 100) / 100,
      date:
        typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
          ? body.date
          : new Date().toISOString().slice(0, 10),
      note: typeof body.note === 'string' ? body.note.slice(0, 240) : '',
      cleared: body.cleared !== false,
      referenceCode:
        typeof body.referenceCode === 'string' && body.referenceCode.trim()
          ? body.referenceCode.trim().slice(0, 48)
          : undefined,
    };

    const result = store.addTransactionAtomic(userId, tx);
    res.status(201).json(result);
  });

  app.delete(
    '/api/transactions/:id',
    requireBearerJwt,
    (req: AuthenticatedRequest, res: Response) => {
      const userId = req.jwtClaims!.sub;
      const result = store.deleteTransactionAtomic(userId, String(req.params.id));
      if (!result.deleted) {
        res.status(404).json({ error: 'Transaction not found.' });
        return;
      }
      res.json({ ok: true, updatedAccount: result.updatedAccount });
    }
  );

  // --- Budgets CRUD ---
  app.get('/api/budgets', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    res.json({ budgets: store.listBudgets(req.jwtClaims!.sub) });
  });

  app.post('/api/budgets', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const body = req.body ?? {};
    const limit = Number(body.monthlyLimit);
    if (!body.category || !Number.isFinite(limit) || limit < 0) {
      res.status(400).json({ error: 'Valid category and monthly limit are required.' });
      return;
    }
    const budget: BudgetEnvelope = {
      id:
        typeof body.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(body.id)
          ? body.id
          : `bud_${Date.now()}`,
      category: body.category,
      monthlyLimit: Math.round(limit * 100) / 100,
      accent: body.accent || 'green',
      description: typeof body.description === 'string' ? body.description.slice(0, 200) : '',
    };
    store.upsertBudget(userId, budget);
    res.status(201).json({ budget });
  });

  app.put('/api/budgets/:id', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const id = String(req.params.id);
    const existing = store.listBudgets(userId).find((b) => b.id === id);
    const limit = Number(req.body?.monthlyLimit);
    if (!Number.isFinite(limit) || limit < 0) {
      res.status(400).json({ error: 'Monthly limit must be a non-negative number.' });
      return;
    }
    const budget: BudgetEnvelope = existing
      ? { ...existing, monthlyLimit: Math.round(limit * 100) / 100 }
      : {
          id,
          category: req.body?.category || 'Groceries',
          monthlyLimit: Math.round(limit * 100) / 100,
          accent: req.body?.accent || 'green',
          description: typeof req.body?.description === 'string' ? req.body.description : '',
        };
    store.upsertBudget(userId, budget);
    res.json({ budget });
  });

  app.delete('/api/budgets/:id', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const deleted = store.deleteBudget(req.jwtClaims!.sub, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Budget not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Savings Goals & SARS TFSA CRUD ---
  app.get('/api/goals', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    res.json({ goals: store.listGoals(req.jwtClaims!.sub) });
  });

  app.post('/api/goals', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const targetAmount = Number(body.targetAmount);
    if (!title || !Number.isFinite(targetAmount) || targetAmount <= 0) {
      res.status(400).json({ error: 'Valid goal title and target amount are required.' });
      return;
    }
    const goal: SavingsGoal = {
      id:
        typeof body.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(body.id)
          ? body.id
          : `goal_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      title,
      kind: body.kind || 'emergency',
      currentAmount: Number.isFinite(Number(body.currentAmount)) ? Number(body.currentAmount) : 0,
      targetAmount: Math.round(targetAmount * 100) / 100,
      monthlyContribution: Number.isFinite(Number(body.monthlyContribution))
        ? Number(body.monthlyContribution)
        : 0,
      targetDate: typeof body.targetDate === 'string' ? body.targetDate : '2027-12-31',
      institution:
        typeof body.institution === 'string' && body.institution.trim()
          ? body.institution.trim()
          : 'EasyEquities ZAR',
      accent: body.accent || 'green',
    };
    store.upsertGoal(userId, goal);
    res.status(201).json({ goal });
  });

  app.post(
    '/api/goals/:id/contribute',
    requireBearerJwt,
    (req: AuthenticatedRequest, res: Response) => {
      const userId = req.jwtClaims!.sub;
      const amount = Number(req.body?.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        res.status(400).json({ error: 'Contribution amount must be positive.' });
        return;
      }
      const updated = store.contributeToGoal(userId, String(req.params.id), amount);
      if (!updated) {
        res.status(404).json({ error: 'Savings goal not found.' });
        return;
      }
      res.json({ goal: updated });
    }
  );

  app.delete('/api/goals/:id', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const deleted = store.deleteGoal(req.jwtClaims!.sub, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Recurring Bills & Debit Orders CRUD ---
  app.get('/api/bills', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    res.json({ bills: store.listBills(req.jwtClaims!.sub) });
  });

  app.post('/api/bills', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const amount = Number(body.amount);
    if (!title || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Valid bill title and positive amount are required.' });
      return;
    }
    const bill: RecurringBill = {
      id:
        typeof body.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(body.id)
          ? body.id
          : `bill_${Date.now()}`,
      title,
      provider: typeof body.provider === 'string' ? body.provider : title,
      category: body.category || 'Utilities & Eskom',
      accountId: String(body.accountId || ''),
      amount: Math.round(amount * 100) / 100,
      dueDay: Math.min(31, Math.max(1, Number(body.dueDay) || 1)),
      frequency: body.frequency === 'Prepaid Top-Up' ? 'Prepaid Top-Up' : 'Monthly',
      paidForCurrentMonth: Boolean(body.paidForCurrentMonth),
      reference: typeof body.reference === 'string' ? body.reference : `REF-${Date.now()}`,
      description: typeof body.description === 'string' ? body.description : '',
    };
    store.upsertBill(userId, bill);
    res.status(201).json({ bill });
  });

  app.post('/api/bills/:id/pay', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const billId = String(req.params.id);
    const bill = store.listBills(userId).find((b) => b.id === billId);
    if (!bill) {
      res.status(404).json({ error: 'Recurring bill not found.' });
      return;
    }
    const updatedBill: RecurringBill = { ...bill, paidForCurrentMonth: true };
    store.upsertBill(userId, updatedBill);

    const tx: TransactionRecord = {
      id: `tx_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      merchant: `${bill.provider} — ${bill.title}`,
      category: bill.category,
      accountId: bill.accountId,
      type: 'expense',
      amount: bill.amount,
      date: new Date().toISOString().slice(0, 10),
      note: `Paid recurring debit order (${bill.reference})`,
      cleared: true,
      referenceCode: bill.reference,
    };
    const txRes = store.addTransactionAtomic(userId, tx);
    res.json({
      bill: updatedBill,
      transaction: txRes.transaction,
      updatedAccount: txRes.updatedAccount,
    });
  });

  // --- Bulk Seed / Sync / Reset ---
  app.post('/api/workspace/sync', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.jwtClaims!.sub;
    const body = req.body ?? {};
    store.replaceWorkspaceData(userId, {
      accounts: Array.isArray(body.accounts) ? body.accounts : [],
      transactions: Array.isArray(body.transactions) ? body.transactions : [],
      budgets: Array.isArray(body.budgets) ? body.budgets : [],
      goals: Array.isArray(body.goals) ? body.goals : [],
      bills: Array.isArray(body.bills) ? body.bills : [],
    });
    res.json({ ok: true });
  });

  app.post(
    '/api/workspace/seed-demo',
    requireBearerJwt,
    (req: AuthenticatedRequest, res: Response) => {
      const userId = req.jwtClaims!.sub;
      store.replaceWorkspaceData(userId, {
        accounts: SEED_ACCOUNTS,
        transactions: SEED_TRANSACTIONS,
        budgets: SEED_BUDGETS,
        goals: SEED_GOALS,
        bills: SEED_RECURRING_BILLS,
      });
      appendAudit(
        userId,
        'WORKSPACE_MUTATION',
        'Loaded South African demo portfolio into SQLite workspace',
        req.jwtClaims!.jti
      );
      res.json({
        accounts: store.listAccounts(userId),
        transactions: store.listTransactions(userId),
        budgets: store.listBudgets(userId),
        goals: store.listGoals(userId),
        bills: store.listBills(userId),
      });
    }
  );

  app.delete(
    '/api/workspace/reset',
    requireBearerJwt,
    (req: AuthenticatedRequest, res: Response) => {
      const userId = req.jwtClaims!.sub;
      store.resetWorkspace(userId);
      appendAudit(
        userId,
        'WORKSPACE_RESET',
        'Reset all workspace accounts, transactions, budgets, goals, and encrypted snapshots',
        req.jwtClaims!.jti
      );
      res.json({ ok: true });
    }
  );

  // --- API: AI Batch Transaction Categorization (Gemini 2.5 Flash + Graceful Local Fallback) ---
  app.post('/api/ai/categorize-transactions', rateLimitAuth, async (req: Request, res: Response) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      res.json({ mode: 'local-fallback', results: [] });
      return;
    }

    const items = rawItems
      .slice(0, 150)
      .filter(
        (item: unknown): item is {
          id: string;
          rawDescription: string;
          amount: number;
          type: 'expense' | 'income' | 'transfer';
          currentCategory?: string;
        } =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as { id?: unknown }).id === 'string' &&
              typeof (item as { rawDescription?: unknown }).rawDescription === 'string'
          )
      )
      .map((item: {
        id: string;
        rawDescription: string;
        amount: number;
        type: 'expense' | 'income' | 'transfer';
        currentCategory?: string;
      }) => ({
        id: item.id.slice(0, 120),
        rawDescription: item.rawDescription.slice(0, 120),
        amount: Number.isFinite(Number(item.amount)) ? Number(item.amount) : 0,
        type:
          item.type === 'income' || item.type === 'expense' || item.type === 'transfer'
            ? item.type
            : 'expense',
        currentCategory:
          typeof item.currentCategory === 'string' ? item.currentCategory.slice(0, 60) : '',
      }));

    if (items.length === 0) {
      res.json({ mode: 'local-fallback', results: [] });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.json({ mode: 'local-fallback', results: [] });
      return;
    }

    const allowedCategories = ALL_EXPENSE_CATEGORIES;
    const prompt = [
      'You are an expert South African and global personal finance transaction classifier.',
      'For each bank statement entry below, return a JSON array where every element has:',
      '{ "id": string, "merchant": string, "category": string, "type": "expense" | "income" | "transfer" }',
      `Strict rules:`,
      `- "category" MUST be exactly one of: ${allowedCategories.join(', ')}`,
      '- "merchant" must be a clean, human-readable merchant name (no POS prefixes, card numbers, terminal IDs, or ALL CAPS).',
      '- Use "transfer" for own-account/inter-account transfers and "Bank Fees & Transfers" for bank fees, ATM withdrawals, and transfers.',
      '- Use "Income & Salary" for salary, refunds, interest received, dividends, or incoming client payments.',
      '- Do NOT guess Groceries for non-food merchants. Use "Shopping & Retail" for clothing/electronics/online stores, "Subscriptions & Entertainment" for streaming/software/gym, and "Other Expenses" only if truly unclear.',
      'Return ONLY the JSON array.',
      'Transactions:',
      JSON.stringify(items),
    ].join('\n');

    try {
      const ai = new GoogleGenAI({ apiKey });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini categorization timeout')), 12_000)
      );
      const genPromise = ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
      const response = await Promise.race([genPromise, timeoutPromise]);
      const text = response.text?.trim() ?? '';
      if (!text) {
        res.json({ mode: 'local-fallback', results: [] });
        return;
      }

      const cleanedJson = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(cleanedJson);
      if (!Array.isArray(parsed)) {
        res.json({ mode: 'local-fallback', results: [] });
        return;
      }

      const validCategorySet = new Set<string>(allowedCategories);
      const results = parsed
        .filter(
          (entry: unknown): entry is {
            id: string;
            merchant?: string;
            category?: string;
            type?: string;
          } =>
            Boolean(entry && typeof entry === 'object' && typeof (entry as { id?: unknown }).id === 'string')
        )
        .map((entry) => {
          const validCategory =
            typeof entry.category === 'string' && validCategorySet.has(entry.category)
              ? entry.category
              : undefined;
          const validType =
            entry.type === 'expense' || entry.type === 'income' || entry.type === 'transfer'
              ? entry.type
              : undefined;
          const merchant =
            typeof entry.merchant === 'string' && entry.merchant.trim().length > 0
              ? entry.merchant.trim().slice(0, 80)
              : undefined;
          return { id: entry.id, merchant, category: validCategory, type: validType };
        })
        .filter((entry) => entry.category || entry.merchant || entry.type);

      res.json({ mode: 'gemini-ai', results });
    } catch {
      res.json({ mode: 'local-fallback', results: [] });
    }
  });

  // --- API: Zero-Knowledge Encrypted Vault Sync (AES-256-GCM Ciphertext + SHA-256 Digest) ---
  app.post('/api/vault/sync', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    const rawBody = req.rawBodyString ?? '';
    const digestHeader = String(req.headers['x-vault-digest'] || '');

    if (!verifyPayloadDigest(rawBody, digestHeader)) {
      res.status(400).json({
        error: 'Payload integrity check failed: X-Vault-Digest SHA-256 mismatch.',
      });
      return;
    }

    const meta = req.body?.meta;
    if (
      !meta ||
      typeof meta !== 'object' ||
      !isValidBase64Ciphertext(meta.kdfSalt, 16, 128) ||
      typeof meta.kdfIterations !== 'number' ||
      meta.kdfIterations < 100_000 ||
      !isValidBase64Ciphertext(meta.keyVerifier?.iv, 12, 64) ||
      !isValidBase64Ciphertext(meta.keyVerifier?.ciphertext, 16, 512) ||
      meta.currency !== 'ZAR'
    ) {
      res.status(400).json({ error: 'Invalid encrypted vault metadata schema.' });
      return;
    }

    const { accounts, transactions, budgets, goals } = req.body;
    if (
      !validateEnvelopeArray(accounts, 50) ||
      !validateEnvelopeArray(transactions, 2000) ||
      !validateEnvelopeArray(budgets, 50) ||
      !validateEnvelopeArray(goals, 50)
    ) {
      res.status(400).json({
        error:
          'Invalid encrypted envelope array. Only AES-256-GCM base64 envelopes are accepted.',
      });
      return;
    }

    const syncedAtIso = new Date().toISOString();
    store.saveEncryptedVault(claims.sub, {
      ownerId: claims.sub,
      meta: {
        kdfSalt: meta.kdfSalt,
        kdfIterations: meta.kdfIterations,
        keyVerifier: {
          iv: meta.keyVerifier.iv,
          ciphertext: meta.keyVerifier.ciphertext,
        },
        keyVersion: Number(meta.keyVersion || 1),
        isCustomPassphrase: Boolean(meta.isCustomPassphrase),
        currency: 'ZAR',
      },
      accounts,
      transactions,
      budgets,
      goals,
      digestSha256: digestHeader.toLowerCase(),
      syncedAtIso,
    });

    const totalCount = accounts.length + transactions.length + budgets.length + goals.length;
    appendAudit(
      claims.sub,
      'VAULT_E2EE_SYNC',
      `Verified SHA-256 digest & persisted ${totalCount} AES-256-GCM envelopes to SQLite`,
      claims.jti
    );

    res.json({
      ok: true,
      syncedAtIso,
      digestSha256: digestHeader.toLowerCase(),
      envelopeCount: totalCount,
    });
  });

  app.get('/api/vault/sync', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    const vault = store.getEncryptedVault(claims.sub);
    if (!vault) {
      res.status(404).json({ error: 'No encrypted vault snapshot synced yet.' });
      return;
    }
    appendAudit(
      claims.sub,
      'VAULT_E2EE_FETCH',
      'Delivered persistent encrypted vault snapshot',
      claims.jti
    );
    res.json(vault);
  });

  // --- Paystack Recurring Subscription Billing Endpoints ---

  app.get('/api/billing/subscription', requireBearerJwt, (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    const subscription = store.getSubscription(claims.sub);
    res.json({
      subscription,
      paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
      plans: FINFLOW_PLANS,
    });
  });

  app.post('/api/billing/checkout', requireBearerJwt, async (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    const rawInterval = req.body?.interval;
    const interval: BillingInterval = rawInterval === 'annual' ? 'annual' : 'monthly';
    const plan = FINFLOW_PLANS[interval];
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim() || '';

    if (!secretKey) {
      res.json({
        mode: 'setup_required',
        plan,
        message:
          'Paystack is ready to connect. Add PAYSTACK_SECRET_KEY, PAYSTACK_PLAN_MONTHLY, and PAYSTACK_PLAN_ANNUAL to your server environment to open live ZAR checkout.',
      });
      return;
    }

    const user = store.getUserById(claims.sub);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    const planCode =
      interval === 'annual'
        ? process.env.PAYSTACK_PLAN_ANNUAL?.trim()
        : process.env.PAYSTACK_PLAN_MONTHLY?.trim();
    const callbackUrl =
      process.env.PAYSTACK_CALLBACK_URL?.trim() ||
      `${req.protocol}://${req.get('host')}/?billing=success`;

    try {
      const session = await initializePaystackCheckout({
        secretKey,
        email: user.email,
        amountCents: plan.amountCents,
        planCode,
        userId: user.id,
        interval,
        callbackUrl,
      });
      appendAudit(
        user.id,
        'BILLING_CHECKOUT',
        `Initialized Paystack ${interval} subscription checkout (${plan.priceLabel})`,
        claims.jti
      );
      res.json({ mode: 'live', ...session });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to start Paystack checkout.',
      });
    }
  });

  app.post('/api/billing/manage-link', requireBearerJwt, async (req: AuthenticatedRequest, res: Response) => {
    const claims = req.jwtClaims!;
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim() || '';
    const sub = store.getSubscription(claims.sub);
    if (!secretKey || !sub.paystackSubscriptionCode) {
      res.status(400).json({
        error: 'No active Paystack subscription code found for this account yet.',
      });
      return;
    }
    try {
      const link = await fetchPaystackManageLink(secretKey, sub.paystackSubscriptionCode);
      res.json({ link });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to open Paystack billing portal.',
      });
    }
  });

  app.post('/api/billing/webhook', (req: AuthenticatedRequest, res: Response) => {
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim() || '';
    const signature = req.header('x-paystack-signature');
    const rawBody = req.rawBodyString ?? JSON.stringify(req.body ?? {});

    if (!verifyPaystackSignature(rawBody, signature, secretKey)) {
      res.status(401).json({ error: 'Invalid Paystack webhook signature.' });
      return;
    }

    const mapped = mapPaystackWebhookEvent(req.body);
    if (!mapped) {
      res.json({ ok: true, ignored: true });
      return;
    }

    const targetUserId =
      (mapped.userIdHint && store.getUserById(mapped.userIdHint)?.id) ||
      store.findUserIdForPaystack(mapped.customerCode, mapped.customerEmail);

    if (targetUserId) {
      store.upsertSubscription(targetUserId, mapped.patch);
      appendAudit(
        targetUserId,
        'BILLING_WEBHOOK',
        `Processed Paystack event ${mapped.event}`
      );
    }

    res.json({ ok: true, processed: Boolean(targetUserId), event: mapped.event });
  });

  if (!options.skipFrontendMiddleware) {
    const isExplicitDev =
      process.env.npm_lifecycle_event === 'dev' || process.env.NODE_ENV === 'development';
    const isProd =
      !isExplicitDev &&
      (process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start') &&
      fs.existsSync(DIST_INDEX_PATH);

    if (!isProd) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      app.use(express.static(DIST_DIR));
      app.get('*', (_req, res) => {
        res.sendFile(DIST_INDEX_PATH);
      });
    }
  }

  return app;
}

const isDirectEntry =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(
          `[FinFlow ZA] Persistent SQLite server + Banking API listening on http://localhost:${PORT}`
        );
      });
    })
    .catch((err) => {
      console.error('Failed to launch FinFlow server:', err);
      process.exit(1);
    });
}
