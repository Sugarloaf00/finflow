/**
 * FinFlow South Africa — Branded Transactional & Marketing Email Templates
 *
 * Matches FinFlow's warm parchment UI (#FAF6EE), Cape forest green (#1F513F),
 * ochre gold (#D89A32), and Ndebele accent band. Plain everyday founder copy:
 * short sentences, no em dashes, no marketing hype. Outputs both HTML and plain text.
 */

export type EmailTemplateKind = 'welcome' | 'password_reset' | 'marketing';

export type MarketingCampaignId =
  | 'day3_csv_nudge'
  | 'payday_routine'
  | 'sars_tfsa_reminder'
  | 'januworry_reset'
  | 'custom_broadcast';

export interface EmailRenderResult {
  subject: string;
  preheader: string;
  html: string;
  text: string;
}

export interface MarketingCampaignPreset {
  id: MarketingCampaignId;
  label: string;
  audienceHint: string;
  subject: string;
  preheader: string;
  eyebrow: string;
  headline: string;
  paragraphs: string[];
  bulletPoints?: string[];
  ctaLabel: string;
  ctaUrl: string;
}

import {
  BRAND_APP_URL,
  BRAND_SITE_URL,
  BRAND_SUPPORT_EMAIL,
  BRAND_WHATSAPP_DISPLAY,
  BRAND_WHATSAPP_URL,
} from '../config/brandContact.ts';

export const FINFLOW_APP_URL = BRAND_APP_URL;
export const FINFLOW_LANDING_URL = BRAND_SITE_URL;
export const FINFLOW_WHATSAPP_URL = BRAND_WHATSAPP_URL;
export const FINFLOW_FOUNDER_PHONE = BRAND_WHATSAPP_DISPLAY;
export const FINFLOW_FOUNDER_EMAIL = BRAND_SUPPORT_EMAIL;

export const MARKETING_CAMPAIGN_PRESETS: readonly MarketingCampaignPreset[] = [
  {
    id: 'day3_csv_nudge',
    label: 'Day 3: Bank CSV tip',
    audienceHint: 'New sign-ups who have not uploaded a bank CSV yet',
    subject: 'Quick tip: upload your bank CSV instead of typing',
    preheader: 'Drop a CSV from FNB, Capitec, Standard Bank, Absa, Nedbank, or TymeBank into Spending.',
    eyebrow: 'Quick tip',
    headline: 'Skip typing your expenses one by one',
    paragraphs: [
      'Typing every Checkers slip and fuel stop gets old fast.',
      'Open your banking app, download last month as a CSV, and drop it into FinFlow under Spending. Local shops get sorted for you and duplicate rows are skipped.',
      'You never need to share a banking password or PIN.',
    ],
    ctaLabel: 'Upload a bank CSV',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'payday_routine',
    label: 'Monthly: Payday check-in',
    audienceHint: 'Send on the 20th or 25th when salaries land',
    subject: 'Payday check-in: see what is left after debit orders',
    preheader: 'Tick off rent, fibre, and insurance so your home balance is accurate.',
    eyebrow: 'Payday',
    headline: 'Check your real balance before debit orders run',
    paragraphs: [
      'Salary lands, debit orders wait a few days, and your bank balance looks bigger than what you can actually spend.',
      'Open FinFlow for five minutes today to check your upcoming bills and see what is actually left until next payday.',
    ],
    ctaLabel: 'Open FinFlow',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'sars_tfsa_reminder',
    label: 'February: SARS tax-free cap',
    audienceHint: 'Send before the 28 February SARS tax year cutoff',
    subject: 'Check your R 46,000 tax-free cap before 28 February',
    preheader: 'See how much room you have left for the 2026/27 tax year.',
    eyebrow: 'SARS reminder',
    headline: 'Check your R 46,000 tax-free limit',
    paragraphs: [
      'South Africa’s 2026/27 annual tax-free savings limit is R 46,000 (with a R 500,000 lifetime cap). Going over triggers a 40% SARS penalty on the extra amount.',
      'Open Budgets & Goals in FinFlow to check how much room you have left before 28 February.',
    ],
    ctaLabel: 'Check my tax-free limit',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'januworry_reset',
    label: 'January: Fresh start',
    audienceHint: 'Send early January after December spending',
    subject: 'A clean look at your money for January',
    preheader: 'Spot quiet subscriptions and see every balance on one screen.',
    eyebrow: 'January reset',
    headline: 'Get a clean look at January',
    paragraphs: [
      'December slips spread across two bank accounts and a credit card make January feel longer than it is.',
      'Drop your December CSV into FinFlow to spot quiet monthly subscriptions and see your combined balance in one place.',
    ],
    ctaLabel: 'Open my dashboard',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'custom_broadcast',
    label: 'Custom email',
    audienceHint: 'Write your own subject and message',
    subject: 'Quick update from FinFlow',
    preheader: 'A few updates are live in your FinFlow account.',
    eyebrow: 'Update',
    headline: 'A quick update on FinFlow',
    paragraphs: [
      'We rolled out a few updates to make tracking your accounts faster.',
      'Open FinFlow to try them out. If anything looks off, reply to this email or WhatsApp me on 081 534 9663.',
    ],
    ctaLabel: 'Open FinFlow',
    ctaUrl: FINFLOW_APP_URL,
  },
] as const;

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function firstNameOf(name?: string | null): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return 'there';
  return cleaned.split(/\s+/)[0] || 'there';
}

