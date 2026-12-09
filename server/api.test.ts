import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from '../server.ts';
import type { FinFlowDatabase } from './db.ts';
import { computeSha256Hex } from './security.ts';
import { generateTotpCode } from './totp.ts';

async function startTestServer(dbPath: string): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const app = await createApp({ dbPath, skipFrontendMiddleware: true });
  const server: Server = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
      (app.locals.store as FinFlowDatabase).close();
    },
  };
}

test('Persistent SQLite REST API: auth, 2FA, atomic transactions, E2EE sync & restart survival', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'finflow-sqlite-'));
  const dbPath = path.join(tmpDir, 'finflow-test.sqlite');

  let srv = await startTestServer(dbPath);
  try {
    // 1. Health check
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { ok: boolean; engine: string };
    assert.equal(health.ok, true);
    assert.equal(health.engine, 'node-sqlite');

    // 2. Register user
    const regRes = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Heinrich van der Merwe',
        email: 'heinrich@finflow.co.za',
        password: 'MzansiPassword2026',
        avatarId: 'kiki_sugarbird',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as {
      accessToken: string;
      refreshToken: string;
      user: { id: string; avatarId: string };
    };
    assert.equal(regBody.user.avatarId, 'kiki_sugarbird');

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regBody.accessToken}`,
    };

    // 3. Create South African bank account + atomic expense transaction
    const accRes = await fetch(`${srv.baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        id: 'acc_fnb_1',
        name: 'FNB Premier Cheque',
        bank: 'fnb',
        kind: 'cheque',
        last4: '4821',
        balance: 25000,
        accentColor: 'green',
      }),
    });
    assert.equal(accRes.status, 201);

    const txRes = await fetch(`${srv.baseUrl}/api/transactions`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        id: 'tx_woolies_1',
        merchant: 'Woolworths Food',
        category: 'Groceries',
        accountId: 'acc_fnb_1',
        type: 'expense',
        amount: 1250.5,
        date: '2026-12-09',
      }),
    });
    assert.equal(txRes.status, 201);
    const txBody = (await txRes.json()) as { updatedAccount: { balance: number } };
    assert.equal(txBody.updatedAccount.balance, 23749.5);

    // 4. Create savings goal & contribute
    const goalRes = await fetch(`${srv.baseUrl}/api/goals`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        id: 'goal_tfsa_1',
        title: 'SARS TFSA FY 2026/27',
        kind: 'tfsa',
        currentAmount: 30000,
        targetAmount: 36000,
        monthlyContribution: 3000,
        institution: 'EasyEquities ZAR',
      }),
    });
    assert.equal(goalRes.status, 201);

    const contribRes = await fetch(`${srv.baseUrl}/api/goals/goal_tfsa_1/contribute`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ amount: 3000 }),
    });
    assert.equal(contribRes.status, 200);
    const contribBody = (await contribRes.json()) as { goal: { currentAmount: number } };
    assert.equal(contribBody.goal.currentAmount, 33000);

    // 5. Enable TOTP 2FA & save recovery codes
    const setupRes = await fetch(`${srv.baseUrl}/api/auth/2fa/setup`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(setupRes.status, 200);
    const setupBody = (await setupRes.json()) as { secretRaw: string; qrCodeDataUrl: string };
    assert.ok(setupBody.qrCodeDataUrl.startsWith('data:image/png;base64,'));

    const totpNow = generateTotpCode(setupBody.secretRaw);
    const confirmRes = await fetch(`${srv.baseUrl}/api/auth/2fa/confirm`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ code: totpNow }),
    });
    assert.equal(confirmRes.status, 200);
    const confirmBody = (await confirmRes.json()) as { recoveryCodes: string[] };
    assert.equal(confirmBody.recoveryCodes.length, 8);

    // 6. Sync Zero-Knowledge E2EE Vault snapshot with SHA-256 integrity digest
    const vaultPayload = {
      meta: {
        kdfSalt: Buffer.from('0123456789abcdef').toString('base64'),
        kdfIterations: 310000,
        keyVerifier: {
          iv: Buffer.from('123456789012').toString('base64'),
          ciphertext: Buffer.from('0123456789abcdef0123456789abcdef').toString('base64'),
        },
        keyVersion: 1,
        isCustomPassphrase: false,
        currency: 'ZAR',
      },
      accounts: [],
      transactions: [],
      budgets: [],
      goals: [],
    };
    const rawVault = JSON.stringify(vaultPayload);
    const syncRes = await fetch(`${srv.baseUrl}/api/vault/sync`, {
      method: 'POST',
      headers: {
        ...authHeaders,
        'X-Vault-Digest': computeSha256Hex(rawVault),
      },
      body: rawVault,
    });
    assert.equal(syncRes.status, 200);

    // 7. RESTART SERVER ON SAME SQLITE FILE — verify full persistence!
    await srv.close();
    srv = await startTestServer(dbPath);

    // Login triggers 2FA challenge using persisted user & 2FA state
    const loginRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'heinrich@finflow.co.za',
        password: 'MzansiPassword2026',
      }),
    });
    assert.equal(loginRes.status, 200);
    const challengeBody = (await loginRes.json()) as {
      requiresTwoFactor: boolean;
      challengeToken: string;
    };
    assert.equal(challengeBody.requiresTwoFactor, true);

    // Verify login using single-use recovery code
    const verifyRes = await fetch(`${srv.baseUrl}/api/auth/2fa/verify-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        challengeToken: challengeBody.challengeToken,
        code: confirmBody.recoveryCodes[0],
        useRecoveryCode: true,
      }),
    });
    assert.equal(verifyRes.status, 200);
    const verifiedSession = (await verifyRes.json()) as {
      accessToken: string;
      recoveryCodesRemaining: number;
    };
    assert.equal(verifiedSession.recoveryCodesRemaining, 7);

    // Fetch persisted workspace after restart
    const wsRes = await fetch(`${srv.baseUrl}/api/workspace`, {
      headers: { Authorization: `Bearer ${verifiedSession.accessToken}` },
    });
    assert.equal(wsRes.status, 200);
    const ws = (await wsRes.json()) as {
      accounts: Array<{ balance: number }>;
      transactions: Array<{ id: string }>;
      goals: Array<{ currentAmount: number }>;
      preferences: { avatarId: string };
    };
    assert.equal(ws.preferences.avatarId, 'kiki_sugarbird');
    assert.equal(ws.accounts[0]?.balance, 23749.5);
    assert.equal(ws.transactions.length, 1);
    assert.equal(ws.goals[0]?.currentAmount, 33000);

    // Delete transaction atomically restores account balance to 25000
    const delTxRes = await fetch(`${srv.baseUrl}/api/transactions/tx_woolies_1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${verifiedSession.accessToken}` },
    });
    assert.equal(delTxRes.status, 200);
    const delTxBody = (await delTxRes.json()) as { updatedAccount: { balance: number } };
    assert.equal(delTxBody.updatedAccount.balance, 25000);
  } finally {
    await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
