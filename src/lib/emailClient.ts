/**
 * FinFlow South Africa — Email Delivery & Preferences Client
 *
 * 1. Password Reset: Uses Firebase Auth's built-in sendPasswordResetEmail()
 *    which works immediately at R 0/month on Firebase Hosting Spark Plan.
 * 2. Welcome ("Thanks for signing up") & Marketing Emails: Routes through the
 *    optional R 0/month FinFlow Cloudflare Worker (Brevo 300 free emails/day
 *    or Resend 3,000 free emails/month).
 * 3. Marketing Opt-In Preference: Stored locally and synced to the Email Worker
 *    so users can opt in/out anytime (POPIA compliant).
 */

import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from './firebase';
import {
  buildMarketingEmail,
  buildWelcomeEmail,
  FINFLOW_APP_URL,
  type MarketingCampaignId,
} from './emailTemplates';

const MARKETING_OPT_IN_KEY = 'finflow_marketing_emails_opt_in_v1';

export interface EmailServiceConfig {
  emailApiUrl: string;
}

export function readEmailServiceConfig(
  env: Record<string, string | undefined> = import.meta.env as Record<string, string | undefined>
): EmailServiceConfig {
  const raw = (env.VITE_EMAIL_API_URL || env.VITE_BILLING_API_URL || '').trim();
  return {
    emailApiUrl: raw.replace(/\/+$/, ''),
  };
}

