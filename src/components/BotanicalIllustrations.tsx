import { useId, useState, type ReactNode } from 'react';
import finflowBrandLogoPng from '../assets/images/finflow_brand_logo.png';
import headerGarlandPng from '../assets/images/header_botanical_garland.png';
import donutWreathPng from '../assets/images/donut_penguin_wreath.png';
import proteaSprigPng from '../assets/images/protea_corner_sprig.png';
import penguinProteaPng from '../assets/images/penguin_protea_vignette.png';
import sunbirdBranchPng from '../assets/images/sunbird_branch_vignette.png';
import bouldersPenguinsPng from '../assets/images/boulders_beach_penguins.png';
import categorySugarbirdBasketWebp from '../assets/images/category_sugarbird_basket.webp';
import goalsPenguinsSignpostWebp from '../assets/images/goals_penguins_signpost.webp';
import proteaEtchingLightWebp from '../assets/images/etched/protea_etching_light.webp';
import proteaEtchingDarkWebp from '../assets/images/etched/protea_etching_dark.webp';
import tabOverviewWebp from '../assets/images/etched/tab_overview.webp';
import tabAccountsWebp from '../assets/images/etched/tab_accounts.webp';
import tabTransactionsWebp from '../assets/images/etched/tab_transactions.webp';
import tabBudgetsWebp from '../assets/images/etched/tab_budgets.webp';
import tabSecurityWebp from '../assets/images/etched/tab_security.webp';

/**
 * Renders pre-processed genuine 32-bit RGBA transparent watercolor illustrations
 * directly with zero white background flash in both light and dark modes.
 */
function TransparentPngImg({
  src,
  alt,
  className = '',
  eager = false,
  width = 120,
  height = 96,
  fallback,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  width?: number;
  height?: number;
  fallback: ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setFailed(true)}
      className={`pointer-events-none select-none object-contain dark:drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)] ${className}`}
    />
  );
}

/**
 * Dense Traditional South African Ndebele Geometric Beadwork Border Strip
 * Used as the vertical sidebar divider and rectangular horizontal brand ribbon.
 */
