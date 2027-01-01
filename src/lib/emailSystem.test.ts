import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildMarketingEmail,
  buildPasswordResetEmail,
  buildWelcomeEmail,
  MARKETING_CAMPAIGN_PRESETS,
} from './emailTemplates.ts';
import { parseRecipientEmails, readEmailServiceConfig } from './emailClient.ts';

const BANNED_SLOP_WORDS = [
  'delve',
  'tapestry',
  'testament',
  'underscore',
  'elevate',
  'unlock',
  'empower',
  'seamless',
  'game-changer',
  'revolutionize',
  'leverage',
  'holistic',
  'groundbreaking',
  'cutting-edge',
];

test('buildWelcomeEmail renders personalized HTML + plain text without AI slop', () => {
  const email = buildWelcomeEmail({ name: 'Lerato Mokoena', email: 'lerato@example.co.za' });
  assert.equal(email.subject, 'Welcome to FinFlow, Lerato');
  assert.ok(email.html.includes('Hi Lerato,'));
  assert.ok(email.html.includes('081 534 9663'));
  assert.ok(email.text.includes('Hi Lerato,'));
  assert.ok(email.html.includes('#1F513F'));

  const lower = `${email.subject} ${email.text}`.toLowerCase();
  for (const word of BANNED_SLOP_WORDS) {
    assert.ok(!lower.includes(word), `Welcome email should not contain banned word "${word}"`);
  }
});

test('buildPasswordResetEmail renders reset link safely and escapes HTML', () => {
  const email = buildPasswordResetEmail({
    name: '<script>alert(1)</script>',
    resetLink: 'https://finflow-za.web.app/app?oobCode=abc123',
  });
  assert.equal(email.subject, 'Reset your FinFlow password');
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('https://finflow-za.web.app/app?oobCode=abc123'));
  assert.ok(email.text.includes('https://finflow-za.web.app/app?oobCode=abc123'));
});

test('all marketing campaign presets include unsubscribe info and pass anti-AI-slop check', () => {
  for (const preset of MARKETING_CAMPAIGN_PRESETS) {
    const rendered = buildMarketingEmail({
      campaignId: preset.id,
      recipientName: 'Sipho',
      unsubscribeUrl: 'https://api.example.workers.dev/api/email/unsubscribe?email=sipho@test.co.za',
    });
    assert.ok(rendered.subject.length > 5);
    assert.ok(rendered.html.includes('Unsubscribe in one click'));
    assert.ok(rendered.text.includes('Unsubscribe:'));

    const lower = `${rendered.subject} ${rendered.text}`.toLowerCase();
    for (const word of BANNED_SLOP_WORDS) {
      assert.ok(
        !lower.includes(word),
        `Campaign "${preset.id}" should not contain banned word "${word}"`
      );
    }
  }
});

test('parseRecipientEmails extracts unique valid addresses and readEmailServiceConfig trims URL', () => {
  const list = parseRecipientEmails(
    'Alice@Test.co.za, invalid-email, bob@test.co.za; alice@test.co.za\ncarol@example.com'
  );
  assert.deepEqual(list, ['alice@test.co.za', 'bob@test.co.za', 'carol@example.com']);

  const cfg = readEmailServiceConfig({
    VITE_EMAIL_API_URL: ' https://finflow-api.workers.dev/// ',
  });
  assert.equal(cfg.emailApiUrl, 'https://finflow-api.workers.dev');

  const fallbackCfg = readEmailServiceConfig({
    VITE_BILLING_API_URL: 'https://finflow-billing.workers.dev/',
  });
  assert.equal(fallbackCfg.emailApiUrl, 'https://finflow-billing.workers.dev');
});
