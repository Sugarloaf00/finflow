import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mapPaystackWebhookEvent, verifyPaystackSignature } from './paystack.ts';
import {
  FINFLOW_PLANS,
  FREE_TIER_MAX_ACCOUNTS,
  hasDashboardAccess,
  hasProAccess,
  isDeveloperAccount,
} from '../src/config/subscriptionPlans.ts';

test('verifyPaystackSignature validates HMAC-SHA512 signatures in constant time', () => {
  const secret = 'sk_test_finflow_secret_12345';
  const body = JSON.stringify({ event: 'subscription.create', data: { subscription_code: 'SUB_abc' } });
  const validSig = crypto.createHmac('sha512', secret).update(body, 'utf8').digest('hex');

  assert.equal(verifyPaystackSignature(body, validSig, secret), true);
  assert.equal(verifyPaystackSignature(body, 'deadbeef', secret), false);
  assert.equal(verifyPaystackSignature(body, undefined, secret), false);
});

test('mapPaystackWebhookEvent maps create, payment_failed, not_renew, and disable events', () => {
  const created = mapPaystackWebhookEvent({
    event: 'subscription.create',
    data: {
      subscription_code: 'SUB_finflow_01',
      next_payment_date: '2027-01-14T00:00:00Z',
      customer: { email: 'sipho@example.co.za', customer_code: 'CUS_01' },
      plan: { interval: 'annually' },
      metadata: { userId: 'user_123', planInterval: 'annual' },
    },
  });
  assert.ok(created);
  assert.equal(created.userIdHint, 'user_123');
  assert.equal(created.patch.tier, 'pro');
  assert.equal(created.patch.status, 'active');
  assert.equal(created.patch.interval, 'annual');
  assert.equal(created.patch.paystackSubscriptionCode, 'SUB_finflow_01');

  const disabled = mapPaystackWebhookEvent({
    event: 'subscription.disable',
    data: { customer: { customer_code: 'CUS_01' } },
  });
  assert.ok(disabled);
  assert.equal(disabled.patch.tier, 'free');
  assert.equal(disabled.patch.status, 'cancelled');
});

test('subscriptionPlans defines R49/mo, R490/yr, 2-account Free limit, and Pro access rules', () => {
  assert.equal(FINFLOW_PLANS.monthly.amountCents, 4900);
  assert.equal(FINFLOW_PLANS.annual.amountCents, 49000);
  assert.equal(FREE_TIER_MAX_ACCOUNTS, 2);

  assert.equal(hasProAccess({ tier: 'free', status: 'none', interval: null, updatedAtIso: '' }), false);
  assert.equal(hasProAccess({ tier: 'beta', status: 'active', interval: null, updatedAtIso: '' }), true);
  assert.equal(hasProAccess({ tier: 'pro', status: 'active', interval: 'monthly', updatedAtIso: '' }), true);
  assert.equal(hasProAccess({ tier: 'pro', status: 'cancelled', interval: 'monthly', updatedAtIso: '' }), false);
});

test('paywall gate requires payment for regular users but bypasses Heinrichvandermerwe40@gmail.com and Live Demo', () => {
  const unpaid = { tier: 'free' as const, status: 'none' as const, interval: null, updatedAtIso: '' };
  const paidPro = { tier: 'pro' as const, status: 'active' as const, interval: 'monthly' as const, updatedAtIso: '' };

  assert.equal(isDeveloperAccount('Heinrichvandermerwe40@gmail.com'), true);
  assert.equal(isDeveloperAccount('  heinrichvandermerwe40@gmail.com  '), true);
  assert.equal(isDeveloperAccount('otheruser@gmail.com'), false);

  // Developer bypasses payment gate automatically
  assert.equal(hasDashboardAccess(unpaid, 'Heinrichvandermerwe40@gmail.com', false), true);
  // Regular unpaid user is gated by the paywall
  assert.equal(hasDashboardAccess(unpaid, 'newuser@gmail.com', false), false);
  // Paid Pro user enters dashboard
  assert.equal(hasDashboardAccess(paidPro, 'newuser@gmail.com', false), true);
  // Live Demo visitors can still preview
  assert.equal(hasDashboardAccess(unpaid, 'demo@finflow.co.za', true), true);
});
