/**
 * Client-side Zero-Knowledge Cryptography Engine (Web Crypto API)
 * Protocol: PBKDF2-HMAC-SHA256 (310,000 iterations) -> AES-256-GCM (96-bit random IV, 128-bit auth tag)
 * All sensitive financial payloads are authenticated with Additional Authenticated Data (AAD)
 * binding ownerId, collection, and recordId to prevent cross-document ciphertext swapping.
 */

export const PBKDF2_DEFAULT_ITERATIONS = 310_000;
export const AES_KEY_LENGTH = 256;
export const GCM_IV_BYTES = 12;
export const SALT_BYTES = 16;
export const DEMO_VAULT_PASSPHRASE = 'MzansiVault!2026';

const KEY_VERIFIER_SENTINEL = 'RANDVAULT_ZA_E2EE_VERIFIER_V1';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function getSubtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c || !c.subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }
  return c.subtle;
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function generateSaltBase64(byteLength = SALT_BYTES): string {
  const salt = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

export async function deriveVaultKey(
  passphrase: string,
  saltBase64: string,
  iterations = PBKDF2_DEFAULT_ITERATIONS
): Promise<CryptoKey> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Passphrase must be at least 4 characters.');
  }
  const subtle = getSubtle();
  const baseKey = await subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const saltBytes = base64ToBytes(saltBase64);
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: AES_KEY_LENGTH },
    false, // non-extractable key stays locked inside Web Crypto engine
    ['encrypt', 'decrypt']
  );
}

export async function encryptPayload<T>(
  key: CryptoKey,
  payload: T,
  aad: string
): Promise<{ iv: string; ciphertext: string }> {
  const subtle = getSubtle();
  const iv = new Uint8Array(GCM_IV_BYTES);
  globalThis.crypto.getRandomValues(iv);

  const plaintext = textEncoder.encode(JSON.stringify(payload));
  const encryptedBuffer = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv as BufferSource,
      additionalData: textEncoder.encode(aad) as BufferSource,
      tagLength: 128,
    },
    key,
    plaintext
  );

  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

export async function decryptPayload<T>(
  key: CryptoKey,
  ivBase64: string,
  ciphertextBase64: string,
  aad: string
): Promise<T> {
  const subtle = getSubtle();
  const iv = base64ToBytes(ivBase64);
  const cipherBytes = base64ToBytes(ciphertextBase64);

  try {
    const decryptedBuffer = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv as BufferSource,
        additionalData: textEncoder.encode(aad) as BufferSource,
        tagLength: 128,
      },
      key,
      cipherBytes as BufferSource
    );
    const json = textDecoder.decode(decryptedBuffer);
    return JSON.parse(json) as T;
  } catch {
    throw new Error('Decryption failed: invalid passphrase or authenticated data mismatch.');
  }
}

export async function createKeyVerifier(
  key: CryptoKey,
  ownerId: string
): Promise<{ iv: string; ciphertext: string }> {
  return encryptPayload(
    key,
    { sentinel: KEY_VERIFIER_SENTINEL, ownerId },
    `verifier:${ownerId}`
  );
}

export async function verifyVaultKey(
  key: CryptoKey,
  verifier: { iv: string; ciphertext: string },
  ownerId: string
): Promise<boolean> {
  try {
    const decoded = await decryptPayload<{ sentinel: string; ownerId: string }>(
      key,
      verifier.iv,
      verifier.ciphertext,
      `verifier:${ownerId}`
    );
    return decoded.sentinel === KEY_VERIFIER_SENTINEL && decoded.ownerId === ownerId;
  } catch {
    return false;
  }
}

export function buildRecordAad(ownerId: string, collection: string, docId: string): string {
  return `${ownerId}:${collection}:${docId}`;
}

export interface PassphraseStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong' | 'Bank-Grade';
  hint: string;
}

export function evaluatePassphraseStrength(passphrase: string): PassphraseStrength {
  if (!passphrase) {
    return { score: 0, label: 'Weak', hint: 'Enter at least 12 characters with mixed symbols.' };
  }
  let points = 0;
  if (passphrase.length >= 8) points += 1;
  if (passphrase.length >= 12) points += 1;
  if (/[a-z]/.test(passphrase) && /[A-Z]/.test(passphrase)) points += 1;
  if (/\d/.test(passphrase) && /[^a-zA-Z0-9]/.test(passphrase)) points += 1;

  const map: Record<number, PassphraseStrength> = {
    0: { score: 0, label: 'Weak', hint: 'Use at least 12 characters, numbers, and symbols.' },
    1: { score: 1, label: 'Fair', hint: 'Add uppercase letters, digits, and a symbol.' },
    2: { score: 2, label: 'Good', hint: 'Make it 12+ characters for bank-grade protection.' },
    3: { score: 3, label: 'Strong', hint: 'Add a special symbol or extra length to max out.' },
    4: { score: 4, label: 'Bank-Grade', hint: 'High entropy — ideal for PBKDF2-310k + AES-256-GCM.' },
  };
  return map[points];
}