export function NdebeleBeadStrip({
  orientation = 'horizontal',
  className = '',
}: {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const patId = `ndebele-${orientation}-${uid}`;

  if (orientation === 'vertical') {
    return (
      <div
        aria-hidden="true"
        className={`w-[10px] shrink-0 overflow-hidden select-none border-x border-[#23211D]/85 dark:border-[#101512] ${className}`}
      >
        <svg className="w-full h-full" preserveAspectRatio="none">
          <defs>
            <pattern id={patId} width="10" height="20" patternUnits="userSpaceOnUse">
              <rect width="10" height="20" fill="#FBF7EE" />
              <polygon points="0,0 4.5,0 0,4.5" fill="#2B629E" />
              <polygon points="10,0 5.5,0 10,4.5" fill="#2B629E" />
              <polygon points="0,10 4.5,10 0,5.5" fill="#E5A93C" />
              <polygon points="10,10 5.5,10 10,5.5" fill="#E5A93C" />
              <polygon points="5,0.6 9.4,5 5,9.4 0.6,5" fill="#1F513F" stroke="#23211D" strokeWidth="0.7" />
              <polygon points="5,2.7 7.3,5 5,7.3 2.7,5" fill="#E5A93C" />
              <circle cx="5" cy="5" r="0.85" fill="#23211D" />
              <rect x="0" y="9.5" width="10" height="1" fill="#23211D" />
              <polygon points="0,10.5 4.5,10.5 0,15" fill="#1F513F" />
              <polygon points="10,10.5 5.5,10.5 10,15" fill="#1F513F" />
              <polygon points="0,20 4.5,20 0,15.5" fill="#E5A93C" />
              <polygon points="10,20 5.5,20 10,15.5" fill="#E5A93C" />
              <polygon points="5,10.6 9.4,15 5,19.4 0.6,15" fill="#C94A4A" stroke="#23211D" strokeWidth="0.7" />
              <polygon points="5,12.7 7.3,15 5,17.3 2.7,15" fill="#2B629E" />
              <circle cx="5" cy="15" r="0.9" fill="#FFFDF8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patId})`} />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`w-full h-[12px] rounded-[2px] overflow-hidden border border-[#23211D]/80 dark:border-[#5E513A] select-none shadow-[0_1px_0_rgba(255,255,255,0.6)] ${className}`}
    >
      <svg className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <pattern id={patId} width="24" height="12" patternUnits="userSpaceOnUse">
            <rect width="24" height="12" fill="#FBF7EE" />
            <rect y="0" width="24" height="1" fill="#23211D" />
            <rect y="11" width="24" height="1" fill="#23211D" />
            <polygon points="0,1 5,1 0,5.5" fill="#2B629E" />
            <polygon points="0,11 5,11 0,6.5" fill="#E5A93C" />
            <polygon points="12,1 7,1 12,5.5" fill="#E5A93C" />
            <polygon points="12,11 7,11 12,6.5" fill="#2B629E" />
            <polygon points="6,1.2 11.4,6 6,10.8 0.6,6" fill="#1F513F" stroke="#23211D" strokeWidth="0.7" />
            <polygon points="6,3.2 8.8,6 6,8.8 3.2,6" fill="#E5A93C" />
            <circle cx="6" cy="6" r="0.95" fill="#23211D" />
            <polygon points="12,1 13.6,6 12,11 10.4,6" fill="#23211D" />
            <polygon points="12,1 17,1 12,5.5" fill="#1F513F" />
            <polygon points="12,11 17,11 12,6.5" fill="#E5A93C" />
            <polygon points="24,1 19,1 24,5.5" fill="#E5A93C" />
            <polygon points="24,11 19,11 24,6.5" fill="#1F513F" />
            <polygon points="18,1.2 23.4,6 18,10.8 12.6,6" fill="#C94A4A" stroke="#23211D" strokeWidth="0.7" />
            <polygon points="18,3.2 20.8,6 18,8.8 15.2,6" fill="#2B629E" />
            <circle cx="18" cy="6" r="0.95" fill="#FFFDF8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patId})`} />
      </svg>
    </div>
  );
}

/**
 * Crisp Ndebele Geometric Beadwork L-Corner Bracket for editorial empty states
 */
export function NdebeleCornerBracket({
  corner = 'top-left',
  className = '',
}: {
  corner?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
}) {
  const rotationClass =
    corner === 'top-right'
      ? 'scale-x-[-1]'
      : corner === 'bottom-left'
        ? 'scale-y-[-1]'
        : corner === 'bottom-right'
          ? 'rotate-180'
          : '';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none w-24 h-20 ${rotationClass} ${className}`}
    >
      <div className="relative w-full h-full">
        <div className="absolute top-0 left-0 right-0 h-[8px]">
          <NdebeleBeadStrip orientation="horizontal" className="!h-[8px] !rounded-[1px]" />
        </div>
        <div className="absolute top-0 bottom-0 left-0 w-[8px]">
          <NdebeleBeadStrip orientation="vertical" className="!w-[8px] !h-full" />
        </div>
      </div>
    </div>
  );
}

export function HeaderBotanicalGarland({ className = '' }: { className?: string }) {
  return (
    <TransparentPngImg
      src={headerGarlandPng}
      alt=""
      eager
      className={className}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-full bg-gradient-to-r from-transparent via-[#1F513F]/15 to-transparent ${className}`}
        />
      }
    />
  );
}

export function ProteaCornerSprig({
  variant = 'top-left',
  className = '',
}: {
  variant?: 'top-left' | 'bottom-right' | 'top-right' | 'bottom-left' | 'soft-bg';
  className?: string;
}) {
  const orientationClass =
    variant === 'bottom-right'
      ? 'rotate-180'
      : variant === 'top-right'
        ? 'scale-x-[-1]'
        : variant === 'bottom-left'
          ? 'scale-y-[-1]'
          : variant === 'soft-bg'
            ? 'rotate-180 opacity-30'
            : '';

  return (
    <TransparentPngImg
      src={proteaSprigPng}
      alt=""
      width={144}
      height={112}
      className={`${orientationClass} ${className}`}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-full bg-[#CE5569]/15 ${orientationClass} ${className}`}
        />
      }
    />
  );
}

