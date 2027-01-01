/**
 * FinFlow South Africa — Full-Stack 24/7 Cloudflare Worker
 *
 * Runs at R 0/month on Cloudflare Workers + Cloudflare KV + Daily Cron Trigger.
 * Zero Brevo, zero third-party branding, zero paywalls.
 *
 * CRM & Growth Hub (backed by Cloudflare KV `FINFLOW_CRM`):
 *   GET    /api/growth/status        -> Live health & channel readiness
 *   GET    /api/crm/contacts         -> List all contacts from Cloudflare KV
 *   POST   /api/crm/contacts         -> Create or update a contact
 *   DELETE /api/crm/contacts/:id     -> Delete a contact
 *   GET    /api/crm/automations      -> Read 24/7 automation toggles
 *   POST   /api/crm/automations      -> Toggle automations ON/OFF live
 *   GET    /api/crm/settings         -> Read brand sender settings
 *   POST   /api/crm/settings         -> Save brand sender settings live
 *   GET    /api/crm/activity         -> Live activity log (last 50 events)
 *   GET    /api/social/posts         -> List drafted/scheduled/published social posts
 *   POST   /api/social/posts         -> Save draft or schedule a post
 *   DELETE /api/social/posts/:id     -> Delete a queued social post
 *   POST   /api/social/publish       -> Publish directly to Facebook Page / Instagram
 *   POST   /api/whatsapp/send        -> Send via official Meta WhatsApp Business Cloud API
 *
 * Emails (Google Apps Script Mailer on your FinFlow Gmail OR Resend — zero branding):
 *   POST   /api/email/welcome        -> Adds user to KV CRM + sends Welcome email
 *   POST   /api/email/preference     -> Updates opt-in status in KV CRM
 *   POST   /api/email/marketing      -> Sends campaign with signed 1-click POPIA unsubscribe
 *   GET    /api/email/unsubscribe    -> HMAC-verified 1-click unsubscribe page + KV update
 *
 * Billing (Paystack SA — R 0/month fixed fee):
 *   POST   /api/billing/checkout | /verify | /manage-link | /webhook
 */

interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

interface Env {
  FINFLOW_CRM?: KVNamespaceLike;

  // Zero-branding Email Relays (choose ONE: Google Apps Script on your FinFlow Gmail OR Resend)
  GOOGLE_MAILER_WEBHOOK_URL?: string;
  GOOGLE_MAILER_SECRET?: string;
  RESEND_API_KEY?: string;

  EMAIL_FROM_ADDRESS?: string;
  EMAIL_FROM_NAME?: string;
  EMAIL_REPLY_TO?: string;
  EMAIL_UNSUBSCRIBE_SECRET?: string;

  // Optional free official Meta Graph API (Facebook + Instagram) & WhatsApp Cloud API
  META_PAGE_ACCESS_TOKEN?: string;
  META_PAGE_ID?: string;
  META_IG_ACCOUNT_ID?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;

  // Paystack SA (R 0/month fixed fee)
  PAYSTACK_SECRET_KEY?: string;
  PAYSTACK_PLAN_MONTHLY?: string;
  PAYSTACK_PLAN_ANNUAL?: string;

  // Security & CORS
  DEVELOPER_EMAIL?: string;
  ALLOWED_ORIGINS?: string;
}

type AutomationId =
  | 'welcome_signup'
  | 'day1_first_bank'
  | 'day3_csv_nudge'
  | 'day7_checkin'
  | 'payday_20th'
  | 'payday_25th'
  | 'winback_14d'
  | 'promo_januworry'
  | 'sars_feb_tfsa'
  | 'promo_annual_save';

interface CrmContact {
  id: string;
  email: string;
  name: string;
  whatsapp: string;
  stage: 'Lead' | 'Trial' | 'Beta' | 'Pro' | 'Paused';
  source: string;
  notes: string;
  subscribed: boolean;
  createdAt: string;
  updatedAt: string;
  sentAutomations?: string[];
  day3Sent?: boolean;
}

interface AutomationRule {
  id: AutomationId;
  category: 'onboarding' | 'retention' | 'promotions';
  title: string;
  schedule: string;
  description: string;
  subject: string;
  bodyText: string;
  ctaLabel: string;
  enabled: boolean;
  lastRunAt: string | null;
  runCount: number;
}

interface PromotionOffer {
  id: string;
  code: string;
  title: string;
  offerSummary: string;
  validUntil: string;
  active: boolean;
  createdAt: string;
}

interface SocialPostItem {
  id: string;
  platforms: Array<'facebook' | 'instagram' | 'whatsapp' | 'x'>;
  caption: string;
  imageUrl: string;
  scheduledFor: string | null;
  status: 'draft' | 'scheduled' | 'published';
  createdAt: string;
  publishedAt: string | null;
}

interface BrandSettings {
  fromName: string;
  fromEmail: string;
  replyTo: string;
  whatsappNumber: string;
}

interface ActivityItem {
  id: string;
  type: 'crm' | 'email' | 'automation' | 'social' | 'unsubscribe';
  summary: string;
  timestamp: string;
}

const PLANS = {
  monthly: { amountCents: 4900, label: 'monthly' as const },
  annual: { amountCents: 49000, label: 'annual' as const },
};

const DEFAULT_DEVELOPER_EMAIL = 'heinrichvandermerwe40@gmail.com';
const DEFAULT_FROM_NAME = 'FinFlow Simple Money';
const DEFAULT_BRAND_EMAIL = 'Heinrichvandermerwe40@gmail.com';

const KV_CONTACTS = 'crm:contacts';
const KV_AUTOMATIONS = 'crm:automations';
const KV_PROMOTIONS = 'crm:promotions';
const KV_SOCIAL_POSTS = 'crm:social_posts';
const KV_SETTINGS = 'crm:settings';
const KV_ACTIVITY = 'crm:activity';

