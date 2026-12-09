import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSha256Hex,
  hashPasswordScrypt,
  isValidBase64Ciphertext,
  resolveJwtSecret,
  signJwt,
  verifyJwt,
  verifyPasswordScrypt,
  verifyPayloadDigest,
} from './security';

const TEST_SECRET = resolveJwtSecret('a'.repeat(48));

test('HS256 JWT signs and verifies valid access tokens', () => {
  const { token, claims } = signJwt(
    { sub: 'usr_za_1', email: 'thabo@mzansi.co.za', name: 'Thabo Mokoena', typ: 'access' },
    TEST_SECRET,
    900,
    1_700_000_000
  );

  const res = verifyJwt(token, TEST_SECRET, {
    expectedType: 'access',
    nowEpochSec: 1_700_000_100,
  });
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.claims.sub, 'usr_za_1');
    assert.equal(res.claims.jti, claims.jti);
  }
});

test('JWT verification rejects tampered payloads, wrong secret, expired tokens, and revoked JTIs', () => {
  const { token, claims } = signJwt(
    { sub: 'usr_za_2', email: 'lerato@mzansi.co.za', name: 'Lerato Dlamini', typ: 'access' },
    TEST_SECRET,
    60,
    1_700_000_000
  );

  // Tamper payload segment
  const [h, p, s] = token.split('.');
  const tampered = `${h}.${p.slice(0, -2)}AA.${s}`;
  assert.equal(verifyJwt(tampered, TEST_SECRET, { nowEpochSec: 1_700_000_010 }).valid, false);

  // Wrong secret
  assert.equal(
    verifyJwt(token, resolveJwtSecret('b'.repeat(48)), { nowEpochSec: 1_700_000_010 }).valid,
    false
  );

  // Expired
  assert.equal(verifyJwt(token, TEST_SECRET, { nowEpochSec: 1_700_000_120 }).valid, false);

  // Revoked JTI
  const revoked = new Set<string>([claims.jti]);
  assert.equal(
    verifyJwt(token, TEST_SECRET, { revokedJtis: revoked, nowEpochSec: 1_700_000_010 }).valid,
    false
  );

  // Wrong token type (access presented where refresh required)
  assert.equal(
    verifyJwt(token, TEST_SECRET, { expectedType: 'refresh', nowEpochSec: 1_700_000_010 }).valid,
    false
  );
});

test('scrypt password hashing verifies correct passwords and rejects mismatches', () => {
  const hashRecord = hashPasswordScrypt('KarooVault!2026');
  assert.equal(verifyPasswordScrypt('KarooVault!2026', hashRecord), true);
  assert.equal(verifyPasswordScrypt('KarooVault!2025', hashRecord), false);
});

test('SHA-256 payload integrity digest detects in-transit ciphertext tampering', () => {
  const payload = JSON.stringify({ iv: 'abc1234567890123', ciphertext: 'SGVsbG8gV29ybGQ=' });
  const digest = computeSha256Hex(payload);
  assert.equal(verifyPayloadDigest(payload, digest), true);
  assert.equal(verifyPayloadDigest(`${payload} `, digest), false);
  assert.equal(isValidBase64Ciphertext('SGVsbG8gV29ybGQ=', 8, 128), true);
  assert.equal(isValidBase64Ciphertext('<script>alert(1)</script>', 8, 128), false);
});
