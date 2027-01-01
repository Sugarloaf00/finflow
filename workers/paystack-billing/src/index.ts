/**
 * FinFlow South Africa — Free-Tier Cloudflare Worker for Live Paystack Billing
 *
 * Runs at R 0/month on Cloudflare Workers Free Plan (100,000 requests/day).
 * Handles:
 *   POST /api/billing/checkout    -> Initializes Paystack ZAR card / Instant EFT checkout
 *   POST /api/billing/verify      -> Verifies a Paystack transaction reference server-side
 *   POST /api/billing/manage-link -> Returns Paystack's 1-click Cancel / Update Card link
 *   POST /api/billing/webhook     -> Verifies Paystack HMAC-SHA512 webhook signature
 */

interface Env {
  PAYSTACK_SECRET_KEY: string;
  PAYSTACK_PLAN_MONTHLY?: string;
  PAYSTACK_PLAN_ANNUAL?: string;
  ALLOWED_ORIGINS?: string;
}

const PLANS = {
  monthly: { amountCents: 4900, label: 'monthly' as const },
  annual: { amountCents: 49000, label: 'annual' as const },
};

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowed = (
    env.ALLOWED_ORIGINS || 'https://finflow-za.web.app,https://finflow-za.firebaseapp.com,http://localhost:5173,http://127.0.0.1:4173'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const allowOrigin = allowed.includes(origin) ? origin : allowed[0] || '*';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    Vary: 'Origin',
  };
}

function json(body: unknown, status: number, request: Request, env: Env): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(request, env),
    },
  });
}

async function verifyPaystackHmacSha512(
  rawBody: string,
  signature: string | null,
  secret: string
): Promise<boolean> {
  if (!signature || !secret) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  const computedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const provided = signature.trim().toLowerCase();
  if (computedHex.length !== provided.length) return false;
  let diff = 0;
  for (let i = 0; i < computedHex.length; i++) {
    diff |= computedHex.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');

    if (request.method === 'GET' && path === '/api/health') {
      return json({ ok: true, paystackReady: Boolean(env.PAYSTACK_SECRET_KEY) }, 200, request, env);
    }

    if (!env.PAYSTACK_SECRET_KEY) {
      return json(
        { mode: 'setup_required', message: 'Set PAYSTACK_SECRET_KEY via wrangler secret put.' },
        200,
        request,
        env
      );
    }

    // 1. Initialize hosted Paystack ZAR checkout
    if (request.method === 'POST' && path === '/api/billing/checkout') {
      const body = (await request.json().catch(() => ({}))) as {
        interval?: 'monthly' | 'annual';
        email?: string;
        userId?: string;
        callbackUrl?: string;
      };
      const interval = body.interval === 'annual' ? 'annual' : 'monthly';
      const email = (body.email || '').trim();
      if (!email) {
        return json({ error: 'Customer email is required.' }, 400, request, env);
      }

      const planCode =
        interval === 'annual' ? env.PAYSTACK_PLAN_ANNUAL : env.PAYSTACK_PLAN_MONTHLY;

      const payload: Record<string, unknown> = {
        email,
        amount: PLANS[interval].amountCents,
        currency: 'ZAR',
        callback_url: body.callbackUrl || `https://finflow-za.web.app/app?billing=success&interval=${interval}`,
        channels: ['card', 'eft', 'apple_pay'],
        metadata: {
          userId: body.userId || '',
          planInterval: interval,
          app: 'finflow-za',
        },
      };
      if (planCode && planCode.trim()) {
        payload.plan = planCode.trim();
      }

      const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const psJson = (await psRes.json()) as {
        status?: boolean;
        message?: string;
        data?: { authorization_url?: string; reference?: string };
      };

      if (!psRes.ok || !psJson.status || !psJson.data?.authorization_url) {
        return json(
          { error: psJson.message || 'Paystack checkout initialization failed.' },
          502,
          request,
          env
        );
      }

      return json(
        {
          mode: 'live',
          authorizationUrl: psJson.data.authorization_url,
          reference: psJson.data.reference,
        },
        200,
        request,
        env
      );
    }

    // 2. Verify a completed Paystack transaction reference server-side
    if (request.method === 'POST' && path === '/api/billing/verify') {
      const body = (await request.json().catch(() => ({}))) as {
        reference?: string;
        interval?: 'monthly' | 'annual';
      };
      const reference = (body.reference || '').trim();
      if (!reference) {
        return json({ error: 'Transaction reference is required.' }, 400, request, env);
      }

      const psRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}` },
        }
      );
      const psJson = (await psRes.json()) as {
        status?: boolean;
        message?: string;
        data?: {
          status?: string;
          amount?: number;
          currency?: string;
          customer?: { customer_code?: string; email?: string };
          plan_object?: { interval?: string };
          metadata?: { planInterval?: string };
        };
      };

      if (!psRes.ok || !psJson.status || psJson.data?.status !== 'success') {
        return json(
          { verified: false, error: psJson.message || 'Payment not confirmed yet.' },
          402,
          request,
          env
        );
      }

      const paidAmount = Number(psJson.data.amount || 0);
      const interval: 'monthly' | 'annual' =
        paidAmount >= PLANS.annual.amountCents ||
        psJson.data.metadata?.planInterval === 'annual' ||
        psJson.data.plan_object?.interval === 'annually' ||
        body.interval === 'annual'
          ? 'annual'
          : 'monthly';

      if (paidAmount < PLANS.monthly.amountCents) {
        return json({ verified: false, error: 'Paid amount is below plan price.' }, 402, request, env);
      }

      const nextDate = new Date();
      if (interval === 'annual') {
        nextDate.setFullYear(nextDate.getFullYear() + 1);
      } else {
        nextDate.setMonth(nextDate.getMonth() + 1);
      }

      return json(
        {
          verified: true,
          subscription: {
            tier: 'pro',
            status: 'active',
            interval,
            paystackCustomerCode: psJson.data.customer?.customer_code ?? null,
            paystackSubscriptionCode: reference,
            nextBillingDateIso: nextDate.toISOString(),
            cancelAtPeriodEnd: false,
            updatedAtIso: new Date().toISOString(),
          },
        },
        200,
        request,
        env
      );
    }

    // 3. Paystack self-service Manage / Cancel Subscription link
    if (request.method === 'POST' && path === '/api/billing/manage-link') {
      const body = (await request.json().catch(() => ({}))) as { subscriptionCode?: string };
      const code = (body.subscriptionCode || '').trim();
      if (!code) {
        return json({ error: 'No active Paystack subscription code found.' }, 400, request, env);
      }
      const psRes = await fetch(
        `https://api.paystack.co/subscription/${encodeURIComponent(code)}/manage/link`,
        {
          headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}` },
        }
      );
      const psJson = (await psRes.json()) as { status?: boolean; data?: { link?: string }; message?: string };
      if (!psRes.ok || !psJson.status || !psJson.data?.link) {
        return json({ error: psJson.message || 'Could not create manage link.' }, 502, request, env);
      }
      return json({ link: psJson.data.link }, 200, request, env);
    }

    // 4. Paystack Webhook (HMAC-SHA512 verified)
    if (request.method === 'POST' && path === '/api/billing/webhook') {
      const rawBody = await request.text();
      const sig = request.headers.get('x-paystack-signature');
      const ok = await verifyPaystackHmacSha512(rawBody, sig, env.PAYSTACK_SECRET_KEY);
      if (!ok) {
        return json({ error: 'Invalid webhook signature.' }, 401, request, env);
      }
      return json({ received: true }, 200, request, env);
    }

    return json({ error: 'Not found' }, 404, request, env);
  },
};
