import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Cloud,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import type { EncryptedEnvelope, VaultMeta } from '../types/finance';
import type {
  JwtSessionState,
  SecurityAuditResponse,
  TwoFactorConfirmResponse,
  TwoFactorSetupResponse,
  TwoFactorStatusResponse,
} from '../lib/jwtApi';
import { NdebeleBeadStrip, ProteaCornerSprig } from './BotanicalIllustrations';
import { AnimatedCheckmark } from './AnimatedCheckmark';
import { ProfileAvatarPicker, type ProfileAvatarId } from './ProfileAvatarPicker';
import { OtpCodeInput } from './OtpCodeInput';
import { RegionFlagIcon } from './TopRightLanguageSupport';
import { LANGUAGE_OPTIONS, useI18n } from '../utils/i18n';
import {
  getCurrencyOption,
  WORLD_CURRENCIES,
  type CurrencyCode,
} from '../config/countryThemes';
import {
  hasProAccess,
  isDeveloperAccount,
  type SubscriptionRecord,
} from '../config/subscriptionPlans';
import { BRAND_SUPPORT_EMAIL } from '../config/brandContact';

interface SecurityVaultPanelProps {
  meta: VaultMeta;
  sampleEnvelopes: EncryptedEnvelope[];
  totalEncryptedRecords: number;
  isSignedIn: boolean;
  userEmail: string | null;
  cloudSyncStatus: string;
  jwtSession: JwtSessionState | null;
  auditData: SecurityAuditResponse | null;
  syncingServer: boolean;
  avatarId: ProfileAvatarId;
  currencyCode?: CurrencyCode;
  onSelectCurrencyCode?: (code: CurrencyCode) => void;
  subscription?: SubscriptionRecord;
  onOpenUpgradeModal?: () => void;
  onOpenManageBilling?: () => Promise<void>;
  onTogglePreviewTier?: () => void;
  twoFactorStatus: TwoFactorStatusResponse;
  onSelectAvatar: (id: ProfileAvatarId) => void;
  onBeginTwoFactorSetup: () => Promise<TwoFactorSetupResponse>;
  onConfirmTwoFactorSetup: (code: string) => Promise<TwoFactorConfirmResponse>;
  onRegenerateRecoveryCodes: (
    code: string
  ) => Promise<{ recoveryCodes: string[]; recoveryCodesRemaining: number }>;
  onDisableTwoFactor: (code: string) => Promise<TwoFactorStatusResponse>;
  onRotatePassphrase: (newPassphrase: string) => Promise<void>;
  onResetAllData: () => Promise<void>;
  onLockVault: () => void;
  onExportEncryptedBackup: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onOpenExport: () => void;
  onCloudAuthAction: () => void;
  onRegisterJwt: (input: { name: string; email: string; password: string }) => Promise<void>;
  onLoginJwt: (input: { email: string; password: string }) => Promise<void>;
  onRefreshJwt: () => Promise<void>;
  onSyncEncryptedVault: () => Promise<void>;
  onLogoutJwt: () => Promise<void>;
  onOpenTerms?: () => void;
  onRequestPasswordReset?: (email: string) => Promise<string>;
  marketingOptIn?: boolean;
  onToggleMarketingOptIn?: (next: boolean) => Promise<void>;
  onReplayTutorial?: () => void;
}

type TwoFactorPanelMode = 'idle' | 'setup' | 'recovery' | 'regen' | 'disable';

