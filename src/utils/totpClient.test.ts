import assert from 'node:assert/strict';
import test from 'node:test';
import {
  base32EncodeBytes,
  consumeRecoveryCodeClient,
  generateRecoveryCodesClient,
  generateTotpCodeClient,
  generateTotpSecretClient,
  hashRecoveryCodeClient,
  verifyTotpCodeClient,
} from './totpClient.ts';

test('Web Crypto TOTP matches RFC 6238 SHA-1 test vectors', async () => {
  const asciiSeed = new TextEncoder().encode('12345678901234567890');
  const secretBase32 = base32EncodeBytes(asciiSeed);

  // RFC 6238 Appendix B: T = 59s -> 94287082 (8 digits) -> last 6 digits 287082
  const code59 = await generateTotpCodeClient(secretBase32, 59_000, 30, 6);
  assert.equal(code59, '287082');

  const code1111111109 = await generateTotpCodeClient(secretBase32, 1_111_111_109_000, 30, 6);
  assert.equal(code1111111109, '081804');
});

test('Web Crypto TOTP verifies ±1 window and prevents step replay', async () => {
  const secret = generateTotpSecretClient();
  const now = 1_700_000_000_000;
  const code = await generateTotpCodeClient(secret, now);

  const first = await verifyTotpCodeClient({ secretBase32: secret, code, timestampMs: now });
  assert.equal(first.valid, true);
  if (!first.valid) return;

  const replay = await verifyTotpCodeClient({
    secretBase32: secret,
    code,
    timestampMs: now,
    lastUsedStep: first.step,
  });
  assert.equal(replay.valid, false);
});

test('Web Crypto single-use recovery codes hash and consume cleanly', async () => {
  const codes = generateRecoveryCodesClient(4);
  assert.equal(codes.length, 4);
  const hashes = await Promise.all(codes.map(hashRecoveryCodeClient));

  const res1 = await consumeRecoveryCodeClient(codes[1], hashes);
  assert.equal(res1.matched, true);
  assert.equal(res1.remaining.length, 3);

  const res2 = await consumeRecoveryCodeClient(codes[1], res1.remaining);
  assert.equal(res2.matched, false);
});
