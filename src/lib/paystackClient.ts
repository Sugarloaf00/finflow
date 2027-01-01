import {
  FINFLOW_PLANS,
  type BillingInterval,
  type SubscriptionRecord,
} from '../config/subscriptionPlans';

export interface PaystackCheckoutResult {
  mode: 'live' | 'inline_activated' | 'setup_required';
  authorizationUrl?: string;
  subscription?: SubscriptionRecord;
  reference?: string;
  message?: string;
}

export interface BillingConfig {
  publicKey: string;
  billingApiUrl: string;
  monthlyPlanCode: string;
  annualPlanCode: string;
  monthlyPaymentLink: string;
  annualPaymentLink: string;
}

interface PaystackInlineTransaction {
  reference: string;
  status?: string;
  trans?: string;
  trxref?: string;
}

interface PaystackPopInstance {
  newTransaction: (options: {
    key: string;
    email: string;
    amount: number;
    currency: 'ZAR';
    plan?: string;
    ref?: string;
    channels?: string[];
    metadata?: Record<string, unknown>;
    onSuccess: (trx: PaystackInlineTransaction) => void;
    onCancel: () => void;
    onError?: (err: { message?: string }) => void;
  }) => void;
}

declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopInstance;
  }
}

export function readBillingConfig(env: Record<string, string | undefined> = import.meta.env): BillingConfig {
  const clean = (v?: string) => (typeof v === 'string' ? v.trim() : '');
  return {
    publicKey: clean(env.VITE_PAYSTACK_PUBLIC_KEY),
    billingApiUrl: clean(env.VITE_BILLING_API_URL).replace(/\/+$/, ''),
    monthlyPlanCode: clean(env.VITE_PAYSTACK_PLAN_MONTHLY),
    annualPlanCode: clean(env.VITE_PAYSTACK_PLAN_ANNUAL),
    monthlyPaymentLink: clean(env.VITE_PAYSTACK_LINK_MONTHLY),
    annualPaymentLink: clean(env.VITE_PAYSTACK_LINK_ANNUAL),
  };
}

export function buildPaymentLinkUrl(baseUrl: string, email: string): string {
  const url = new URL(baseUrl);
  if (email.trim()) {
    url.searchParams.set('email', email.trim());
  }
  return url.toString();
}

export function createActivatedSubscription(
  interval: BillingInterval,
  reference: string
): SubscriptionRecord {
  const nextDate = new Date();
  if (interval === 'annual') {
    nextDate.setFullYear(nextDate.getFullYear() + 1);
  } else {
    nextDate.setMonth(nextDate.getMonth() + 1);
  }
  return {
    tier: 'pro',
    status: 'active',
    interval,
    paystackSubscriptionCode: reference || null,
    nextBillingDateIso: nextDate.toISOString(),
    cancelAtPeriodEnd: false,
    updatedAtIso: new Date().toISOString(),
  };
}

let inlineScriptPromise: Promise<void> | null = null;

function loadPaystackInlineScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Paystack checkout requires a browser environment.'));
  }
  if (window.PaystackPop) {
    return Promise.resolve();
  }
  if (!inlineScriptPromise) {
    inlineScriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://js.paystack.co/v2/inline.js"]'
      );
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Could not load Paystack checkout.')), {
          once: true,
        });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://js.paystack.co/v2/inline.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        inlineScriptPromise = null;
        reject(new Error('Could not load Paystack checkout script. Check your internet connection.'));
      };
      document.head.appendChild(script);
    });
  }
  return inlineScriptPromise;
}

export async function verifyPaystackReferenceWithApi(
  billingApiUrl: string,
  reference: string,
  interval: BillingInterval,
  accessToken?: string | null
): Promise<SubscriptionRecord | null> {
  if (!billingApiUrl || !reference.trim()) return null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const res = await fetch(`${billingApiUrl}/api/billing/verify`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ reference: reference.trim(), interval }),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  const data = (await res.json()) as {
    verified?: boolean;
    subscription?: SubscriptionRecord;
    error?: string;
  };
  if (!res.ok || !data.verified) {
    throw new Error(data.error || 'Could not verify payment with Paystack.');
  }
  return data.subscription ?? createActivatedSubscription(interval, reference);
}