const DEFAULT_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'welcome_signup',
    category: 'onboarding',
    title: 'Welcome email on sign-up',
    schedule: 'Instant · 24/7',
    description: 'Adds new sign-ups to your CRM and sends the branded FinFlow welcome email.',
    subject: 'Welcome to FinFlow',
    bodyText: 'Your FinFlow account is live and starts clean at R 0.00. Add your main bank account under My Banks or drop in a CSV statement under Spending.',
    ctaLabel: 'Open FinFlow',
    enabled: true,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'day1_first_bank',
    category: 'onboarding',
    title: 'Day 1: Add your first bank',
    schedule: '1 day after sign-up · 09:00 SAST',
    description: 'Friendly 1-minute reminder to add a cheque, savings, or credit card account (no bank passwords).',
    subject: 'Ready to add your first bank account?',
    bodyText: 'Adding your main cheque or savings account takes 30 seconds and never asks for your banking password or PIN. Once it is in, your home screen shows your real combined balance.',
    ctaLabel: 'Add my first bank',
    enabled: true,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'day3_csv_nudge',
    category: 'onboarding',
    title: 'Day 3: Bank CSV tip',
    schedule: '3 days after sign-up · 09:00 SAST',
    description: 'Shows new users how dropping a bank CSV skips manual typing and sorts local shops.',
    subject: 'Quick tip: upload your bank CSV instead of typing',
    bodyText: 'Open your banking app, download last month as a CSV, and drop it into FinFlow under Spending. Checkers, Woolworths, Engen, Vodacom, and Eskom get sorted automatically and duplicates are skipped.',
    ctaLabel: 'Upload a bank CSV',
    enabled: true,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'day7_checkin',
    category: 'onboarding',
    title: 'Day 7: First week check-in',
    schedule: '7 days after sign-up · 09:00 SAST',
    description: 'Checks in after week one, highlights the privacy eye toggle, and offers WhatsApp support.',
    subject: 'How is FinFlow working for you so far?',
    bodyText: 'You have had FinFlow for a week. Remember you can tap the eye icon in the top bar to blur your balances in public, or export everything to Excel anytime. Reply or WhatsApp 081 534 9663 if you need a hand.',
    ctaLabel: 'Open my dashboard',
    enabled: true,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'payday_20th',
    category: 'retention',
    title: 'Monthly 20th payday prep',
    schedule: '20th of every month · 09:00 SAST',
    description: 'For 20th-cycle earners: review debit orders and set your spending target for the new month.',
    subject: '20th payday check-in: review your upcoming debit orders',
    bodyText: 'If your salary lands around the 20th, take five minutes in FinFlow today to tick off rent, fibre, medical aid, and insurance so you know what is truly left to spend.',
    ctaLabel: 'Open my Payday routine',
    enabled: false,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'payday_25th',
    category: 'retention',
    title: 'Monthly 25th Payday check-in',
    schedule: '25th of every month · 09:00 SAST',
    description: 'Main SA payday routine reminder for opted-in users.',
    subject: 'Payday check-in: see what is left after debit orders',
    bodyText: 'Salary lands, debit orders wait a few days, and your bank balance looks bigger than what you can actually spend. Open FinFlow for five minutes today to see your real leftover number.',
    ctaLabel: 'Open FinFlow',
    enabled: true,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'winback_14d',
    category: 'retention',
    title: '14-day check-in for quiet accounts',
    schedule: '14 days after sign-up · 09:00 SAST',
    description: 'Re-engages Lead/Trial/Paused users before their next payday.',
    subject: 'Get your money sorted before next payday',
    bodyText: 'Drop your latest bank CSV into FinFlow before next payday so you can spot quiet monthly subscriptions, bank fees, and what is left for savings goals.',
    ctaLabel: 'See my money snapshot',
    enabled: false,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'promo_januworry',
    category: 'promotions',
    title: 'Januworry Reset promotion',
    schedule: '3 Jan & 10 Jan · 09:00 SAST',
    description: 'Seasonal January reset offer highlighting the R 490/year plan (2 months free).',
    subject: 'A clean look at your money for January (2 months free)',
    bodyText: 'December slips spread across accounts make January feel six weeks long. Upload your December CSV into FinFlow, spot quiet subscriptions, and save R 98 when you switch to the annual plan (R 490/year, 2 months free).',
    ctaLabel: 'View annual plan',
    enabled: true,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'sars_feb_tfsa',
    category: 'promotions',
    title: 'February SARS R 46,000 reminder',
    schedule: '1 Feb, 15 Feb & 24 Feb · 09:00 SAST',
    description: 'Reminds users before the 28 February SARS tax-free savings cutoff.',
    subject: 'Check your R 46,000 tax-free cap before 28 February',
    bodyText: 'South Africa’s 2026/27 annual tax-free savings limit is R 46,000 (R 500,000 lifetime). Check your remaining room in FinFlow Budgets & Goals before 28 February so you avoid SARS’s 40% excess penalty.',
    ctaLabel: 'Check my tax-free limit',
    enabled: true,
    lastRunAt: null,
    runCount: 0,
  },
  {
    id: 'promo_annual_save',
    category: 'promotions',
    title: 'Quarterly Annual Plan promo',
    schedule: '1 Mar, 1 Jun, 1 Sep, 1 Nov · 09:00 SAST',
    description: 'Promotes the R 490/year annual plan (Save R 98 · 2 months free) to monthly/trial users.',
    subject: 'Save R 98 on FinFlow with 2 months free',
    bodyText: 'Switch from monthly (R 49/mo) to annual (R 490/year) and get 2 months free. Same unlimited SA bank accounts, CSV import, payday cycles, and SARS tax-free tracking.',
    ctaLabel: 'Switch to annual',
    enabled: false,
    lastRunAt: null,
    runCount: 0,
  },
];

const DEFAULT_PROMOTIONS: PromotionOffer[] = [
  {
    id: 'promo_annual_2free',
    code: 'ANNUAL2FREE',
    title: 'Annual Plan — 2 Months Free',
    offerSummary: 'Pay R 490/year instead of R 588 (works out to R 40.83/month, save R 98).',
    validUntil: 'Ongoing',
    active: true,
    createdAt: '2027-01-01T00:00:00.000Z',
  },
  {
    id: 'promo_founding50',
    code: 'FOUNDING50',
    title: 'Founding 50 Beta Testers',
    offerSummary: 'Early South African testers get direct founder WhatsApp onboarding and priority bank parser updates.',
    validUntil: 'First 50 users',
    active: true,
    createdAt: '2027-01-01T00:00:00.000Z',
  },
  {
    id: 'promo_januworry',
    code: 'JANUWORRY',
    title: 'Januworry Fresh Start',
    offerSummary: 'Clean up December spending, spot hidden subscriptions, and lock in R 490/year.',
    validUntil: '31 January',
    active: true,
    createdAt: '2027-01-01T00:00:00.000Z',
  },
];

