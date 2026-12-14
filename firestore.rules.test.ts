import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/**
 * Static & invariant verification test suite for FinFlow South Africa Firestore security rules
 * (Enterprise Native europe-west2).
 * Verifies default-deny, owner tenant isolation without email_verified signup lockout,
 * atomic writeBatch vault initialization, 5 encrypted financial subcollections,
 * 2FA singleton document state, and append-only immutable security audit logs.
 */

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('rules start with rules_version = 2 and global default-deny catch-all', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2'/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('all FinFlow collections and subcollections have explicit match blocks', () => {
  assert.match(rulesContent, /match \/config\/\{docId\}/);
  assert.match(rulesContent, /match \/users\/\{userId\}/);
  assert.match(rulesContent, /match \/accounts\/\{accountId\}/);
  assert.match(rulesContent, /match \/transactions\/\{transactionId\}/);
  assert.match(rulesContent, /match \/budgets\/\{budgetId\}/);
  assert.match(rulesContent, /match \/goals\/\{goalId\}/);
  assert.match(rulesContent, /match \/bills\/\{billId\}/);
  assert.match(rulesContent, /match \/security\/\{docId\}/);
  assert.match(rulesContent, /match \/auditLog\/\{entryId\}/);
});

test('isOwner checks auth uid without requiring email_verified == true', () => {
  assert.match(rulesContent, /request\.auth != null/);
  assert.match(rulesContent, /request\.auth\.uid == userId/);
  assert.doesNotMatch(rulesContent, /request\.auth\.token\.email_verified\s*==\s*true/);
});

test('vault profile enforces ZAR currency, KDF bounds, monotonic keyVersion, and optional preferences', () => {
  assert.match(rulesContent, /isValidVaultProfile\(incoming\(\), userId\)/);
  assert.match(rulesContent, /data\.kdfIterations >= 100000/);
  assert.match(rulesContent, /data\.kdfIterations <= 1000000/);
  assert.match(rulesContent, /data\.currency == 'ZAR'/);
  assert.match(rulesContent, /incoming\(\)\.keyVersion >= existing\(\)\.keyVersion/);
  assert.match(rulesContent, /'isCustomPassphrase'/);
  assert.match(rulesContent, /'avatarId'/);
  assert.match(rulesContent, /'theme'/);
  assert.match(rulesContent, /'displayName'/);
  assert.match(rulesContent, /'email'/);
});

test('encrypted financial subcollections support 16KB ciphertext, optional aad, and atomic writeBatch parent check', () => {
  assert.match(rulesContent, /isValidEncryptedRecord\(incoming\(\), userId, accountId\)/);
  assert.match(rulesContent, /isValidEncryptedRecord\(incoming\(\), userId, transactionId\)/);
  assert.match(rulesContent, /isValidEncryptedRecord\(incoming\(\), userId, budgetId\)/);
  assert.match(rulesContent, /isValidEncryptedRecord\(incoming\(\), userId, goalId\)/);
  assert.match(rulesContent, /isValidEncryptedRecord\(incoming\(\), userId, billId\)/);
  assert.match(rulesContent, /isValidBase64\(data\.ciphertext, 16, 16384\)/);
  assert.match(rulesContent, /'aad'/);
  assert.match(
    rulesContent,
    /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)\s*\|\|\s*existsAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/
  );
});

test('security/twoFactor singleton and append-only auditLog enforce strict invariants', () => {
  assert.match(rulesContent, /docId == 'twoFactor'/);
  assert.match(rulesContent, /isValidTwoFactorState\(incoming\(\), userId\)/);
  assert.match(rulesContent, /'recoveryCodeHashes'/);
  assert.match(rulesContent, /isValidAuditLogEntry\(incoming\(\), userId, entryId\)/);
  assert.match(rulesContent, /match \/auditLog\/\{entryId\}[\s\S]*?allow update:\s*if false;/);
});

test('enforces server-time temporal integrity and blocks blanket list queries', () => {
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);
  assert.doesNotMatch(rulesContent, /allow read:\s*if true/);
  assert.doesNotMatch(rulesContent, /allow list:\s*if isAuthenticated\(\);/);
});

test('config/{docId} allows get only for saTaxRules and denies list, create, update, and delete', () => {
  const configBlockMatch = rulesContent.match(/match \/config\/\{docId\}\s*\{([\s\S]*?)\}/);
  assert.ok(configBlockMatch, 'Expected match /config/{docId} block to exist');
  const configBlock = configBlockMatch[1];

  assert.match(configBlock, /allow get:\s*if docId == 'saTaxRules';/);
  assert.match(configBlock, /allow list:\s*if false;/);
  assert.match(configBlock, /allow create, update, delete:\s*if false;/);
  assert.doesNotMatch(configBlock, /allow read:/);
  assert.doesNotMatch(configBlock, /allow write:/);
});