/**
 * Pre-baked Fine-Art Sepia-Gold Botanical Engraving Watermark (zero runtime <canvas> CPU cost)
 */
export function SidebarBotanicalWatermark({ className = '' }: { className?: string }) {
  const slots = [
    'absolute -left-16 top-0 w-44 h-36 -rotate-[52deg] opacity-[0.42] dark:opacity-[0.24]',
    'absolute -left-10 bottom-10 w-56 h-48 -rotate-[12deg] opacity-[0.52] dark:opacity-[0.3]',
    'absolute -right-12 -bottom-2 w-48 h-44 rotate-[16deg] -scale-x-100 opacity-[0.48] dark:opacity-[0.28]',
  ];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      {slots.map((slotClass, idx) => (
        <span key={idx}>
          <img
            src={proteaEtchingLightWebp}
            alt=""
            loading="eager"
            decoding="sync"
            draggable={false}
            className={`pointer-events-none select-none object-contain dark:hidden ${slotClass}`}
          />
          <img
            src={proteaEtchingDarkWebp}
            alt=""
            loading="eager"
            decoding="sync"
            draggable={false}
            className={`pointer-events-none select-none object-contain hidden dark:block ${slotClass}`}
          />
        </span>
      ))}
    </div>
  );
}

export type SidebarTabArtId =
  | 'overview'
  | 'accounts'
  | 'transactions'
  | 'budgets'
  | 'security';

const SIDEBAR_TAB_ART_MAP: Record<
  SidebarTabArtId,
  { src: string; scaleClass: string }
> = {
  overview: { src: tabOverviewWebp, scaleClass: 'scale-[1.12]' },
  accounts: { src: tabAccountsWebp, scaleClass: 'scale-[1.14]' },
  transactions: { src: tabTransactionsWebp, scaleClass: 'scale-[1.14]' },
  budgets: { src: tabBudgetsWebp, scaleClass: 'scale-[1.08]' },
  security: { src: tabSecurityWebp, scaleClass: 'scale-[1.12]' },
};

/**
 * Pre-baked South African Botanical & Wildlife Fine-Art Engraving rendered inside the active tab
 */
export function SidebarTabIllustration({
  tabId,
  active,
}: {
  tabId: SidebarTabArtId;
  active: boolean;
}) {
  if (!active) return null;
  const art = SIDEBAR_TAB_ART_MAP[tabId];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-1/2 -translate-y-1/2 right-1.5 w-[58px] h-[54px] flex items-center justify-center opacity-[0.58] transition-all duration-300"
    >
      <img
        src={art.src}
        alt=""
        decoding="async"
        draggable={false}
        className={`pointer-events-none select-none object-contain w-full h-full ${art.scaleClass}`}
      />
    </div>
  );
}

export function SidebarBrandEmblem({ className = '' }: { className?: string }) {
  return (
    <div className={`relative shrink-0 flex items-center justify-center ${className}`}>
      <TransparentPngImg
        src={finflowBrandLogoPng}
        alt="FinFlow sunbird and growth bars emblem"
        eager
        width={56}
        height={48}
        className="w-full h-full"
        fallback={
          <div
            aria-hidden="true"
            className="w-full h-full rounded-full bg-[#1F513F]/15"
          />
        }
      />
    </div>
  );
}

export function NdebeleDonutOrnament({
  className = '',
  eager = false,
}: {
  className?: string;
  eager?: boolean;
}) {
  return (
    <TransparentPngImg
      src={donutWreathPng}
      alt="Ndebele beadwork ring with peeking African Penguin and King Protea"
      eager={eager}
      className={className}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-full border-4 border-[#D4BF98] ${className}`}
        />
      }
    />
  );
}

