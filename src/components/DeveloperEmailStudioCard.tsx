import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  Check,
  Clock,
  Copy,
  Eye,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  ShieldAlert,
  Tag,
  Trash2,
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

type HubSection = 'crm' | 'emails' | 'automations' | 'promotions' | 'socials' | 'settings';
type EmailSubTab = 'marketing' | 'welcome' | 'password_reset';
type ContactStage = 'Lead' | 'Trial' | 'Beta' | 'Pro' | 'Paused';
type AutomationCategory = 'onboarding' | 'retention' | 'promotions';

interface CrmContact {
  id: string;
  email: string;
  name: string;
  whatsapp: string;
  stage: ContactStage;
  source: string;
  notes: string;
  subscribed: boolean;
  createdAt: string;
}

interface AutomationRule {
  id:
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
  category: AutomationCategory;
  title: string;
  schedule: string;
  description: string;
  subject: string;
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

interface GrowthStatus {
  kvReady: boolean;
  emailReady: boolean;
  emailProvider: 'google_mailer' | 'resend' | null;
  fromEmail: string;
  cronSchedule: string;
  counts: {
    contacts: number;
    subscribed: number;
    activeAutomations: number;
    scheduledPosts: number;
  };
  channels: {
    crm: boolean;
    email: boolean;
    facebook: boolean;
    instagram: boolean;
    whatsapp: boolean;
  };
}

const STAGES: readonly ContactStage[] = ['Lead', 'Trial', 'Beta', 'Pro', 'Paused'];

export function DeveloperEmailStudioCard({
  developerEmail,
  developerName = 'FinFlow',
  accessToken,
}: DeveloperEmailStudioCardProps) {
  const [section, setSection] = useState<HubSection>('crm');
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

  // Live full-stack state from Cloudflare KV
  const [growthStatus, setGrowthStatus] = useState<GrowthStatus | null>(null);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [promotions, setPromotions] = useState<PromotionOffer[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPostItem[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityItem[]>([]);
  const [autoFilter, setAutoFilter] = useState<'all' | AutomationCategory>('all');
  const [testingAutoId, setTestingAutoId] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoSummary, setPromoSummary] = useState('');
  const [promoValidUntil, setPromoValidUntil] = useState('');
  const [savingPromo, setSavingPromo] = useState(false);
  const [brandSettings, setBrandSettings] = useState<BrandSettings>({
    fromName: 'FinFlow Simple Money',
    fromEmail: 'hello@finflow.co.za',
    replyTo: 'hello@finflow.co.za',
    whatsappNumber: '081 534 9663',
  });

  // CRM form & filters
  const [loadingData, setLoadingData] = useState(false);
  const [crmSearch, setCrmSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | ContactStage>('All');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newWhatsapp, setNewWhatsapp] = useState('');
  const [newStage, setNewStage] = useState<ContactStage>('Lead');
  const [newNotes, setNewNotes] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  // Social composer state
  const [socialCaption, setSocialCaption] = useState(
    'All your South African banks, debit orders, and savings in one calm screen. Drop in a bank CSV, set your real payday, and track your R 46,000 tax-free cap. Try it at https://finflow-za.web.app'
  );
  const [socialImageUrl, setSocialImageUrl] = useState('');
  const [socialSchedule, setSocialSchedule] = useState('');
  const [publishingSocial, setPublishingSocial] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const emailConfig = readEmailServiceConfig();
  const workerUrl = emailConfig.emailApiUrl;

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) h.Authorization = `Bearer ${accessToken}`;
    return h;
  }, [accessToken]);

  const qs = `?senderEmail=${encodeURIComponent(developerEmail)}`;

  const refreshAll = useCallback(async () => {
    if (!workerUrl) return;
    setLoadingData(true);
    try {
      const headers = authHeaders();
      const [statusRes, crmRes, autoRes, promoRes, postsRes, settingsRes, actRes] = await Promise.all([
        fetch(`${workerUrl}/api/growth/status`),
        fetch(`${workerUrl}/api/crm/contacts${qs}`, { headers }),
        fetch(`${workerUrl}/api/crm/automations${qs}`, { headers }),
        fetch(`${workerUrl}/api/crm/promotions${qs}`, { headers }),
        fetch(`${workerUrl}/api/social/posts${qs}`, { headers }),
        fetch(`${workerUrl}/api/crm/settings${qs}`, { headers }),
        fetch(`${workerUrl}/api/crm/activity${qs}`, { headers }),
      ]);

      if (statusRes.ok) setGrowthStatus((await statusRes.json()) as GrowthStatus);
      if (crmRes.ok) {
        const d = (await crmRes.json()) as { contacts?: CrmContact[] };
        setContacts(Array.isArray(d.contacts) ? d.contacts : []);
      }
      if (autoRes.ok) {
        const d = (await autoRes.json()) as { automations?: AutomationRule[] };
        setAutomations(Array.isArray(d.automations) ? d.automations : []);
      }
      if (promoRes.ok) {
        const d = (await promoRes.json()) as { promotions?: PromotionOffer[] };
        setPromotions(Array.isArray(d.promotions) ? d.promotions : []);
      }
      if (postsRes.ok) {
        const d = (await postsRes.json()) as { posts?: SocialPostItem[] };
        setSocialPosts(Array.isArray(d.posts) ? d.posts : []);
      }
      if (settingsRes.ok) {
        const d = (await settingsRes.json()) as { settings?: BrandSettings };
        if (d.settings) setBrandSettings(d.settings);
      }
      if (actRes.ok) {
        const d = (await actRes.json()) as { activity?: ActivityItem[] };
        setActivityLog(Array.isArray(d.activity) ? d.activity : []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoadingData(false);
    }
  }, [workerUrl, qs, authHeaders]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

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

  const filteredContacts = useMemo(() => {
    const q = crmSearch.trim().toLowerCase();
    return contacts.filter((c) => {
      if (stageFilter !== 'All' && c.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        c.email.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.whatsapp.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
      );
    });
  }, [contacts, crmSearch, stageFilter]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!workerUrl) return;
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
          notes: newNotes.trim(),
          subscribed: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save contact.');
      setNewName('');
      setNewEmail('');
      setNewWhatsapp('');
      setNewNotes('');
      setNotice({ tone: 'ok', text: 'Contact saved to your 24/7 CRM.' });
      void refreshAll();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSavingContact(false);
    }
  };

  const handleUpdateContactStage = async (contact: CrmContact, nextStage: ContactStage) => {
    if (!workerUrl) return;
    setContacts((prev) => prev.map((c) => (c.id === contact.id ? { ...c, stage: nextStage } : c)));
    await fetch(`${workerUrl}/api/crm/contacts`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        senderEmail: developerEmail,
        email: contact.email,
        stage: nextStage,
      }),
    }).catch(() => {});
  };

  const handleDeleteContact = async (contact: CrmContact) => {
    if (!workerUrl) return;
    setContacts((prev) => prev.filter((c) => c.id !== contact.id));
    await fetch(`${workerUrl}/api/crm/contacts/${encodeURIComponent(contact.id)}${qs}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).catch(() => {});
    void refreshAll();
  };

  const handleToggleAutomation = async (rule: AutomationRule) => {
    if (!workerUrl) return;
    const nextEnabled = !rule.enabled;
    setAutomations((prev) =>
      prev.map((a) => (a.id === rule.id ? { ...a, enabled: nextEnabled } : a))
    );
    try {
      const res = await fetch(`${workerUrl}/api/crm/automations`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          senderEmail: developerEmail,
          id: rule.id,
          enabled: nextEnabled,
        }),
      });
      if (res.ok) {
        setNotice({
          tone: 'ok',
          text: `${rule.title} is now ${nextEnabled ? 'Active (24/7)' : 'Paused'}.`,
        });
        void refreshAll();
      }
    } catch {
      // ignore
    }
  };

  const handleTestAutomation = async (rule: AutomationRule) => {
    if (!workerUrl) return;
    setNotice(null);
    setTestingAutoId(rule.id);
    try {
      const res = await fetch(`${workerUrl}/api/crm/automations/run`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          senderEmail: developerEmail,
          id: rule.id,
          testEmail: developerEmail,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        mode?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not test automation.');
      setNotice({
        tone: data.mode === 'setup_required' ? 'info' : 'ok',
        text: data.message || `Sent test for ${rule.title}.`,
      });
      void refreshAll();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Test failed.' });
    } finally {
      setTestingAutoId(null);
    }
  };

  const handleAddPromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerUrl) return;
    setNotice(null);
    setSavingPromo(true);
    try {
      const res = await fetch(`${workerUrl}/api/crm/promotions`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          senderEmail: developerEmail,
          code: promoCode.trim().toUpperCase(),
          title: promoTitle.trim(),
          offerSummary: promoSummary.trim(),
          validUntil: promoValidUntil.trim() || 'Limited time',
          active: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save promotion.');
      setPromoCode('');
      setPromoTitle('');
      setPromoSummary('');
      setPromoValidUntil('');
      setNotice({ tone: 'ok', text: 'Promotion saved to your 24/7 Growth Hub.' });
      void refreshAll();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSavingPromo(false);
    }
  };

  const handleTogglePromotion = async (promo: PromotionOffer) => {
    if (!workerUrl) return;
    const nextActive = !promo.active;
    setPromotions((prev) => prev.map((p) => (p.id === promo.id ? { ...p, active: nextActive } : p)));
    await fetch(`${workerUrl}/api/crm/promotions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        senderEmail: developerEmail,
        id: promo.id,
        active: nextActive,
      }),
    }).catch(() => {});
  };

  const handleDeletePromotion = async (id: string) => {
    if (!workerUrl) return;
    setPromotions((prev) => prev.filter((p) => p.id !== id));
    await fetch(`${workerUrl}/api/crm/promotions/${encodeURIComponent(id)}${qs}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).catch(() => {});
  };

  const handleSaveSocialPost = async () => {
    setNotice(null);
    if (!workerUrl || !socialCaption.trim()) return;
    setPublishingSocial(true);
    try {
      const res = await fetch(`${workerUrl}/api/social/posts`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          senderEmail: developerEmail,
          platforms: ['facebook', 'instagram', 'whatsapp', 'x'],
          caption: socialCaption.trim(),
          imageUrl: socialImageUrl.trim(),
          scheduledFor: socialSchedule ? new Date(socialSchedule).toISOString() : null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save post.');
      setSocialSchedule('');
      setNotice({
        tone: 'ok',
        text: socialSchedule
          ? 'Post scheduled in your 24/7 queue.'
          : 'Post saved as draft in your queue.',
      });
      void refreshAll();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setPublishingSocial(false);
    }
  };

  const handleDeleteSocialPost = async (id: string) => {
    if (!workerUrl) return;
    setSocialPosts((prev) => prev.filter((p) => p.id !== id));
    await fetch(`${workerUrl}/api/social/posts/${encodeURIComponent(id)}${qs}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).catch(() => {});
  };

  const handlePublishSocial = async (platform: 'facebook' | 'instagram') => {
    setNotice(null);
    if (!workerUrl) return;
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
      if (!res.ok) throw new Error(data.error || `Could not publish to ${platform}.`);
      setNotice({
        tone: data.mode === 'setup_required' ? 'info' : 'ok',
        text:
          data.mode === 'setup_required'
            ? data.message || `Connect ${platform} token in Cloudflare Worker.`
            : `Published to ${platform} (ID: ${data.postId ?? 'ok'}).`,
      });
      void refreshAll();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Publish failed.' });
    } finally {
      setPublishingSocial(false);
    }
  };

  const handleSaveBrandSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!workerUrl) return;
    setSavingSettings(true);
    try {
      const res = await fetch(`${workerUrl}/api/crm/settings`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          senderEmail: developerEmail,
          ...brandSettings,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save settings.');
      setNotice({ tone: 'ok', text: `Brand sender updated to ${brandSettings.fromEmail}.` });
      void refreshAll();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSavingSettings(false);
    }
  };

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
      if (res.mode === 'sent') void refreshAll();
    } catch (err) {
      setNotice({ tone: 'err', text: err instanceof Error ? err.message : 'Could not send email.' });
    } finally {
      setSending(false);
    }
  };

  const activePreset = MARKETING_CAMPAIGN_PRESETS.find((p) => p.id === campaignId);

  return (
    <div className="rv-bezel-shell" data-testid="developer-email-studio">
      <div className="rv-bezel-core p-5 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--rv-ink)]">
              FinFlow CRM & Growth Hub
            </h3>
            <p className="text-xs text-[var(--rv-ink-muted)]">
              Runs 24/7 on your own Cloudflare database with zero third-party branding.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingData}
            onClick={() => void refreshAll()}
            className="h-8 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>

        {/* Live 4-KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'CRM Contacts', value: contacts.length },
            { label: 'Opted-In', value: contacts.filter((c) => c.subscribed).length },
            { label: '24/7 Automations', value: automations.filter((a) => a.enabled).length },
            { label: 'Queued Posts', value: socialPosts.filter((p) => p.status !== 'published').length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="px-3.5 py-2.5 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)]"
            >
              <span className="block text-[10.5px] font-display font-bold text-[var(--rv-ink-muted)]">
                {stat.label}
              </span>
              <span className="font-mono-num text-lg font-extrabold text-[var(--rv-ink)]">
                {stat.value}
              </span>
            </div>
          ))}
        </div>

        {/* 6-Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--rv-border)] pb-3">
          {(
            [
              { id: 'crm', label: 'CRM', icon: Users },
              { id: 'emails', label: 'Emails', icon: Mail },
              { id: 'automations', label: `Automations (${automations.filter((a) => a.enabled).length})`, icon: Clock },
              { id: 'promotions', label: `Promotions (${promotions.filter((p) => p.active).length})`, icon: Tag },
              { id: 'socials', label: 'Social Queue', icon: Share2 },
              { id: 'settings', label: 'Brand & Activity', icon: Settings },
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
                className={`h-9 px-3.5 rounded-full text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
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

        {/* === TAB 1: FULL CRM === */}
        {section === 'crm' && (
          <div className="space-y-3.5">
            <form
              onSubmit={handleAddContact}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 p-3 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]"
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full name"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email address *"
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
                onChange={(e) => setNewStage(e.target.value as ContactStage)}
                className="h-9 px-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-bold text-[var(--rv-ink)]"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <button
                type="submit"
                disabled={savingContact}
                className="h-9 px-3 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E4A93C]" />
                <span>{savingContact ? 'Saving…' : 'Add'}</span>
              </button>
            </form>

            {/* Search & Stage Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--rv-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={crmSearch}
                    onChange={(e) => setCrmSearch(e.target.value)}
                    placeholder="Search contacts…"
                    className="h-8 pl-8 pr-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs text-[var(--rv-ink)]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {(['All', ...STAGES] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStageFilter(st)}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-display font-bold cursor-pointer ${
                        stageFilter === st
                          ? 'bg-[#1F513F] text-white'
                          : 'bg-[var(--rv-surface)] border border-[var(--rv-border)] text-[var(--rv-ink-muted)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {contacts.filter((c) => c.subscribed).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRecipientsRaw(
                      contacts
                        .filter((c) => c.subscribed)
                        .map((c) => c.email)
                        .join(', ')
                    );
                    setSection('emails');
                    setEmailTab('marketing');
                  }}
                  className="h-8 px-3 rounded-full bg-[#1F513F]/12 text-[#1F513F] dark:text-[#6EE7B7] text-[11px] font-display font-bold hover:bg-[#1F513F]/20 cursor-pointer"
                >
                  Email opted-in ({contacts.filter((c) => c.subscribed).length})
                </button>
              )}
            </div>

            {filteredContacts.length === 0 ? (
              <p className="text-xs text-[var(--rv-ink-muted)] py-5 text-center border border-dashed border-[var(--rv-border)] rounded-xl">
                {loadingData
                  ? 'Loading CRM contacts…'
                  : 'No contacts match. Add a lead above — new FinFlow sign-ups also appear here automatically.'}
              </p>
            ) : (
              <div className="divide-y divide-[var(--rv-hairline)] rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] max-h-72 overflow-y-auto">
                {filteredContacts.map((c) => (
                  <div
                    key={c.id}
                    className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-display font-bold text-[var(--rv-ink)] block truncate">
                        {c.name || c.email}
                      </span>
                      <span className="text-[11px] text-[var(--rv-ink-muted)]">
                        {c.email}
                        {c.notes ? ` · ${c.notes}` : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        aria-label={`Stage for ${c.email}`}
                        value={c.stage}
                        onChange={(e) =>
                          void handleUpdateContactStage(c, e.target.value as ContactStage)
                        }
                        className="h-7 px-2 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[10.5px] font-bold text-[var(--rv-ink)]"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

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

                      <button
                        type="button"
                        aria-label={`Delete ${c.email}`}
                        onClick={() => void handleDeleteContact(c)}
                        className="h-7 w-7 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] hover:text-[#C94A4A] hover:border-[#C94A4A] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === TAB 2: EMAILS === */}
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
                      className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)]"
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
                      className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs text-[var(--rv-ink)]"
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
                  className="w-full h-[400px] border-0 block bg-[#F6F1E5]"
                />
              </div>
            )}
          </div>
        )}

        {/* === TAB 3: LIVE 24/7 AUTOMATIONS === */}
        {section === 'automations' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${automations.length})` },
                  { id: 'onboarding', label: 'Onboarding' },
                  { id: 'retention', label: 'Monthly Habits' },
                  { id: 'promotions', label: 'Seasonal Promos' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAutoFilter(cat.id)}
                  className={`h-7 px-3 rounded-full text-[11px] font-display font-bold cursor-pointer ${
                    autoFilter === cat.id
                      ? 'bg-[#1F513F] text-white'
                      : 'bg-[var(--rv-surface)] border border-[var(--rv-border)] text-[var(--rv-ink-muted)]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {automations
                .filter((a) => autoFilter === 'all' || a.category === autoFilter)
                .map((rule) => (
                  <div
                    key={rule.id}
                    className="p-4 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-extrabold text-[var(--rv-ink)]">
                          {rule.title}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={rule.enabled}
                          onClick={() => void handleToggleAutomation(rule)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                            rule.enabled
                              ? 'bg-[#1F513F] border-[#1F513F]'
                              : 'bg-[var(--rv-surface-elevated)] border-[var(--rv-border)]'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                              rule.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-[11px] font-mono-num text-[#1F513F] dark:text-[#6EE7B7]">
                        {rule.schedule} · Sent {rule.runCount}x
                      </p>
                      <p className="text-[11.5px] text-[var(--rv-ink-muted)] leading-relaxed">
                        {rule.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--rv-hairline)]">
                      <span className="text-[10.5px] font-bold uppercase text-[var(--rv-ink-muted)]">
                        {rule.category}
                      </span>
                      <button
                        type="button"
                        disabled={testingAutoId === rule.id}
                        onClick={() => void handleTestAutomation(rule)}
                        className="h-7 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[11px] font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] disabled:opacity-50 cursor-pointer"
                      >
                        {testingAutoId === rule.id ? 'Sending…' : 'Send Test'}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* === TAB 4: PROMOTIONS & OFFERS === */}
        {section === 'promotions' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddPromotion}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 p-3 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]"
            >
              <input
                type="text"
                required
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Code (e.g. SPRING20)"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-mono-num font-bold uppercase text-[var(--rv-ink)]"
              />
              <input
                type="text"
                required
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                placeholder="Promotion title"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <input
                type="text"
                value={promoSummary}
                onChange={(e) => setPromoSummary(e.target.value)}
                placeholder="Offer details"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <input
                type="text"
                value={promoValidUntil}
                onChange={(e) => setPromoValidUntil(e.target.value)}
                placeholder="Valid until (e.g. 31 Mar)"
                className="h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <button
                type="submit"
                disabled={savingPromo}
                className="h-9 px-3 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E4A93C]" />
                <span>{savingPromo ? 'Saving…' : 'Add Promo'}</span>
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {promotions.map((promo) => (
                <div
                  key={promo.id}
                  className="p-4 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF0D7] dark:bg-[#D89A32]/20 text-[#8A5A10] dark:text-[#F6C86E] font-mono-num text-[11px] font-extrabold">
                        {promo.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={promo.active}
                          onClick={() => void handleTogglePromotion(promo)}
                          className={`relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                            promo.active
                              ? 'bg-[#1F513F] border-[#1F513F]'
                              : 'bg-[var(--rv-surface-elevated)] border-[var(--rv-border)]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                              promo.active ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${promo.code}`}
                          onClick={() => void handleDeletePromotion(promo.id)}
                          className="h-6 w-6 rounded-full border border-[var(--rv-border)] text-[var(--rv-ink-muted)] hover:text-[#C94A4A] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <h4 className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                      {promo.title}
                    </h4>
                    <p className="text-[11.5px] text-[var(--rv-ink-muted)] leading-relaxed">
                      {promo.offerSummary}
                    </p>
                    <p className="text-[10.5px] font-mono-num text-[var(--rv-ink-muted)]">
                      Valid: {promo.validUntil}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--rv-hairline)]">
                    <button
                      type="button"
                      onClick={() => {
                        setCampaignId('custom_broadcast');
                        setCustomSubject(`${promo.title} (${promo.code})`);
                        setCustomHeadline(promo.title);
                        setCustomBody(
                          `${promo.offerSummary}\n\nOffer code: ${promo.code} (Valid: ${promo.validUntil}). Open FinFlow to get started.`
                        );
                        setEmailTab('marketing');
                        setSection('emails');
                      }}
                      className="h-7 px-3 rounded-full bg-[#1F513F] text-white text-[11px] font-display font-bold cursor-pointer"
                    >
                      Email Promo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSocialCaption(
                          `${promo.title}: ${promo.offerSummary} Use code ${promo.code} at https://finflow-za.web.app`
                        );
                        setSection('socials');
                      }}
                      className="h-7 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[11px] font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] cursor-pointer"
                    >
                      Share to Socials
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === TAB 4: SOCIAL QUEUE & PUBLISHING === */}
        {section === 'socials' && (
          <div className="space-y-4">
            <div className="space-y-2.5 p-3.5 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]">
              <label className="block text-[11px] font-display font-bold text-[var(--rv-ink)]">
                Post caption
              </label>
              <textarea
                rows={3}
                value={socialCaption}
                onChange={(e) => setSocialCaption(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="url"
                  value={socialImageUrl}
                  onChange={(e) => setSocialImageUrl(e.target.value)}
                  placeholder="Optional image URL (required for Instagram)"
                  className="h-9 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                />
                <input
                  type="datetime-local"
                  aria-label="Schedule date and time"
                  value={socialSchedule}
                  onChange={(e) => setSocialSchedule(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={publishingSocial}
                  onClick={() => void handleSaveSocialPost()}
                  className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-1.5 hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#E4A93C]" />
                  <span>{socialSchedule ? 'Schedule Post' : 'Save Draft'}</span>
                </button>
                <button
                  type="button"
                  disabled={publishingSocial}
                  onClick={() => void handlePublishSocial('facebook')}
                  className="h-9 px-3.5 rounded-full border-[1.5px] border-[#1F513F] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[#1F513F]/10 cursor-pointer"
                >
                  Publish Facebook
                </button>
                <button
                  type="button"
                  disabled={publishingSocial}
                  onClick={() => void handlePublishSocial('instagram')}
                  className="h-9 px-3.5 rounded-full border-[1.5px] border-[#1F513F] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[#1F513F]/10 cursor-pointer"
                >
                  Publish Instagram
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(socialCaption)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#1F513F]" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={`https://x.com/intent/tweet?text=${encodeURIComponent(socialCaption.slice(0, 275))}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5"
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
                  className="h-9 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedPost ? <Check className="w-3.5 h-3.5 text-[#1F513F]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPost ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {socialPosts.length > 0 && (
              <div className="divide-y divide-[var(--rv-hairline)] rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] max-h-56 overflow-y-auto">
                {socialPosts.map((p) => (
                  <div key={p.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] text-[10px] font-bold uppercase">
                          {p.status}
                        </span>
                        {p.scheduledFor && (
                          <span className="text-[10.5px] font-mono-num text-[var(--rv-ink-muted)]">
                            {new Date(p.scheduledFor).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--rv-ink)] line-clamp-2">{p.caption}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete queued post"
                      onClick={() => void handleDeleteSocialPost(p.id)}
                      className="h-7 w-7 rounded-full border border-[var(--rv-border)] text-[var(--rv-ink-muted)] hover:text-[#C94A4A] inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === TAB 5: BRAND SENDER & ACTIVITY LOG === */}
        {section === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={handleSaveBrandSettings}
              className="p-4 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] space-y-3"
            >
              <h4 className="font-display text-xs font-extrabold text-[var(--rv-ink)]">
                Dedicated FinFlow Brand Sender
              </h4>
              <div className="space-y-2">
                <input
                  type="text"
                  value={brandSettings.fromName}
                  onChange={(e) => setBrandSettings({ ...brandSettings, fromName: e.target.value })}
                  placeholder="Sender name (e.g. FinFlow Simple Money)"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                />
                <input
                  type="email"
                  value={brandSettings.fromEmail}
                  onChange={(e) => setBrandSettings({ ...brandSettings, fromEmail: e.target.value })}
                  placeholder="Brand email (e.g. finflow.simplemoney@gmail.com)"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                />
                <input
                  type="email"
                  value={brandSettings.replyTo}
                  onChange={(e) => setBrandSettings({ ...brandSettings, replyTo: e.target.value })}
                  placeholder="Reply-to email"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
                />
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
              >
                {savingSettings ? 'Saving…' : 'Save Brand Sender'}
              </button>

              {growthStatus && (
                <div className="pt-2 border-t border-[var(--rv-hairline)] flex flex-wrap gap-1.5 text-[10.5px] font-bold">
                  {[
                    { label: '24/7 CRM DB', ok: growthStatus.kvReady },
                    { label: 'Email Relay', ok: growthStatus.emailReady },
                    { label: 'Facebook', ok: growthStatus.channels.facebook },
                    { label: 'Instagram', ok: growthStatus.channels.instagram },
                    { label: 'WhatsApp API', ok: growthStatus.channels.whatsapp },
                  ].map((ch) => (
                    <span
                      key={ch.label}
                      className={`px-2 py-0.5 rounded-full ${
                        ch.ok
                          ? 'bg-[#E2EFE7] dark:bg-[#1F513F]/35 text-[#1F513F] dark:text-[#6EE7B7]'
                          : 'bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] text-[var(--rv-ink-muted)]'
                      }`}
                    >
                      {ch.label}: {ch.ok ? 'Connected' : 'Not linked'}
                    </span>
                  ))}
                </div>
              )}
            </form>

            <div className="p-4 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] space-y-2.5">
              <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[var(--rv-ink)]">
                <Activity className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                <span>Recent Activity</span>
              </div>
              {activityLog.length === 0 ? (
                <p className="text-xs text-[var(--rv-ink-muted)] py-4">
                  No activity recorded yet.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {activityLog.slice(0, 20).map((item) => (
                    <div
                      key={item.id}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] text-[11px]"
                    >
                      <span className="text-[var(--rv-ink)] font-medium block">{item.summary}</span>
                      <span className="text-[10px] font-mono-num text-[var(--rv-ink-muted)]">
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
