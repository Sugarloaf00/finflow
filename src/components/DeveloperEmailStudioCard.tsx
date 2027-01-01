import { useMemo, useState } from 'react';
import { Check, Copy, Eye, Mail, Send, ShieldAlert } from 'lucide-react';
import {
  buildMarketingEmail,
  buildPasswordResetEmail,
  buildWelcomeEmail,
  MARKETING_CAMPAIGN_PRESETS,
  type MarketingCampaignId,
} from '../lib/emailTemplates';
import {
  parseRecipientEmails,
  readEmailServiceConfig,
  sendDeveloperMarketingCampaign,
} from '../lib/emailClient';

interface DeveloperEmailStudioCardProps {
  developerEmail: string;
  developerName?: string;
  accessToken?: string | null;
}

type StudioTab = 'welcome' | 'password_reset' | 'marketing';

export function DeveloperEmailStudioCard({
  developerEmail,
  developerName = 'Heinrich',
  accessToken,
}: DeveloperEmailStudioCardProps) {
  const [tab, setTab] = useState<StudioTab>('marketing');
  const [campaignId, setCampaignId] = useState<MarketingCampaignId>('day3_csv_nudge');
  const [recipientsRaw, setRecipientsRaw] = useState(developerEmail);
  const [customSubject, setCustomSubject] = useState('A quick update from FinFlow');
  const [customHeadline, setCustomHeadline] = useState('New updates are live in FinFlow');
  const [customBody, setCustomBody] = useState(
    'We rolled out a few updates to make tracking your accounts faster.\n\nOpen FinFlow to try them out, and WhatsApp me on 081 534 9663 if anything looks off.'
  );
  const [showPreview, setShowPreview] = useState(true);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'info' | 'err'; text: string } | null>(null);

  const emailConfig = readEmailServiceConfig();
  const workerConfigured = Boolean(emailConfig.emailApiUrl);

  const renderedEmail = useMemo(() => {
    if (tab === 'welcome') {
      return buildWelcomeEmail({ name: developerName, email: developerEmail });
    }
    if (tab === 'password_reset') {
      return buildPasswordResetEmail({ name: developerName });
    }
    return buildMarketingEmail({
      campaignId,
      recipientName: developerName,
      unsubscribeUrl: workerConfigured
        ? `${emailConfig.emailApiUrl}/api/email/unsubscribe?email=${encodeURIComponent(developerEmail)}`
        : null,
      customSubject,
      customHeadline,
      customBody,
    });
  }, [
    tab,
    campaignId,
    developerName,
    developerEmail,
    workerConfigured,
    emailConfig.emailApiUrl,
    customSubject,
    customHeadline,
    customBody,
  ]);

  const parsedRecipients = useMemo(() => parseRecipientEmails(recipientsRaw), [recipientsRaw]);

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(renderedEmail.html);
      setCopiedHtml(true);
      window.setTimeout(() => setCopiedHtml(false), 2200);
    } catch {
      setNotice({ tone: 'err', text: 'Clipboard blocked by browser. Copy from preview instead.' });
    }
  };

  const handleSendCampaign = async () => {
    setNotice(null);
    if (parsedRecipients.length === 0) {
      setNotice({ tone: 'err', text: 'Enter at least one valid email address.' });
      return;
    }
    setSending(true);
    try {
      const res = await sendDeveloperMarketingCampaign({
        campaignId,
        recipients: parsedRecipients,
        senderEmail: developerEmail,
        accessToken,
        customSubject,
        customHeadline,
        customBody,
      });
      if (res.mode === 'setup_required') {
        setNotice({ tone: 'info', text: res.message });
      } else {
        setNotice({ tone: 'ok', text: res.message });
      }
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not send email campaign.',
      });
    } finally {
      setSending(false);
    }
  };

  const activePreset = MARKETING_CAMPAIGN_PRESETS.find((p) => p.id === campaignId);

  return (
    <div className="rv-bezel-shell" data-testid="developer-email-studio">
      <div className="rv-bezel-core p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Mail className="w-4.5 h-4.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--rv-ink)]">
                Developer Email Studio
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-[#1F513F]/12 text-[#1F513F] dark:text-[#6EE7B7] text-[10.5px] font-bold">
                Developer only
              </span>
            </div>
            <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
              Password reset emails run live on Firebase Auth (R 0/mo). Welcome and marketing emails
              route through your free Cloudflare Worker with Brevo (300/day free) or Resend (3,000/mo free).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-[#E2EFE7] dark:bg-[#1F513F]/30 text-[#1F513F] dark:text-[#6EE7B7] text-[10.5px] font-bold">
              Password Reset · Live
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold ${
                workerConfigured
                  ? 'bg-[#E2EFE7] dark:bg-[#1F513F]/30 text-[#1F513F] dark:text-[#6EE7B7]'
                  : 'bg-[#FAF0D7] dark:bg-[#D89A32]/20 text-[#8A5A10] dark:text-[#F6C86E]'
              }`}
            >
              {workerConfigured ? 'Email Worker · Connected' : 'Worker · Add key in .env'}
            </span>
          </div>
        </div>

        {/* Template Selector Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--rv-border)] pb-3">
          {(
            [
              { id: 'marketing', label: 'Marketing Campaigns' },
              { id: 'welcome', label: 'Thanks for Signing Up' },
              { id: 'password_reset', label: 'Password Reset' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setNotice(null);
                }}
                className={`h-9 px-4 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                    : 'border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="ml-auto h-9 px-3.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
          </button>
        </div>

        {/* Marketing Campaign Controls */}
        {tab === 'marketing' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="dev-email-campaign"
                  className="block text-[11px] font-display font-bold text-[var(--rv-ink)]"
                >
                  Campaign template
                </label>
                <select
                  id="dev-email-campaign"
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value as MarketingCampaignId)}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] focus:outline-none focus:border-[#1F513F]"
                >
                  {MARKETING_CAMPAIGN_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                {activePreset && (
                  <p className="text-[11px] text-[var(--rv-ink-muted)]">{activePreset.audienceHint}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="dev-email-recipients"
                  className="block text-[11px] font-display font-bold text-[var(--rv-ink)]"
                >
                  Recipients (comma or newline separated · {parsedRecipients.length} valid)
                </label>
                <input
                  id="dev-email-recipients"
                  type="text"
                  value={recipientsRaw}
                  onChange={(e) => setRecipientsRaw(e.target.value)}
                  placeholder="name@example.co.za, friend@gmail.com"
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs text-[var(--rv-ink)] focus:outline-none focus:border-[#1F513F]"
                />
              </div>
            </div>

            {campaignId === 'custom_broadcast' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                <div className="space-y-1">
                  <label className="block text-[11px] font-display font-bold text-[var(--rv-ink)]">
                    Subject line
                  </label>
                  <input
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-display font-bold text-[var(--rv-ink)]">
                    Headline
                  </label>
                  <input
                    type="text"
                    value={customHeadline}
                    onChange={(e) => setCustomHeadline(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="block text-[11px] font-display font-bold text-[var(--rv-ink)]">
                    Message (separate paragraphs with a blank line)
                  </label>
                  <textarea
                    rows={3}
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Subject + Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)]">
          <div className="min-w-0">
            <span className="text-[10.5px] font-bold uppercase tracking-wide text-[var(--rv-ink-muted)] block">
              Subject
            </span>
            <span className="text-xs font-display font-bold text-[var(--rv-ink)] break-words">
              {renderedEmail.subject}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyHtml()}
              className="h-9 px-3.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] cursor-pointer"
            >
              {copiedHtml ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1F513F]" />
                  <span>HTML Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy HTML</span>
                </>
              )}
            </button>

            {tab === 'marketing' && (
              <button
                type="button"
                disabled={sending}
                onClick={() => void handleSendCampaign()}
                className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-1.5 hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#E4A93C]" />
                <span>{sending ? 'Sending…' : 'Send Email'}</span>
              </button>
            )}
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className={`px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-start gap-2 border ${
              notice.tone === 'ok'
                ? 'bg-[#E2EFE7] dark:bg-[#1F513F]/30 border-[#1F513F]/35 text-[#1F513F] dark:text-[#6EE7B7]'
                : notice.tone === 'err'
                  ? 'bg-[#FDECEC] dark:bg-[#C94A4A]/20 border-[#C94A4A]/35 text-[#C94A4A]'
                  : 'bg-[#FAF0D7] dark:bg-[#D89A32]/15 border-[#D89A32]/40 text-[#6F470B] dark:text-[#F6C86E]'
            }`}
          >
            {notice.tone === 'err' && <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>{notice.text}</span>
          </div>
        )}

        {showPreview && (
          <div className="rounded-2xl border border-[var(--rv-border)] overflow-hidden bg-[#F6F1E5]">
            <iframe
              title="FinFlow email preview"
              srcDoc={renderedEmail.html}
              sandbox=""
              className="w-full h-[460px] border-0 block bg-[#F6F1E5]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
