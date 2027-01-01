import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaymentLinkUrl,
  createActivatedSubscription,
  readBillingConfig,
} from './paystackClient';

test('readBillingConfig trims keys and strips trailing slash from billing API URL', () => {
  const cfg = readBillingConfig({
    VITE_PAYSTACK_PUBLIC_KEY: '  pk_live_abc123  ',
    VITE_BILLING_API_URL: 'https://finflow-billing.workers.dev/// ',
    VITE_PAYSTACK_PLAN_MONTHLY: ' PLN_monthly ',
    VITE_PAYSTACK_PLAN_ANNUAL: 'PLN_annual',
    VITE_PAYSTACK_LINK_MONTHLY: 'https://paystack.shop/pay/finflow-monthly',
    VITE_PAYSTACK_LINK_ANNUAL: 'https://paystack.shop/pay/finflow-annual',
  });

  assert.equal(cfg.publicKey, 'pk_live_abc123');
  assert.equal(cfg.billingApiUrl, 'https://finflow-billing.workers.dev');
  assert.equal(cfg.monthlyPlanCode, 'PLN_monthly');
  assert.equal(cfg.annualPlanCode, 'PLN_annual');
});

test('buildPaymentLinkUrl appends customer email cleanly without breaking existing params', () => {
  const url = buildPaymentLinkUrl(
    'https://paystack.shop/pay/finflow-monthly?source=app',
    'lerato@example.co.za'
  );
  assert.equal(
    url,
    'https://paystack.shop/pay/finflow-monthly?source=app&email=lerato%40example.co.za'
  );
});

test('createActivatedSubscription returns active Pro record for monthly and annual plans', () => {
  const monthly = createActivatedSubscription('monthly', 'ff_ref_123');
  assert.equal(monthly.tier, 'pro');
  assert.equal(monthly.status, 'active');
  assert.equal(monthly.interval, 'monthly');
  assert.equal(monthly.paystackSubscriptionCode, 'ff_ref_123');

  const annual = createActivatedSubscription('annual', 'ff_ref_456');
  assert.equal(annual.tier, 'pro');
  assert.equal(annual.interval, 'annual');
  assert.ok(Date.parse(annual.nextBillingDateIso!) > Date.parse(monthly.nextBillingDateIso!));
});