interface ShellOptions {
  preheader: string;
  eyebrow: string;
  headline: string;
  greeting: string;
  paragraphs: string[];
  bulletPoints?: string[];
  ctaLabel: string;
  ctaUrl: string;
  secondaryNote?: string;
  unsubscribeUrl?: string | null;
  isMarketing: boolean;
}

function renderFinFlowEmailShell(opts: ShellOptions): { html: string; text: string } {
  const safePreheader = escapeHtml(opts.preheader);
  const safeEyebrow = escapeHtml(opts.eyebrow);
  const safeHeadline = escapeHtml(opts.headline);
  const safeGreeting = escapeHtml(opts.greeting);
  const safeCtaLabel = escapeHtml(opts.ctaLabel);
  const safeCtaUrl = escapeHtml(opts.ctaUrl);

  const paragraphsHtml = opts.paragraphs
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#2D2822;">${escapeHtml(p)}</p>`
    )
    .join('\n');

  const bulletsHtml =
    opts.bulletPoints && opts.bulletPoints.length > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px 0;background-color:#FAF6EE;border:1px solid #E6DEC8;border-radius:14px;">
          <tr>
            <td style="padding:14px 18px;">
              ${opts.bulletPoints
                .map(
                  (item) =>
                    `<p style="margin:0 0 8px 0;font-size:13.5px;line-height:1.5;color:#2D2822;"><span style="color:#1F513F;font-weight:700;">&#10003;&nbsp;&nbsp;</span>${escapeHtml(item)}</p>`
                )
                .join('\n')}
            </td>
          </tr>
        </table>`
      : '';

  const secondaryHtml = opts.secondaryNote
    ? `<p style="margin:16px 0 0 0;font-size:12.5px;line-height:1.55;color:#6E6354;">${escapeHtml(opts.secondaryNote)}</p>`
    : '';

  const unsubscribeHtml = opts.isMarketing
    ? opts.unsubscribeUrl
      ? `<p style="margin:8px 0 0 0;font-size:11.5px;line-height:1.5;color:#7A6F60;">You opted in to FinFlow emails. <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#1F513F;text-decoration:underline;font-weight:600;">Unsubscribe in one click</a> or turn this off in Settings.</p>`
      : `<p style="margin:8px 0 0 0;font-size:11.5px;line-height:1.5;color:#7A6F60;">You opted in to FinFlow emails. Reply STOP or turn this off anytime in Settings.</p>`
    : `<p style="margin:8px 0 0 0;font-size:11.5px;line-height:1.5;color:#7A6F60;">Account email from FinFlow Simple Money.</p>`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${safeHeadline}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F6F1E5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2D2822;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${safePreheader}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F6F1E5;padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#FFFDF8;border:1.5px solid #DED4BE;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="padding:0;font-size:0;line-height:0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td width="25%" height="6" style="background-color:#1F513F;"></td>
                    <td width="25%" height="6" style="background-color:#D89A32;"></td>
                    <td width="25%" height="6" style="background-color:#3B6B7C;"></td>
                    <td width="25%" height="6" style="background-color:#C86478;"></td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:22px 28px 14px 28px;border-bottom:1px solid #EFE7D4;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#1F513F;">FinFlow</span>
                      <span style="font-size:12px;font-weight:600;color:#7A6F60;margin-left:8px;">Simple Money</span>
                    </td>
                    <td align="right">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#FAF6EE;border:1px solid #E6DEC8;font-size:11px;font-weight:700;color:#1F513F;">${safeEyebrow}</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:26px 28px 28px 28px;">
                <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.25;font-weight:800;letter-spacing:-0.02em;color:#1E1A16;">${safeHeadline}</h1>
                <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;font-weight:600;color:#2D2822;">${safeGreeting}</p>
                ${paragraphsHtml}
                ${bulletsHtml}

                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0 6px 0;">
                  <tr>
                    <td align="center" style="border-radius:999px;background-color:#1F513F;border:1.5px solid #C9AA72;">
                      <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#FFFDF8;text-decoration:none;border-radius:999px;">${safeCtaLabel} &rarr;</a>
                    </td>
                  </tr>
                </table>

                ${secondaryHtml}
              </td>
            </tr>

            <tr>
              <td style="padding:18px 28px 22px 28px;background-color:#FAF6EE;border-top:1px solid #EFE7D4;">
                <p style="margin:0;font-size:12.5px;line-height:1.55;color:#2D2822;font-weight:700;">
                  FinFlow Simple Money · South Africa
                </p>
                <p style="margin:4px 0 0 0;font-size:12px;line-height:1.5;color:#6E6354;">
                  Need help with a bank CSV or account? WhatsApp support on
                  <a href="${FINFLOW_WHATSAPP_URL}" style="color:#1F513F;font-weight:700;text-decoration:underline;">${FINFLOW_FOUNDER_PHONE}</a>
                  or reply to this email.
                </p>
                ${unsubscribeHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const bulletText =
    opts.bulletPoints && opts.bulletPoints.length > 0
      ? `\n${opts.bulletPoints.map((b) => `- ${b}`).join('\n')}\n`
      : '';

  const text = [
    `FinFlow Simple Money`,
    `${opts.headline}`,
    '',
    opts.greeting,
    '',
    ...opts.paragraphs.map((p) => p.trim()).filter(Boolean),
    bulletText,
    `${opts.ctaLabel}: ${opts.ctaUrl}`,
    opts.secondaryNote ? `\n${opts.secondaryNote}` : '',
    '',
    '---',
    `FinFlow Simple Money · South Africa`,
    `WhatsApp / Call: ${FINFLOW_FOUNDER_PHONE} (${FINFLOW_WHATSAPP_URL})`,
    opts.isMarketing
      ? opts.unsubscribeUrl
        ? `Unsubscribe: ${opts.unsubscribeUrl}`
        : 'Reply STOP or turn off marketing emails anytime in FinFlow Settings.'
      : 'Account email from FinFlow Simple Money.',
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  return { html, text };
}

export function buildWelcomeEmail(input: {
  name?: string | null;
  email?: string | null;
  appUrl?: string;
}): EmailRenderResult {
  const first = firstNameOf(input.name);
  const appUrl = input.appUrl || FINFLOW_APP_URL;
  const subject = `Welcome to FinFlow, ${first}`;
  const preheader = 'Your FinFlow account is ready. Add a bank account or drop in a CSV to start.';

  const { html, text } = renderFinFlowEmailShell({
    preheader,
    eyebrow: 'Welcome',
    headline: 'Thanks for signing up for FinFlow',
    greeting: `Hi ${first},`,
    paragraphs: [
      'Your FinFlow account is live and starts clean at R 0.00.',
      'To get set up in two minutes, add your main bank account under My Banks or drop in a CSV statement from your banking app under Spending.',
      'You can also pick your real payday (25th, 20th, 15th, or 1st) under Budgets & Goals.',
    ],
    ctaLabel: 'Open FinFlow',
    ctaUrl: appUrl,
    secondaryNote:
      'Stuck on a bank CSV or have a question? Reply directly to this email or WhatsApp me on 081 534 9663.',
    isMarketing: false,
  });

  return { subject, preheader, html, text };
}

export function buildPasswordResetEmail(input: {
  name?: string | null;
  resetLink?: string;
}): EmailRenderResult {
  const first = firstNameOf(input.name);
  const resetLink = input.resetLink || `${FINFLOW_APP_URL}?mode=resetPassword`;
  const subject = 'Reset your FinFlow password';
  const preheader = 'Use this link to choose a new password for your FinFlow account.';

  const { html, text } = renderFinFlowEmailShell({
    preheader,
    eyebrow: 'Password reset',
    headline: 'Choose a new password',
    greeting: `Hi ${first},`,
    paragraphs: [
      'We received a request to reset the password for your FinFlow account.',
      'Click the button below to pick a new password. The link expires automatically after a short time.',
    ],
    ctaLabel: 'Reset my password',
    ctaUrl: resetLink,
    secondaryNote:
      'If you did not ask for this, you can ignore this email. Your password has not changed.',
    isMarketing: false,
  });

  return { subject, preheader, html, text };
}

export function buildMarketingEmail(input: {
  campaignId: MarketingCampaignId;
  recipientName?: string | null;
  unsubscribeUrl?: string | null;
  customSubject?: string;
  customHeadline?: string;
  customBody?: string;
  customCtaLabel?: string;
  customCtaUrl?: string;
}): EmailRenderResult {
  const preset =
    MARKETING_CAMPAIGN_PRESETS.find((c) => c.id === input.campaignId) ??
    MARKETING_CAMPAIGN_PRESETS[0];

  const first = firstNameOf(input.recipientName);
  const isCustom = input.campaignId === 'custom_broadcast';

  const subject =
    isCustom && input.customSubject?.trim() ? input.customSubject.trim() : preset.subject;
  const headline =
    isCustom && input.customHeadline?.trim() ? input.customHeadline.trim() : preset.headline;
  const paragraphs =
    isCustom && input.customBody?.trim()
      ? input.customBody
          .trim()
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
      : preset.paragraphs;
  const ctaLabel =
    isCustom && input.customCtaLabel?.trim() ? input.customCtaLabel.trim() : preset.ctaLabel;
  const ctaUrl =
    isCustom && input.customCtaUrl?.trim() ? input.customCtaUrl.trim() : preset.ctaUrl;

  const { html, text } = renderFinFlowEmailShell({
    preheader: preset.preheader,
    eyebrow: preset.eyebrow,
    headline,
    greeting: `Hi ${first},`,
    paragraphs,
    bulletPoints: isCustom ? undefined : preset.bulletPoints,
    ctaLabel,
    ctaUrl,
    unsubscribeUrl: input.unsubscribeUrl ?? null,
    isMarketing: true,
  });

  return {
    subject,
    preheader: preset.preheader,
    html,
    text,
  };
}
