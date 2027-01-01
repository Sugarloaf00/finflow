/**
 * FinFlow South Africa — Branded Transactional & Marketing Email Templates
 *
 * Matches FinFlow's warm parchment UI (#FAF6EE), Cape forest green (#1F513F),
 * ochre gold (#D89A32), and Ndebele accent band. Plain everyday founder copy —
 * no AI buzzwords, no crypto jargon. Always outputs both HTML and plain text
 * to maximize inbox deliverability.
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

export const FINFLOW_APP_URL = 'https://finflow-za.web.app/app';
export const FINFLOW_LANDING_URL = 'https://finflow-za.web.app';
export const FINFLOW_WHATSAPP_URL = 'https://wa.me/27815349663';
export const FINFLOW_FOUNDER_PHONE = '081 534 9663';
export const FINFLOW_FOUNDER_EMAIL = 'Heinrichvandermerwe40@gmail.com';

export const MARKETING_CAMPAIGN_PRESETS: readonly MarketingCampaignPreset[] = [
  {
    id: 'day3_csv_nudge',
    label: 'Day 3 · Bank CSV check-in',
    audienceHint: 'New sign-ups who have not uploaded a statement yet',
    subject: 'Got your first bank statement into FinFlow yet?',
    preheader: 'Upload a CSV from FNB, Capitec, Standard Bank, Absa, Nedbank, or TymeBank in 30 seconds.',
    eyebrow: 'Quick check-in',
    headline: 'Skip the manual typing',
    paragraphs: [
      'Most people give up on budget apps because typing in every coffee and grocery slip gets old fast.',
      'In FinFlow, open your banking app, export last month as a CSV, and drop it into Spending. Checkers, Woolworths, Engen, Vodacom, and Eskom get sorted automatically, and duplicate rows are skipped.',
      'You never have to share your banking password or PIN with anyone.',
    ],
    bulletPoints: [
      'Works with FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery, TymeBank, and EasyEquities',
      'Matches your real closing balance straight from the statement',
      'Takes less than 30 seconds from start to finish',
    ],
    ctaLabel: 'Upload a bank CSV',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'payday_routine',
    label: 'Monthly · Payday check-in',
    audienceHint: 'Send on the 20th or 25th when salaries land',
    subject: 'Payday is here — sort your month in 5 minutes',
    preheader: 'Check your debit orders, update your balances, and see what is left to spend.',
    eyebrow: 'Payday routine',
    headline: 'Know your real number before the debit orders hit',
    paragraphs: [
      'Salary hits, debit orders wait two days, and suddenly your bank balance looks bigger than what you can actually spend.',
      'Take five minutes in FinFlow today to tick off rent, fibre, medical aid, and insurance so the number on your home screen shows what is truly left for the month.',
    ],
    bulletPoints: [
      'Set your cycle to start on the 25th, 20th, 15th, or 1st',
      'Auto-post recurring bills so nothing slips through the cracks',
      'Hide your balances with the eye icon before checking in public',
    ],
    ctaLabel: 'Open my Payday routine',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'sars_tfsa_reminder',
    label: 'Seasonal · SARS Tax-Free Cap (Feb)',
    audienceHint: 'Send in January/February before the 28 Feb SARS tax year cutoff',
    subject: 'Check your R 46,000 tax-free savings cap before 28 February',
    preheader: 'Avoid SARS’s 40% over-contribution penalty and use your 2026/27 allowance.',
    eyebrow: 'SARS tax year reminder',
    headline: 'Do not accidentally cross the R 46,000 limit',
    paragraphs: [
      'South Africa’s 2026/27 annual tax-free savings limit is R 46,000 (with a R 500,000 lifetime cap). Go even R 1 over, and SARS charges a 40% penalty on the excess.',
      'Open your Budgets & Goals tab in FinFlow to check how much room you have left for the tax year before 28 February closes.',
    ],
    bulletPoints: [
      'Tracks your yearly contributions against the R 46,000 limit',
      'Shows your remaining room before 28 February',
      'Estimates your RA tax refund alongside your savings goals',
    ],
    ctaLabel: 'Check my tax-free room',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'januworry_reset',
    label: 'Seasonal · Januworry Reset',
    audienceHint: 'Send early January after December spending',
    subject: 'Make Januworry feel like a normal month',
    preheader: 'See every balance, small debit order, and leftover bill on one calm screen.',
    eyebrow: 'Fresh start',
    headline: 'One clear look at where things stand',
    paragraphs: [
      'January always feels six weeks long when December slips are scattered across two bank accounts and a credit card.',
      'Drop your December CSV into FinFlow, check which subscriptions are quietly draining cash, and set one simple spending cap until next payday.',
    ],
    bulletPoints: [
      'Spots quiet monthly subscriptions and bank fees automatically',
      'Shows your combined balance across cheque, savings, and credit cards',
      'Start fresh anytime or export your full history to Excel in one click',
    ],
    ctaLabel: 'See my money snapshot',
    ctaUrl: FINFLOW_APP_URL,
  },
  {
    id: 'custom_broadcast',
    label: 'Custom · Write your own email',
    audienceHint: 'Product updates, new bank parser announcements, or founder notes',
    subject: 'A quick update from FinFlow',
    preheader: 'New improvements are live in your FinFlow account.',
    eyebrow: 'Founder note',
    headline: 'New updates are live in FinFlow',
    paragraphs: [
      'Hi there, just a quick note to let you know we rolled out a few updates to make tracking your accounts even faster.',
      'Open FinFlow to try them out, and reply directly to this email or WhatsApp me on 081 534 9663 if you spot anything we should fix next.',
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
      ? `<p style="margin:8px 0 0 0;font-size:11.5px;line-height:1.5;color:#7A6F60;">You received this because you opted in to FinFlow payday tips and updates. <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#1F513F;text-decoration:underline;font-weight:600;">Unsubscribe in one click</a> or change your preference in Settings.</p>`
      : `<p style="margin:8px 0 0 0;font-size:11.5px;line-height:1.5;color:#7A6F60;">You received this because you opted in to FinFlow payday tips and updates. Reply STOP or turn off marketing emails anytime in FinFlow Settings.</p>`
    : `<p style="margin:8px 0 0 0;font-size:11.5px;line-height:1.5;color:#7A6F60;">This is an account email from FinFlow Simple Money.</p>`;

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
            <!-- Ndebele Heritage Top Accent Band -->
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

            <!-- Header -->
            <tr>
              <td style="padding:24px 28px 14px 28px;border-bottom:1px solid #EFE7D4;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#1F513F;">FinFlow</span>
                      <span style="font-size:12px;font-weight:600;color:#7A6F60;margin-left:8px;">Simple Money · South Africa</span>
                    </td>
                    <td align="right">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#FAF6EE;border:1px solid #E6DEC8;font-size:11px;font-weight:700;color:#1F513F;">${safeEyebrow}</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:26px 28px 28px 28px;">
                <h1 style="margin:0 0 14px 0;font-size:23px;line-height:1.25;font-weight:800;letter-spacing:-0.02em;color:#1E1A16;">${safeHeadline}</h1>
                <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;font-weight:600;color:#2D2822;">${safeGreeting}</p>
                ${paragraphsHtml}
                ${bulletsHtml}

                <!-- Primary CTA Button -->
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

            <!-- Footer -->
            <tr>
              <td style="padding:18px 28px 22px 28px;background-color:#FAF6EE;border-top:1px solid #EFE7D4;">
                <p style="margin:0;font-size:12.5px;line-height:1.55;color:#2D2822;font-weight:700;">
                  Heinrich van der Merwe · FinFlow Founder
                </p>
                <p style="margin:4px 0 0 0;font-size:12px;line-height:1.5;color:#6E6354;">
                  Questions or stuck on a bank CSV? WhatsApp me directly on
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
    `FinFlow — Simple Money`,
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
    `Heinrich van der Merwe · FinFlow Founder`,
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
      'Welcome aboard. Your FinFlow account is live and ready to use.',
      'Here is the fastest way to get a clear picture of your money in under two minutes:',
    ],
    bulletPoints: [
      'Add your main cheque, savings, or credit card account (no banking passwords needed)',
      'Upload a CSV statement from FNB, Capitec, Standard Bank, Absa, Nedbank, Discovery, or TymeBank',
      'Set your real payday (25th, 20th, 15th, or 1st) so your monthly totals match when salary lands',
    ],
    ctaLabel: 'Open my FinFlow dashboard',
    ctaUrl: appUrl,
    secondaryNote:
      'Need help importing a bank file or setting up a budget? Reply straight to this email or send me a WhatsApp — I read every message myself.',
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
      'Click the button below to pick a new password. For your safety, this link expires automatically after a short time.',
    ],
    ctaLabel: 'Reset my password',
    ctaUrl: resetLink,
    secondaryNote:
      'If you did not ask to reset your password, you can ignore this email. Your account and password have not been changed.',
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