async function readMergedAutomations(env: Env): Promise<AutomationRule[]> {
  const stored = await kvReadJson<AutomationRule[]>(env, KV_AUTOMATIONS, []);
  const byId = new Map(stored.map((a) => [a.id, a]));
  return DEFAULT_AUTOMATIONS.map((def) => {
    const saved = byId.get(def.id);
    return saved
      ? {
          ...def,
          enabled: saved.enabled,
          lastRunAt: saved.lastRunAt ?? null,
          runCount: typeof saved.runCount === 'number' ? saved.runCount : 0,
        }
      : def;
  });
}

function buildBrandedAutomationEmail(
  rule: AutomationRule,
  firstName: string,
  unsubUrl: string
): { html: string; text: string } {
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background:#F6F1E5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2D2822;">
    <div style="max-width:540px;margin:0 auto;background:#FFFDF8;border:1.5px solid #DED4BE;border-radius:18px;overflow:hidden;">
      <div style="height:6px;background:linear-gradient(90deg,#1F513F 0%,#D89A32 33%,#3B6B7C 66%,#C86478 100%);"></div>
      <div style="padding:22px 26px;">
        <p style="margin:0 0 12px 0;font-size:15px;font-weight:800;color:#1F513F;">FinFlow Simple Money</p>
        <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.3;color:#1E1A16;">${rule.subject}</h1>
        <p style="margin:0 0 12px 0;font-size:14.5px;font-weight:600;">Hi ${firstName},</p>
        <p style="margin:0 0 18px 0;font-size:14.5px;line-height:1.6;">${rule.bodyText}</p>
        <a href="https://finflow-za.web.app/app" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#1F513F;color:#FFFDF8;text-decoration:none;font-size:13.5px;font-weight:700;border:1.5px solid #C9AA72;">${rule.ctaLabel} &rarr;</a>
        <p style="margin:20px 0 0 0;padding-top:14px;border-top:1px solid #EFE7D4;font-size:11.5px;color:#7A6F60;">
          FinFlow Simple Money · South Africa · WhatsApp support: 081 534 9663<br/>
          <a href="${unsubUrl}" style="color:#1F513F;">Unsubscribe in one click</a>
        </p>
      </div>
    </div>
  </body>
</html>`;
  const text = `Hi ${firstName},\n\n${rule.bodyText}\n\n${rule.ctaLabel}: https://finflow-za.web.app/app\n\nUnsubscribe: ${unsubUrl}`;
  return { html, text };
}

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
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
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

