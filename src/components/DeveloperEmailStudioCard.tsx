import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Eye,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  Users,
} from 'lucide-react';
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

type HubSection = 'crm' | 'emails' | 'automations' | 'socials';
type EmailSubTab = 'marketing' | 'welcome' | 'password_reset';

interface CrmContact {
  id: string;
  email: string;
  name: string;
  whatsapp: string;
  stage: string;
  subscribed: boolean;
  createdAt: string;
}

interface GrowthStatus {
  fromEmail: string;
  cronSchedule: string;
  autoEmailsEnabled: boolean;
  channels: {
    crm: boolean;
    email: boolean;
    facebook: boolean;
    instagram: boolean;
    whatsapp: boolean;
  };
}

export function DeveloperEmailStudioCard({
  developerEmail,
  developerName = 'FinFlow',
  accessToken,
}: DeveloperEmailStudioCardProps) {
  const [section, setSection] = useState<HubSection>('emails');
  const [emailTab, setEmailTab] = useState<EmailSubTab>('marketing');
  const [campaignId, setCampaignId] = useState<MarketingCampaignId>('day3_csv_nudge');
  const [recipientsRaw, setRecipientsRaw] = useState(developerEmail);
  const [customSubject, setCustomSubject] = useState('Quick update from FinFlow');
  const [customHeadline, setCustomHeadline] = useState('A quick update on FinFlow');
  const [customBody, setCustomBody] = useState(
    'We rolled out a few updates to make tracking your accounts faster.\n\nOpen FinFlow to try them out. If anything looks off, reply to this email or WhatsApp support on 081 534 9663.'
  );
  const [showPreview, setShowPreview] = useState(true);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'info' | 'err'; text: string } | null>(null);

  // CRM state
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [loadingCrm, setLoadingCrm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newWhatsapp, setNewWhatsapp] = useState('');
  const [newStage, setNewStage] = useState('Lead');
  const [savingContact, setSavingContact] = useState(false);

  // 24/7 Status state
  const [growthStatus, setGrowthStatus] = useState<GrowthStatus | null>(null);

  // Social composer state
  const [socialCaption, setSocialCaption] = useState(
    'All your South African banks, debit orders, and savings in one calm screen. Drop in a bank CSV, set your real payday, and track your R 46,000 tax-free cap. Try it at https://finflow-za.web.app'
  );
  const [socialImageUrl, setSocialImageUrl] = useState('');
  const [publishingSocial, setPublishingSocial] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);

  const emailConfig = readEmailServiceConfig();
  const workerUrl = emailConfig.emailApiUrl;

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) h.Authorization = `Bearer ${accessToken}`;
    return h;
  }, [accessToken]);

  const loadGrowthStatus = useCallback(async () => {
    if (!workerUrl) return;
    try {
      const res = await fetch(`${workerUrl}/api/growth/status`);
      if (res.ok) {
        const data = (await res.json()) as GrowthStatus;
        setGrowthStatus(data);
      }
    } catch {
      // ignore offline
    }
  }, [workerUrl]);

  const loadCrmContacts = useCallback(async () => {
    if (!workerUrl) return;
    setLoadingCrm(true);
    try {
      const res = await fetch(
        `${workerUrl}/api/crm/contacts?senderEmail=${encodeURIComponent(developerEmail)}`,
        { headers: authHeaders() }
      );
      if (res.ok) {
        const data = (await res.json()) as { contacts?: CrmContact[] };
        setContacts(Array.isArray(data.contacts) ? data.contacts : []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoadingCrm(false);
    }
  }, [workerUrl, developerEmail, authHeaders]);

  useEffect(() => {
    void loadGrowthStatus();
  }, [loadGrowthStatus]);

  useEffect(() => {
    if (section === 'crm') {
      void loadCrmContacts();
    }
  }, [section, loadCrmContacts]);

  const renderedEmail = useMemo(() => {
    if (emailTab === 'welcome') {
      return buildWelcomeEmail({ name: developerName, email: developerEmail });
    }
    if (emailTab === 'password_reset') {
      return buildPasswordResetEmail({ name: developerName });
    }
    return buildMarketingEmail({
      campaignId,
      recipientName: developerName,
      unsubscribeUrl: workerUrl
        ? `${workerUrl}/api/email/unsubscribe?email=${encodeURIComponent(developerEmail)}`
        : null,
      customSubject,
      customHeadline,
      customBody,
    });
  }, [
    emailTab,
    campaignId,
    developerName,
    developerEmail,
    workerUrl,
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
      setNotice({ tone: 'err', text: 'Clipboard blocked by browser.' });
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
      setNotice({ tone: res.mode === 'setup_required' ? 'info' : 'ok', text: res.message });
    } catch (err) {
      setNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not send email.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!workerUrl) {
      setNotice({ tone: 'info', text: 'Connect your FinFlow Worker URL first.' });
      return;
    }
    setSavingContact(true);
    try {
      const res = await fetch(`${workerUrl}/api/crm/contacts`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          senderEmail: developerEmail,
          name: newName.trim(),
          email: newEmail.trim(),
          whatsapp: newWhatsapp.trim(),
          stage: newStage,
          subscribed: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not save contact.');
      }
      setNewName('');
      setNewEmail('');
      setNewWhatsapp('');
      setNotice({ tone: 'ok', text: data.message || 'Contact saved to CRM.' });
      void loadCrmContacts();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Could not save contact.' });
    } finally {
      setSavingContact(false);
    }
  };

  const handlePublishSocial = async (platform: 'facebook' | 'instagram') => {
    setNotice(null);
    if (!workerUrl) {
      setNotice({ tone: 'info', text: 'Connect your FinFlow Worker URL first.' });
      return;
    }
    setPublishingSocial(true);
    try {
      const res = await fetch(`${workerUrl}/api/social/publish`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          senderEmail: developerEmail,
          platform,
          caption: socialCaption,
          imageUrl: socialImageUrl.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        mode?: string;
        message?: string;
        error?: string;
        postId?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Could not publish to ${platform}.`);
      }
      if (data.mode === 'setup_required') {
        setNotice({ tone: 'info', text: data.message || `Connect ${platform} token in Worker.` });
      } else {
        setNotice({ tone: 'ok', text: `Published to ${platform} (ID: ${data.postId ?? 'ok'}).` });
      }
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Publish failed.' });
    } finally {
      setPublishingSocial(false);
    }
  };

  const activePreset = MARKETING_CAMPAIGN_PRESETS.find((p) => p.id === campaignId);

  return (
    <div className="rv-bezel-shell" data-testid="developer-email-studio">
      <div className="rv-bezel-core p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
              FinFlow Growth Hub
            </h3>
            <p className="text-xs text-[var(--rv-ink-muted)]">
              CRM, emails, 24/7 automations, and social posts in one place.
            </p>
          </div>
          {growthStatus?.fromEmail && (
            <span className="text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
              Sender: {growthStatus.fromEmail}
            </span>
          )}
        </div>

        {/* Main 4-Section Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--rv-border)] pb-3">
          {(
            [
              { id: 'crm', label: 'CRM', icon: Users },
              { id: 'emails', label: 'Emails', icon: Mail },
              { id: 'automations', label: '24/7 Automations', icon: Clock },
              { id: 'socials', label: 'Socials', icon: Share2 },
            ] as const
          ).map((item) => {
            const active = section === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setNotice(null);
                }}
                className={`h-9 px-4 rounded-full text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                    : 'border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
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

        {/* === SECTION 1: LIGHTWEIGHT CRM === */}
        {section === 'crm' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddContact}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 p-3 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]"
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email address"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <input
                type="tel"
                value={newWhatsapp}
                onChange={(e) => setNewWhatsapp(e.target.value)}
                placeholder="WhatsApp (27...)"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <select
                value={newStage}
                onChange={(e) => setNewStage(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-bold text-[var(--rv-ink)]"
              >
                <option value="Lead">Lead</option>
                <option value="Beta">Beta</option>
                <option value="Pro">Pro</option>
                <option value="Paused">Paused</option>
              </select>
              <button
                type="submit"
                disabled={savingContact}
                className="h-9 px-3 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E4A93C]" />
                <span>{savingContact ? 'Saving…' : 'Add Contact'}</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-display font-bold text-[var(--rv-ink)]">
                Contacts ({contacts.length})
              </span>
              <div className="flex items-center gap-2">
                {contacts.filter((c) => c.subscribed).length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const list = contacts
                        .filter((c) => c.subscribed)
                        .map((c) => c.email)
                        .join(', ');
                      setRecipientsRaw(list);
                      setSection('emails');
                      setEmailTab('marketing');
                    }}
                    className="h-8 px-3 rounded-full bg-[#1F513F]/10 text-[#1F513F] dark:text-[#6EE7B7] text-[11px] font-display font-bold hover:bg-[#1F513F]/20 cursor-pointer"
                  >
                    Email opted-in ({contacts.filter((c) => c.subscribed).length})
                  </button>
                )}
                <button
                  type="button"
                  disabled={loadingCrm}
                  onClick={() => void loadCrmContacts()}
                  className="h-8 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1 hover:border-[#1F513F] cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingCrm ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {contacts.length === 0 ? (
              <p className="text-xs text-[var(--rv-ink-muted)] py-4 text-center border border-dashed border-[var(--rv-border)] rounded-xl">
                {loadingCrm ? 'Loading contacts…' : 'No contacts yet. Add your first lead above or wait for new FinFlow sign-ups.'}
              </p>
            ) : (
              <div className="divide-y divide-[var(--rv-hairline)] rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] max-h-64 overflow-y-auto">
                {contacts.map((c) => (
                  <div
                    key={c.id || c.email}
                    className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-display font-bold text-[var(--rv-ink)] block truncate">
                        {c.name || c.email}
                      </span>
                      <span className="text-[11px] text-[var(--rv-ink-muted)]">{c.email}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-full bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] text-[10.5px] font-bold text-[var(--rv-ink)]">
                        {c.stage}
                      </span>
                      <span
                        className={`text-[10.5px] font-bold ${
                          c.subscribed ? 'text-[#1F513F] dark:text-[#6EE7B7]' : 'text-[var(--rv-ink-muted)]'
                        }`}
                      >
                        {c.subscribed ? 'Opted in' : 'Unsubscribed'}
                      </span>
                      {c.whatsapp && (
                        <a
                          href={`https://wa.me/${c.whatsapp.replace(/[^\d]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="h-7 px-2.5 rounded-full bg-[#1F513F] text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === SECTION 2: EMAILS === */}
        {section === 'emails' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'marketing', label: 'User Updates' },
                  { id: 'welcome', label: 'Welcome Email' },
                  { id: 'password_reset', label: 'Password Reset' },
                ] as const
              ).map((item) => {
                const active = emailTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setEmailTab(item.id);
                      setNotice(null);
                    }}
                    className={`h-8 px-3.5 rounded-full text-[11.5px] font-display font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1F513F]/15 text-[#1F513F] dark:text-[#6EE7B7] border border-[#1F513F]/40'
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
                className="ml-auto h-8 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11.5px] font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
              </button>
            </div>

            {emailTab === 'marketing' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="dev-email-campaign"
                      className="block text-[11px] font-display font-bold text-[var(--rv-ink)]"
                    >
                      Email template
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
                      <p className="text-[11px] text-[var(--rv-ink-muted)]">
                        {activePreset.audienceHint}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="dev-email-recipients"
                      className="block text-[11px] font-display font-bold text-[var(--rv-ink)]"
                    >
                      Recipients ({parsedRecipients.length} valid)
                    </label>
                    <input
                      id="dev-email-recipients"
                      type="text"
                      value={recipientsRaw}
                      onChange={(e) => setRecipientsRaw(e.target.value)}
                      placeholder="name@example.co.za"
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
                        Message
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
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy HTML</span>
                    </>
                  )}
                </button>

                {emailTab === 'marketing' && (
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

            {showPreview && (
              <div className="rounded-2xl border border-[var(--rv-border)] overflow-hidden bg-[#F6F1E5]">
                <iframe
                  title="FinFlow email preview"
                  srcDoc={renderedEmail.html}
                  sandbox=""
                  className="w-full h-[420px] border-0 block bg-[#F6F1E5]"
                />
              </div>
            )}
          </div>
        )}

        {/* === SECTION 3: 24/7 AUTOMATIONS === */}
        {section === 'automations' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  title: 'Welcome email on sign-up',
                  schedule: 'Instant · Runs 24/7',
                  active: Boolean(growthStatus?.channels.email),
                  desc: 'Sends the branded FinFlow welcome email and adds opted-in users to your CRM.',
                },
                {
                  title: 'Password reset emails',
                  schedule: 'Instant · Runs 24/7',
                  active: true,
                  desc: 'Users reset forgotten passwords directly from the sign-in screen or Settings.',
                },
                {
                  title: 'Monthly 25th Payday check-in',
                  schedule: growthStatus?.cronSchedule || 'Daily 09:00 SAST',
                  active: Boolean(growthStatus?.autoEmailsEnabled),
                  desc: 'Automatically reminds opted-in users on the 25th to review debit orders.',
                },
                {
                  title: 'February SARS R 46,000 reminder',
                  schedule: '1 Feb & 15 Feb · 09:00 SAST',
                  active: Boolean(growthStatus?.autoEmailsEnabled),
                  desc: 'Reminds opted-in users before the 28 February tax-free savings cutoff.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-3.5 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-extrabold text-[var(--rv-ink)]">
                      {item.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        item.active
                          ? 'bg-[#E2EFE7] dark:bg-[#1F513F]/35 text-[#1F513F] dark:text-[#6EE7B7]'
                          : 'bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] text-[var(--rv-ink-muted)]'
                      }`}
                    >
                      {item.active ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono-num text-[#1F513F] dark:text-[#6EE7B7]">
                    {item.schedule}
                  </p>
                  <p className="text-[11.5px] text-[var(--rv-ink-muted)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === SECTION 4: SOCIALS (IG · FB · WhatsApp · X) === */}
        {section === 'socials' && (
          <div className="space-y-3">
            <div className="space-y-2 p-3.5 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]">
              <label className="block text-[11px] font-display font-bold text-[var(--rv-ink)]">
                Post caption
              </label>
              <textarea
                rows={4}
                value={socialCaption}
                onChange={(e) => setSocialCaption(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <input
                type="url"
                value={socialImageUrl}
                onChange={(e) => setSocialImageUrl(e.target.value)}
                placeholder="Optional public image URL (required for direct Instagram publish)"
                className="w-full h-9 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={publishingSocial}
                  onClick={() => void handlePublishSocial('facebook')}
                  className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
                >
                  Publish to Facebook
                </button>
                <button
                  type="button"
                  disabled={publishingSocial}
                  onClick={() => void handlePublishSocial('instagram')}
                  className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
                >
                  Publish to Instagram
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(socialCaption)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F]"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                  <span>Share on WhatsApp</span>
                </a>
                <a
                  href={`https://x.com/intent/tweet?text=${encodeURIComponent(socialCaption.slice(0, 275))}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F]"
                >
                  <span>Post to X</span>
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(socialCaption).catch(() => {});
                    setCopiedPost(true);
                    window.setTimeout(() => setCopiedPost(false), 1800);
                  }}
                  className="h-9 px-3.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] cursor-pointer"
                >
                  {copiedPost ? <Check className="w-3.5 h-3.5 text-[#1F513F]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPost ? 'Copied' : 'Copy text'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
