/**
 * FinFlow South Africa — Free-Tier Cloudflare Worker for Live Paystack Billing + Email
 *
 * Runs at R 0/month on Cloudflare Workers Free Plan (100,000 requests/day).
 *
 * Billing endpoints (Paystack SA — R 0/month fixed fee):
 *   POST /api/billing/checkout     -> Initializes Paystack ZAR card / Instant EFT checkout
 *   POST /api/billing/verify       -> Verifies a Paystack transaction reference server-side
 *   POST /api/billing/manage-link  -> Returns Paystack's 1-click Cancel / Update Card link
 *   POST /api/billing/webhook      -> Verifies Paystack HMAC-SHA512 webhook signature
 *
 * Email endpoints (Brevo 300 free emails/day OR Resend 3,000 free emails/month):
 *   POST /api/email/welcome        -> Sends branded "Thanks for signing up" email (+ Brevo list opt-in)
 *   POST /api/email/preference     -> Updates marketing opt-in / opt-out preference
 *   POST /api/email/marketing      -> Sends developer-authorized marketing campaign (POPIA 1-click unsub)
 *   GET  /api/email/unsubscribe    -> HMAC-verified 1-click unsubscribe confirmation page
 */

interface Env {
  // Paystack (R 0/month fixed fee)
  PAYSTACK_SECRET_KEY?: string;
  PAYSTACK_PLAN_MONTHLY?: string;
  PAYSTACK_PLAN_ANNUAL?: string;

  // Email delivery (choose ONE free provider: Brevo 300/day OR Resend 3,000/month)
  BREVO_API_KEY?: string;
  BREVO_LIST_ID?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM_ADDRESS?: string;
  EMAIL_FROM_NAME?: string;
  EMAIL_REPLY_TO?: string;
  EMAIL_UNSUBSCRIBE_SECRET?: string;
  AUTO_EMAILS_ENABLED?: string;

  // Optional free official Meta Graph API (Instagram + Facebook Page) & WhatsApp Cloud API
  META_PAGE_ACCESS_TOKEN?: string;
  META_PAGE_ID?: string;
  META_IG_ACCOUNT_ID?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;

  // Security & CORS
  DEVELOPER_EMAIL?: string;
  ALLOWED_ORIGINS?: string;
}

const PLANS = {
  monthly: { amountCents: 4900, label: 'monthly' as const },
  annual: { amountCents: 49000, label: 'annual' as const },
};

const DEFAULT_DEVELOPER_EMAIL = 'heinrichvandermerwe40@gmail.com';
const DEFAULT_FROM_NAME = 'FinFlow Simple Money';
const DEFAULT_BRAND_EMAIL = 'hello@finflow.co.za';

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowed = (
    env.ALLOWED_ORIGINS ||
    'https://finflow-za.web.app,https://finflow-za.firebaseapp.com,http://localhost:5173,http://127.0.0.1:4173'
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

async function hmacHex(
  algorithm: 'SHA-256' | 'SHA-512',
  raw: string,
  secret: string
): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(raw));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyPaystackHmacSha512(
  rawBody: string,
  signature: string | null,
  secret: string
): Promise<boolean> {
  if (!signature || !secret) return false;
  const computedHex = await hmacHex('SHA-512', rawBody, secret);
  return constantTimeEqual(computedHex, signature.trim().toLowerCase());
}

