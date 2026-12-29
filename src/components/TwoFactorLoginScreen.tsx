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
    vaultPassphrase?: string;
    beforeEnter?: () => Promise<void>;
  }) => Promise<{ setup: TwoFactorSetupResponse } | null>;
  onConfirmRegistrationTwoFactor: (code: string) => Promise<TwoFactorConfirmResponse>;
  onCompleteRegistrationEntry: (opts?: { beforeEnter?: () => Promise<void> }) => Promise<void>;
  onCancelPendingRegistration: () => void;
}

type AuthView = 'welcome-back' | 'login' | 'register' | 'verify-2fa' | 'enroll-2fa' | 'enroll-recovery';

/** Detailed illustrated South African Hadeda Ibis (Bostrychia hagedash) in flight */
function HadedaIbisSvg({
  idPrefix,
  className = 'w-44 h-28',
}: {
  idPrefix: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 210 132"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${idPrefix}-body`} x1="48" y1="54" x2="156" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A69B8E" />
          <stop offset="55%" stopColor="#867B6F" />
          <stop offset="100%" stopColor="#655C53" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-wing`} x1="112" y1="74" x2="34" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A5B76" />
          <stop offset="34%" stopColor="#7A4863" />
          <stop offset="65%" stopColor="#2F634A" />
          <stop offset="88%" stopColor="#1E4332" />
          <stop offset="100%" stopColor="#262A28" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-backwing`} x1="94" y1="62" x2="30" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#72425D" />
          <stop offset="52%" stopColor="#27543E" />
          <stop offset="100%" stopColor="#232927" />
        </linearGradient>
      </defs>

      <g className="ff-hadeda-bob">
        <g className="ff-hadeda-wing-back">
          <path
            d="M90 64 C78 44, 58 24, 34 19 L22 23 L32 29 L19 32 L31 37 L24 42 C42 48, 62 56, 82 68 Z"
            fill={`url(#${idPrefix}-backwing)`}
            stroke="#030507"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M78 57 C66 42, 51 30, 35 25 M70 59 C58 47, 45 38, 32 34"
            stroke="#030507"
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>

        <path
          d="M58 76 L26 86 M62 80 L30 92"
          stroke="#14181D"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M26 86 L15 84 M26 86 L16 89 M30 92 L19 91 M30 92 L20 96"
          stroke="#DE3831"
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        <path
          d="M62 72 L30 68 C27 72, 29 79, 36 82 L60 80 Z"
          fill="#222A28"
          stroke="#030507"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        <path
          d="M56 75 C64 58, 86 52, 114 58 C126 60, 134 55, 141 51 C147 47, 156 48, 160 54 C163 60, 157 67, 147 69 C137 72, 130 78, 116 82 C95 87, 72 86, 56 75 Z"
          fill={`url(#${idPrefix}-body)`}
          stroke="#030507"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />

        <path
          d="M92 79 C108 80, 123 76, 136 67 C139 64, 142 61, 145 60"
          stroke="#B5AA9C"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />

        <path
          d="M144 53 C149 51, 156 52, 160 56 C158 61, 152 64, 145 62 Z"
          fill="#231E1B"
        />

        <path
          d="M142 62 C148 64.5, 154 64, 158 61.5 C154 66, 147 66.5, 141 64 Z"
          fill="#FFFFFF"
          stroke="#030507"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        <circle cx="151" cy="56" r="2.9" fill="#030507" stroke="#E8E1D8" strokeWidth="0.9" />
        <circle cx="152" cy="55.1" r="0.9" fill="#FFFFFF" />

        <path
          d="M158 55 C175 56, 191 67, 202 85 C190 74, 176 65, 157 62 Z"
          fill="#111418"
          stroke="#030507"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

          <path
            d="M159 55.8 C172 57, 184 64, 193 74"
            stroke="#C45B56"
            strokeWidth="2.4"
          strokeLinecap="round"
        />

        <g className="ff-hadeda-wing-front">
          <path
            d="M108 66 C100 38, 76 14, 46 10 L32 14 L44 21 L27 25 L41 32 L28 38 L44 43 L35 49 C54 58, 74 69, 98 76 Z"
            fill={`url(#${idPrefix}-wing)`}
            stroke="#030507"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />

          <path
            d="M106 64 C99 44, 83 25, 62 17 C72 28, 82 43, 92 60 Z"
            fill="#877B6D"
            stroke="#030507"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          <path
            d="M96 68 C89 48, 76 31, 59 24 C63 40, 72 55, 86 70 Z"
            fill="#B53E7E"
            fillOpacity="0.9"
            stroke="#030507"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          <path
            d="M84 68 C73 53, 62 39, 49 30 C54 44, 64 58, 78 70 Z"
            fill="#1D6B46"
            fillOpacity="0.88"
          />

          <path
            d="M78 52 L44 21 M74 56 L41 32 M72 61 L44 43 M92 58 C84 44, 75 33, 64 26"
            stroke="#030507"
            strokeOpacity="0.55"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}