/**
 * Starts a real South African Paystack payment using the best configured free path:
 * 1. Paystack Inline JS popup (works directly on Firebase Hosting Spark free plan with pk_live_/pk_test_)
 * 2. Free Cloudflare Worker / REST Billing API (VITE_BILLING_API_URL or local SQLite backend)
 * 3. Free Paystack Hosted Payment Page link (VITE_PAYSTACK_LINK_MONTHLY / _ANNUAL)
 */
export async function launchPaystackCheckout(options: {
  interval: BillingInterval;
  email: string;
  userId: string;
  accessToken?: string | null;
  useLocalRestApi?: boolean;
  config?: BillingConfig;
}): Promise<PaystackCheckoutResult> {
  const cfg = options.config ?? readBillingConfig();
  const plan = FINFLOW_PLANS[options.interval];
  const planCode =
    options.interval === 'annual' ? cfg.annualPlanCode : cfg.monthlyPlanCode;
  const hostedLink =
    options.interval === 'annual' ? cfg.annualPaymentLink : cfg.monthlyPaymentLink;

  // Path 1: Paystack Inline JS Popup (R 0/mo — runs right on Firebase Hosting!)
  if (cfg.publicKey) {
    await loadPaystackInlineScript();
    if (!window.PaystackPop) {
      throw new Error('Paystack checkout failed to initialize. Please try again.');
    }

    const reference = `ff_${options.interval}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const trx = await new Promise<PaystackInlineTransaction | null>((resolve, reject) => {
      const popup = new window.PaystackPop!();
      popup.newTransaction({
        key: cfg.publicKey,
        email: options.email,
        amount: plan.amountCents,
        currency: 'ZAR',
        ...(planCode ? { plan: planCode } : {}),
        ref: reference,
        channels: ['card', 'eft', 'apple_pay'],
        metadata: {
          userId: options.userId,
          planInterval: options.interval,
          app: 'finflow-za',
        },
        onSuccess: (result) => resolve(result),
        onCancel: () => resolve(null),
        onError: (err) => reject(new Error(err?.message || 'Payment could not be completed.')),
      });
    });

    if (!trx) {
      return {
        mode: 'setup_required',
        message: 'Payment window closed. You can try again whenever you are ready.',
      };
    }

    const verifiedSub = cfg.billingApiUrl
      ? await verifyPaystackReferenceWithApi(
          cfg.billingApiUrl,
          trx.reference,
          options.interval,
          options.accessToken
        )
      : createActivatedSubscription(options.interval, trx.reference);

    return {
      mode: 'inline_activated',
      reference: trx.reference,
      subscription: verifiedSub ?? createActivatedSubscription(options.interval, trx.reference),
    };
  }

  // Path 2: Free Cloudflare Worker or local REST backend
  const apiBase = cfg.billingApiUrl || (options.useLocalRestApi ? '' : null);
  if (apiBase !== null) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options.accessToken) {
      headers.Authorization = `Bearer ${options.accessToken}`;
    }
    const res = await fetch(`${apiBase}/api/billing/checkout`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        interval: options.interval,
        email: options.email,
        userId: options.userId,
        callbackUrl: `${window.location.origin}/app?billing=success&interval=${options.interval}`,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await res.json()) as {
        mode?: 'live' | 'setup_required';
        authorizationUrl?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not start Paystack checkout.');
      }
      if (data.mode === 'live' && data.authorizationUrl) {
        return {
          mode: 'live',
          authorizationUrl: data.authorizationUrl,
        };
      }
    }
  }

  // Path 3: Free Paystack Hosted Payment Page Link (2-minute zero-code setup)
  if (hostedLink) {
    return {
      mode: 'live',
      authorizationUrl: buildPaymentLinkUrl(hostedLink, options.email),
    };
  }

  return {
    mode: 'setup_required',
    message:
      'Online checkout is almost ready. Add your free Paystack South Africa key (or payment page links) in .env to take live SA cards & Instant EFT, or message Heinrich on WhatsApp (081 534 9663) for immediate activation.',
  };
}
