import crypto from 'node:crypto';

/**
 * Pure RFC 6238 / RFC 4226 Time-Based One-Time Password (TOTP) & Recovery Code Engine.
 * - Uses Node's built-in CSPRNG & HMAC-SHA1 with constant-time comparisons
 * - Enforces single-use time-step replay protection
 * - Supports standard Authenticator apps (Google Authenticator, Authy, 1Password, Apple Passwords)
 */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
export const TOTP_ISSUER = 'FinFlow';

export interface RecoveryCodeHash {
  saltHex: string;
  hashHex: string;
}

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i += 1) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, '');
  if (!cleaned) {
    throw new Error('Base32 secret cannot be empty.');
  }

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character: ${cleaned[i]}`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function generateTotpSecret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

export function formatBase32Secret(secretBase32: string): string {
  const cleaned = secretBase32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  return cleaned.match(/.{1,4}/g)?.join(' ') ?? cleaned;
}

export function buildOtpAuthUri(params: {
  issuer?: string;
  accountEmail: string;
  secretBase32: string;
}): string {
  const issuer = params.issuer ?? TOTP_ISSUER;
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(params.accountEmail)}`;
  const query = new URLSearchParams({
    secret: params.secretBase32.replace(/\s+/g, '').toUpperCase(),
    issuer,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

export function generateHotpCode(
  secretKey: Buffer,
  counter: number,
  digits = TOTP_DIGITS
): string {
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac('sha1', secretKey).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binaryCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = 10 ** digits;
  return String(binaryCode % mod).padStart(digits, '0');
}

export function generateTotpCode(
  secretBase32: string,
  timestampMs = Date.now(),
  periodSeconds = TOTP_PERIOD_SECONDS,
  digits = TOTP_DIGITS
): string {
  const key = base32Decode(secretBase32);
  const step = Math.floor(timestampMs / 1000 / periodSeconds);
  return generateHotpCode(key, step, digits);
}

export function verifyTotpCode(params: {
  secretBase32: string;
  code: string;
  timestampMs?: number;
  window?: number;
  lastUsedStep?: number | null;
}): { valid: true; step: number } | { valid: false; reason: string } {
  const normalized = typeof params.code === 'string' ? params.code.replace(/[\s-]+/g, '') : '';
  if (!/^\d{6}$/.test(normalized)) {
    return { valid: false, reason: 'Enter a valid 6-digit verification code.' };
  }

  let key: Buffer;
  try {
    key = base32Decode(params.secretBase32);
  } catch {
    return { valid: false, reason: 'Invalid authenticator configuration.' };
  }

  const timestampMs = params.timestampMs ?? Date.now();
  const window = params.window ?? 1;
  const currentStep = Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS);
  const inputBuf = Buffer.from(normalized, 'utf8');

  let matchedStep: number | null = null;
  for (let delta = -window; delta <= window; delta += 1) {
    const candidateStep = currentStep + delta;
    if (candidateStep < 0) continue;
    const expected = generateHotpCode(key, candidateStep, TOTP_DIGITS);
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (
      inputBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(inputBuf, expectedBuf)
    ) {
      matchedStep = candidateStep;
    }
  }

  if (matchedStep === null) {
    return { valid: false, reason: 'Invalid or expired 6-digit code. Please try again.' };
  }

  if (typeof params.lastUsedStep === 'number' && matchedStep <= params.lastUsedStep) {
    return {
      valid: false,
      reason: 'This 6-digit code was already used. Wait a few seconds for the next code.',
    };
  }

  return { valid: true, step: matchedStep };
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const bytes = crypto.randomBytes(8);
    let raw = '';
    for (let j = 0; j < 8; j += 1) {
      raw += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
  }
  return codes;
}

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function hashRecoveryCode(code: string): RecoveryCodeHash {
  const normalized = normalizeRecoveryCode(code);
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto
    .createHmac('sha256', saltHex)
    .update(normalized, 'utf8')
    .digest('hex');
  return { saltHex, hashHex };
}

export function consumeRecoveryCode(
  input: string,
  storedHashes: RecoveryCodeHash[]
): { matched: boolean; remaining: RecoveryCodeHash[] } {
  const normalized = normalizeRecoveryCode(input);
  if (normalized.length !== 8) {
    return { matched: false, remaining: storedHashes };
  }

  let matchedIndex = -1;
  for (let i = 0; i < storedHashes.length; i += 1) {
    const entry = storedHashes[i];
    const computedHex = crypto
      .createHmac('sha256', entry.saltHex)
      .update(normalized, 'utf8')
      .digest('hex');
    const a = Buffer.from(computedHex, 'hex');
    const b = Buffer.from(entry.hashHex, 'hex');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      matchedIndex = i;
    }
  }

  if (matchedIndex === -1) {
    return { matched: false, remaining: storedHashes };
  }

  return {
    matched: true,
    remaining: storedHashes.filter((_, idx) => idx !== matchedIndex),
  };
}

export function maskEmailForChallenge(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  if (local.length <= 2) return `${local[0] ?? '*'}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, Math.max(2, local.length - 2)))}@${domain}`;
}