async function kvReadJson<T>(env: Env, key: string, fallback: T): Promise<T> {
  if (!env.FINFLOW_CRM) return fallback;
  try {
    const raw = await env.FINFLOW_CRM.get(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function kvWriteJson(env: Env, key: string, value: unknown): Promise<boolean> {
  if (!env.FINFLOW_CRM) return false;
  await env.FINFLOW_CRM.put(key, JSON.stringify(value));
  return true;
}

async function appendActivity(
  env: Env,
  type: ActivityItem['type'],
  summary: string
): Promise<void> {
  if (!env.FINFLOW_CRM) return;
  const list = await kvReadJson<ActivityItem[]>(env, KV_ACTIVITY, []);
  const item: ActivityItem = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    summary,
    timestamp: new Date().toISOString(),
  };
  await kvWriteJson(env, KV_ACTIVITY, [item, ...list].slice(0, 60));
}

async function readBrandSettings(env: Env): Promise<BrandSettings> {
  const defaults: BrandSettings = {
    fromName: (env.EMAIL_FROM_NAME || DEFAULT_FROM_NAME).trim(),
    fromEmail: (env.EMAIL_FROM_ADDRESS || DEFAULT_BRAND_EMAIL).trim(),
    replyTo: (env.EMAIL_REPLY_TO || DEFAULT_BRAND_EMAIL).trim(),
    whatsappNumber: '081 534 9663',
  };
  const stored = await kvReadJson<Partial<BrandSettings> | null>(env, KV_SETTINGS, null);
  if (!stored) return defaults;
  return {
    fromName: stored.fromName?.trim() || defaults.fromName,
    fromEmail: stored.fromEmail?.trim() || defaults.fromEmail,
    replyTo: stored.replyTo?.trim() || defaults.replyTo,
    whatsappNumber: stored.whatsappNumber?.trim() || defaults.whatsappNumber,
  };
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

function detectEmailProvider(env: Env): 'google_mailer' | 'resend' | null {
  if (env.GOOGLE_MAILER_WEBHOOK_URL?.trim() && env.GOOGLE_MAILER_SECRET?.trim()) {
    return 'google_mailer';
  }
  if (env.RESEND_API_KEY?.trim()) {
    return 'resend';
  }
  return null;
}

async function sendEmailViaRelay(
  env: Env,
  params: {
    toEmail: string;
    toName?: string;
    subject: string;
    html: string;
    text: string;
  }
): Promise<{ provider: 'google_mailer' | 'resend'; messageId?: string }> {
  const provider = detectEmailProvider(env);
  if (!provider) {
    throw new Error('No email relay connected yet.');
  }
  const settings = await readBrandSettings(env);

  if (provider === 'google_mailer') {
    const res = await fetch(env.GOOGLE_MAILER_WEBHOOK_URL!.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: env.GOOGLE_MAILER_SECRET!.trim(),
        to: params.toEmail,
        subject: params.subject,
        html: params.html,
        text: params.text,
        fromName: settings.fromName,
        replyTo: settings.replyTo,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Google Mailer returned status ${res.status}`);
    }
    return { provider: 'google_mailer' };
  }

  // Resend API (3,000 free emails/month, zero branding)
  const fromAddress = settings.fromEmail.includes('@') ? settings.fromEmail : 'onboarding@resend.dev';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY!.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${settings.fromName} <${fromAddress}>`,
      reply_to: settings.replyTo,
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

async function upsertKvContact(
  env: Env,
  input: {
    email: string;
    name?: string;
    whatsapp?: string;
    stage?: CrmContact['stage'];
    source?: string;
    notes?: string;
    subscribed?: boolean;
  }
): Promise<CrmContact> {
  const email = input.email.trim().toLowerCase();
  const contacts = await kvReadJson<CrmContact[]>(env, KV_CONTACTS, []);
  const now = new Date().toISOString();
  const idx = contacts.findIndex((c) => c.email === email);

  if (idx >= 0) {
    const existing = contacts[idx];
    const updated: CrmContact = {
      ...existing,
      name: input.name !== undefined ? input.name.trim() || existing.name : existing.name,
      whatsapp: input.whatsapp !== undefined ? input.whatsapp.trim() : existing.whatsapp,
      stage: input.stage ?? existing.stage,
      source: input.source ?? existing.source,
      notes: input.notes !== undefined ? input.notes.trim() : existing.notes,
      subscribed: input.subscribed !== undefined ? input.subscribed : existing.subscribed,
      updatedAt: now,
    };
    contacts[idx] = updated;
    await kvWriteJson(env, KV_CONTACTS, contacts);
    return updated;
  }

  const created: CrmContact = {
    id: `ct_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    email,
    name: (input.name || '').trim(),
    whatsapp: (input.whatsapp || '').trim(),
    stage: input.stage ?? 'Lead',
    source: input.source || 'Manual',
    notes: (input.notes || '').trim(),
    subscribed: input.subscribed !== false,
    createdAt: now,
    updatedAt: now,
  };
  await kvWriteJson(env, KV_CONTACTS, [created, ...contacts]);
  return created;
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

async function publishToMeta(
  env: Env,
  platform: 'facebook' | 'instagram',
  caption: string,
  imageUrl?: string
): Promise<{ ok: true; postId: string } | { ok: false; mode?: 'setup_required'; error: string }> {
  const token = (env.META_PAGE_ACCESS_TOKEN || '').trim();
  if (!token) {
    return {
      ok: false,
      mode: 'setup_required',
      error: 'Add META_PAGE_ACCESS_TOKEN in Cloudflare Worker to publish directly to Facebook & Instagram.',
    };
  }

  if (platform === 'facebook') {
    const pageId = (env.META_PAGE_ID || '').trim();
    if (!pageId) {
      return { ok: false, mode: 'setup_required', error: 'Set META_PAGE_ID in Cloudflare Worker.' };
    }
    const fbRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: caption, access_token: token }),
    });
    const fbData = (await fbRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
    if (!fbRes.ok || !fbData.id) {
      return { ok: false, error: fbData.error?.message || 'Facebook publish failed.' };
    }
    return { ok: true, postId: fbData.id };
  }

  const igId = (env.META_IG_ACCOUNT_ID || '').trim();
  if (!igId) {
    return { ok: false, mode: 'setup_required', error: 'Set META_IG_ACCOUNT_ID in Cloudflare Worker.' };
  }
  if (!imageUrl?.trim()) {
    return { ok: false, error: 'Instagram requires a public image URL.' };
  }
  const createRes = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(igId)}/media`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image_url: imageUrl.trim(), caption, access_token: token }),
    }
  );
  const createData = (await createRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!createRes.ok || !createData.id) {
    return { ok: false, error: createData.error?.message || 'Instagram media upload failed.' };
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
    return { ok: false, error: pubData.error?.message || 'Instagram publish failed.' };
  }
  return { ok: true, postId: pubData.id };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');
    const emailProvider = detectEmailProvider(env);

    const checkDevAuth = (claimedEmail?: string): boolean => {
      const devEmail = (env.DEVELOPER_EMAIL || DEFAULT_DEVELOPER_EMAIL).trim().toLowerCase();
      const tokenEmail = decodeJwtPayloadEmail(request.headers.get('Authorization'));
      const claimed = (claimedEmail || '').trim().toLowerCase();
      return tokenEmail === devEmail || (!tokenEmail && claimed === devEmail);
    };

    // =========================================================================
    // HEALTH & 24/7 STATUS
    // =========================================================================
    if (request.method === 'GET' && (path === '/api/health' || path === '/api/growth/status')) {
      const [settings, contacts, automations, posts, promotions] = await Promise.all([
        readBrandSettings(env),
        kvReadJson<CrmContact[]>(env, KV_CONTACTS, []),
        readMergedAutomations(env),
        kvReadJson<SocialPostItem[]>(env, KV_SOCIAL_POSTS, []),
        kvReadJson<PromotionOffer[]>(env, KV_PROMOTIONS, DEFAULT_PROMOTIONS),
      ]);
      return json(
        {
          ok: true,
          kvReady: Boolean(env.FINFLOW_CRM),
          paystackReady: Boolean(env.PAYSTACK_SECRET_KEY),
          emailReady: Boolean(emailProvider),
          emailProvider,
          fromEmail: settings.fromEmail,
          fromName: settings.fromName,
          cronSchedule: 'Daily 09:00 SAST (24/7 Cloudflare Edge)',
          counts: {
            contacts: contacts.length,
            subscribed: contacts.filter((c) => c.subscribed).length,
            activeAutomations: automations.filter((a) => a.enabled).length,
            scheduledPosts: posts.filter((p) => p.status === 'scheduled').length,
            activePromotions: promotions.filter((p) => p.active).length,
          },
          channels: {
            crm: Boolean(env.FINFLOW_CRM),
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
    // CRM CONTACTS (100% Self-Owned Cloudflare KV)
    // =========================================================================
    if (request.method === 'GET' && path === '/api/crm/contacts') {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const contacts = await kvReadJson<CrmContact[]>(env, KV_CONTACTS, []);
      return json({ contacts, kvReady: Boolean(env.FINFLOW_CRM) }, 200, request, env);
    }

    if (request.method === 'POST' && path === '/api/crm/contacts') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        email?: string;
        name?: string;
        whatsapp?: string;
        stage?: CrmContact['stage'];
        notes?: string;
        subscribed?: boolean;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const email = (body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Valid contact email is required.' }, 400, request, env);
      }
      const saved = await upsertKvContact(env, {
        email,
        name: body.name,
        whatsapp: body.whatsapp,
        stage: body.stage || 'Lead',
        notes: body.notes,
        subscribed: body.subscribed,
      });
      await appendActivity(env, 'crm', `Saved contact ${saved.name || saved.email} (${saved.stage})`);
      return json({ ok: true, contact: saved }, 200, request, env);
    }

    if (request.method === 'DELETE' && path.startsWith('/api/crm/contacts/')) {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const id = decodeURIComponent(path.slice('/api/crm/contacts/'.length));
      const contacts = await kvReadJson<CrmContact[]>(env, KV_CONTACTS, []);
      const next = contacts.filter((c) => c.id !== id && c.email !== id);
      await kvWriteJson(env, KV_CONTACTS, next);
      await appendActivity(env, 'crm', `Removed contact ${id}`);
      return json({ ok: true, remaining: next.length }, 200, request, env);
    }

    // =========================================================================
    // 24/7 AUTOMATIONS, BRAND SETTINGS & ACTIVITY LOG
    // =========================================================================
    if (request.method === 'GET' && path === '/api/crm/automations') {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const automations = await readMergedAutomations(env);
      return json({ automations }, 200, request, env);
    }

    if (request.method === 'POST' && path === '/api/crm/automations') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        id?: AutomationId;
        enabled?: boolean;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const automations = await readMergedAutomations(env);
      const next = automations.map((a) =>
        a.id === body.id ? { ...a, enabled: Boolean(body.enabled) } : a
      );
      await kvWriteJson(env, KV_AUTOMATIONS, next);
      await appendActivity(
        env,
        'automation',
        `${body.enabled ? 'Enabled' : 'Paused'} automation "${body.id}"`
      );
      return json({ ok: true, automations: next }, 200, request, env);
    }

    // Run or test any automation on demand
    if (request.method === 'POST' && path === '/api/crm/automations/run') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        id?: AutomationId;
        testEmail?: string;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      if (!emailProvider) {
        return json(
          {
            mode: 'setup_required',
            message: 'Connect your dedicated FinFlow Gmail (Google Apps Script) or Resend key to send automation emails.',
          },
          200,
          request,
          env
        );
      }
      const automations = await readMergedAutomations(env);
      const rule = automations.find((a) => a.id === body.id);
      if (!rule) {
        return json({ error: 'Automation not found.' }, 404, request, env);
      }
      const targetEmail = (body.testEmail || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
        return json({ error: 'Valid test email is required.' }, 400, request, env);
      }
      const unsubSecret = (
        env.EMAIL_UNSUBSCRIBE_SECRET ||
        env.GOOGLE_MAILER_SECRET ||
        env.RESEND_API_KEY ||
        'finflow-unsub'
      ).trim();
      const sig = (await hmacHex('SHA-256', targetEmail, unsubSecret)).slice(0, 32);
      const unsubUrl = `${url.origin}/api/email/unsubscribe?email=${encodeURIComponent(targetEmail)}&sig=${sig}`;
      const rendered = buildBrandedAutomationEmail(rule, 'there', unsubUrl);
      try {
        await sendEmailViaRelay(env, {
          toEmail: targetEmail,
          subject: `[Test] ${rule.subject}`,
          html: rendered.html,
          text: rendered.text,
        });
        rule.lastRunAt = new Date().toISOString();
        rule.runCount += 1;
        await kvWriteJson(env, KV_AUTOMATIONS, automations);
        await appendActivity(env, 'automation', `Sent test for "${rule.title}" to ${targetEmail}`);
        return json({ ok: true, mode: 'sent', message: `Test sent for "${rule.title}" to ${targetEmail}.` }, 200, request, env);
      } catch (err) {
        return json({ error: err instanceof Error ? err.message : 'Test send failed.' }, 502, request, env);
      }
    }

    // Promotions CRUD (Cloudflare KV)
    if (request.method === 'GET' && path === '/api/crm/promotions') {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const promotions = await kvReadJson<PromotionOffer[]>(env, KV_PROMOTIONS, DEFAULT_PROMOTIONS);
      return json({ promotions }, 200, request, env);
    }

    if (request.method === 'POST' && path === '/api/crm/promotions') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        id?: string;
        code?: string;
        title?: string;
        offerSummary?: string;
        validUntil?: string;
        active?: boolean;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const promotions = await kvReadJson<PromotionOffer[]>(env, KV_PROMOTIONS, DEFAULT_PROMOTIONS);
      if (body.id) {
        const next = promotions.map((p) =>
          p.id === body.id
            ? {
                ...p,
                code: body.code !== undefined ? body.code.trim().toUpperCase() : p.code,
                title: body.title !== undefined ? body.title.trim() : p.title,
                offerSummary: body.offerSummary !== undefined ? body.offerSummary.trim() : p.offerSummary,
                validUntil: body.validUntil !== undefined ? body.validUntil.trim() : p.validUntil,
                active: body.active !== undefined ? Boolean(body.active) : p.active,
              }
            : p
        );
        await kvWriteJson(env, KV_PROMOTIONS, next);
        await appendActivity(env, 'crm', `Updated promotion ${body.id}`);
        return json({ ok: true, promotions: next }, 200, request, env);
      }
      const title = (body.title || '').trim();
      const code = (body.code || '').trim().toUpperCase();
      if (!title || !code) {
        return json({ error: 'Promotion title and code are required.' }, 400, request, env);
      }
      const created: PromotionOffer = {
        id: `promo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        code,
        title,
        offerSummary: (body.offerSummary || '').trim() || 'Special FinFlow offer.',
        validUntil: (body.validUntil || '').trim() || 'Limited time',
        active: body.active !== false,
        createdAt: new Date().toISOString(),
      };
      const next = [created, ...promotions];
      await kvWriteJson(env, KV_PROMOTIONS, next);
      await appendActivity(env, 'crm', `Created promotion ${created.code} (${created.title})`);
      return json({ ok: true, promotion: created, promotions: next }, 200, request, env);
    }

    if (request.method === 'DELETE' && path.startsWith('/api/crm/promotions/')) {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const id = decodeURIComponent(path.slice('/api/crm/promotions/'.length));
      const promotions = await kvReadJson<PromotionOffer[]>(env, KV_PROMOTIONS, DEFAULT_PROMOTIONS);
      const next = promotions.filter((p) => p.id !== id);
      await kvWriteJson(env, KV_PROMOTIONS, next);
      return json({ ok: true, promotions: next }, 200, request, env);
    }

    if (request.method === 'GET' && path === '/api/crm/settings') {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const settings = await readBrandSettings(env);
      return json({ settings }, 200, request, env);
    }

    if (request.method === 'POST' && path === '/api/crm/settings') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        fromName?: string;
        fromEmail?: string;
        replyTo?: string;
        whatsappNumber?: string;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const current = await readBrandSettings(env);
      const next: BrandSettings = {
        fromName: (body.fromName ?? current.fromName).trim() || DEFAULT_FROM_NAME,
        fromEmail: (body.fromEmail ?? current.fromEmail).trim() || DEFAULT_BRAND_EMAIL,
        replyTo: (body.replyTo ?? current.replyTo).trim() || DEFAULT_BRAND_EMAIL,
        whatsappNumber: (body.whatsappNumber ?? current.whatsappNumber).trim() || '081 534 9663',
      };
      await kvWriteJson(env, KV_SETTINGS, next);
      await appendActivity(env, 'crm', `Updated brand sender to ${next.fromEmail}`);
      return json({ ok: true, settings: next }, 200, request, env);
    }

    if (request.method === 'GET' && path === '/api/crm/activity') {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const activity = await kvReadJson<ActivityItem[]>(env, KV_ACTIVITY, []);
      return json({ activity }, 200, request, env);
    }

    // =========================================================================
    // SOCIAL QUEUE & PUBLISHING (FB · IG · WhatsApp · X)
    // =========================================================================
    if (request.method === 'GET' && path === '/api/social/posts') {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const posts = await kvReadJson<SocialPostItem[]>(env, KV_SOCIAL_POSTS, []);
      return json({ posts }, 200, request, env);
    }

    if (request.method === 'POST' && path === '/api/social/posts') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        platforms?: Array<'facebook' | 'instagram' | 'whatsapp' | 'x'>;
        caption?: string;
        imageUrl?: string;
        scheduledFor?: string | null;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const caption = (body.caption || '').trim();
      if (!caption) {
        return json({ error: 'Post text is required.' }, 400, request, env);
      }
      const posts = await kvReadJson<SocialPostItem[]>(env, KV_SOCIAL_POSTS, []);
      const item: SocialPostItem = {
        id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        platforms:
          Array.isArray(body.platforms) && body.platforms.length > 0
            ? body.platforms
            : ['facebook', 'instagram'],
        caption,
        imageUrl: (body.imageUrl || '').trim(),
        scheduledFor: body.scheduledFor?.trim() || null,
        status: body.scheduledFor?.trim() ? 'scheduled' : 'draft',
        createdAt: new Date().toISOString(),
        publishedAt: null,
      };
      await kvWriteJson(env, KV_SOCIAL_POSTS, [item, ...posts].slice(0, 100));
      await appendActivity(
        env,
        'social',
        item.status === 'scheduled'
          ? `Scheduled social post for ${item.scheduledFor}`
          : 'Saved social post draft'
      );
      return json({ ok: true, post: item }, 200, request, env);
    }

    if (request.method === 'DELETE' && path.startsWith('/api/social/posts/')) {
      if (!checkDevAuth(url.searchParams.get('senderEmail') || '')) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }
      const id = decodeURIComponent(path.slice('/api/social/posts/'.length));
      const posts = await kvReadJson<SocialPostItem[]>(env, KV_SOCIAL_POSTS, []);
      const next = posts.filter((p) => p.id !== id);
      await kvWriteJson(env, KV_SOCIAL_POSTS, next);
      return json({ ok: true, remaining: next.length }, 200, request, env);
    }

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
      if (!caption || (body.platform !== 'facebook' && body.platform !== 'instagram')) {
        return json({ error: 'Valid platform and caption are required.' }, 400, request, env);
      }
      const result = await publishToMeta(env, body.platform, caption, body.imageUrl);
      if (!result.ok) {
        if (result.mode === 'setup_required') {
          return json({ mode: 'setup_required', message: result.error }, 200, request, env);
        }
        return json({ error: result.error }, 502, request, env);
      }
      await appendActivity(env, 'social', `Published post to ${body.platform} (${result.postId})`);
      return json({ ok: true, mode: 'published', platform: body.platform, postId: result.postId }, 200, request, env);
    }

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
            message: 'Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Cloudflare Worker to send directly via WhatsApp Cloud API.',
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
      await appendActivity(env, 'social', `Sent WhatsApp message to ${to}`);
      return json({ ok: true, mode: 'sent' }, 200, request, env);
    }

    // =========================================================================
    // EMAIL ENDPOINTS (Zero Brevo, Zero Branding, POPIA 1-Click Unsubscribe)
    // =========================================================================
    if (request.method === 'GET' && path === '/api/email/unsubscribe') {
      const email = (url.searchParams.get('email') || '').trim().toLowerCase();
      const sig = (url.searchParams.get('sig') || '').trim().toLowerCase();
      const secret = (
        env.EMAIL_UNSUBSCRIBE_SECRET ||
        env.GOOGLE_MAILER_SECRET ||
        env.RESEND_API_KEY ||
        'finflow-unsub'
      ).trim();

      const expectedSig = email ? await hmacHex('SHA-256', email, secret) : '';
      const valid = Boolean(email && sig && constantTimeEqual(expectedSig.slice(0, 32), sig));

      if (valid) {
        await upsertKvContact(env, { email, subscribed: false });
        await appendActivity(env, 'unsubscribe', `${email} unsubscribed in 1 click`);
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
          ? `We removed <strong>${email.replace(/[<>&"]/g, '')}</strong> from FinFlow update emails. You will still receive password reset emails if you request them.`
          : 'This unsubscribe link is invalid. You can also turn off update emails anytime inside FinFlow Settings.'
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

      // Always record new sign-up in your 24/7 Cloudflare KV CRM
      await upsertKvContact(env, {
        email,
        name: body.name || '',
        stage: 'Trial',
        source: 'Sign-up',
        subscribed: body.marketingOptIn !== false,
      });
      await appendActivity(env, 'crm', `New sign-up added to CRM: ${email}`);

      const automations = await kvReadJson<AutomationRule[]>(env, KV_AUTOMATIONS, DEFAULT_AUTOMATIONS);
      const welcomeRule = automations.find((a) => a.id === 'welcome_signup');
      if (welcomeRule && !welcomeRule.enabled) {
        return json({ ok: true, mode: 'skipped', message: 'Welcome email automation is paused.' }, 200, request, env);
      }

      if (!emailProvider) {
        return json(
          {
            mode: 'setup_required',
            message: 'Connect Google Mailer (free FinFlow Gmail) or Resend to deliver welcome emails.',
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
        `<p>Hi ${firstName},</p><p>Thanks for signing up for FinFlow Simple Money. Open your dashboard at <a href="https://finflow-za.web.app/app">finflow-za.web.app/app</a>.</p>`;
      const text =
        body.text ||
        `Hi ${firstName},\n\nThanks for signing up for FinFlow Simple Money. Open your dashboard at https://finflow-za.web.app/app`;

      try {
        const sent = await sendEmailViaRelay(env, { toEmail: email, toName: name, subject, html, text });
        await appendActivity(env, 'email', `Sent welcome email to ${email}`);
        return json({ ok: true, mode: 'sent', provider: sent.provider }, 200, request, env);
      } catch (err) {
        return json(
          { error: err instanceof Error ? err.message : 'Failed to send welcome email.' },
          502,
          request,
          env
        );
      }
    }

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
      await upsertKvContact(env, {
        email,
        name: body.name,
        subscribed: Boolean(body.marketingOptIn),
      });
      await appendActivity(
        env,
        'crm',
        `${email} ${body.marketingOptIn ? 'opted in' : 'opted out'} of update emails`
      );
      return json({ ok: true, marketingOptIn: Boolean(body.marketingOptIn) }, 200, request, env);
    }

    if (request.method === 'POST' && path === '/api/email/marketing') {
      const body = (await request.json().catch(() => ({}))) as {
        senderEmail?: string;
        recipients?: string[];
        subject?: string;
        html?: string;
        text?: string;
      };
      if (!checkDevAuth(body.senderEmail)) {
        return json({ error: 'Developer access required.' }, 403, request, env);
      }

      if (!emailProvider) {
        return json(
          {
            mode: 'setup_required',
            message:
              'Connect your dedicated FinFlow Gmail (Google Apps Script, 60-sec setup) or Resend key to send emails with zero branding. See GROWTH_HUB_247_SETUP.md.',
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
        return json({ error: 'Email content is required.' }, 400, request, env);
      }

      const unsubSecret = (
        env.EMAIL_UNSUBSCRIBE_SECRET ||
        env.GOOGLE_MAILER_SECRET ||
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

          await sendEmailViaRelay(env, {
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
        return json({ error: errors[0] || 'Could not send email.' }, 502, request, env);
      }

      await appendActivity(
        env,
        'email',
        `Sent "${subject}" to ${sentCount} recipient${sentCount === 1 ? '' : 's'}`
      );
      return json(
        {
          ok: true,
          mode: 'sent',
          provider: emailProvider,
          sentCount,
          failedCount: errors.length,
          message: `Sent "${subject}" to ${sentCount} recipient${sentCount === 1 ? '' : 's'}.`,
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
        {
          mode: 'setup_required',
          message:
            'Online card checkout is temporarily unavailable. Message support on WhatsApp (081 534 9663) to activate your account.',
        },
        200,
        request,
        env
      );
    }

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
        metadata: { userId: body.userId || '', planInterval: interval, app: 'finflow-za' },
      };
      if (planCode && planCode.trim()) payload.plan = planCode.trim();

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
        return json({ error: psJson.message || 'Checkout initialization failed.' }, 502, request, env);
      }
      return json(
        { mode: 'live', authorizationUrl: psJson.data.authorization_url, reference: psJson.data.reference },
        200,
        request,
        env
      );
    }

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
        { headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}` } }
      );
      const psJson = (await psRes.json()) as {
        status?: boolean;
        message?: string;
        data?: {
          status?: string;
          amount?: number;
          customer?: { customer_code?: string };
          plan_object?: { interval?: string };
          metadata?: { planInterval?: string };
        };
      };
      if (!psRes.ok || !psJson.status || psJson.data?.status !== 'success') {
        return json({ verified: false, error: psJson.message || 'Payment not confirmed yet.' }, 402, request, env);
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
      if (interval === 'annual') nextDate.setFullYear(nextDate.getFullYear() + 1);
      else nextDate.setMonth(nextDate.getMonth() + 1);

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

    if (request.method === 'POST' && path === '/api/billing/manage-link') {
      const body = (await request.json().catch(() => ({}))) as { subscriptionCode?: string };
      const code = (body.subscriptionCode || '').trim();
      if (!code) {
        return json({ error: 'No active subscription code found.' }, 400, request, env);
      }
      const psRes = await fetch(
        `https://api.paystack.co/subscription/${encodeURIComponent(code)}/manage/link`,
        { headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}` } }
      );
      const psJson = (await psRes.json()) as { status?: boolean; data?: { link?: string }; message?: string };
      if (!psRes.ok || !psJson.status || !psJson.data?.link) {
        return json({ error: psJson.message || 'Could not create manage link.' }, 502, request, env);
      }
      return json({ link: psJson.data.link }, 200, request, env);
    }

    if (request.method === 'POST' && path === '/api/billing/webhook') {
      const rawBody = await request.text();
      const sig = request.headers.get('x-paystack-signature');
      const ok = await verifyPaystackHmacSha512(rawBody, sig, env.PAYSTACK_SECRET_KEY);
      if (!ok) return json({ error: 'Invalid webhook signature.' }, 401, request, env);
      return json({ received: true }, 200, request, env);
    }

    return json({ error: 'Not found' }, 404, request, env);
  },

  /**
   * 24/7 Scheduled Automation Runner (Cloudflare Cron: Daily 09:00 SAST / 07:00 UTC)
   * Executes all enabled onboarding drips, monthly payday routines, seasonal SA promotions,
   * and due scheduled social posts automatically on Cloudflare Edge.
   */
  async scheduled(_controller: unknown, env: Env): Promise<void> {
    if (!env.FINFLOW_CRM) return;
    const now = new Date();
    const nowMs = now.getTime();
    const dayOfMonth = now.getUTCDate();
    const month = now.getUTCMonth() + 1;

    const [automations, contacts, posts] = await Promise.all([
      readMergedAutomations(env),
      kvReadJson<CrmContact[]>(env, KV_CONTACTS, []),
      kvReadJson<SocialPostItem[]>(env, KV_SOCIAL_POSTS, []),
    ]);

    const emailProvider = detectEmailProvider(env);
    const activeContacts = contacts.filter((c) => c.subscribed);
    const unsubSecret = (
      env.EMAIL_UNSUBSCRIBE_SECRET ||
      env.GOOGLE_MAILER_SECRET ||
      env.RESEND_API_KEY ||
      'finflow-unsub'
    ).trim();
    const workerOrigin = 'https://finflow-paystack-billing.heinrichvandermerwe40.workers.dev';

    let automationsDirty = false;
    let contactsDirty = false;

    const runRuleForContacts = async (rule: AutomationRule, targets: CrmContact[], markOnce: boolean) => {
      if (!rule.enabled || targets.length === 0) return;
      let sent = 0;
      for (const c of targets) {
        const sentList = Array.isArray(c.sentAutomations) ? c.sentAutomations : [];
        if (markOnce && sentList.includes(rule.id)) continue;
        const first = (c.name || 'there').split(/\s+/)[0] || 'there';
        try {
          const sig = (await hmacHex('SHA-256', c.email, unsubSecret)).slice(0, 32);
          const unsubUrl = `${workerOrigin}/api/email/unsubscribe?email=${encodeURIComponent(c.email)}&sig=${sig}`;
          const rendered = buildBrandedAutomationEmail(rule, first, unsubUrl);
          await sendEmailViaRelay(env, {
            toEmail: c.email,
            toName: first,
            subject: rule.subject,
            html: rendered.html,
            text: rendered.text,
          });
          if (markOnce) {
            c.sentAutomations = [...sentList, rule.id];
            contactsDirty = true;
          }
          sent += 1;
        } catch {
          // continue
        }
      }
      if (sent > 0) {
        rule.lastRunAt = now.toISOString();
        rule.runCount += sent;
        automationsDirty = true;
        await appendActivity(env, 'automation', `24/7 Cron sent "${rule.title}" to ${sent} user(s)`);
      }
    };

    if (emailProvider && activeContacts.length > 0) {
      const byId = new Map(automations.map((a) => [a.id, a]));

      // Age-based onboarding & win-back drips
      const ageTargets = (minDays: number, maxDays: number, stages?: CrmContact['stage'][]) =>
        activeContacts.filter((c) => {
          if (stages && !stages.includes(c.stage)) return false;
          const age = (nowMs - Date.parse(c.createdAt)) / (24 * 60 * 60 * 1000);
          return age >= minDays && age <= maxDays;
        });

      const d1 = byId.get('day1_first_bank');
      if (d1) await runRuleForContacts(d1, ageTargets(1, 3), true);

      const d3 = byId.get('day3_csv_nudge');
      if (d3) await runRuleForContacts(d3, ageTargets(3, 6), true);

      const d7 = byId.get('day7_checkin');
      if (d7) await runRuleForContacts(d7, ageTargets(7, 10), true);

      const d14 = byId.get('winback_14d');
      if (d14) await runRuleForContacts(d14, ageTargets(14, 21, ['Lead', 'Trial', 'Paused']), true);

      // Monthly Payday checks (20th & 25th)
      const p20 = byId.get('payday_20th');
      if (p20 && dayOfMonth === 20) await runRuleForContacts(p20, activeContacts, false);

      const p25 = byId.get('payday_25th');
      if (p25 && dayOfMonth === 25) await runRuleForContacts(p25, activeContacts, false);

      // Seasonal South African Promotions
      const jan = byId.get('promo_januworry');
      if (jan && month === 1 && (dayOfMonth === 3 || dayOfMonth === 10)) {
        await runRuleForContacts(jan, activeContacts, false);
      }

      const sars = byId.get('sars_feb_tfsa');
      if (sars && month === 2 && (dayOfMonth === 1 || dayOfMonth === 15 || dayOfMonth === 24)) {
        await runRuleForContacts(sars, activeContacts, false);
      }

      const annual = byId.get('promo_annual_save');
      if (annual && dayOfMonth === 1 && [3, 6, 9, 11].includes(month)) {
        const nonPro = activeContacts.filter((c) => c.stage !== 'Pro');
        await runRuleForContacts(annual, nonPro, false);
      }
    }

    // Auto-publish due scheduled social posts (Facebook / Instagram)
    let postsDirty = false;
    for (const post of posts) {
      if (post.status !== 'scheduled' || !post.scheduledFor) continue;
      if (Date.parse(post.scheduledFor) <= nowMs) {
        let publishedAny = false;
        for (const p of post.platforms) {
          if (p === 'facebook' || p === 'instagram') {
            const res = await publishToMeta(env, p, post.caption, post.imageUrl);
            if (res.ok) publishedAny = true;
          }
        }
        if (publishedAny) {
          post.status = 'published';
          post.publishedAt = now.toISOString();
          postsDirty = true;
          await appendActivity(env, 'social', `24/7 Cron published scheduled post (${post.id})`);
        }
      }
    }

    if (contactsDirty) await kvWriteJson(env, KV_CONTACTS, contacts);
    if (automationsDirty) await kvWriteJson(env, KV_AUTOMATIONS, automations);
    if (postsDirty) await kvWriteJson(env, KV_SOCIAL_POSTS, posts);
  },
};