export function SecurityVaultPanel({
  isSignedIn,
  userEmail,
  jwtSession,
  avatarId,
  currencyCode = 'ZAR',
  onSelectCurrencyCode,
  subscription,
  onOpenUpgradeModal,
  onOpenManageBilling,
  onTogglePreviewTier,
  twoFactorStatus,
  onSelectAvatar,
  onBeginTwoFactorSetup,
  onConfirmTwoFactorSetup,
  onRegenerateRecoveryCodes,
  onDisableTwoFactor,
  onResetAllData,
  onLockVault,
  onExportCsv,
  onExportJson,
  onCloudAuthAction,
  onOpenTerms,
  onRequestPasswordReset,
  marketingOptIn = true,
  onToggleMarketingOptIn,
  onReplayTutorial,
}: SecurityVaultPanelProps) {
  const { lang, locale, option: activeLangOption, t, tx, setLanguage } = useI18n();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [currencySearch, setCurrencySearch] = useState('');
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const currencyDropdownRef = useRef<HTMLDivElement>(null);
  const [languageSearch, setLanguageSearch] = useState('');
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const languageDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!currencyMenuOpen && !languageMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        currencyMenuOpen &&
        currencyDropdownRef.current &&
        !currencyDropdownRef.current.contains(e.target as Node)
      ) {
        setCurrencyMenuOpen(false);
      }
      if (
        languageMenuOpen &&
        languageDropdownRef.current &&
        !languageDropdownRef.current.contains(e.target as Node)
      ) {
        setLanguageMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCurrencyMenuOpen(false);
        setLanguageMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [currencyMenuOpen, languageMenuOpen]);

  // Two-Factor Auth management state
  const [tfaMode, setTfaMode] = useState<TwoFactorPanelMode>('idle');
  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [disableCodeInput, setDisableCodeInput] = useState('');
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[]>([]);
  const [tfaBusy, setTfaBusy] = useState(false);
  const [tfaError, setTfaError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetEmailNotice, setResetEmailNotice] = useState<string | null>(null);
  const [resetEmailError, setResetEmailError] = useState<string | null>(null);
  const [savingMarketing, setSavingMarketing] = useState(false);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onResetAllData();
      setConfirmingReset(false);
      setResetDone(true);
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => {
        setResetDone(false);
      }, 2000);
    } finally {
      setResetting(false);
    }
  };

  const handleStartSetup = async () => {
    setTfaError(null);
    setTfaBusy(true);
    try {
      const setup = await onBeginTwoFactorSetup();
      setSetupData(setup);
      setOtpInput('');
      setTfaMode('setup');
    } catch (err) {
      setTfaError(err instanceof Error ? err.message : 'Unable to start 2FA setup.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleConfirmSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setTfaError(null);
    if (otpInput.trim().length !== 6) {
      setTfaError('Enter all 6 digits from your authenticator app.');
      return;
    }
    setTfaBusy(true);
    try {
      const res = await onConfirmTwoFactorSetup(otpInput.trim());
      setFreshRecoveryCodes(res.recoveryCodes);
      setSetupData(null);
      setOtpInput('');
      setTfaMode('recovery');
    } catch (err) {
      setTfaError(err instanceof Error ? err.message : 'Could not verify code.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleRegenerateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    setTfaError(null);
    if (otpInput.trim().length !== 6) {
      setTfaError('Enter your current 6-digit authenticator code.');
      return;
    }
    setTfaBusy(true);
    try {
      const res = await onRegenerateRecoveryCodes(otpInput.trim());
      setFreshRecoveryCodes(res.recoveryCodes);
      setOtpInput('');
      setTfaMode('recovery');
    } catch (err) {
      setTfaError(err instanceof Error ? err.message : 'Unable to regenerate recovery codes.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleConfirmDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setTfaError(null);
    const code = disableCodeInput.trim();
    if (code.replace(/[^a-zA-Z0-9]/g, '').length < 6) {
      setTfaError('Enter your 6-digit authenticator code or an 8-character recovery code.');
      return;
    }
    setTfaBusy(true);
    try {
      await onDisableTwoFactor(code);
      setDisableCodeInput('');
      setTfaMode('idle');
    } catch (err) {
      setTfaError(err instanceof Error ? err.message : 'Unable to disable 2FA.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleCopy = async (text: string, target: 'key' | 'recovery') => {
    try {
      await navigator.clipboard.writeText(text);
      if (target === 'key') {
        setCopiedKey(true);
        window.setTimeout(() => setCopiedKey(false), 2000);
      } else {
        setCopiedRecovery(true);
        window.setTimeout(() => setCopiedRecovery(false), 2000);
      }
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleDownloadRecoveryTxt = () => {
    const body = [
      'FinFlow South Africa — Single-Use 2FA Recovery Codes',
      `Account: ${jwtSession?.user?.email ?? userEmail ?? 'FinFlow Account'}`,
      `Generated: ${new Date().toISOString()}`,
      '',
      'Each code can be used once to sign in if you lose access to your authenticator app:',
      '',
      ...freshRecoveryCodes.map((c, idx) => `${idx + 1}. ${c}`),
    ].join('\n');
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finflow-2fa-recovery-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const formattedEnabledDate = twoFactorStatus.enabledAtIso
    ? new Date(twoFactorStatus.enabledAtIso).toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <section id="security-vault" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--rv-border)] pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rv-ink)]">
            {t.titleSettings}
          </h2>
        </div>

        <button
          type="button"
          onClick={onLockVault}
          className="inline-flex items-center gap-1.5 px-5 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#C94A4A] hover:text-[#C94A4A] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t.signOut}</span>
        </button>
      </div>

      {/* Custom Profile Picture Selector Card */}
      <div className="rv-bezel-shell">
        <div className="rv-bezel-core p-5 sm:p-6">
          <ProfileAvatarPicker
            variant="settings"
            selectedId={avatarId}
            onSelect={onSelectAvatar}
          />
        </div>
      </div>

      {/* Email, Password Reset & Marketing Preferences Card */}
      {(() => {
        const accountEmail = jwtSession?.user?.email ?? userEmail ?? '';
        const canReset = Boolean(onRequestPasswordReset && accountEmail);
        return (
          <div className="rv-bezel-shell" data-testid="settings-email-card">
            <div className="rv-bezel-core p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-display font-extrabold text-base text-[var(--rv-ink)]">
                    <Mail className="w-4.5 h-4.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                    <span>{tx('Email & Password')}</span>
                  </div>
                  <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                    {accountEmail
                      ? `${accountEmail}`
                      : tx('Sign in with your email address to reset your password or manage email preferences.')}
                  </p>
                </div>

                {canReset && (
                  <button
                    type="button"
                    data-testid="settings-send-reset-btn"
                    disabled={sendingReset}
                    onClick={async () => {
                      if (!onRequestPasswordReset || !accountEmail) return;
                      setSendingReset(true);
                      setResetEmailError(null);
                      setResetEmailNotice(null);
                      try {
                        const msg = await onRequestPasswordReset(accountEmail);
                        setResetEmailNotice(msg);
                      } catch (err) {
                        setResetEmailError(
                          err instanceof Error ? err.message : 'Could not send reset email.'
                        );
                      } finally {
                        setSendingReset(false);
                      }
                    }}
                    className="h-9 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                    <span>
                      {sendingReset ? tx('Sending reset link…') : tx('Send Password Reset Email')}
                    </span>
                  </button>
                )}
              </div>

              {resetEmailNotice && (
                <div
                  role="status"
                  className="px-3.5 py-2.5 rounded-xl bg-[#E2EFE7] dark:bg-[#1F513F]/30 border border-[#1F513F]/35 text-xs font-medium text-[#1F513F] dark:text-[#6EE7B7] flex items-center gap-2"
                >
                  <AnimatedCheckmark size="sm" />
                  <span>{resetEmailNotice}</span>
                </div>
              )}

              {resetEmailError && (
                <p role="alert" className="text-xs font-semibold text-[#C94A4A] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{resetEmailError}</span>
                </p>
              )}

              {onToggleMarketingOptIn && (
                <div className="pt-3 border-t border-[var(--rv-border)] flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="font-display text-xs font-extrabold text-[var(--rv-ink)]">
                      {tx('Payday tips, SARS reminders & product updates')}
                    </p>
                    <p className="text-[11.5px] text-[var(--rv-ink-muted)]">
                      {tx('Receive helpful monthly FinFlow tips by email. You can turn this off anytime.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={marketingOptIn}
                    aria-label="Toggle marketing emails"
                    data-testid="settings-marketing-toggle"
                    disabled={savingMarketing}
                    onClick={async () => {
                      setSavingMarketing(true);
                      try {
                        await onToggleMarketingOptIn(!marketingOptIn);
                      } finally {
                        setSavingMarketing(false);
                      }
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                      marketingOptIn
                        ? 'bg-[#1F513F] border-[#1F513F]'
                        : 'bg-[var(--rv-surface)] border-[var(--rv-border)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        marketingOptIn ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Developer-Only Shortcut to Standalone FinFlow HQ */}
      {isDeveloperAccount(jwtSession?.user?.email ?? userEmail) && (
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                FinFlow HQ (Standalone CRM & Growth)
              </h3>
              <p className="text-xs text-[var(--rv-ink-muted)]">
                Runs separately from your main app at finflow-hq.heinrichvandermerwe40.workers.dev.
              </p>
            </div>
            <a
              href="https://finflow-hq.heinrichvandermerwe40.workers.dev"
              target="_blank"
              rel="noreferrer"
              className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-1.5 hover:bg-[#184132] whitespace-nowrap"
            >
              <span>Open FinFlow HQ ↗</span>
            </a>
          </div>
        </div>
      )}

      {/* Two-Factor Authentication (2FA) Security Card */}
      <div className="rv-bezel-shell" data-testid="settings-2fa-card">
        <div className="rv-bezel-core p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-display font-extrabold text-base text-[var(--rv-ink)]">
                <ShieldCheck className="w-4.5 h-4.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                <span>{tx('Two-Factor Authentication (2FA)')}</span>
              </div>
              <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed max-w-2xl">
                {twoFactorStatus.enabled
                  ? `2FA · ${twoFactorStatus.recoveryCodesRemaining}/8${formattedEnabledDate ? ` (${formattedEnabledDate})` : ''}`
                  : tx(
                      'Require a 6-digit code from Google Authenticator, Authy, 1Password, or Apple Passwords whenever you sign in.'
                    )}
              </p>
            </div>

            {tfaMode === 'idle' && jwtSession && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {twoFactorStatus.enabled ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setTfaError(null);
                        setOtpInput('');
                        setTfaMode('regen');
                      }}
                      className="h-9 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{tx('New Recovery Codes')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTfaError(null);
                        setDisableCodeInput('');
                        setTfaMode('disable');
                      }}
                      className="h-9 px-4 rounded-full border-[1.5px] border-[#C94A4A] bg-[var(--rv-surface)] text-xs font-display font-bold text-[#C94A4A] inline-flex items-center gap-1.5 hover:bg-[#C94A4A] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      <span>{tx('Turn Off 2FA')}</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={tfaBusy}
                    onClick={() => void handleStartSetup()}
                    className="h-10 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-2 hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#E4A93C]" />
                    <span>{tfaBusy ? tx('Verifying…') : tx('Set Up 2FA')}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {!jwtSession && (
            <p className="text-xs text-[var(--rv-ink-muted)] bg-[var(--rv-surface)] border border-[var(--rv-border)] rounded-xl px-3.5 py-2.5">
              {tx(
                'Sign in with your email and password to configure Authenticator App 2FA for your FinFlow account.'
              )}
            </p>
          )}

          {/* Inline 2FA Setup Flow */}
          {tfaMode === 'setup' && setupData && (
            <form
              onSubmit={handleConfirmSetup}
              className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-5 pt-3 border-t border-[var(--rv-border)] items-start"
              noValidate
            >
              <div className="p-2.5 rounded-2xl bg-[#FFFDF8] border border-[var(--rv-border)] shadow-xs self-center md:self-start mx-auto md:mx-0">
                <img
                  src={setupData.qrCodeDataUrl}
                  alt="Scan this QR code with your authenticator app"
                  className="w-40 h-40 block"
                />
              </div>

              <div className="space-y-3.5 min-w-0">
                <div className="space-y-1">
                  <p className="font-display text-sm font-extrabold text-[var(--rv-ink)]">
                    1. Scan QR code or enter key manually
                  </p>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                    <code
                      data-testid="settings-totp-secret"
                      className="font-mono-num text-xs font-bold text-[var(--rv-ink)] break-words leading-relaxed"
                    >
                      {setupData.secretFormatted}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopy(setupData.secretRaw, 'key')}
                      className="shrink-0 h-8 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[11px] font-bold inline-flex items-center gap-1 hover:border-[#1F513F] cursor-pointer"
                    >
                      {copiedKey ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1F513F]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Key</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-w-sm">
                  <label className="block font-display text-sm font-extrabold text-[var(--rv-ink)]">
                    2. Enter the 6-digit code to activate
                  </label>
                  <OtpCodeInput
                    value={otpInput}
                    onChange={setOtpInput}
                    disabled={tfaBusy}
                    idPrefix="settings-setup-otp"
                    autoFocus
                  />
                </div>

                {tfaError && (
                  <p role="alert" className="text-xs font-semibold text-[#C94A4A] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{tfaError}</span>
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={tfaBusy}
                    className="h-10 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] disabled:opacity-50 cursor-pointer"
                  >
                    {tfaBusy ? 'Verifying…' : 'Confirm & Enable 2FA'}
                  </button>
                  <button
                    type="button"
                    disabled={tfaBusy}
                    onClick={() => {
                      setTfaMode('idle');
                      setSetupData(null);
                      setTfaError(null);
                    }}
                    className="h-10 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Fresh Recovery Codes Display */}
          {tfaMode === 'recovery' && freshRecoveryCodes.length > 0 && (
            <div className="pt-3 border-t border-[var(--rv-border)] space-y-3.5">
              <div className="space-y-0.5">
                <p className="font-display text-sm font-extrabold text-[#1F513F] dark:text-[#6EE7B7]">
                  Save Your Single-Use Recovery Codes
                </p>
                <p className="text-xs text-[var(--rv-ink-muted)]">
                  These 8 codes are shown only once. Store them safely in case you lose your authenticator app.
                </p>
              </div>

              <div
                data-testid="settings-recovery-codes"
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]"
              >
                {freshRecoveryCodes.map((code) => (
                  <div
                    key={code}
                    className="font-mono-num text-xs font-bold text-center py-2 px-2.5 rounded-lg bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] text-[var(--rv-ink)]"
                  >
                    {code}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy(freshRecoveryCodes.join('\n'), 'recovery')}
                  className="h-9 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold inline-flex items-center gap-1.5 hover:border-[#1F513F] cursor-pointer"
                >
                  {copiedRecovery ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1F513F]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy All</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadRecoveryTxt}
                  className="h-9 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold inline-flex items-center gap-1.5 hover:border-[#1F513F] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .txt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFreshRecoveryCodes([]);
                    setTfaMode('idle');
                  }}
                  className="h-9 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Regenerate Recovery Codes Flow */}
          {tfaMode === 'regen' && (
            <form
              onSubmit={handleRegenerateCodes}
              className="pt-3 border-t border-[var(--rv-border)] space-y-3 max-w-md"
              noValidate
            >
              <p className="text-xs text-[var(--rv-ink-muted)]">
                Enter your current 6-digit authenticator code to generate 8 fresh recovery codes (previous codes will stop working).
              </p>
              <OtpCodeInput
                value={otpInput}
                onChange={setOtpInput}
                disabled={tfaBusy}
                idPrefix="settings-regen-otp"
                autoFocus
              />
              {tfaError && (
                <p role="alert" className="text-xs font-semibold text-[#C94A4A] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{tfaError}</span>
                </p>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={tfaBusy}
                  className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold disabled:opacity-50 cursor-pointer"
                >
                  {tfaBusy ? 'Generating…' : 'Generate Fresh Codes'}
                </button>
                <button
                  type="button"
                  disabled={tfaBusy}
                  onClick={() => {
                    setTfaMode('idle');
                    setTfaError(null);
                  }}
                  className="h-9 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Disable 2FA Verification Flow */}
          {tfaMode === 'disable' && (
            <form
              onSubmit={handleConfirmDisable}
              className="pt-3 border-t border-[var(--rv-border)] space-y-3 max-w-md"
              noValidate
            >
              <p className="text-xs text-[var(--rv-ink-muted)]">
                Enter your current 6-digit authenticator code (or a recovery code) to confirm turning off 2FA.
              </p>
              <input
                type="text"
                aria-label="Authenticator or recovery code to disable 2FA"
                value={disableCodeInput}
                onChange={(e) => setDisableCodeInput(e.target.value.toUpperCase())}
                placeholder="6-digit code or XXXX-XXXX"
                autoFocus
                className="w-full h-10 px-3.5 font-mono-num text-sm font-bold tracking-wider rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] focus:outline-none focus:border-[#C94A4A]"
              />
              {tfaError && (
                <p role="alert" className="text-xs font-semibold text-[#C94A4A] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{tfaError}</span>
                </p>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={tfaBusy}
                  className="h-9 px-4 rounded-full bg-[#C94A4A] text-white border border-[#9E3333] text-xs font-display font-bold disabled:opacity-50 cursor-pointer"
                >
                  {tfaBusy ? 'Turning Off…' : 'Confirm Turn Off 2FA'}
                </button>
                <button
                  type="button"
                  disabled={tfaBusy}
                  onClick={() => {
                    setTfaMode('idle');
                    setTfaError(null);
                  }}
                  className="h-9 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {tfaMode === 'idle' && tfaError && (
            <p role="alert" className="text-xs font-semibold text-[#C94A4A] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{tfaError}</span>
            </p>
          )}
        </div>
      </div>

      {/* 3 Calm, Easy-to-Understand Settings Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Card 1: Export All My Data */}
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 h-full flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-display font-extrabold text-base text-[var(--rv-ink)]">
                <Download className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                <span>{tx('Export All My Data')}</span>
              </div>
              <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                {tx(
                  'Your money history belongs to you. Download an Excel spreadsheet or full backup anytime.'
                )}
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onExportCsv}
                className="w-full h-10 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center justify-center gap-2 hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#E4A93C] shrink-0" />
                <span>{tx('Download Excel CSV')}</span>
              </button>
              <button
                type="button"
                onClick={onExportJson}
                className="w-full h-10 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center justify-center gap-2 hover:bg-[var(--rv-surface-elevated)] cursor-pointer whitespace-nowrap"
              >
                <FileJson className="w-4 h-4 text-[#2B629E] dark:text-[#7DD3FC] shrink-0" />
                <span>{tx('Download Full JSON')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Google Backup */}
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core p-5 h-full flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-display font-extrabold text-base text-[var(--rv-ink)]">
                <Cloud className="w-4 h-4 text-[#2B629E] dark:text-[#7DD3FC] shrink-0" />
                <span>{tx('Google Cloud Sync')}</span>
              </div>
              <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                {isSignedIn
                  ? `${userEmail}`
                  : tx(
                      'Right now your data is saved on this device. Connect Google if you want it synced across devices.'
                    )}
              </p>
            </div>

            <button
              type="button"
              onClick={onCloudAuthAction}
              className="w-full h-10 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] hover:bg-[#2B629E] hover:text-white hover:border-[#2B629E] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSignedIn ? tx('Disconnect Google') : tx('Connect Google Account')}
            </button>
          </div>
        </div>

        {/* Card 3: Start Fresh / Reset */}
        <div className="rv-bezel-shell sm:col-span-2 md:col-span-1">
          <div className="rv-bezel-core p-5 h-full flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-display font-extrabold text-base text-[#C94A4A]">
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{tx('Start Fresh')}</span>
              </div>
              <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                {tx('Clear all bank accounts, entries, budgets, and savings goals back to 0.00.')}
              </p>
            </div>

            {resetDone ? (
              <div className="bg-[#E2EFE7] dark:bg-[#1F513F]/30 border border-[#1F513F]/40 rounded-full h-10 px-4 flex items-center justify-center gap-2">
                <AnimatedCheckmark size="sm" />
                <span className="text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                  {tx('Reset complete')}
                </span>
              </div>
            ) : confirmingReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => void handleConfirmReset()}
                  className="flex-1 h-10 px-3 rounded-full bg-[#C94A4A] text-white border border-[#9E3333] text-xs font-display font-bold hover:opacity-95 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {resetting ? '…' : tx('Confirm Reset')}
                </button>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => setConfirmingReset(false)}
                  className="h-10 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {tx('Cancel')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="w-full h-10 px-4 rounded-full border-[1.5px] border-[#C94A4A] text-[#C94A4A] bg-[var(--rv-surface)] text-xs font-display font-bold hover:bg-[#C94A4A] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {tx('Reset Everything')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Currency & Subscription Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {onSelectCurrencyCode && (() => {
          const activeCurrency = getCurrencyOption(currencyCode);
          const q = currencySearch.trim().toLowerCase();
          const filteredCurrencies = q
            ? WORLD_CURRENCIES.filter(
                (c) =>
                  c.code.toLowerCase().includes(q) ||
                  c.name.toLowerCase().includes(q) ||
                  c.symbol.toLowerCase().includes(q)
              )
            : WORLD_CURRENCIES;

          return (
            <div className="rv-bezel-shell" data-testid="settings-currency-card">
              <div className="rv-bezel-core p-5 space-y-3.5 h-full flex flex-col justify-between overflow-visible">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                    {tx('Display currency')} · {activeCurrency.code}
                  </h3>
                  <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                    {tx('Default currency for balances and totals.')}
                  </p>
                </div>

                <div ref={currencyDropdownRef} className="relative">
                  <button
                    type="button"
                    data-testid="settings-currency-select"
                    aria-haspopup="listbox"
                    aria-expanded={currencyMenuOpen}
                    onClick={() => {
                      setCurrencyMenuOpen((prev) => !prev);
                      setCurrencySearch('');
                    }}
                    className="w-full h-11 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] hover:border-[#1F513F] text-xs font-display font-bold text-[var(--rv-ink)] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="truncate">
                      <span className="font-mono-num text-[#1F513F] dark:text-[#6EE7B7]">
                        {activeCurrency.code}
                      </span>{' '}
                      ({activeCurrency.symbol}) — {activeCurrency.name}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--rv-ink-muted)] shrink-0 transition-transform duration-200 ${
                        currencyMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {currencyMenuOpen && (
                    <div
                      role="listbox"
                      aria-label="Select currency"
                      className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] shadow-xl overflow-hidden"
                    >
                      <div className="p-2 border-b border-[var(--rv-hairline)] bg-[var(--rv-surface)]">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[var(--rv-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="search"
                            autoFocus
                            aria-label="Search currency"
                            value={currencySearch}
                            onChange={(e) => setCurrencySearch(e.target.value)}
                            placeholder={tx('Search currency...')}
                            className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)] focus:outline-none focus:border-[#1F513F]"
                          />
                        </div>
                      </div>
                      <div className="max-h-60 overflow-y-auto py-1">
                        {filteredCurrencies.length === 0 ? (
                          <div className="px-3 py-4 text-center text-xs text-[var(--rv-ink-muted)]">
                            No currency found
                          </div>
                        ) : (
                          filteredCurrencies.map((c) => {
                            const selected = c.code === activeCurrency.code;
                            return (
                              <button
                                key={c.code}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  onSelectCurrencyCode(c.code);
                                  setCurrencyMenuOpen(false);
                                  setCurrencySearch('');
                                }}
                                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#1F513F]/10 text-[#1F513F] dark:text-[#6EE7B7] font-bold'
                                    : 'text-[var(--rv-ink)] hover:bg-[var(--rv-surface)]'
                                }`}
                              >
                                <span className="truncate">
                                  <span className="font-mono-num font-bold">{c.code}</span>{' '}
                                  <span className="text-[var(--rv-ink-muted)]">({c.symbol})</span> — {c.name}
                                </span>
                                {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {(() => {
          const isDev = isDeveloperAccount(jwtSession?.user?.email ?? userEmail);
          return (
            <div className="rv-bezel-shell" data-testid="settings-billing-card">
              <div className="rv-bezel-core p-5 space-y-3.5 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                      {tx('Subscription')}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#1F513F]/12 text-[#1F513F] dark:text-[#6EE7B7] text-[10.5px] font-bold">
                      {isDev
                        ? 'Developer Access · Free'
                        : subscription?.tier === 'pro'
                          ? `Pro · ${subscription.interval === 'annual' ? 'Annual' : 'Monthly'}`
                          : 'Inactive'}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)] mt-0.5">
                    {isDev
                      ? 'Developer account · Full access'
                      : subscription?.tier === 'pro'
                        ? 'FinFlow Pro · Active'
                        : 'FinFlow Pro · R 49/mo or R 490/yr'}
                  </h3>
                  <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5 leading-relaxed">
                    {isDev
                      ? 'Complimentary Pro access for the FinFlow developer account. Standard billing is R 49/mo or R 490/yr via Paystack.'
                      : hasProAccess(subscription)
                        ? tx(
                            'Includes unlimited accounts, recurring debit orders, bank CSV import, and SARS calculators. Billed via Paystack.'
                          )
                        : tx('Subscribe via Paystack (R 49/mo or R 490/yr) for full dashboard access.')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onOpenUpgradeModal && (
                    <button
                      type="button"
                      data-testid="open-upgrade-modal-btn"
                      onClick={onOpenUpgradeModal}
                      className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] cursor-pointer whitespace-nowrap"
                    >
                      {isDev || subscription?.tier === 'pro' ? tx('View Plans') : tx('Subscribe Now')}
                    </button>
                  )}
                  {subscription?.paystackSubscriptionCode && onOpenManageBilling && (
                    <button
                      type="button"
                      onClick={() => void onOpenManageBilling()}
                      className="h-9 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] cursor-pointer whitespace-nowrap"
                    >
                      Manage Card / Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Language & Help and Support Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {(() => {
          const lq = languageSearch.trim().toLowerCase();
          const filteredLanguages = lq
            ? LANGUAGE_OPTIONS.filter(
                (item) =>
                  item.nativeName.toLowerCase().includes(lq) ||
                  item.englishName.toLowerCase().includes(lq) ||
                  item.codeLabel.toLowerCase().includes(lq) ||
                  item.regionLabel.toLowerCase().includes(lq)
              )
            : LANGUAGE_OPTIONS;

          return (
            <div className="rv-bezel-shell" data-testid="settings-language-card">
              <div className="rv-bezel-core p-5 space-y-3.5 h-full flex flex-col justify-between overflow-visible">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                      {t.languageMenuLabel} · {activeLangOption.codeLabel} | {activeLangOption.regionLabel}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--rv-surface)] border border-[var(--rv-border)] text-[10.5px] font-mono-num font-bold text-[var(--rv-ink)]">
                      <RegionFlagIcon flag={activeLangOption.flag} className="w-3.5 h-2.5" />
                      <span>{activeLangOption.codeLabel}</span>
                    </span>
                  </div>
                  <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                    {tx('Language for navigation, buttons, and labels across FinFlow.')}
                  </p>
                </div>

                <div ref={languageDropdownRef} className="relative">
                  <button
                    type="button"
                    data-testid="settings-language-select"
                    aria-haspopup="listbox"
                    aria-expanded={languageMenuOpen}
                    onClick={() => {
                      setLanguageMenuOpen((prev) => !prev);
                      setLanguageSearch('');
                    }}
                    className="w-full h-11 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] hover:border-[#1F513F] text-xs font-display font-bold text-[var(--rv-ink)] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <RegionFlagIcon flag={activeLangOption.flag} className="w-[18px] h-[12px]" />
                      <span className="truncate">
                        <span className="font-mono-num text-[#1F513F] dark:text-[#6EE7B7]">
                          {activeLangOption.codeLabel} | {activeLangOption.regionLabel}
                        </span>{' '}
                        — {activeLangOption.nativeName}
                        {activeLangOption.nativeName !== activeLangOption.englishName
                          ? ` (${activeLangOption.englishName})`
                          : ''}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--rv-ink-muted)] shrink-0 transition-transform duration-200 ${
                        languageMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {languageMenuOpen && (
                    <div
                      role="listbox"
                      aria-label={t.languageMenuLabel}
                      className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] shadow-xl overflow-hidden"
                    >
                      <div className="p-2 border-b border-[var(--rv-hairline)] bg-[var(--rv-surface)]">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[var(--rv-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="search"
                            autoFocus
                            aria-label="Search language"
                            value={languageSearch}
                            onChange={(e) => setLanguageSearch(e.target.value)}
                            placeholder={tx('Search language...')}
                            className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)] focus:outline-none focus:border-[#1F513F]"
                          />
                        </div>
                      </div>
                      <div className="max-h-60 overflow-y-auto py-1">
                        {filteredLanguages.length === 0 ? (
                          <div className="px-3 py-4 text-center text-xs text-[var(--rv-ink-muted)]">
                            No language found
                          </div>
                        ) : (
                          filteredLanguages.map((item) => {
                            const selected = item.code === lang;
                            return (
                              <button
                                key={item.code}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                data-testid={`settings-lang-option-${item.code}`}
                                onClick={() => {
                                  setLanguage(item.code);
                                  setLanguageMenuOpen(false);
                                  setLanguageSearch('');
                                }}
                                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#1F513F]/10 text-[#1F513F] dark:text-[#6EE7B7] font-bold'
                                    : 'text-[var(--rv-ink)] hover:bg-[var(--rv-surface)]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2.5 min-w-0">
                                  <RegionFlagIcon flag={item.flag} className="w-4 h-[11px]" />
                                  <span className="truncate">
                                    <span className="font-mono-num font-bold">
                                      {item.codeLabel} | {item.regionLabel}
                                    </span>{' '}
                                    — {item.nativeName}
                                    {item.nativeName !== item.englishName
                                      ? ` (${item.englishName})`
                                      : ''}
                                  </span>
                                </span>
                                {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="rv-bezel-shell" data-testid="settings-support-card">
          <div className="rv-bezel-core p-5 space-y-3.5 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                  {t.helpAndSupport}
                </h3>
                {onOpenTerms && (
                  <button
                    type="button"
                    onClick={onOpenTerms}
                    className="text-[11px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {t.termsAndConditions}
                  </button>
                )}
              </div>
              <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5 leading-relaxed">
                {t.supportSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://wa.me/27815349663"
                target="_blank"
                rel="noreferrer"
                data-testid="settings-support-whatsapp"
                className="h-9 px-3.5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-2 hover:bg-[#184132] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#E4A93C] shrink-0" />
                <span>{t.whatsappSupport}</span>
              </a>

              <a
                href="tel:+27815349663"
                data-testid="settings-support-call"
                className="h-9 px-3.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-2 hover:border-[#1F513F] transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                <span>{t.callSupport}</span>
              </a>

              <a
                href={`mailto:${BRAND_SUPPORT_EMAIL}?subject=FinFlow%20Support`}
                data-testid="settings-support-email"
                className="h-9 px-3.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-2 hover:border-[#1F513F] transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                <span>{t.emailSupport}</span>
              </a>

              {onReplayTutorial && (
                <button
                  type="button"
                  data-testid="settings-replay-tutorial-btn"
                  onClick={onReplayTutorial}
                  className="h-9 px-3.5 rounded-full border-[1.5px] border-[#C9AA72] bg-[#FAF6EE] dark:bg-[#1F513F]/20 text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] inline-flex items-center gap-2 hover:bg-[#1F513F] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{tx('Replay Quick-Start Tour')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quiet, reassuring privacy note with Ndebele beadwork accent */}
      <div className="relative">
        <ProteaCornerSprig
          variant="bottom-right"
          className="hidden sm:block absolute -bottom-8 -right-5 w-28 h-[72px] z-20"
        />
        <div className="rv-bezel-shell">
          <div className="rv-bezel-core overflow-hidden">
            <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-t-0" />
            <div className="px-5 py-3.5 sm:pr-28 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--rv-ink-muted)]">
              <div className="flex items-start sm:items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  {tx(
                    'Encrypted locally on this device (AES-256-GCM). Imported statements and summaries can contain errors, so double-check figures against your bank statements and SARS.'
                  )}
                </span>
              </div>
              {onOpenTerms && (
                <button
                  type="button"
                  onClick={onOpenTerms}
                  className="font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t.termsAndConditions}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
