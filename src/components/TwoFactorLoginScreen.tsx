import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import finflowLoginLogo from '../assets/images/finflow_login_logo.webp';
import mountainHorizonImg from '../assets/images/finflow_sa_mountain_horizon.webp';
import {
  getProfileAvatar,
  ProfileAvatarPicker,
  type ProfileAvatarId,
} from './ProfileAvatarPicker';
import { OtpCodeInput } from './OtpCodeInput';
import { TermsAndConditionsModal } from './TermsAndConditionsModal';
import {
  LivingForegroundProteas,
  LivingHadedaFlock,
  TableBayWaterCanvas,
} from './CapeHorizonLivingScene';
import { TopRightLanguageSupport } from './TopRightLanguageSupport';
import { useI18n } from '../utils/i18n';
import { markTermsAgreed } from '../utils/termsAgreement';
import type {
  TwoFactorChallengeResponse,
  TwoFactorConfirmResponse,
  TwoFactorSetupResponse,
} from '../lib/jwtApi';

export interface ReturningProfileHint {
  name: string;
  email: string;
  avatarId: ProfileAvatarId;
}

interface TwoFactorLoginScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: (next: 'light' | 'dark') => void;
  isCustomPassphrase: boolean;
  selectedAvatarId: ProfileAvatarId;
  onSelectAvatar: (id: ProfileAvatarId) => void;
  initialMode?: 'login' | 'register' | null;
  returningProfile?: ReturningProfileHint | null;
  canQuickResume?: boolean;
  onQuickResume?: (opts?: { beforeEnter?: () => Promise<void> }) => Promise<void>;
  onForgetReturningProfile?: () => void;
  onStartDemo?: (opts?: { beforeEnter?: () => Promise<void> }) => Promise<void>;
  onPasswordLogin: (input: {
    email: string;
    password: string;
    vaultPassphrase?: string;
    beforeEnter?: () => Promise<void>;
  }) => Promise<TwoFactorChallengeResponse | null>;
  onVerifyTwoFactorLogin: (input: {
    challengeToken: string;
    code: string;
    useRecoveryCode: boolean;
    vaultPassphrase?: string;
    beforeEnter?: () => Promise<void>;
  }) => Promise<void>;
  onPasswordRegister: (input: {
    name: string;
    email: string;
    password: string;
    avatarId: ProfileAvatarId;
    enableTwoFactorNow: boolean;
    marketingOptIn?: boolean;
    vaultPassphrase?: string;
    beforeEnter?: () => Promise<void>;
  }) => Promise<{ setup: TwoFactorSetupResponse } | null>;
  onRequestPasswordReset?: (email: string) => Promise<string>;
  onConfirmRegistrationTwoFactor: (code: string) => Promise<TwoFactorConfirmResponse>;
  onCompleteRegistrationEntry: (opts?: { beforeEnter?: () => Promise<void> }) => Promise<void>;
  onCancelPendingRegistration: () => void;
}

type AuthView =
  | 'welcome-back'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'verify-2fa'
  | 'enroll-2fa'
  | 'enroll-recovery';

/** Refined South African Heritage Ndebele Geometric Ribbon matching FinFlow's dashboard UI */
function StaticNdebeleRibbonSvg() {
  return (
    <svg
      viewBox="0 0 1440 28"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-5 sm:h-6 block"
    >
      <rect x="0" y="0" width="1440" height="28" fill="#FAF6EE" />
      <line x1="0" y1="1.2" x2="1440" y2="1.2" stroke="#2D2822" strokeWidth="2.2" />
      <line x1="0" y1="26.8" x2="1440" y2="26.8" stroke="#2D2822" strokeWidth="2.2" />
      {Array.from({ length: 30 }).map((_, i) => {
        const x = i * 48;
        const palette = ['#1B4332', '#D89A32', '#3B6B7C', '#C86478'];
        const c1 = palette[i % 4];
        const c2 = palette[(i + 2) % 4];
        return (
          <g key={i} transform={`translate(${x}, 0)`}>
            {/* Heritage diamond & chevron tessellation matching FinFlow dashboard divider */}
            <polygon points="0,14 12,3 24,14 12,25" fill={c1} stroke="#2D2822" strokeWidth="1.35" strokeLinejoin="round" />
            <polygon points="8,14 12,9.5 16,14 12,18.5" fill="#FAF6EE" />
            <polygon points="24,14 36,3 48,14 36,25" fill={c2} stroke="#2D2822" strokeWidth="1.35" strokeLinejoin="round" />
            <polygon points="32,14 36,9.5 40,14 36,18.5" fill="#FAF6EE" />
            <polygon points="15,3 24,11 33,3" fill="#2D2822" fillOpacity="0.82" />
            <polygon points="15,25 24,17 33,25" fill="#2D2822" fillOpacity="0.82" />
          </g>
        );
      })}
    </svg>
  );
}