/** Botanical Ink-and-Watercolor South African King Protea matching FinFlow's dashboard UI */
function StaticKingProteaSvg({
  mirrored = false,
  className = 'w-44 h-48',
}: {
  mirrored?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 260 296"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      {/* Muted Fynbos Sage & Eucalyptus Leaves */}
      <path d="M122 200 C102 184, 86 164, 72 138 C90 144, 108 162, 124 190 Z" fill="#5D8468" stroke="#3B352E" strokeOpacity="0.28" strokeWidth="1.2" />
      <path d="M122 200 C98 184, 80 162, 70 138 C76 164, 94 186, 120 202 Z" fill="#8C9E78" fillOpacity="0.7" />
      <path d="M116 260 C82 248, 52 226, 26 202 C54 208, 86 226, 118 254 Z" fill="#2E543E" stroke="#3B352E" strokeOpacity="0.28" strokeWidth="1.2" />
      <path d="M120 266 C82 254, 52 224, 34 176 C32 172, 36 169, 41 172 C68 194, 98 224, 124 260 Z" fill="#466F55" stroke="#3B352E" strokeOpacity="0.25" strokeWidth="1.2" />
      <path d="M117 262 C85 248, 59 220, 42 180 C66 200, 94 228, 118 258 Z" fill="#7D9B7E" fillOpacity="0.65" />
      <path d="M124 256 C100 232, 84 204, 74 174 C92 184, 110 208, 126 244 Z" fill="#3B644C" stroke="#3B352E" strokeOpacity="0.25" strokeWidth="1.2" />
      <path d="M124 256 C102 230, 86 202, 74 174 C82 204, 98 232, 121 258 Z" fill="#234532" fillOpacity="0.7" />
      <path d="M126 204 C146 184, 166 168, 186 154 C178 176, 158 196, 128 214 Z" fill="#5D8468" stroke="#3B352E" strokeOpacity="0.25" strokeWidth="1.2" />
      <path d="M124 254 C156 238, 184 208, 198 174 C200 169, 196 166, 191 169 C164 190, 140 218, 122 246 Z" fill="#4A7359" stroke="#3B352E" strokeOpacity="0.25" strokeWidth="1.2" />
      <path d="M124 250 C152 234, 178 206, 192 175 C168 194, 144 220, 124 244 Z" fill="#2E543E" fillOpacity="0.75" />
      <path d="M122 276 C158 266, 198 242, 236 228 C228 216, 206 218, 180 232 C156 246, 136 260, 122 270 Z" fill="#537A60" stroke="#3B352E" strokeOpacity="0.25" strokeWidth="1.2" />
      {/* Warm Sepia Woody Stem */}
      <path d="M122 150 C118 190, 116 236, 118 282 C119 287, 125 287, 127 282 C127 236, 130 190, 134 150 Z" fill="#6E5A46" stroke="#3B352E" strokeOpacity="0.3" strokeWidth="1.2" />

      {/* Outer Botanical Watercolor King Protea Bracts (Blush Rose, Dusty Pink & Soft Coral) */}
      <path d="M90 124 C64 112, 46 92, 34 68 C56 76, 76 92, 98 118 Z" fill="#EEC2C9" stroke="#5A393D" strokeOpacity="0.24" strokeWidth="1.1" />
      <path d="M94 112 C70 96, 56 74, 52 50 C70 64, 86 84, 102 108 Z" fill="#E3B3A6" stroke="#5A393D" strokeOpacity="0.22" strokeWidth="1.1" />
      <path d="M96 102 C74 80, 62 56, 60 32 C76 48, 90 70, 104 98 Z" fill="#E69AA5" stroke="#5A393D" strokeOpacity="0.24" strokeWidth="1.1" />
      <path d="M104 88 C86 64, 76 40, 74 18 C92 36, 104 58, 112 84 Z" fill="#DFA796" stroke="#5A393D" strokeOpacity="0.22" strokeWidth="1.1" />
      <path d="M114 78 C100 54, 94 34, 98 18 C112 34, 122 54, 124 76 Z" fill="#D57A89" stroke="#5A393D" strokeOpacity="0.24" strokeWidth="1.1" />
      <path d="M116 74 C108 48, 110 24, 120 6 C132 24, 138 48, 136 74 Z" fill="#C96578" stroke="#5A393D" strokeOpacity="0.26" strokeWidth="1.1" />
      <path d="M118 72 C112 48, 114 28, 120 12 C124 30, 126 50, 124 72 Z" fill="#B55267" fillOpacity="0.75" />
      <path d="M134 74 C138 50, 144 30, 154 16 C160 36, 158 58, 148 78 Z" fill="#D98386" stroke="#5A393D" strokeOpacity="0.24" strokeWidth="1.1" />
      <path d="M148 76 C154 50, 160 28, 168 12 C174 34, 172 58, 162 82 Z" fill="#EDB5BC" stroke="#5A393D" strokeOpacity="0.22" strokeWidth="1.1" />
      <path d="M164 78 C170 52, 170 30, 168 14 C176 34, 176 58, 168 82 Z" fill="#C66074" fillOpacity="0.82" />
      <path d="M166 94 C178 68, 190 46, 204 28 C206 54, 198 78, 180 102 Z" fill="#DF8F98" stroke="#5A393D" strokeOpacity="0.24" strokeWidth="1.1" />
      <path d="M174 96 C188 72, 200 50, 204 30 C210 50, 204 74, 186 98 Z" fill="#AE4D62" fillOpacity="0.72" />
      <path d="M178 106 C196 80, 208 58, 214 40 C222 60, 214 88, 192 114 Z" fill="#CF7284" stroke="#5A393D" strokeOpacity="0.24" strokeWidth="1.1" />
      <path d="M186 116 C206 94, 220 72, 228 54 C232 76, 218 102, 194 124 Z" fill="#DA9496" stroke="#5A393D" strokeOpacity="0.22" strokeWidth="1.1" />
      <path d="M184 112 C202 92, 212 72, 212 56 C222 72, 214 96, 192 118 Z" fill="#E8C2A8" fillOpacity="0.72" />

      {/* Creamy Parchment Feathered King Protea Crown */}
      <path d="M84 114 C84 74, 106 54, 134 54 C162 54, 186 76, 186 112 C172 138, 98 140, 84 114 Z" fill="#FBF4E9" stroke="#7A6557" strokeOpacity="0.22" strokeWidth="1.1" />
      <path d="M86 110 C86 78, 106 58, 130 56 C112 70, 98 90, 96 118 Z" fill="#CDBAA8" fillOpacity="0.52" />
      <path d="M134 55 C120 72, 108 94, 106 124 C114 98, 126 76, 138 56 Z" fill="#DFCBB8" fillOpacity="0.62" />
      <path d="M142 56 C134 78, 130 100, 132 126 C140 102, 146 80, 148 58 Z" fill="#C4AE9A" fillOpacity="0.5" />
      <path d="M150 58 C154 80, 156 102, 152 126 C162 104, 166 82, 160 62 Z" fill="#E4D7C8" fillOpacity="0.68" />
      <path d="M164 66 C174 82, 178 100, 174 120 C184 104, 184 84, 172 70 Z" fill="#C7B3A2" fillOpacity="0.52" />
      <path
        d="M100 116 C108 92, 120 72, 134 58 M116 124 C122 98, 130 76, 140 58 M136 126 C140 100, 144 78, 146 58 M156 122 C158 98, 156 78, 148 60"
        stroke="#FFFDF9"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <path
        d="M94 106 C100 84, 114 68, 130 58 M124 122 C126 98, 134 76, 142 60 M148 122 C148 98, 146 78, 142 62 M168 112 C166 90, 158 74, 148 64"
        stroke="#9A8273"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.52"
      />

      {/* Foreground Layered Botanical Rose Bracts */}
      <path d="M110 132 L106 116 L116 128 L120 112 L126 126 L138 112 L144 128 L152 114 L156 130 Z" fill="#765742" fillOpacity="0.7" />
      <path d="M106 144 C76 136, 56 116, 48 92 C46 86, 52 84, 58 88 C78 104, 96 122, 112 140 Z" fill="#A54A5C" stroke="#5A393D" strokeOpacity="0.24" strokeWidth="1.1" />
      <path d="M104 142 C78 134, 60 114, 54 94 C72 106, 90 122, 108 138 Z" fill="#E3959D" />
      <path d="M102 146 C78 140, 58 130, 44 116 C66 122, 86 132, 106 142 Z" fill="#CE6D7E" />
      <path d="M116 148 C96 140, 84 126, 84 106 C100 116, 112 130, 122 146 Z" fill="#F8E2E4" stroke="#5A393D" strokeOpacity="0.2" strokeWidth="1" />
      <path d="M118 148 C100 140, 90 126, 90 110 C104 120, 114 132, 122 146 Z" fill="#D98B7C" />
      <path d="M152 144 C166 128, 176 110, 174 92 C160 106, 150 124, 146 142 Z" fill="#E1B296" />
      <path d="M158 144 C178 132, 192 114, 196 90 C198 114, 186 136, 162 148 Z" fill="#C96578" />
      <path d="M156 146 C178 136, 196 116, 206 94 C202 120, 186 140, 160 150 Z" fill="#E69AA3" />
      <path d="M174 142 C198 128, 216 108, 224 84 C216 112, 198 134, 172 148 Z" fill="#D27885" />
      <path d="M122 150 C118 130, 122 112, 132 100 C142 114, 146 132, 138 150 Z" fill="#D47E87" stroke="#5A393D" strokeOpacity="0.22" strokeWidth="1" />
      <path d="M142 152 C164 148, 184 140, 196 126 C182 126, 164 134, 144 148 Z" fill="#F4D7DC" />
      <path d="M144 152 C166 150, 186 142, 198 128 C184 132, 166 138, 146 148 Z" fill="#CC6E7E" />
      <path d="M118 154 C96 152, 82 144, 74 134 C92 136, 108 142, 122 150 Z" fill="#E59A9F" />
      <path d="M112 144 C118 156, 132 160, 144 154 C146 144, 136 138, 124 140 C118 140, 114 142, 112 144 Z" fill="#9E4A5C" />
      <path d="M114 146 C120 156, 132 159, 142 154 C140 146, 132 142, 122 144 C118 144, 115 145, 114 146 Z" fill="#EDB5BD" />
      <path d="M138 156 C152 158, 164 156, 174 150 C162 150, 150 152, 138 154 Z" fill="#E8A2AC" />
    </svg>
  );
}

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
  onConfirmRegistrationTwoFactor,
  onCompleteRegistrationEntry,
  onCancelPendingRegistration,
}: TwoFactorLoginScreenProps) {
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
      {/* Flying South African Hadeda Ibis Layer */}
      <div
        aria-hidden="true"
        className="ff-birds-3d pointer-events-none fixed inset-x-0 top-3 sm:top-4 h-48 sm:h-52 overflow-hidden z-10"
      >
        <div
          data-testid="hadeda-ibis"
          style={{ animationDelay: '-2.6s' }}
          className="ff-hadeda-flight absolute top-1 sm:top-2 left-0"
        >
          <HadedaIbisSvg idPrefix="hadeda-lead" className="w-34 h-22 sm:w-44 sm:h-28 drop-shadow-sm" />
        </div>
        <div
          style={{ animationDelay: '-8.2s', animationDuration: '21s' }}
          className="ff-hadeda-flight absolute top-11 sm:top-14 left-0 opacity-90"
        >
          <HadedaIbisSvg idPrefix="hadeda-wingman" className="w-26 h-17 sm:w-34 sm:h-22" />
        </div>
      </div>

      {/* Midground 3D Horizon Layer (Table Mountain, Animated Sunlight & Table Bay Waves) */}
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
                <stop offset="0%" stopColor="#FFCA45" stopOpacity="0.34" />
                <stop offset="32%" stopColor="#FFE18A" stopOpacity="0.16" />
                <stop offset="68%" stopColor="#FFF5D6" stopOpacity="0" />
                <stop offset="100%" stopColor="#FFF5D6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g className="ff-sun-rays" style={{ transformOrigin: '900px 418px' }}>
              <polygon points="900,418 710,40 790,20" fill="url(#ff-ray-grad)" />
              <polygon points="900,418 862,10 946,10" fill="url(#ff-ray-grad)" />
              <polygon points="900,418 1020,25 1110,55" fill="url(#ff-ray-grad)" />
              <polygon points="900,418 1210,120 1320,180" fill="url(#ff-ray-grad)" />
              <polygon points="900,418 560,130 655,70" fill="url(#ff-ray-grad)" />
            </g>
          </svg>

          <div
            className="ff-sun-halo pointer-events-none absolute left-[60%] sm:left-[62.5%] top-[18%] sm:top-[16%] w-44 h-44 sm:w-64 sm:h-64 lg:w-84 lg:h-84 rounded-full z-[12]"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 206, 74, 0.34) 0%, rgba(255, 184, 28, 0.12) 44%, rgba(255, 184, 28, 0) 70%)',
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

          <svg
            data-testid="horizon-ambient-waves"
            viewBox="0 0 1440 380"
            preserveAspectRatio="xMidYMax slice"
            className="pointer-events-none absolute inset-0 z-10 w-full h-full"
          >
            <g opacity="0.88">
              <path
                d="M726 266 Q764 263 804 266"
                stroke="#FFE38A"
                strokeWidth="4"
                strokeLinecap="round"
                className="ff-shimmer-bar"
                style={{ animationDelay: '0s' }}
              />
              <path
                d="M686 280 Q748 276 812 280"
                stroke="#FFD15C"
                strokeWidth="4.5"
                strokeLinecap="round"
                className="ff-shimmer-bar"
                style={{ animationDelay: '-1.3s', animationDuration: '5.1s' }}
              />
              <path
                d="M708 296 Q758 293 802 296"
                stroke="#FFE79B"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="ff-shimmer-bar"
                style={{ animationDelay: '-2.6s', animationDuration: '4.2s' }}
              />
              <path
                d="M740 312 Q772 310 806 312"
                stroke="#FFD15C"
                strokeWidth="3"
                strokeLinecap="round"
                className="ff-shimmer-bar"
                style={{ animationDelay: '-0.8s', animationDuration: '4.8s' }}
              />
            </g>

            <g fill="none" strokeLinecap="round">
              <g className="ff-wave-a" style={{ animationDelay: '-0.6s' }}>
                <path d="M460 296 Q504 290 548 297" stroke="#FFFFFF" strokeWidth="3.2" strokeOpacity="0.88" />
                <path d="M472 302 Q508 298 538 302" stroke="#092B57" strokeWidth="1.8" strokeOpacity="0.45" />
              </g>
              <g className="ff-wave-b" style={{ animationDelay: '-2.2s' }}>
                <path d="M582 332 Q640 325 702 334" stroke="#FFFFFF" strokeWidth="3.4" strokeOpacity="0.82" />
                <path d="M598 338 Q646 334 690 339" stroke="#092B57" strokeWidth="1.8" strokeOpacity="0.4" />
              </g>
              <g className="ff-wave-a" style={{ animationDelay: '-3.4s', animationDuration: '7.4s' }}>
                <path d="M874 308 Q936 301 998 309" stroke="#FFFFFF" strokeWidth="3" strokeOpacity="0.84" />
                <path d="M892 314 Q942 310 986 315" stroke="#092B57" strokeWidth="1.6" strokeOpacity="0.4" />
              </g>
              <g className="ff-wave-b" style={{ animationDelay: '-4.8s', animationDuration: '8.2s' }}>
                <path d="M1078 286 Q1134 281 1192 287" stroke="#FFFFFF" strokeWidth="2.8" strokeOpacity="0.85" />
              </g>
              <g className="ff-wave-a" style={{ animationDelay: '-1.8s', animationDuration: '6.8s' }}>
                <path d="M982 346 Q1046 340 1112 347" stroke="#FFFFFF" strokeWidth="3.2" strokeOpacity="0.78" />
                <path d="M1002 352 Q1052 348 1098 353" stroke="#092B57" strokeWidth="1.6" strokeOpacity="0.38" />
              </g>
              <g className="ff-wave-b" style={{ animationDelay: '-0.9s', animationDuration: '5.8s' }}>
                <path d="M542 268 Q574 265 608 269" stroke="#FFFFFF" strokeWidth="2.2" strokeOpacity="0.72" />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* STATIC Foreground Framing Layer: Left & Right King Proteas + Ndebele Chevron Ribbon */}
      <div
        data-testid="static-foreground-frame"
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-15 flex flex-col justify-end"
      >
        <div className="relative z-0 w-full">
          <div className="absolute left-[-8px] sm:left-3 lg:left-6 bottom-[-14px] flex items-end">
            <div className="ff-protea-sway-left">
              <StaticKingProteaSvg className="w-28 h-32 sm:w-44 sm:h-48 lg:w-52 lg:h-56" />
            </div>
            <div className="hidden sm:block ff-protea-sway-companion -ml-20 lg:-ml-24 mb-[-8px]">
              <StaticKingProteaSvg className="w-30 h-34 lg:w-38 lg:h-42" />
            </div>
          </div>
          <div className="absolute right-[-8px] sm:right-3 lg:right-6 bottom-[-14px]">
            <div className="ff-protea-sway-right">
              <StaticKingProteaSvg mirrored className="w-28 h-32 sm:w-42 sm:h-46 lg:w-50 lg:h-54" />
            </div>
          </div>
        </div>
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
                    Welcome back, {returningProfile.name.trim().split(' ')[0] || 'Friend'}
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
                  <span>{submitting ? 'Signing In…' : 'Sign In'}</span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <p className="text-xs text-[var(--rv-ink-muted)] pt-0.5">
                  Not you?{' '}
                  <button
                    type="button"
                    data-testid="welcome-back-signup-btn"
                    onClick={handleNotYouSignUp}
                    className="font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline cursor-pointer"
                  >
                    Sign up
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
                    Sign In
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
                    Sign Up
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
                      aria-label="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      autoComplete="name"
                      className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm focus:outline-none focus:border-[#007749]"
                    />
                  </>
                )}

                <input
                  id="ff-auth-email"
                  type="email"
                  aria-label="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  autoComplete="email"
                  className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm focus:outline-none focus:border-[#007749]"
                />

                <div className="space-y-1">
                  <div className="relative">
                    <input
                      id="ff-auth-password"
                      type={showPassword ? 'text' : 'password'}
                      aria-label="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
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
                      At least 10 characters with 1 uppercase letter and 1 number.
                    </p>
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
                          Set up 2-Factor Auth (2FA) now
                        </span>
                        <span className="text-[var(--rv-ink-muted)]">
                          Scan a QR code with Google Authenticator, Authy, or Apple Passwords.
                        </span>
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
                        I agree to the{' '}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setShowTermsModal(true);
                          }}
                          className="font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] underline cursor-pointer"
                        >
                          Terms and conditions
                        </button>{' '}
                        and understand statement imports and summaries can contain errors, so I will
                        double-check figures against my bank and SARS.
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
                        ? 'Creating Account…'
                        : 'Checking Credentials…'
                      : view === 'register'
                        ? enable2faOnSignUp
                          ? 'Continue to 2FA Setup'
                          : 'Create Account'
                        : 'Sign In'}
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {onStartDemo && (
                  <div className="text-center pt-0.5 flex flex-col items-center gap-0.5">
                    <button
                      type="button"
                      data-testid="try-live-demo-btn"
                      disabled={submitting}
                      onClick={handleTryDemoClick}
                      className="inline-flex items-center gap-1 min-h-[34px] px-3 text-[11.5px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <span>Try Live Demo</span>
                      <span aria-hidden="true">→</span>
                    </button>
                    {view === 'login' && (
                      <button
                        type="button"
                        onClick={() => setShowTermsModal(true)}
                        className="text-[10.5px] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:underline cursor-pointer"
                      >
                        Terms &amp; Conditions · Accuracy Notice
                      </button>
                    )}
                  </div>
                )}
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
                    Two-Factor Verification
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
                  <span>{submitting ? 'Verifying…' : 'Verify & Unlock'}</span>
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
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUseRecoveryMode((prev) => !prev);
                      setError(null);
                    }}
                    className="font-semibold text-[#007749] dark:text-[#4ADE80] hover:underline cursor-pointer"
                  >
                    {useRecoveryMode ? 'Use 6-digit app code' : 'Use recovery code'}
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
                    Set Up Two-Factor Auth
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
                  <span>{submitting ? 'Activating 2FA…' : 'Activate 2FA'}</span>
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
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleEnterAfterEnroll()}
                    className="text-[#007749] dark:text-[#4ADE80] font-semibold hover:underline cursor-pointer"
                  >
                    Skip for now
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
                  <span>{submitting ? 'Opening FinFlow…' : 'Continue to FinFlow'}</span>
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