function normalizeBrevoApiKey(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/^["']+|["']+$/g, '').trim();
  if (!trimmed) return '';
  // If a Brevo MCP base64 token ({"api_key":"xkeysib-..."}) was pasted, unwrap it cleanly
  if (trimmed.startsWith('eyJ')) {
    try {
      const decoded = JSON.parse(atob(trimmed)) as { api_key?: string };
      if (typeof decoded.api_key === 'string' && decoded.api_key.trim()) {
        return decoded.api_key.trim();
      }
    } catch {
      // fall through
    }
  }
  return trimmed;
}

function detectEmailProvider(env: Env): 'brevo' | 'resend' | null {
  if (normalizeBrevoApiKey(env.BREVO_API_KEY)) return 'brevo';
  if (env.RESEND_API_KEY && env.RESEND_API_KEY.trim()) return 'resend';
  return null;
}

async function sendTransactionalEmail(
  env: Env,
  params: {
    toEmail: string;
    toName?: string;
    subject: string;
    html: string;
    text: string;
  }
): Promise<{ provider: 'brevo' | 'resend'; messageId?: string }> {
  const provider = detectEmailProvider(env);
  if (!provider) {
    throw new Error('No email provider configured.');
  }

  const fromName = (env.EMAIL_FROM_NAME || DEFAULT_FROM_NAME).trim();
  const replyTo = (env.EMAIL_REPLY_TO || DEFAULT_BRAND_EMAIL).trim();

  if (provider === 'brevo') {
    const brevoKey = normalizeBrevoApiKey(env.BREVO_API_KEY);
    const fromEmail = (env.EMAIL_FROM_ADDRESS || DEFAULT_BRAND_EMAIL).trim();
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        replyTo: { email: replyTo, name: fromName },
        to: [{ email: params.toEmail, name: params.toName || undefined }],
        subject: params.subject,
        htmlContent: params.html,
        textContent: params.text,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string };
    if (!res.ok) {
      const msg = data.message || `Brevo returned status ${res.status}`;
      if (msg.toLowerCase().includes('key not found') || res.status === 401) {
        throw new Error(
          'Brevo API key was rejected. Generate a fresh API v3 key in Brevo (SMTP & API -> API Keys) and run: npx wrangler secret put BREVO_API_KEY'
        );
      }
      throw new Error(msg);
    }
    return { provider: 'brevo', messageId: data.messageId };
  }

  // Resend API (3,000 free emails/month)
  const fromEmail = (env.EMAIL_FROM_ADDRESS || 'onboarding@resend.dev').trim();
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY!.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      reply_to: replyTo,
      to: [params.toEmail],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Resend returned status ${res.status}`);
  }
  return { provider: 'resend', messageId: data.id };
}

async function syncBrevoContact(
  env: Env,
  email: string,
  name: string,
  marketingOptIn: boolean
): Promise<void> {
  const brevoKey = normalizeBrevoApiKey(env.BREVO_API_KEY);
  if (!brevoKey) return;
  const listId = Number(env.BREVO_LIST_ID || '');
  const payload: Record<string, unknown> = {
    email,
    emailBlacklisted: !marketingOptIn,
    updateEnabled: true,
  };
  if (name.trim()) {
    payload.attributes = { FIRSTNAME: name.trim().split(/\s+/)[0] };
  }
  if (Number.isFinite(listId) && listId > 0) {
    if (marketingOptIn) {
      payload.listIds = [listId];
    } else {
      payload.unlinkListIds = [listId];
    }
  }
  await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers: {
      'api-key': brevoKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

function decodeJwtPayloadEmail(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded)) as { email?: string; exp?: number };
    if (decoded.exp && decoded.exp * 1000 < Date.now()) return null;
    return typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');
    const emailProvider = detectEmailProvider(env);

    // Health & 24/7 Growth Hub Status
    if (request.method === 'GET' && (path === '/api/health' || path === '/api/growth/status')) {
      return json(
        {
          ok: true,
          paystackReady: Boolean(env.PAYSTACK_SECRET_KEY),
          emailReady: Boolean(emailProvider),
          emailProvider,
          fromEmail: (env.EMAIL_FROM_ADDRESS || DEFAULT_BRAND_EMAIL).trim(),
          cronSchedule: 'Daily 09:00 SAST (24/7 Cloudflare Edge)',
          autoEmailsEnabled: String(env.AUTO_EMAILS_ENABLED || '').toLowerCase() === 'true',
          channels: {
            crm: Boolean(normalizeBrevoApiKey(env.BREVO_API_KEY)),
            email: Boolean(emailProvider),
            facebook: Boolean(env.META_PAGE_ACCESS_TOKEN && env.META_PAGE_ID),
            instagram: Boolean(env.META_PAGE_ACCESS_TOKEN && env.META_IG_ACCOUNT_ID),
            whatsapp: Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
          },
        },
        200,
        request,
        env
      );
    }

    // =========================================================================
    // LIGHTWEIGHT 24/7 CRM, SOCIAL & WHATSAPP ENDPOINTS (Developer only)
    // =========================================================================

    const checkDevAuth = (claimedEmail?: string): boolean => {
      const devEmail = (env.DEVELOPER_EMAIL || DEFAULT_DEVELOPER_EMAIL).trim().toLowerCase();
      const tokenEmail = decodeJwtPayloadEmail(request.headers.get('Authorization'));
      const claimed = (claimedEmail || '').trim().toLowerCase();
      return tokenEmail === devEmail || (!tokenEmail && claimed === devEmail);
    };

    // CRM: List contacts
    if (request.method === 'GET' && path === '/api/crm/contacts') {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const brevoKey = normalizeBrevoApiKey(env.BREVO_API_KEY);
      if (!brevoKey) {
        return json({ contacts: [], provider: null }, 200, request, env);
      }
      const res = await fetch('https://api.brevo.com/v3/contacts?limit=100&sort=desc', {
        headers: { 'api-key': brevoKey, Accept: 'application/json' },
      });
      const data = (await res.json().catch(() => ({}))) as {
        contacts?: Array<{
          id?: number;
          email?: string;
          emailBlacklisted?: boolean;
          createdAt?: string;
          attributes?: Record<string, unknown>;
        }>;
        message?: string;
      };
      if (!res.ok) {
        return json({ error: data.message || `CRM returned status ${res.status}` }, 502, request, env);
      }
      const contacts = (data.contacts || []).map((c) => ({
        id: String(c.id ?? c.email ?? ''),
        email: String(c.email ?? ''),
        name: String(c.attributes?.FIRSTNAME || c.attributes?.NAME || ''),
        whatsapp: String(c.attributes?.WHATSAPP || c.attributes?.SMS || ''),
        stage: String(c.attributes?.STAGE || 'Lead'),
        subscribed: !c.emailBlacklisted,
        createdAt: c.createdAt || '',
      }));
      return json({ contacts, provider: 'brevo' }, 200, request, env);
    }

    // CRM: Add or update contact
    if (request.method === 'POST' && path === '/api/crm/contacts') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        email?: string;
        name?: string;
        whatsapp?: string;
        stage?: string;
        subscribed?: boolean;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const email = (body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Valid contact email is required.' }, 400, request, env);
      }
      const brevoKey = normalizeBrevoApiKey(env.BREVO_API_KEY);
      if (!brevoKey) {
        return json({ mode: 'setup_required', message: 'Connect Brevo API key to sync CRM contacts.' }, 200, request, env);
      }
      const attributes: Record<string, string> = {};
      if (body.name?.trim()) attributes.FIRSTNAME = body.name.trim();
      if (body.whatsapp?.trim()) attributes.WHATSAPP = body.whatsapp.trim();
      if (body.stage?.trim()) attributes.STAGE = body.stage.trim();

      const res = await fetch('https://api.brevo.com/v3/contacts', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email,
          attributes,
          emailBlacklisted: body.subscribed === false,
          updateEnabled: true,
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { message?: string };
        return json({ error: errData.message || `Could not save contact (${res.status}).` }, 502, request, env);
      }
      return json({ ok: true, email }, 200, request, env);
    }

    // Social: Publish directly to Facebook Page & Instagram Business (Meta Graph API — R 0)
    if (request.method === 'POST' && path === '/api/social/publish') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        platform?: 'facebook' | 'instagram';
        caption?: string;
        imageUrl?: string;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const caption = (body.caption || '').trim();
      if (!caption) {
        return json({ error: 'Post text is required.' }, 400, request, env);
      }
      const token = (env.META_PAGE_ACCESS_TOKEN || '').trim();
      if (!token) {
        return json(
          {
            mode: 'setup_required',
            message: 'Add META_PAGE_ACCESS_TOKEN to publish directly to Facebook & Instagram. See GROWTH_HUB_247_SETUP.md.',
          },
          200,
          request,
          env
        );
      }

      if (body.platform === 'facebook') {
        const pageId = (env.META_PAGE_ID || '').trim();
        if (!pageId) {
          return json({ mode: 'setup_required', message: 'Set META_PAGE_ID in Cloudflare Worker.' }, 200, request, env);
        }
        const fbRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: caption, access_token: token }),
        });
        const fbData = (await fbRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
        if (!fbRes.ok || !fbData.id) {
          return json({ error: fbData.error?.message || 'Facebook publish failed.' }, 502, request, env);
        }
        return json({ ok: true, mode: 'published', platform: 'facebook', postId: fbData.id }, 200, request, env);
      }

      if (body.platform === 'instagram') {
        const igId = (env.META_IG_ACCOUNT_ID || '').trim();
        const imageUrl = (body.imageUrl || '').trim();
        if (!igId) {
          return json({ mode: 'setup_required', message: 'Set META_IG_ACCOUNT_ID in Cloudflare Worker.' }, 200, request, env);
        }
        if (!imageUrl) {
          return json({ error: 'Instagram requires a public image URL.' }, 400, request, env);
        }
        const createRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igId)}/media`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image_url: imageUrl, caption, access_token: token }),
          }
        );
        const createData = (await createRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
        if (!createRes.ok || !createData.id) {
          return json({ error: createData.error?.message || 'Instagram media upload failed.' }, 502, request, env);
        }
        const pubRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igId)}/media_publish`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ creation_id: createData.id, access_token: token }),
          }
        );
        const pubData = (await pubRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
        if (!pubRes.ok || !pubData.id) {
          return json({ error: pubData.error?.message || 'Instagram publish failed.' }, 502, request, env);
        }
        return json({ ok: true, mode: 'published', platform: 'instagram', postId: pubData.id }, 200, request, env);
      }

      return json({ error: 'Unsupported social platform.' }, 400, request, env);
    }

    // WhatsApp Business Cloud API (Meta — 1,000 free service replies/mo)
    if (request.method === 'POST' && path === '/api/whatsapp/send') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        toPhone?: string;
        message?: string;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const waToken = (env.WHATSAPP_ACCESS_TOKEN || '').trim();
      const phoneId = (env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
      if (!waToken || !phoneId) {
        return json(
          {
            mode: 'setup_required',
            message: 'Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID to send via WhatsApp Cloud API.',
          },
          200,
          request,
          env
        );
      }
      const to = (body.toPhone || '').replace(/[^\d]/g, '');
      const text = (body.message || '').trim();
      if (to.length < 10 || !text) {
        return json({ error: 'Valid phone number (e.g. 27815349663) and message are required.' }, 400, request, env);
      }
      const waRes = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${waToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to,
            type: 'text',
            text: { body: text },
          }),
        }
      );
      const waData = (await waRes.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!waRes.ok) {
        return json({ error: waData.error?.message || 'WhatsApp send failed.' }, 502, request, env);
      }
      return json({ ok: true, mode: 'sent' }, 200, request, env);
    }

    // =========================================================================
    // EMAIL ENDPOINTS (R 0/month via Brevo 300/day or Resend 3,000/month)
    // =========================================================================

    // 1. One-click POPIA unsubscribe landing page
    if (request.method === 'GET' && path === '/api/email/unsubscribe') {
      const email = (url.searchParams.get('email') || '').trim().toLowerCase();
      const sig = (url.searchParams.get('sig') || '').trim().toLowerCase();
      const secret = (
        env.EMAIL_UNSUBSCRIBE_SECRET ||
        env.BREVO_API_KEY ||
        env.RESEND_API_KEY ||
        'finflow-unsub'
      ).trim();

      const expectedSig = email ? await hmacHex('SHA-256', email, secret) : '';
      const valid = Boolean(email && sig && constantTimeEqual(expectedSig.slice(0, 32), sig));

      if (valid) {
        await syncBrevoContact(env, email, '', false);
      }

      const pageHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>FinFlow Email Preferences</title>
  </head>
  <body style="margin:0;padding:40px 16px;background:#FAF6EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2D2822;">
    <div style="max-width:460px;margin:0 auto;background:#FFFDF8;border:1.5px solid #DED4BE;border-radius:20px;padding:28px;text-align:center;">
      <p style="margin:0 0 8px 0;font-size:13px;font-weight:800;color:#1F513F;">FinFlow Simple Money</p>
      <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;">${
        valid ? 'You have been unsubscribed' : 'Invalid unsubscribe link'
      }</h1>
      <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#6E6354;">${
        valid
          ? `We removed <strong>${email.replace(/[<>&"]/g, '')}</strong> from FinFlow marketing and payday tip emails. You will still receive important password reset emails if you request them.`
          : 'This unsubscribe link is missing or invalid. You can also turn off marketing emails anytime inside FinFlow Settings.'
      }</p>
      <a href="https://finflow-za.web.app" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#1F513F;color:#FFFDF8;text-decoration:none;font-size:13px;font-weight:700;">Back to FinFlow</a>
    </div>
  </body>
</html>`;

      return new Response(pageHtml, {
        status: valid ? 200 : 400,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    // 2. "Thanks for signing up" Welcome Email
    if (request.method === 'POST' && path === '/api/email/welcome') {
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        name?: string;
        marketingOptIn?: boolean;
        subject?: string;
        html?: string;
        text?: string;
      };
      const email = (body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Valid recipient email is required.' }, 400, request, env);
      }

      if (!emailProvider) {
        return json(
          {
            mode: 'setup_required',
            message: 'Set BREVO_API_KEY (free 300/day) or RESEND_API_KEY (free 3,000/mo) via wrangler secret put.',
          },
          200,
          request,
          env
        );
      }

      const name = (body.name || '').trim();
      const firstName = name.split(/\s+/)[0] || 'there';
      const subject = (body.subject || `Welcome to FinFlow, ${firstName}`).slice(0, 140);
      const html =
        body.html ||
        `<p>Hi ${firstName},</p><p>Thanks for signing up for FinFlow Simple Money. Open your dashboard anytime at <a href="https://finflow-za.web.app/app">finflow-za.web.app/app</a>.</p>`;
      const text =
        body.text ||
        `Hi ${firstName},\n\nThanks for signing up for FinFlow Simple Money. Open your dashboard at https://finflow-za.web.app/app`;

      try {
        const sent = await sendTransactionalEmail(env, {
          toEmail: email,
          toName: name,
          subject,
          html,
          text,
        });
        await syncBrevoContact(env, email, name, body.marketingOptIn !== false);
        return json(
          { ok: true, mode: 'sent', provider: sent.provider, messageId: sent.messageId },
          200,
          request,
          env
        );
      } catch (err) {
        return json(
          { error: err instanceof Error ? err.message : 'Failed to send welcome email.' },
          502,
          request,
          env
        );
      }
    }

    // 3. Sync Marketing Email Opt-In / Opt-Out Preference
    if (request.method === 'POST' && path === '/api/email/preference') {
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        name?: string;
        marketingOptIn?: boolean;
      };
      const email = (body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Valid email is required.' }, 400, request, env);
      }
      await syncBrevoContact(env, email, body.name || '', Boolean(body.marketingOptIn));
      return json({ ok: true, marketingOptIn: Boolean(body.marketingOptIn) }, 200, request, env);
    }

    // 4. Developer Marketing Campaign Broadcast
    if (request.method === 'POST' && path === '/api/email/marketing') {
      const devEmail = (env.DEVELOPER_EMAIL || DEFAULT_DEVELOPER_EMAIL).trim().toLowerCase();
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        recipients?: string[];
        subject?: string;
        html?: string;
        text?: string;
      };

      const tokenEmail = decodeJwtPayloadEmail(request.headers.get('Authorization'));
      const claimedEmail = (body.senderEmail || '').trim().toLowerCase();
      const isAuthorizedDev =
        tokenEmail === devEmail || (!tokenEmail && claimedEmail === devEmail);

      if (!isAuthorizedDev) {
        return json(
          { error: 'Only the FinFlow developer account can send marketing broadcasts.' },
          403,
          request,
          env
        );
      }

      if (!emailProvider) {
        return json(
          {
            mode: 'setup_required',
            message: 'Set BREVO_API_KEY (free 300/day) or RESEND_API_KEY (free 3,000/mo) via wrangler secret put.',
          },
          200,
          request,
          env
        );
      }

      const recipients = Array.isArray(body.recipients)
        ? body.recipients
            .map((e) => String(e).trim().toLowerCase())
            .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
            .slice(0, 100)
        : [];

      if (recipients.length === 0) {
        return json({ error: 'At least one valid recipient email is required.' }, 400, request, env);
      }

      const subject = (body.subject || 'Update from FinFlow').trim().slice(0, 160);
      const baseHtml = (body.html || '').trim();
      const baseText = (body.text || '').trim();
      if (!baseHtml || !baseText) {
        return json({ error: 'Both HTML and plain-text email content are required.' }, 400, request, env);
      }

      const unsubSecret = (
        env.EMAIL_UNSUBSCRIBE_SECRET ||
        env.BREVO_API_KEY ||
        env.RESEND_API_KEY ||
        'finflow-unsub'
      ).trim();

      let sentCount = 0;
      const errors: string[] = [];

      for (const toEmail of recipients) {
        try {
          const sig = (await hmacHex('SHA-256', toEmail, unsubSecret)).slice(0, 32);
          const unsubUrl = `${url.origin}/api/email/unsubscribe?email=${encodeURIComponent(toEmail)}&sig=${sig}`;
          const personalizedHtml = baseHtml.replace(
            /\/api\/email\/unsubscribe\?email=[^"'\s]+/g,
            unsubUrl.replace(url.origin, '')
          );
          const personalizedText = baseText.includes('Unsubscribe:')
            ? baseText.replace(/Unsubscribe:\s*\S+/g, `Unsubscribe: ${unsubUrl}`)
            : `${baseText}\nUnsubscribe: ${unsubUrl}`;

          await sendTransactionalEmail(env, {
            toEmail,
            subject,
            html: personalizedHtml,
            text: personalizedText,
          });
          sentCount += 1;
        } catch (err) {
          errors.push(`${toEmail}: ${err instanceof Error ? err.message : 'failed'}`);
        }
      }

      if (sentCount === 0) {
        return json({ error: errors[0] || 'Failed to deliver campaign.' }, 502, request, env);
      }

      return json(
        {
          ok: true,
          mode: 'sent',
          provider: emailProvider,
          sentCount,
          failedCount: errors.length,
          message: `Sent "${subject}" to ${sentCount} recipient${sentCount === 1 ? '' : 's'} via ${emailProvider}.`,
        },
        200,
        request,
        env
      );
    }

    // =========================================================================
    // PAYSTACK BILLING ENDPOINTS (R 0/month fixed fee)
    // =========================================================================

    if (!path.startsWith('/api/billing/')) {
      return json({ error: 'Not found' }, 404, request, env);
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
        callback_url:
          body.callbackUrl || `https://finflow-za.web.app/app?billing=success&interval=${interval}`,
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
        return json(
          { verified: false, error: 'Paid amount is below plan price.' },
          402,
          request,
          env
        );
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
      const psJson = (await psRes.json()) as {
        status?: boolean;
        data?: { link?: string };
        message?: string;
      };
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

  /**
   * 24/7 Scheduled Automation Runner (Cloudflare Cron: Daily 09:00 SAST / 07:00 UTC)
   * Runs automatically on Cloudflare's edge even when your computer is turned off.
   */
  async scheduled(_controller: unknown, env: Env): Promise<void> {
    if (String(env.AUTO_EMAILS_ENABLED || '').toLowerCase() !== 'true') {
      return;
    }
    const brevoKey = normalizeBrevoApiKey(env.BREVO_API_KEY);
    if (!brevoKey) return;

    const now = new Date();
    const dayOfMonth = now.getUTCDate();
    const month = now.getUTCMonth() + 1; // 1-12

    // Fetch opted-in contacts
    const res = await fetch('https://api.brevo.com/v3/contacts?limit=100', {
      headers: { 'api-key': brevoKey, Accept: 'application/json' },
    }).catch(() => null);
    if (!res || !res.ok) return;

    const data = (await res.json().catch(() => ({}))) as {
      contacts?: Array<{
        email?: string;
        emailBlacklisted?: boolean;
        createdAt?: string;
        attributes?: Record<string, unknown>;
      }>;
    };
    const activeContacts = (data.contacts || []).filter((c) => c.email && !c.emailBlacklisted);
    if (activeContacts.length === 0) return;

    // 1. Monthly 25th Payday Check-In
    if (dayOfMonth === 25) {
      for (const c of activeContacts) {
        const first = String(c.attributes?.FIRSTNAME || 'there').split(/\s+/)[0] || 'there';
        await sendTransactionalEmail(env, {
          toEmail: c.email!,
          toName: first,
          subject: 'Payday check-in: see what is left after debit orders',
          html: `<p>Hi ${first},</p><p>Payday is here. Open FinFlow for five minutes to check your debit orders and see what is left for the month.</p><p><a href="https://finflow-za.web.app/app">Open FinFlow</a></p>`,
          text: `Hi ${first},\n\nPayday is here. Open FinFlow to check your debit orders and see what is left for the month: https://finflow-za.web.app/app`,
        }).catch(() => {});
      }
    }

    // 2. February SARS R 46,000 TFSA Deadline Reminder (1 Feb & 15 Feb)
    if (month === 2 && (dayOfMonth === 1 || dayOfMonth === 15)) {
      for (const c of activeContacts) {
        const first = String(c.attributes?.FIRSTNAME || 'there').split(/\s+/)[0] || 'there';
        await sendTransactionalEmail(env, {
          toEmail: c.email!,
          toName: first,
          subject: 'Check your R 46,000 tax-free cap before 28 February',
          html: `<p>Hi ${first},</p><p>South Africa's 2026/27 tax year ends on 28 February. Check your R 46,000 tax-free savings room in FinFlow so you stay within the limit.</p><p><a href="https://finflow-za.web.app/app">Check my tax-free limit</a></p>`,
          text: `Hi ${first},\n\nSouth Africa's 2026/27 tax year ends on 28 February. Check your R 46,000 tax-free savings room in FinFlow: https://finflow-za.web.app/app`,
        }).catch(() => {});
      }
    }
  },
};