export function TwoFactorLoginScreen({
  isCustomPassphrase,
  selectedAvatarId,
  onSelectAvatar,
  initialMode = null,
  returningProfile = null,
  canQuickResume = false,
  onQuickResume,
  onForgetReturningProfile,
  onStartDemo,
  onPasswordLogin,
  onVerifyTwoFactorLogin,
  onPasswordRegister,
  onRequestPasswordReset,
  onConfirmRegistrationTwoFactor,
  onCompleteRegistrationEntry,
  onCancelPendingRegistration,
}: TwoFactorLoginScreenProps) {
  const { t, tx } = useI18n();
  const [view, setView] = useState<AuthView>(() => {
    if (initialMode) return initialMode;
    return returningProfile ? 'welcome-back' : 'login';
  });
  const [isEntering3D, setIsEntering3D] = useState(false);

  // Credential fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // If Firebase restores an active user right after mount while inputs are still blank, show Welcome Back
  useEffect(() => {
    if (!initialMode && returningProfile && view === 'login' && !email && !password) {
      setView('welcome-back');
    }
  }, [initialMode, returningProfile, view, email, password]);

  const handleWelcomeBackSignIn = async () => {
    setError(null);
    if (canQuickResume && onQuickResume) {
      setSubmitting(true);
      try {
        await onQuickResume({ beforeEnter: play3DParallaxTransition });
      } catch (err) {
        setIsEntering3D(false);
        setError(err instanceof Error ? err.message : 'Unable to sign in. Please enter your password.');
        if (returningProfile?.email) {
          setEmail(returningProfile.email);
        }
        setView('login');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (returningProfile?.email) {
      setEmail(returningProfile.email);
    }
    setView('login');
  };

  const handleNotYouSignUp = () => {
    setError(null);
    setEmail('');
    setPassword('');
    setName('');
    onForgetReturningProfile?.();
    setView('register');
  };

  const handleTryDemoClick = async () => {
    if (!onStartDemo) return;
    setError(null);
    setSubmitting(true);
    try {
      await onStartDemo({ beforeEnter: play3DParallaxTransition });
    } catch (err) {
      setIsEntering3D(false);
      setError(err instanceof Error ? err.message : 'Unable to start demo.');
    } finally {
      setSubmitting(false);
    }
  };
  const [showPassword, setShowPassword] = useState(false);
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [enable2faOnSignUp, setEnable2faOnSignUp] = useState(true);
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);

  // 2FA login challenge state
  const [challenge, setChallenge] = useState<TwoFactorChallengeResponse | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [useRecoveryMode, setUseRecoveryMode] = useState(false);

  // 2FA enrollment state (during sign-up)
  const [enrollSetup, setEnrollSetup] = useState<TwoFactorSetupResponse | null>(null);
  const [enrollOtp, setEnrollOtp] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const play3DParallaxTransition = () =>
    new Promise<void>((resolve) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        setIsEntering3D(true);
        resolve();
        return;
      }
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setIsEntering3D(true);
          window.setTimeout(resolve, 340);
        });
      });
    });

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isCustomPassphrase && vaultPassphrase.trim().length < 4) {
      setError('Enter your vault passphrase.');
      return;
    }
    if (view === 'register' && !acceptedTerms) {
      setError('Please accept the Terms & Conditions and Accuracy Disclaimer to create an account.');
      return;
    }

    setSubmitting(true);
    try {
      if (view === 'register') {
        markTermsAgreed();
        const res = await onPasswordRegister({
          name,
          email,
          password,
          avatarId: selectedAvatarId,
          enableTwoFactorNow: enable2faOnSignUp,
          marketingOptIn,
          vaultPassphrase: isCustomPassphrase ? vaultPassphrase : undefined,
          beforeEnter: play3DParallaxTransition,
        });
        if (res?.setup) {
          setEnrollSetup(res.setup);
          setEnrollOtp('');
          setView('enroll-2fa');
        }
      } else {
        const challengeRes = await onPasswordLogin({
          email,
          password,
          vaultPassphrase: isCustomPassphrase ? vaultPassphrase : undefined,
          beforeEnter: play3DParallaxTransition,
        });
        if (challengeRes && challengeRes.requiresTwoFactor) {
          setChallenge(challengeRes);
          setOtpCode('');
          setRecoveryInput('');
          setUseRecoveryMode(false);
          setView('verify-2fa');
        }
      }
    } catch (err) {
      setIsEntering3D(false);
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSuccessMsg(null);
    if (!onRequestPasswordReset) {
      setError('Password reset is unavailable right now.');
      return;
    }
    const target = resetEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const msg = await onRequestPasswordReset(target);
      setResetSuccessMsg(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyChallengeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError(null);

    const submittedCode = useRecoveryMode ? recoveryInput.trim() : otpCode.trim();
    if (!useRecoveryMode && submittedCode.length !== 6) {
      setError('Enter all 6 digits from your authenticator app.');
      return;
    }
    if (useRecoveryMode && submittedCode.replace(/[^a-zA-Z0-9]/g, '').length < 8) {
      setError('Enter your 8-character recovery code (e.g. ABCD-EFGH).');
      return;
    }

    setSubmitting(true);
    try {
      await onVerifyTwoFactorLogin({
        challengeToken: challenge.challengeToken,
        code: submittedCode,
        useRecoveryCode: useRecoveryMode,
        vaultPassphrase: isCustomPassphrase ? vaultPassphrase : undefined,
        beforeEnter: play3DParallaxTransition,
      });
    } catch (err) {
      setIsEntering3D(false);
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmEnroll2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (enrollOtp.trim().length !== 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setSubmitting(true);
    try {
      const confirmed = await onConfirmRegistrationTwoFactor(enrollOtp.trim());
      setRecoveryCodes(confirmed.recoveryCodes);
      setView('enroll-recovery');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm 2FA code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnterAfterEnroll = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onCompleteRegistrationEntry({ beforeEnter: play3DParallaxTransition });
    } catch (err) {
      setIsEntering3D(false);
      setError(err instanceof Error ? err.message : 'Unable to open FinFlow.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyText = async (text: string, which: 'secret' | 'recovery') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'secret') {
        setCopiedSecret(true);
        window.setTimeout(() => setCopiedSecret(false), 2000);
      } else {
        setCopiedRecovery(true);
        window.setTimeout(() => setCopiedRecovery(false), 2000);
      }
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownloadRecoveryCodes = () => {
    const content = [
      'FinFlow South Africa — Single-Use 2FA Recovery Codes',
      `Account: ${email}`,
      `Generated: ${new Date().toISOString()}`,
      '',
      'Store these codes safely. Each code can only be used once if you lose your authenticator app:',
      '',
      ...recoveryCodes.map((c, idx) => `${idx + 1}. ${c}`),
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finflow-2fa-recovery-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const isWideCard = view === 'register' || view === 'enroll-2fa' || view === 'enroll-recovery';

  return (
    <div
      data-testid="login-3d-stage"
      data-entering={isEntering3D ? 'true' : 'false'}
      className={`ff-stage-3d ${isEntering3D ? 'ff-entering' : ''} relative min-h-[100dvh] w-full overflow-hidden bg-[#F8F5EE] dark:bg-[#0B0E12] text-[var(--rv-ink)] flex flex-col justify-between`}
    >
      {/* Top-Right Language Switcher ([SA Flag] EN | ZA) & Help & Support — shown ONLY during Sign Up */}
      {isWideCard && (
        <TopRightLanguageSupport
          variant="floating"
          onOpenTerms={() => setShowTermsModal(true)}
        />
      )}

      {/* 2.5D Multi-Jointed Kinematic South African Hadeda Ibis Layer */}
      <LivingHadedaFlock />

      {/* Midground 3D Horizon Layer (Table Mountain, Sunrise Glow & Procedural 2D Canvas Table Bay Waves) */}
      <div
        aria-hidden="true"
        className="ff-horizon-layer pointer-events-none fixed inset-x-0 bottom-0 z-0 flex justify-center overflow-visible"
      >
        <div className="relative w-full">
          <svg
            viewBox="0 0 1440 680"
            preserveAspectRatio="xMidYMax slice"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[360px] sm:h-[460px] lg:h-[540px] z-[12] overflow-visible"
          >
            <defs>
              <linearGradient id="ff-ray-grad" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#FFCA45" stopOpacity="0.28" />
                <stop offset="36%" stopColor="#FFE18A" stopOpacity="0.13" />
                <stop offset="72%" stopColor="#FFF5D6" stopOpacity="0" />
                <stop offset="100%" stopColor="#FFF5D6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g className="ff-sun-rays" style={{ transformOrigin: '1120px 380px' }}>
              <polygon points="1120,380 910,36 992,18" fill="url(#ff-ray-grad)" />
              <polygon points="1120,380 1076,10 1162,10" fill="url(#ff-ray-grad)" />
              <polygon points="1120,380 1236,28 1330,62" fill="url(#ff-ray-grad)" />
              <polygon points="1120,380 760,118 852,64" fill="url(#ff-ray-grad)" />
            </g>
          </svg>

          <div
            className="ff-sun-halo pointer-events-none absolute left-[73%] sm:left-[77%] top-[20%] sm:top-[18%] w-44 h-44 sm:w-64 sm:h-64 lg:w-84 lg:h-84 rounded-full z-[12]"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 206, 74, 0.28) 0%, rgba(255, 184, 28, 0.10) 44%, rgba(255, 184, 28, 0) 70%)',
            }}
          />

          <img
            src={mountainHorizonImg}
            alt="South African Table Mountain and Table Bay horizon artwork"
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            className="relative z-0 w-full h-auto min-h-[220px] max-h-[54vh] object-cover object-top block select-none dark:opacity-85"
          />

          <TableBayWaterCanvas />
        </div>
      </div>

      {/* Living Wind-Rigged Foreground Framing Layer: Left & Right King Proteas + Ndebele Chevron Ribbon */}
      <div
        data-testid="static-foreground-frame"
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-15 flex flex-col justify-end"
      >
        <LivingForegroundProteas />
        <div className="relative z-10 w-full">
          <StaticNdebeleRibbonSvg />
        </div>
      </div>

      {/* Centered Two-Factor Authentication Login Card */}
      <main
        className={`relative z-20 flex-1 flex items-center justify-center px-4 ${
          isWideCard
            ? 'pt-10 sm:pt-14 pb-24 sm:pb-28 lg:pb-32'
            : 'pt-12 sm:pt-16 pb-28 sm:pb-36 lg:pb-40'
        }`}
      >
        <div
          className={`ff-card-3d w-full rv-bezel-shell transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            isWideCard ? 'max-w-[412px]' : 'max-w-[368px]'
          }`}
        >
          <div
            className={`rv-bezel-core bg-[var(--rv-surface-elevated)]/96 backdrop-blur-[2px] ${
              isWideCard ? 'px-6 py-5 space-y-3.5' : 'px-6 py-5 space-y-4'
            }`}
          >
            {/* Brand Logo Inside Login Card */}
            <h1 className="sr-only">Sign in to FinFlow</h1>
            <div className="flex items-center justify-center">
              <img
                src={finflowLoginLogo}
                alt="FinFlow Simple Money"
                draggable={false}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                className={`select-none object-contain transition-all duration-300 ${
                  isWideCard ? 'w-24 sm:w-26 h-auto' : 'w-28 sm:w-32 h-auto'
                }`}
              />
            </div>

            {isCustomPassphrase && (view === 'login' || view === 'register') && (
              <input
                id="ff-vault-passphrase"
                type="password"
                aria-label="Vault Passphrase"
                value={vaultPassphrase}
                onChange={(e) => setVaultPassphrase(e.target.value)}
                placeholder="Vault passphrase"
                autoComplete="current-password"
                className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
              />
            )}

            {/* === VIEW 0: WELCOME BACK (CENTERED PROFILE PIC + 1-CLICK SIGN IN) === */}
            {view === 'welcome-back' && returningProfile && (
              <div
                data-testid="welcome-back-view"
                className="ff-tab-fade flex flex-col items-center text-center space-y-4 pt-1"
              >
                <div className="relative w-24 h-24 rounded-full p-1 bg-[var(--rv-surface)] ring-2 ring-[#1F513F] ring-offset-2 ring-offset-[var(--rv-surface-elevated)] shadow-[0_12px_26px_-10px_rgba(31,81,63,0.45)] flex items-center justify-center">
                  <img
                    src={getProfileAvatar(returningProfile.avatarId).src}
                    alt={returningProfile.name}
                    draggable={false}
                    className="w-full h-full object-contain select-none"
                  />
                </div>

                <div className="space-y-0.5">
                  <h1 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                    {t.welcomeBack}, {returningProfile.name.trim().split(' ')[0] || 'Friend'}
                  </h1>
                  <p className="text-xs text-[var(--rv-ink-muted)] truncate max-w-[260px]">
                    {returningProfile.email}
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#DE3831] flex items-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <button
                  type="button"
                  data-testid="welcome-back-signin-btn"
                  disabled={submitting}
                  onClick={handleWelcomeBackSignIn}
                  className="group w-full h-11 pl-5 pr-1.5 rounded-full bg-[#007749] text-white border-2 border-[#030507] font-display font-bold text-xs flex items-center justify-between hover:opacity-95 active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? t.signingIn : t.signIn}</span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <p className="text-xs text-[var(--rv-ink-muted)] pt-0.5">
                  {t.notYou}{' '}
                  <button
                    type="button"
                    data-testid="welcome-back-signup-btn"
                    onClick={handleNotYouSignUp}
                    className="font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                  >
                    {t.signUp}
                  </button>
                </p>
              </div>
            )}

            {/* === VIEW 1 & 2: SIGN IN / SIGN UP === */}
            {(view === 'login' || view === 'register') && (
              <form
                key={view}
                onSubmit={handleCredentialsSubmit}
                className="ff-tab-fade space-y-3.5"
                noValidate
              >
                {/* Segmented Sign In / Sign Up Pill Switcher */}
                <div
                  role="tablist"
                  aria-label="Account access mode"
                  className="grid grid-cols-2 p-1 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={view === 'login'}
                    disabled={submitting}
                    onClick={() => {
                      setView('login');
                      setError(null);
                    }}
                    className={`h-9 rounded-full text-xs font-display font-bold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                      view === 'login'
                        ? 'bg-[#007749] text-white shadow-sm'
                        : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                    }`}
                  >
                    {t.signIn}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={view === 'register'}
                    disabled={submitting}
                    onClick={() => {
                      setView('register');
                      setError(null);
                    }}
                    className={`h-9 rounded-full text-xs font-display font-bold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${
                      view === 'register'
                        ? 'bg-[#007749] text-white shadow-sm'
                        : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                    }`}
                  >
                    {t.signUp}
                  </button>
                </div>

                {view === 'register' && (
                  <>
                    <ProfileAvatarPicker
                      variant="signup"
                      selectedId={selectedAvatarId}
                      onSelect={onSelectAvatar}
                    />
                    <input
                      id="ff-auth-name"
                      type="text"
                      aria-label={t.fullName}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.fullName}
                      autoComplete="name"
                      className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm focus:outline-none focus:border-[#007749]"
                    />
                  </>
                )}

                <input
                  id="ff-auth-email"
                  type="email"
                  aria-label={t.emailAddress}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailAddress}
                  autoComplete="email"
                  className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm focus:outline-none focus:border-[#007749]"
                />

                <div className="space-y-1">
                  <div className="relative">
                    <input
                      id="ff-auth-password"
                      type={showPassword ? 'text' : 'password'}
                      aria-label={t.password}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.password}
                      autoComplete={view === 'register' ? 'new-password' : 'current-password'}
                      className="w-full h-10 pl-3.5 pr-10 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm focus:outline-none focus:border-[#007749]"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                  {view === 'register' && (
                    <p className="text-[11px] text-[var(--rv-ink-muted)] pl-1">
                      {t.passwordRuleHint}
                    </p>
                  )}
                  {view === 'login' && onRequestPasswordReset && (
                    <div className="flex justify-end pr-0.5">
                      <button
                        type="button"
                        data-testid="forgot-password-link"
                        onClick={() => {
                          setResetEmail(email || returningProfile?.email || '');
                          setResetSuccessMsg(null);
                          setError(null);
                          setView('forgot-password');
                        }}
                        className="text-[11.5px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                      >
                        {tx('Forgot password?')}
                      </button>
                    </div>
                  )}
                </div>

                {view === 'register' && (
                  <>
                    <label className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enable2faOnSignUp}
                        onChange={(e) => setEnable2faOnSignUp(e.target.checked)}
                        className="mt-0.5 accent-[#007749] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span className="text-[11.5px] leading-snug text-[var(--rv-ink)]">
                        <span className="font-display font-bold block">
                          {t.setup2faNow}
                        </span>
                        <span className="text-[var(--rv-ink-muted)]">
                          {t.setup2faDesc}
                        </span>
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 px-3 py-2 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="marketing-opt-in-checkbox"
                        checked={marketingOptIn}
                        onChange={(e) => setMarketingOptIn(e.target.checked)}
                        className="mt-0.5 accent-[#007749] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span className="text-[11px] leading-snug text-[var(--rv-ink-muted)]">
                        {tx('Send me payday tips, SARS reminders, and product updates (unsubscribe anytime).')}
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="accept-terms-checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 accent-[#007749] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span className="text-[11px] leading-snug text-[var(--rv-ink-muted)]">
                        {tx('I agree to the')}{' '}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setShowTermsModal(true);
                          }}
                          className="font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] underline cursor-pointer"
                        >
                          {t.termsAndConditions}
                        </button>{' '}
                        {tx(
                          'and understand statement imports and summaries can contain errors, so I will double-check figures against my bank and SARS.'
                        )}
                      </span>
                    </label>
                  </>
                )}

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#DE3831] flex items-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group w-full h-11 pl-5 pr-1.5 rounded-full bg-[#007749] text-white border-2 border-[#030507] font-display font-bold text-xs flex items-center justify-between hover:opacity-95 active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? view === 'register'
                        ? t.creatingAccount
                        : t.checkingCredentials
                      : view === 'register'
                        ? enable2faOnSignUp
                          ? t.continueTo2fa
                          : t.createAccount
                        : t.signIn}
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {(onStartDemo || view === 'login') && (
                  <div className="text-center pt-0.5 flex flex-col items-center gap-0.5">
                    {onStartDemo && (
                      <button
                        type="button"
                        data-testid="try-live-demo-btn"
                        disabled={submitting}
                        onClick={handleTryDemoClick}
                        className="inline-flex items-center gap-1 min-h-[34px] px-3 text-[11.5px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        <span>{t.tryLiveDemo}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    )}
                    {view === 'login' && (
                      <button
                        type="button"
                        onClick={() => setShowTermsModal(true)}
                        className="text-[10.5px] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:underline cursor-pointer"
                      >
                        {t.termsAndConditions}
                      </button>
                    )}
                  </div>
                )}
              </form>
            )}

            {/* === VIEW 2B: FORGOT PASSWORD RESET === */}
            {view === 'forgot-password' && (
              <form
                key="forgot-password"
                onSubmit={handleForgotPasswordSubmit}
                className="ff-tab-fade space-y-3.5"
                noValidate
              >
                <div className="text-center space-y-1">
                  <h2 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                    {tx('Reset your password')}
                  </h2>
                  <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                    {tx('Enter your account email and we will send you a password reset link.')}
                  </p>
                </div>

                <input
                  id="ff-reset-email"
                  type="email"
                  aria-label={t.emailAddress}
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder={t.emailAddress}
                  autoComplete="email"
                  autoFocus
                  className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm focus:outline-none focus:border-[#007749]"
                />

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#DE3831] flex items-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                {resetSuccessMsg && (
                  <div
                    role="status"
                    data-testid="reset-email-sent-banner"
                    className="p-3 rounded-xl bg-[#E2EFE7] dark:bg-[#1F513F]/30 border border-[#1F513F]/35 text-xs font-medium text-[#1F513F] dark:text-[#6EE7B7] flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{resetSuccessMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="send-reset-email-btn"
                  disabled={submitting}
                  className="group w-full h-11 pl-5 pr-1.5 rounded-full bg-[#007749] text-white border-2 border-[#030507] font-display font-bold text-xs flex items-center justify-between hover:opacity-95 active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? tx('Sending reset link…') : tx('Send reset link')}</span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <div className="text-center pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setResetSuccessMsg(null);
                      setView('login');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-display font-bold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{tx('Back to sign in')}</span>
                  </button>
                </div>
              </form>
            )}

            {/* === VIEW 3: 2FA VERIFICATION CHALLENGE (ON SIGN IN) === */}
            {view === 'verify-2fa' && challenge && (
              <form
                key="verify-2fa"
                onSubmit={handleVerifyChallengeSubmit}
                className="ff-tab-fade flex flex-col items-center text-center space-y-4"
                noValidate
              >
                <div className="relative w-16 h-16 rounded-full flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border-2 border-[#007749]/35"
                  />
                  <span className="relative z-10 w-13 h-13 rounded-full border-2 border-[#030507] bg-[var(--rv-surface)] text-[#007749] dark:text-[#4ADE80] flex items-center justify-center">
                    {useRecoveryMode ? (
                      <KeyRound className="w-6 h-6" strokeWidth={1.7} />
                    ) : (
                      <ShieldCheck className="w-6 h-6" strokeWidth={1.7} />
                    )}
                  </span>
                </div>

                <div className="space-y-1">
                  <h2 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                    {tx('Two-Factor Verification')}
                  </h2>
                  <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                    {useRecoveryMode
                      ? `Enter one of your single-use recovery codes for ${challenge.maskedEmail}.`
                      : `Enter the 6-digit code from your authenticator app for ${challenge.maskedEmail}.`}
                  </p>
                </div>

                {useRecoveryMode ? (
                  <input
                    id="ff-2fa-recovery-code"
                    type="text"
                    aria-label="Recovery Code"
                    value={recoveryInput}
                    onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
                    placeholder="XXXX-XXXX"
                    autoFocus
                    autoComplete="one-time-code"
                    className="w-full h-11 px-4 text-center font-mono-num text-sm font-bold tracking-widest uppercase rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] focus:outline-none focus:border-[#007749]"
                  />
                ) : (
                  <OtpCodeInput
                    value={otpCode}
                    onChange={setOtpCode}
                    disabled={submitting}
                    idPrefix="ff-login-otp"
                    autoFocus
                  />
                )}

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#DE3831] flex items-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group w-full h-11 pl-5 pr-1.5 rounded-full bg-[#007749] text-white border-2 border-[#030507] font-display font-bold text-xs flex items-center justify-between hover:opacity-95 active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? tx('Verifying…') : tx('Verify & Unlock')}</span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <div className="w-full flex items-center justify-between gap-2 pt-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setView('login');
                      setChallenge(null);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{tx('Back')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUseRecoveryMode((prev) => !prev);
                      setError(null);
                    }}
                    className="font-semibold text-[#007749] dark:text-[#4ADE80] hover:underline cursor-pointer"
                  >
                    {useRecoveryMode ? tx('Use 6-digit app code') : tx('Use recovery code')}
                  </button>
                </div>
              </form>
            )}

            {/* === VIEW 4: INLINE 2FA SETUP (RIGHT AFTER SIGN UP) === */}
            {view === 'enroll-2fa' && enrollSetup && (
              <form
                key="enroll-2fa"
                onSubmit={handleConfirmEnroll2fa}
                className="ff-tab-fade space-y-3"
                noValidate
              >
                <div className="text-center space-y-0.5">
                  <h2 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                    {tx('Set Up Two-Factor Auth')}
                  </h2>
                  <p className="text-xs text-[var(--rv-ink-muted)]">
                    Scan with Google Authenticator, Authy, or Apple Passwords, then enter the 6-digit code.
                  </p>
                </div>

                <div className="flex flex-col items-center gap-2.5 p-3 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]">
                  <div className="p-2 rounded-xl bg-[#FFFDF8] border border-[var(--rv-border)] shadow-xs">
                    <img
                      src={enrollSetup.qrCodeDataUrl}
                      alt="Scan this QR code with your authenticator app"
                      className="w-36 h-36 block"
                    />
                  </div>
                  <div className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)]">
                    <div className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider font-bold text-[var(--rv-ink-muted)]">
                        Manual Setup Key
                      </span>
                      <code
                        data-testid="enroll-totp-secret"
                        className="font-mono-num text-[11px] font-bold text-[var(--rv-ink)] break-words leading-relaxed"
                      >
                        {enrollSetup.secretFormatted}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(enrollSetup.secretRaw, 'secret')}
                      aria-label="Copy 2FA setup key"
                      className="shrink-0 h-8 px-2.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-bold inline-flex items-center gap-1 hover:border-[#007749] cursor-pointer"
                    >
                      {copiedSecret ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#007749]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-display font-bold text-[var(--rv-ink)] text-center">
                    Confirm 6-Digit Authenticator Code
                  </label>
                  <OtpCodeInput
                    value={enrollOtp}
                    onChange={setEnrollOtp}
                    disabled={submitting}
                    idPrefix="ff-enroll-otp"
                    autoFocus
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#DE3831] flex items-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group w-full h-11 pl-5 pr-1.5 rounded-full bg-[#007749] text-white border-2 border-[#030507] font-display font-bold text-xs flex items-center justify-between hover:opacity-95 active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? tx('Verifying…') : tx('Activate 2FA')}</span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      onCancelPendingRegistration();
                      setEnrollSetup(null);
                      setView('register');
                      setError(null);
                    }}
                    className="text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] font-semibold cursor-pointer"
                  >
                    ← {tx('Back')}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleEnterAfterEnroll()}
                    className="text-[#007749] dark:text-[#4ADE80] font-semibold hover:underline cursor-pointer"
                  >
                    {tx('Skip for now')}
                  </button>
                </div>
              </form>
            )}

            {/* === VIEW 5: RECOVERY CODES AFTER 2FA ACTIVATION === */}
            {view === 'enroll-recovery' && (
              <div key="enroll-recovery" className="ff-tab-fade space-y-3.5">
                <div className="flex flex-col items-center text-center space-y-1">
                  <div className="w-11 h-11 rounded-full bg-[#007749] text-white border-2 border-[#030507] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" strokeWidth={1.8} />
                  </div>
                  <h2 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                    2FA is Active — Save Recovery Codes
                  </h2>
                  <p className="text-xs text-[var(--rv-ink-muted)]">
                    Each code works once if you ever lose access to your authenticator app.
                  </p>
                </div>

                <div
                  data-testid="enroll-recovery-codes"
                  className="grid grid-cols-2 gap-1.5 p-3 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]"
                >
                  {recoveryCodes.map((code) => (
                    <div
                      key={code}
                      className="font-mono-num text-xs font-bold text-center py-1.5 px-2 rounded-lg bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] text-[var(--rv-ink)]"
                    >
                      {code}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyText(recoveryCodes.join('\n'), 'recovery')}
                    className="h-9 px-3 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 hover:border-[#007749] cursor-pointer"
                  >
                    {copiedRecovery ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#007749]" />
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
                    onClick={handleDownloadRecoveryCodes}
                    className="h-9 px-3 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 hover:border-[#007749] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save .txt</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleEnterAfterEnroll()}
                  className="group w-full h-11 pl-5 pr-1.5 rounded-full bg-[#007749] text-white border-2 border-[#030507] font-display font-bold text-xs flex items-center justify-between hover:opacity-95 active:scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:opacity-50 cursor-pointer"
                >
                  <span>{submitting ? t.signingIn : tx('Continue to FinFlow')}</span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Seamless Atmospheric Cross-Dissolve Veil */}
      <div
        aria-hidden="true"
        className="ff-exit-veil fixed inset-0 z-40 bg-[var(--rv-canvas)]"
      />

      {showTermsModal && <TermsAndConditionsModal onClose={() => setShowTermsModal(false)} />}
    </div>
  );
}
