import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRecordAad,
  createKeyVerifier,
  decryptPayload,
  deriveVaultKey,
  encryptPayload,
  evaluatePassphraseStrength,
  generateSaltBase64,
  verifyVaultKey,
} from './crypto';

const FAST_TEST_ITERATIONS = 5_000;

test('AES-256-GCM encrypts and decrypts financial records with authenticated AAD', async () => {
  const salt = generateSaltBase64();
  const key = await deriveVaultKey('TableMountain#2026!', salt, FAST_TEST_ITERATIONS);
  const aad = buildRecordAad('user_za_01', 'transactions', 'tx_101');
  const payload = {
    merchant: 'Woolworths Food Cavendish',
    amount: 1450.75,
    currency: 'ZAR',
  };

  const encrypted = await encryptPayload(key, payload, aad);
  assert.notEqual(encrypted.ciphertext, JSON.stringify(payload));
  assert.ok(encrypted.iv.length >= 16);
  assert.ok(encrypted.ciphertext.length > 24);

  const decrypted = await decryptPayload<typeof payload>(
    key,
    encrypted.iv,
    encrypted.ciphertext,
    aad
  );
  assert.deepEqual(decrypted, payload);
});

test('every encryption call generates a unique random 96-bit IV', async () => {
  const salt = generateSaltBase64();
  const key = await deriveVaultKey('ProteaVault!99', salt, FAST_TEST_ITERATIONS);
  const aad = buildRecordAad('user_za_01', 'accounts', 'acc_1');

  const first = await encryptPayload(key, { balance: 25000 }, aad);
  const second = await encryptPayload(key, { balance: 25000 }, aad);

  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
});

test('decryption fails on wrong passphrase or swapped AAD (anti-tamper)', async () => {
  const salt = generateSaltBase64();
  const keyA = await deriveVaultKey('CorrectHorseBattery!1', salt, FAST_TEST_ITERATIONS);
  const keyB = await deriveVaultKey('WrongPassphrase!2', salt, FAST_TEST_ITERATIONS);
  const aad = buildRecordAad('user_a', 'transactions', 'tx_1');
  const swappedAad = buildRecordAad('user_b', 'transactions', 'tx_1');

  const encrypted = await encryptPayload(keyA, { amount: 9999 }, aad);

  await assert.rejects(() => decryptPayload(keyB, encrypted.iv, encrypted.ciphertext, aad));
  await assert.rejects(() => decryptPayload(keyA, encrypted.iv, encrypted.ciphertext, swappedAad));
});

test('vault key verifier validates matching passphrase and rejects mismatch', async () => {
  const salt = generateSaltBase64();
  const key = await deriveVaultKey('SpringbokGold$2026', salt, FAST_TEST_ITERATIONS);
  const wrongKey = await deriveVaultKey('NotTheKey$2026', salt, FAST_TEST_ITERATIONS);

  const verifier = await createKeyVerifier(key, 'owner_123');
  assert.equal(await verifyVaultKey(key, verifier, 'owner_123'), true);
  assert.equal(await verifyVaultKey(wrongKey, verifier, 'owner_123'), false);
  assert.equal(await verifyVaultKey(key, verifier, 'other_owner'), false);
});

test('passphrase strength scorer rates entropy accurately', () => {
  assert.equal(evaluatePassphraseStrength('').score, 0);
  assert.equal(evaluatePassphraseStrength('abc').score, 0);
  assert.equal(evaluatePassphraseStrength('MzansiVault!2026').score, 4);
  assert.equal(evaluatePassphraseStrength('MzansiVault!2026').label, 'Bank-Grade');
});
