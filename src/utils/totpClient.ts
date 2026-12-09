/**
 * Browser-Compatible Pure Web Crypto RFC 6238 / RFC 4226 TOTP & Single-Use Recovery Code Engine.
 * Mirrors server/totp.ts 1:1 using globalThis.crypto.subtle (HMAC-SHA1 & HMAC-SHA256)
 * so 2FA QR enrollment, 6-digit verification, replay protection, and recovery codes
 * work identically on serverless Firebase Hosting as on the Node/SQLite server.
 */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
export const TOTP_ISSUER = 'FinFlow';

export interface ClientRecoveryCodeHash {
  saltHex: string;
  hashHex: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function base32EncodeBytes(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < bytes.length; i += 1) {
    value = (value << 8) | bytes[i];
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

export function base32DecodeBytes(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, '');
  if (!cleaned) {
    throw new Error('Base32 secret cannot be empty.');
  }

  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character: ${cleaned[i]}`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(out);
}

export function generateTotpSecretClient(byteLength = 20): string {
  const random = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(random);
  return base32EncodeBytes(random);
}

export function formatBase32SecretClient(secretBase32: string): string {
  const cleaned = secretBase32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  return cleaned.match(/.{1,4}/g)?.join(' ') ?? cleaned;
}

export function buildOtpAuthUriClient(params: {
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

export async function generateHotpCodeClient(
  secretKey: Uint8Array,
  counter: number,
  digits = TOTP_DIGITS
): Promise<string> {
  const counterBytes = new Uint8Array(8);
  const view = new DataView(counterBytes.buffer);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    secretKey as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, counterBytes);
  const hmac = new Uint8Array(sig);

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binaryCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = 10 ** digits;
  return String(binaryCode % mod).padStart(digits, '0');
}

export async function generateTotpCodeClient(
  secretBase32: string,
  timestampMs = Date.now(),
  periodSeconds = TOTP_PERIOD_SECONDS,
  digits = TOTP_DIGITS
): Promise<string> {
  const key = base32DecodeBytes(secretBase32);
  const step = Math.floor(timestampMs / 1000 / periodSeconds);
  return generateHotpCodeClient(key, step, digits);
}

export async function verifyTotpCodeClient(params: {
  secretBase32: string;
  code: string;
  timestampMs?: number;
  window?: number;
  lastUsedStep?: number | null;
}): Promise<{ valid: true; step: number } | { valid: false; reason: string }> {
  const normalized = typeof params.code === 'string' ? params.code.replace(/[\s-]+/g, '') : '';
  if (!/^\d{6}$/.test(normalized)) {
    return { valid: false, reason: 'Enter a valid 6-digit verification code.' };
  }

  let key: Uint8Array;
  try {
    key = base32DecodeBytes(params.secretBase32);
  } catch {
    return { valid: false, reason: 'Invalid authenticator configuration.' };
  }

  const timestampMs = params.timestampMs ?? Date.now();
  const window = params.window ?? 1;
  const currentStep = Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS);

  let matchedStep: number | null = null;
  for (let delta = -window; delta <= window; delta += 1) {
    const candidateStep = currentStep + delta;
    if (candidateStep < 0) continue;
    const expected = await generateHotpCodeClient(key, candidateStep, TOTP_DIGITS);
    if (constantTimeEqualStrings(normalized, expected)) {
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

export function generateRecoveryCodesClient(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const bytes = new Uint8Array(8);
    globalThis.crypto.getRandomValues(bytes);
    let raw = '';
    for (let j = 0; j < 8; j += 1) {
      raw += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
  }
  return codes;
}

export function normalizeRecoveryCodeClient(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

async function hmacSha256Hex(keyString: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(keyString),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, enc.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

export async function hashRecoveryCodeClient(code: string): Promise<ClientRecoveryCodeHash> {
  const normalized = normalizeRecoveryCodeClient(code);
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);
  const saltHex = bytesToHex(salt);
  const hashHex = await hmacSha256Hex(saltHex, normalized);
  return { saltHex, hashHex };
}

export async function consumeRecoveryCodeClient(
  input: string,
  storedHashes: ClientRecoveryCodeHash[]
): Promise<{ matched: boolean; remaining: ClientRecoveryCodeHash[] }> {
  const normalized = normalizeRecoveryCodeClient(input);
  if (normalized.length !== 8) {
    return { matched: false, remaining: storedHashes };
  }

  let matchedIndex = -1;
  for (let i = 0; i < storedHashes.length; i += 1) {
    const entry = storedHashes[i];
    const computedHex = await hmacSha256Hex(entry.saltHex, normalized);
    if (constantTimeEqualStrings(computedHex, entry.hashHex)) {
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

export function maskEmailForChallengeClient(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  if (local.length <= 2) return `${local[0] ?? '*'}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, Math.max(2, local.length - 2)))}@${domain}`;
}
