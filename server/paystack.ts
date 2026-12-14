import crypto from 'node:crypto';
import type { BillingInterval, SubscriptionRecord } from '../src/config/subscriptionPlans.ts';

export interface PaystackCheckoutRequest {
  secretKey: string;
  email: string;
  amountCents: number;
  planCode?: string;
  userId: string;
  interval: BillingInterval;
  callbackUrl: string;
}

export interface PaystackCheckoutResponse {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

/**
 * Constant-time HMAC-SHA512 verification of Paystack webhook `x-paystack-signature`.
 */
export function verifyPaystackSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  secretKey: string
): boolean {
  if (!signatureHeader || !secretKey) return false;
  const expected = crypto.createHmac('sha512', secretKey).update(rawBody, 'utf8').digest('hex');
  const sigBuf = Buffer.from(signatureHeader.trim().toLowerCase(), 'utf8');
  const expBuf = Buffer.from(expected.toLowerCase(), 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

/**
 * Calls Paystack's official Transaction Initialize API to start a ZAR recurring subscription checkout.
 */
export async function initializePaystackCheckout(
  input: PaystackCheckoutRequest
): Promise<PaystackCheckoutResponse> {
  const payload: Record<string, unknown> = {
    email: input.email,
    amount: input.amountCents,
    currency: 'ZAR',
    callback_url: input.callbackUrl,
    channels: ['card', 'eft', 'apple_pay'],
    metadata: {
      userId: input.userId,
      planInterval: input.interval,
      app: 'finflow-za',
    },
  };
  if (input.planCode && input.planCode.trim()) {
    payload.plan = input.planCode.trim();
  }

  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const body = (await res.json()) as {
    status?: boolean;
    message?: string;
    data?: { authorization_url?: string; access_code?: string; reference?: string };
  };

  if (!res.ok || !body.status || !body.data?.authorization_url) {
    throw new Error(body.message || 'Paystack checkout initialization failed.');
  }

  return {
    authorizationUrl: body.data.authorization_url,
    accessCode: body.data.access_code || '',
    reference: body.data.reference || '',
  };
}

/**
 * Generates a Paystack-hosted self-service Manage/Cancel Subscription link for the customer.
 */
export async function fetchPaystackManageLink(
  secretKey: string,
  subscriptionCode: string
): Promise<string> {
  const res = await fetch(
    `https://api.paystack.co/subscription/${encodeURIComponent(subscriptionCode)}/manage/link`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    }
  );
  const body = (await res.json()) as {
    status?: boolean;
    message?: string;
    data?: { link?: string };
  };
  if (!res.ok || !body.status || !body.data?.link) {
    throw new Error(body.message || 'Unable to generate Paystack manage billing link.');
  }
  return body.data.link;
}

export interface MappedWebhookUpdate {
  event: string;
  userIdHint?: string;
  customerEmail?: string;
  customerCode?: string;
  patch: Partial<SubscriptionRecord>;
}

/**
 * Maps Paystack webhook event payloads into deterministic FinFlow SubscriptionRecord updates.
 */
export function mapPaystackWebhookEvent(payload: unknown): MappedWebhookUpdate | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as { event?: string; data?: Record<string, unknown> };
  const event = typeof obj.event === 'string' ? obj.event : '';
  const data = obj.data && typeof obj.data === 'object' ? obj.data : null;
  if (!event || !data) return null;

  const customer =
    data.customer && typeof data.customer === 'object'
      ? (data.customer as { email?: string; customer_code?: string })
      : {};
  const metadata =
    data.metadata && typeof data.metadata === 'object'
      ? (data.metadata as { userId?: string; planInterval?: string })
      : {};
  const plan =
    data.plan && typeof data.plan === 'object'
      ? (data.plan as { interval?: string })
      : {};

  const interval: BillingInterval | null =
    metadata.planInterval === 'annual' || plan.interval === 'annually'
      ? 'annual'
      : metadata.planInterval === 'monthly' || plan.interval === 'monthly'
        ? 'monthly'
        : null;

  const nowIso = new Date().toISOString();
  const base = {
    event,
    userIdHint: typeof metadata.userId === 'string' ? metadata.userId : undefined,
    customerEmail: typeof customer.email === 'string' ? customer.email : undefined,
    customerCode: typeof customer.customer_code === 'string' ? customer.customer_code : undefined,
  };

  if (event === 'subscription.create' || event === 'charge.success') {
    return {
      ...base,
      patch: {
        tier: 'pro',
        status: 'active',
        interval: interval ?? 'monthly',
        paystackCustomerCode: base.customerCode ?? null,
        paystackSubscriptionCode:
          typeof data.subscription_code === 'string' ? data.subscription_code : undefined,
        nextBillingDateIso:
          typeof data.next_payment_date === 'string' ? data.next_payment_date : undefined,
        cancelAtPeriodEnd: false,
        updatedAtIso: nowIso,
      },
    };
  }

  if (event === 'invoice.payment_failed') {
    return {
      ...base,
      patch: {
        status: 'past_due',
        updatedAtIso: nowIso,
      },
    };
  }

  if (event === 'subscription.not_renew') {
    return {
      ...base,
      patch: {
        cancelAtPeriodEnd: true,
        updatedAtIso: nowIso,
      },
    };
  }

  if (event === 'subscription.disable') {
    return {
      ...base,
      patch: {
        tier: 'free',
        status: 'cancelled',
        cancelAtPeriodEnd: false,
        updatedAtIso: nowIso,
      },
    };
  }

  return null;
}