export function AfricanPenguinProteaScene({ className = '' }: { className?: string }) {
  return (
    <TransparentPngImg
      src={penguinProteaPng}
      alt="Watercolor African Penguin beside blooming King Protea flowers"
      className={className}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-2xl bg-[var(--rv-surface)] border border-[var(--rv-border)] ${className}`}
        />
      }
    />
  );
}

export function PerchedSunbirdIllustration({
  flip = false,
  className = '',
}: {
  flip?: boolean;
  className?: string;
}) {
  return (
    <TransparentPngImg
      src={sunbirdBranchPng}
      alt="Watercolor Orange-Breasted South African Sunbird perched on a branch"
      className={`${flip ? '-scale-x-100' : ''} ${className}`}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-full bg-[#E5A93C]/15 ${className}`}
        />
      }
    />
  );
}

export function BouldersBeachPenguinsScene({ className = '' }: { className?: string }) {
  return (
    <TransparentPngImg
      src={bouldersPenguinsPng}
      alt="Two watercolor African Penguins standing on Boulders Beach coastal granite rocks"
      className={className}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-2xl bg-[var(--rv-surface)] border border-[var(--rv-border)] ${className}`}
        />
      }
    />
  );
}

export function CategorySugarbirdBasketScene({ className = '' }: { className?: string }) {
  return (
    <TransparentPngImg
      src={categorySugarbirdBasketWebp}
      alt="Watercolor Cape Sugarbird perched on a King Protea beside Strelitzia blossoms and an Ndebele woven basket"
      className={className}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-2xl bg-[var(--rv-surface)] border border-[var(--rv-border)] ${className}`}
        />
      }
    />
  );
}

export function SavingsGoalsPenguinSignpostScene({ className = '' }: { className?: string }) {
  return (
    <TransparentPngImg
      src={goalsPenguinsSignpostWebp}
      alt="Watercolor African Penguins at Boulders Beach beside a wooden signpost for Emergency Fund, Stokvel, Holiday, and Tax-Free goals"
      className={className}
      fallback={
        <div
          aria-hidden="true"
          className={`rounded-2xl bg-[var(--rv-surface)] border border-[var(--rv-border)] ${className}`}
        />
      }
    />
  );
}

export function UserSaShieldAvatar({ initials }: { initials: string }) {
  const uid = useId().replace(/:/g, '');
  const shieldClipId = `sa-shield-${uid}`;
  const shieldPath = 'M22 4.5 L35.5 8.5 V21.5 C35.5 30 29.5 35.8 22 39.5 C14.5 35.8 8.5 30 8.5 21.5 V8.5 Z';

  return (
    <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 44 44" className="w-10 h-10" aria-hidden="true">
        <defs>
          <clipPath id={shieldClipId}>
            <path d={shieldPath} />
          </clipPath>
        </defs>
        <circle cx="22" cy="22" r="20.5" fill="#FBF7EE" stroke="#CBB287" strokeWidth="1.6" />
        <g clipPath={`url(#${shieldClipId})`}>
          <rect x="7" y="4" width="30" height="17.5" fill="#C94A4A" />
          <rect x="7" y="21.5" width="30" height="19" fill="#235592" />
          <path d="M7 7 L20.5 18 H37 V25.5 H20.5 L7 36.5 Z" fill="#FFFDF8" />
          <path d="M7 9.6 L19.8 19.6 H37 V23.8 H19.8 L7 33.8 Z" fill="#1F513F" />
          <path d="M7 13 L17.6 21.7 L7 30.4 Z" fill="#E5A93C" />
          <path d="M7 15.8 L14.4 21.7 L7 27.6 Z" fill="#23211D" />
        </g>
        <path d={shieldPath} fill="none" stroke="#23211D" strokeWidth="1.35" strokeLinejoin="round" />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center font-display font-extrabold text-[10.5px] tracking-tight text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.95),0_0_3px_rgba(0,0,0,0.85)]"
      >
        {initials}
      </span>
    </div>
  );
}