export function loadMarketingOptIn(): boolean {
  try {
    const raw = localStorage.getItem(MARKETING_OPT_IN_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveMarketingOptIn(optIn: boolean): void {
  try {
    localStorage.setItem(MARKETING_OPT_IN_KEY, optIn ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export interface PasswordResetResult {
  ok: boolean;
  email: string;
  provider: 'firebase' | 'worker';
  message: string;
}

export async function requestPasswordResetEmail(rawEmail: string): Promise<PasswordResetResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }

  const continueUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? `${window.location.origin}/app`
      : FINFLOW_APP_URL;

  try {
    await sendPasswordResetEmail(auth, email, {
      url: continueUrl,
      handleCodeInApp: false,
    });
    return {
      ok: true,
      email,
      provider: 'firebase',
      message: `Password reset link sent to ${email}. Check your inbox and spam folder.`,
    };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';
    if (code === 'auth/user-not-found') {
      // Avoid account enumeration while still being helpful
      return {
        ok: true,
        email,
        provider: 'firebase',
        message: `If an account exists for ${email}, we sent a password reset link. Check your inbox and spam folder.`,
      };
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Too many reset requests. Please wait a few minutes and try again.');
    }
    if (code === 'auth/invalid-email') {
      throw new Error('Enter a valid email address.');
    }
    throw new Error(
      err instanceof Error ? err.message : 'Could not send password reset email. Please try again.'
    );
  }
}

export interface EmailDispatchResult {
  mode: 'sent' | 'setup_required' | 'skipped';
  provider?: string;
  sentCount?: number;
  message: string;
}

export async function triggerWelcomeEmail(input: {
  email: string;
  name: string;
  marketingOptIn: boolean;
}): Promise<EmailDispatchResult> {
  const email = input.email.trim().toLowerCase();
  saveMarketingOptIn(input.marketingOptIn);

  const cfg = readEmailServiceConfig();
  if (!cfg.emailApiUrl) {
    return {
      mode: 'setup_required',
      message: 'Connect the free FinFlow Email Worker in .env to deliver automatic welcome emails.',
    };
  }

  const rendered = buildWelcomeEmail({ name: input.name, email });

  try {
    const res = await fetch(`${cfg.emailApiUrl}/api/email/welcome`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        name: input.name.trim(),
        marketingOptIn: input.marketingOptIn,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? ((await res.json()) as {
          mode?: string;
          ok?: boolean;
          provider?: string;
          message?: string;
          error?: string;
        })
      : {};

    if (data.mode === 'setup_required') {
      return {
        mode: 'setup_required',
        message: data.message || 'Add a free Brevo or Resend API key to the FinFlow Worker.',
      };
    }

    if (!res.ok) {
      return {
        mode: 'skipped',
        message: data.error || 'Welcome email could not be delivered right now.',
      };
    }

    return {
      mode: 'sent',
      provider: data.provider,
      sentCount: 1,
      message: `Welcome email sent to ${email}.`,
    };
  } catch {
    return {
      mode: 'skipped',
      message: 'Welcome email skipped while offline.',
    };
  }
}

export async function syncMarketingPreference(input: {
  email: string;
  name?: string;
  optIn: boolean;
}): Promise<{ ok: boolean; syncedRemote: boolean }> {
  saveMarketingOptIn(input.optIn);
  const cfg = readEmailServiceConfig();
  if (!cfg.emailApiUrl || !input.email.trim()) {
    return { ok: true, syncedRemote: false };
  }

  try {
    const res = await fetch(`${cfg.emailApiUrl}/api/email/preference`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: input.email.trim().toLowerCase(),
        name: input.name?.trim() || '',
        marketingOptIn: input.optIn,
      }),
    });
    return { ok: true, syncedRemote: res.ok };
  } catch {
    return { ok: true, syncedRemote: false };
  }
}

export function parseRecipientEmails(raw: string): string[] {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const part of raw.split(/[\s,;]+/)) {
    const cleaned = part.trim().toLowerCase();
    if (cleaned && emailRegex.test(cleaned) && !seen.has(cleaned)) {
      seen.add(cleaned);
      valid.push(cleaned);
    }
  }
  return valid;
}

export async function sendDeveloperMarketingCampaign(input: {
  campaignId: MarketingCampaignId;
  recipients: string[];
  senderEmail: string;
  accessToken?: string | null;
  customSubject?: string;
  customHeadline?: string;
  customBody?: string;
  customCtaLabel?: string;
  customCtaUrl?: string;
}): Promise<EmailDispatchResult> {
  const recipients = input.recipients
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));

  if (recipients.length === 0) {
    throw new Error('Enter at least one valid recipient email address.');
  }

  const cfg = readEmailServiceConfig();
  if (!cfg.emailApiUrl) {
    return {
      mode: 'setup_required',
      message:
        'Connect your free Cloudflare Email Worker (VITE_EMAIL_API_URL in .env) with a free Brevo (300 emails/day) or Resend (3,000/mo) key to send campaigns from FinFlow. See EMAIL_FREE_SETUP.md.',
    };
  }

  const rendered = buildMarketingEmail({
    campaignId: input.campaignId,
    customSubject: input.customSubject,
    customHeadline: input.customHeadline,
    customBody: input.customBody,
    customCtaLabel: input.customCtaLabel,
    customCtaUrl: input.customCtaUrl,
  });

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (input.accessToken) {
    headers.Authorization = `Bearer ${input.accessToken}`;
  }

  const res = await fetch(`${cfg.emailApiUrl}/api/email/marketing`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      campaignId: input.campaignId,
      senderEmail: input.senderEmail,
      recipients,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    }),
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? ((await res.json()) as {
        mode?: string;
        provider?: string;
        sentCount?: number;
        message?: string;
        error?: string;
      })
    : {};

  if (data.mode === 'setup_required') {
    return {
      mode: 'setup_required',
      message: data.message || 'Add BREVO_API_KEY or RESEND_API_KEY to your Cloudflare Worker.',
    };
  }

  if (!res.ok) {
    throw new Error(data.error || `Email service returned status ${res.status}.`);
  }

  return {
    mode: 'sent',
    provider: data.provider,
    sentCount: data.sentCount ?? recipients.length,
    message:
      data.message ||
      `Sent "${rendered.subject}" to ${data.sentCount ?? recipients.length} recipient${
        (data.sentCount ?? recipients.length) === 1 ? '' : 's'
      }.`,
  };
}
