import test from 'node:test';
import assert from 'node:assert/strict';
import {
  base32Decode,
  base32Encode,
  buildOtpAuthUri,
  consumeRecoveryCode,
  formatBase32Secret,
  generateHotpCode,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpSecret,
  hashRecoveryCode,
  maskEmailForChallenge,
  verifyTotpCode,
} from './totp';

test('Base32 encode/decode round-trips accurately and ignores formatting whitespace', () => {
  const secret = generateTotpSecret(20);
  assert.equal(secret.length, 32);
  const formatted = formatBase32Secret(secret);
  const decodedRaw = base32Decode(secret);
  const decodedFormatted = base32Decode(formatted.toLowerCase());
  assert.deepEqual(decodedRaw, decodedFormatted);
  assert.equal(base32Encode(decodedRaw), secret);
});

test('RFC 6238 SHA-1 official test vectors match exact 6-digit TOTP outputs', () => {
  // Official RFC 6238 Appendix B test key: ASCII "12345678901234567890"
  const rfcSecret = base32Encode(Buffer.from('12345678901234567890', 'ascii'));
  // T = 59s -> 8-digit vector is 94287082 -> 6-digit is 287082
  assert.equal(generateTotpCode(rfcSecret, 59_000, 30, 6), '287082');
  // T = 1111111109s -> 8-digit vector is 07081804 -> 6-digit is 081804
  assert.equal(generateTotpCode(rfcSecret, 1111111109_000, 30, 6), '081804');
  // T = 1234567890s -> 8-digit vector is 89005924 -> 6-digit is 005924
  assert.equal(generateTotpCode(rfcSecret, 1234567890_000, 30, 6), '005924');
  // Verify HOTP helper directly at counter 1
  assert.equal(generateHotpCode(Buffer.from('12345678901234567890', 'ascii'), 1, 6), '287082');
});

test('verifyTotpCode accepts current and ±1 time step, rejects invalid codes and replays', () => {
  const secret = generateTotpSecret(20);
  const nowMs = 1_760_000_000_000;
  const currentCode = generateTotpCode(secret, nowMs);
  const prevCode = generateTotpCode(secret, nowMs - 30_000);
  const oldCode = generateTotpCode(secret, nowMs - 90_000);

  const okCurrent = verifyTotpCode({ secretBase32: secret, code: currentCode, timestampMs: nowMs });
  assert.equal(okCurrent.valid, true);

  // Replay of same time step must be rejected
  if (okCurrent.valid) {
    const replay = verifyTotpCode({
      secretBase32: secret,
      code: currentCode,
      timestampMs: nowMs,
      lastUsedStep: okCurrent.step,
    });
    assert.equal(replay.valid, false);
  }

  // Previous 30-second window accepted when not yet used
  const okPrev = verifyTotpCode({ secretBase32: secret, code: prevCode, timestampMs: nowMs });
  assert.equal(okPrev.valid, true);

  // Code from 90 seconds ago rejected outside ±1 window
  const rejectedOld = verifyTotpCode({ secretBase32: secret, code: oldCode, timestampMs: nowMs });
  assert.equal(rejectedOld.valid, false);

  // Non-numeric code rejected
  const rejectedBad = verifyTotpCode({ secretBase32: secret, code: '12AB56', timestampMs: nowMs });
  assert.equal(rejectedBad.valid, false);
});

test('buildOtpAuthUri encodes issuer, account email, and Base32 secret cleanly', () => {
  const uri = buildOtpAuthUri({
    accountEmail: 'heinrich@finflow.co.za',
    secretBase32: 'JBSWY3DPEHPK3PXP',
  });
  assert.ok(uri.startsWith('otpauth://totp/FinFlow:heinrich%40finflow.co.za?'));
  assert.ok(uri.includes('secret=JBSWY3DPEHPK3PXP'));
  assert.ok(uri.includes('issuer=FinFlow'));
  assert.ok(uri.includes('digits=6'));
  assert.ok(uri.includes('period=30'));
});

test('recovery codes are generated, salted-hashed, and strictly single-use', () => {
  const codes = generateRecoveryCodes(8);
  assert.equal(codes.length, 8);
  for (const c of codes) {
    assert.match(c, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  }
  const hashes = codes.map(hashRecoveryCode);
  const firstCode = codes[0];

  // Accepts lowercase without hyphen
  const firstUse = consumeRecoveryCode(firstCode.replace('-', '').toLowerCase(), hashes);
  assert.equal(firstUse.matched, true);
  assert.equal(firstUse.remaining.length, 7);

  // Second use of same recovery code fails
  const secondUse = consumeRecoveryCode(firstCode, firstUse.remaining);
  assert.equal(secondUse.matched, false);
  assert.equal(secondUse.remaining.length, 7);

  // Wrong code fails
  const wrong = consumeRecoveryCode('AAAA-BBBB', firstUse.remaining);
  assert.equal(wrong.matched, false);
});

test('maskEmailForChallenge protects email prefix while preserving domain', () => {
  assert.equal(maskEmailForChallenge('heinrich@finflow.co.za'), 'he*****@finflow.co.za');
  assert.equal(maskEmailForChallenge('jo@finflow.co.za'), 'j***@finflow.co.za');
});
