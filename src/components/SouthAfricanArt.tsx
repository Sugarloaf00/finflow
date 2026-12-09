import { useId } from 'react';
import type { SouthAfricanBankCode } from '../types/finance';

export function RandVaultLogo({ className = 'w-9 h-9' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `ff-bg-${uid}`;
  const glowId = `ff-glow-${uid}`;
  const warmGlowId = `ff-warm-${uid}`;
  const rimId = `ff-rim-${uid}`;
  const emeraldId = `ff-emerald-${uid}`;
  const goldId = `ff-gold-${uid}`;
  const facetId = `ff-facet-${uid}`;
  const clipId = `ff-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`ff-logo-mark select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Deep obsidian-emerald hardware tile base */}
        <linearGradient id={bgId} x1="6" y1="4" x2="42" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0E2E23" />
          <stop offset="55%" stopColor="#071813" />
          <stop offset="100%" stopColor="#040A08" />
        </linearGradient>

        {/* Ambient emerald aurora top-right */}
        <radialGradient id={glowId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(35 12) rotate(130) scale(26)">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.42" />
          <stop offset="60%" stopColor="#007749" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#007749" stopOpacity="0" />
        </radialGradient>

        {/* Subtle Krugerrand warmth bottom-right */}
        <radialGradient id={warmGlowId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 34) rotate(-45) scale(18)">
          <stop offset="0%" stopColor="#FFB81C" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFB81C" stopOpacity="0" />
        </radialGradient>

        {/* Machined bevel rim */}
        <linearGradient id={rimId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.52" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#FFD15C" stopOpacity="0.48" />
        </linearGradient>

        {/* Upper sweeping Protea-Emerald ribbon */}
        <linearGradient id={emeraldId} x1="12" y1="36" x2="36" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#007749" />
          <stop offset="52%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </linearGradient>

        {/* Lower interlocking Krugerrand-Gold flow ribbon */}
        <linearGradient id={goldId} x1="18" y1="29" x2="35" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="50%" stopColor="#FFB81C" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>

        {/* Precision diamond facet */}
        <linearGradient id={facetId} x1="27" y1="29" x2="35" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>

        <clipPath id={clipId}>
          <rect x="2" y="2" width="44" height="44" rx="13" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Base machined squircle */}
        <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${bgId})`} />
        <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${glowId})`} />
        <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${warmGlowId})`} />

        {/* Subtle geometric contour lines for depth */}
        <path
          d="M2 31C11 29.5 18.5 34.5 28 38.5C35.5 41.5 41.5 40.5 46 38"
          stroke="#FFFFFF"
          strokeOpacity="0.06"
          strokeWidth="1.25"
        />
        <path
          d="M2 16C12 13 21 9.5 31 6.5C37.5 4.5 42.5 5 46 6.5"
          stroke="#6EE7B7"
          strokeOpacity="0.08"
          strokeWidth="1"
        />

        {/* Ribbon 1: Kinetic Folded Emerald Stem + Sweeping Upper Current ("F" crown) */}
        <path
          d="M12.5 35.8V21.2C12.5 14.9 17.3 11.4 24.4 11.4H35.8C36.6 11.4 37.1 12.3 36.6 13.0L34.0 16.7C33.5 17.4 32.7 17.8 31.8 17.8H23.6C20.6 17.8 19.0 19.3 19.0 22.1V33.1C19.0 34.1 18.4 35.0 17.4 35.4L13.9 36.8C13.1 37.1 12.5 36.6 12.5 35.8Z"
          fill={`url(#${emeraldId})`}
        />

        {/* Origami fold shadow where stem meets upper sweep */}
        <path
          d="M19.0 23.8V21.8C19.0 19.3 20.5 17.8 23.3 17.8H19.8C17.0 17.8 15.2 19.5 15.2 22.3V25.5L19.0 23.8Z"
          fill="#03120D"
          fillOpacity="0.32"
        />

        {/* Subtle crisp specular edge along top crest */}
        <path
          d="M14.2 19.2C14.8 15.2 18.3 12.7 24.3 12.7H34.5"
          stroke="#ECFDF5"
          strokeOpacity="0.45"
          strokeWidth="1.15"
          strokeLinecap="round"
        />

        {/* Ribbon 2: Interlocking Krugerrand-Gold Flow Wave (middle bar of "F") */}
        <path
          d="M19.0 24.4C22.2 22.7 26.6 21.8 33.4 21.8C34.2 21.8 34.7 22.7 34.2 23.4L31.9 26.7C31.4 27.4 30.6 27.8 29.7 27.8H24.6C22.0 27.8 20.3 28.4 19.0 29.6V24.4Z"
          fill={`url(#${goldId})`}
        />

        {/* Specular highlight on gold wave */}
        <path
          d="M20.4 25.0C23.4 23.6 27.1 23.0 32.3 23.0"
          stroke="#FFFBEB"
          strokeOpacity="0.55"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Element 3: Sculpted Protea-Gold Diamond Prism (balances bottom-right silhouette) */}
        <path
          d="M31.2 29.9L32.6 32.1L34.8 33.5L32.6 34.9L31.2 37.1L29.8 34.9L27.6 33.5L29.8 32.1L31.2 29.9Z"
          fill={`url(#${facetId})`}
        />

        {/* Animated diagonal glass sheen on hover */}
        <rect
          className="ff-logo-sheen"
          x="-22"
          y="-6"
          width="16"
          height="64"
          rx="4"
          fill="#FFFFFF"
          fillOpacity="0.16"
          transform="rotate(24 0 0)"
        />
      </g>

      {/* Crisp machined outer border + inner bevel highlight */}
      <rect
        x="2.65"
        y="2.65"
        width="42.7"
        height="42.7"
        rx="12.35"
        stroke={`url(#${rimId})`}
        strokeWidth="1.3"
      />
    </svg>
  );
}

export const FinFlowLogo = RandVaultLogo;

export function FinFlowWordmark({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass =
    size === 'lg'
      ? 'text-[1.65rem]'
      : size === 'sm'
        ? 'text-base'
        : 'text-[1.2rem]';

  return (
    <span
      className={`font-display font-extrabold tracking-[-0.035em] leading-none select-none inline-flex items-baseline ${sizeClass} ${className}`}
    >
      <span className="text-[var(--rv-ink)]">Fin</span>
      <span className="text-[#007749] dark:text-[#34D399]">Flow</span>
    </span>
  );
}


/**
 * Randi — Cheerful bold-outlined South African mascot inspired by CSS Wrapped 2026's "Handy"
 * Renders a Krugerrand / Protea character that reflects vault lock state.
 */
export function RandiMascot({
  locked = false,
  className = 'w-44 h-44',
}: {
  locked?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={locked ? 'Randi mascot guarding locked RandVault' : 'Randi mascot waving hello'}
    >
      <defs>
        <pattern id="rvDotGold" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.4" fill="#B45309" fillOpacity="0.28" />
        </pattern>
        <pattern id="rvDotGreen" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.4" fill="#064E3B" fillOpacity="0.28" />
        </pattern>
      </defs>

      {/* Ground shadow ellipse */}
      <ellipse cx="110" cy="196" rx="54" ry="8" fill="#030507" fillOpacity="0.16" />

      {/* Protea crown petals behind head */}
      <path
        d="M66 64L52 30L86 48L110 18L134 48L168 30L154 64Z"
        fill="#FFB81C"
        stroke="#030507"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M66 64L52 30L86 48L110 18L134 48L168 30L154 64Z" fill="url(#rvDotGold)" />

      {/* Feet */}
      <path
        d="M84 166V184C84 189 72 192 66 192H96V166H84Z"
        fill="#FFFFFF"
        stroke="#030507"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M124 166V192H154C148 192 136 189 136 184V166H124Z"
        fill="#FFFFFF"
        stroke="#030507"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Main Coin/Shield Body */}
      <rect
        x="48"
        y="52"
        width="124"
        height="118"
        rx="42"
        fill="#FFFFFF"
        stroke="#030507"
        strokeWidth="4.5"
      />

      {/* Inner SA Emerald Rim */}
      <rect
        x="58"
        y="62"
        width="104"
        height="98"
        rx="34"
        fill={locked ? '#FEE2E2' : '#DCFCE7'}
        stroke="#030507"
        strokeWidth="2.5"
      />
      <rect
        x="58"
        y="62"
        width="104"
        height="98"
        rx="34"
        fill="url(#rvDotGreen)"
      />

      {/* Expressive Eyes (CSS Wrapped 2026 pill eyes) */}
      <rect x="88" y="92" width="11" height="24" rx="5.5" fill="#030507" />
      <rect x="121" y="92" width="11" height="24" rx="5.5" fill="#030507" />
      <circle cx="91.5" cy="98" r="2.2" fill="#FFFFFF" />
      <circle cx="124.5" cy="98" r="2.2" fill="#FFFFFF" />

      {/* Smile or Vault-Lock expression */}
      {locked ? (
        <rect x="98" y="130" width="24" height="6" rx="3" fill="#030507" />
      ) : (
        <path
          d="M95 128C101 138 119 138 125 128"
          stroke="#030507"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      )}

      {/* Left waving hand or Shield */}
      <path
        d="M48 112C30 108 20 92 26 78C32 66 44 74 48 86"
        fill="#FFFFFF"
        stroke="#030507"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right Rand Coin / Padlock badge */}
      <g transform="translate(154, 98)">
        <circle cx="24" cy="24" r="24" fill={locked ? '#DE3831' : '#FFB81C'} stroke="#030507" strokeWidth="4" />
        {locked ? (
          <>
            <path d="M17 22V17C17 13 20 10 24 10C28 10 31 13 31 17V22" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="14" y="21" width="20" height="14" rx="3" fill="#FFFFFF" stroke="#030507" strokeWidth="2.5" />
          </>
        ) : (
          <text
            x="24"
            y="32"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="24"
            fill="#030507"
          >
            R
          </text>
        )}
      </g>
    </svg>
  );
}

/**
 * Table Mountain & Cape Town geometric editorial artwork for Stacked Deck Card 1
 */
export function TableMountainIllustration({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Sun disc */}
      <circle cx="282" cy="54" r="28" fill="#FFB81C" stroke="#030507" strokeWidth="3.5" />
      {/* Geometric clouds */}
      <rect x="34" y="34" width="66" height="18" rx="9" fill="#FFFFFF" stroke="#030507" strokeWidth="3" />
      <rect x="190" y="26" width="52" height="16" rx="8" fill="#FFFFFF" stroke="#030507" strokeWidth="3" />

      {/* Table Mountain iconic flat silhouette + Lion's Head + Devil's Peak */}
      <path
        d="M16 178L68 92L98 118L128 84H242L272 122L306 78L348 178H16Z"
        fill="#FFFFFF"
        stroke="#030507"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Emerald slope facet */}
      <path
        d="M128 84H242L262 178H106L128 84Z"
        fill="#DCFCE7"
        stroke="#030507"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Cable car line & cabin */}
      <line x1="158" y1="84" x2="106" y2="148" stroke="#030507" strokeWidth="2.5" strokeDasharray="5 4" />
      <rect x="122" y="108" width="22" height="15" rx="4" fill="#DE3831" stroke="#030507" strokeWidth="2.5" />

      {/* Floating ZAR Cashflow Isometric Bar */}
      <g transform="translate(42, 138)">
        <rect x="0" y="0" width="276" height="44" rx="14" fill="#1A73E8" stroke="#030507" strokeWidth="3.5" />
        <rect x="14" y="12" width="164" height="20" rx="10" fill="#FFFFFF" stroke="#030507" strokeWidth="2.5" />
        <rect x="14" y="12" width="112" height="20" rx="10" fill="#FFB81C" stroke="#030507" strokeWidth="2.5" />
        <circle cx="246" cy="22" r="11" fill="#34A853" stroke="#030507" strokeWidth="2.5" />
      </g>
    </svg>
  );
}

/**
 * King Protea & Ndebele Geometry illustration for Stacked Deck Card 2 (Budgets & TFSA)
 */
export function KingProteaIllustration({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ndebele geometric border strip */}
      <g transform="translate(26, 22)">
        <rect x="0" y="0" width="96" height="24" rx="4" fill="#FFFFFF" stroke="#030507" strokeWidth="3" />
        <polygon points="10,20 22,4 34,20" fill="#DE3831" stroke="#030507" strokeWidth="2" />
        <polygon points="38,20 50,4 62,20" fill="#007749" stroke="#030507" strokeWidth="2" />
        <polygon points="66,20 78,4 90,20" fill="#1A73E8" stroke="#030507" strokeWidth="2" />
      </g>

      {/* Stylized King Protea Blossom */}
      <g transform="translate(180, 122)">
        {/* Outer petals */}
        <path d="M-74 20L-92 -42L-34 -18L-52 -78L0 -36L52 -78L34 -18L92 -42L74 20Z" fill="#DE3831" stroke="#030507" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Inner crown */}
        <path d="M-50 20L-58 -26L-18 -8L0 -56L18 -8L58 -26L50 20Z" fill="#FFFFFF" stroke="#030507" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Calyx cup */}
        <path d="M-58 18C-54 58 -28 74 0 74C28 74 54 58 58 18H-58Z" fill="#007749" stroke="#030507" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Stem leaves */}
        <path d="M-26 68L-72 52L-42 82Z" fill="#34A853" stroke="#030507" strokeWidth="3" strokeLinejoin="round" />
        <path d="M26 68L72 52L42 82Z" fill="#34A853" stroke="#030507" strokeWidth="3" strokeLinejoin="round" />
        {/* Golden Rand center */}
        <circle cx="0" cy="44" r="16" fill="#FFB81C" stroke="#030507" strokeWidth="3" />
        <text x="0" y="50" textAnchor="middle" fontFamily="Plus Jakarta Sans" fontWeight="800" fontSize="16" fill="#030507">R</text>
      </g>

      {/* TFSA Pill tag */}
      <g transform="translate(248, 24)">
        <rect x="0" y="0" width="88" height="32" rx="16" fill="#FFFFFF" stroke="#030507" strokeWidth="3" />
        <text x="44" y="21" textAnchor="middle" fontFamily="JetBrains Mono" fontWeight="700" fontSize="13" fill="#030507">
          R36k TFSA
        </text>
      </g>
    </svg>
  );
}

/**
 * Bank-Level AES-256-GCM Isometric Vault Illustration for Stacked Deck Card 3
 */
export function VaultShieldIllustration({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Cipher grid lines */}
      <rect x="28" y="26" width="112" height="30" rx="8" fill="#FFFFFF" stroke="#030507" strokeWidth="3" />
      <text x="40" y="46" fontFamily="JetBrains Mono" fontWeight="700" fontSize="12" fill="#030507">
        AES-256-GCM
      </text>

      <rect x="220" y="162" width="116" height="30" rx="8" fill="#FFB81C" stroke="#030507" strokeWidth="3" />
      <text x="232" y="182" fontFamily="JetBrains Mono" fontWeight="700" fontSize="12" fill="#030507">
        PBKDF2 310k
      </text>

      {/* Central Bank Vault Door */}
      <g transform="translate(180, 110)">
        <rect x="-64" y="-64" width="128" height="128" rx="28" fill="#FFFFFF" stroke="#030507" strokeWidth="4" />
        <circle cx="0" cy="0" r="42" fill="#030507" />
        <circle cx="0" cy="0" r="32" fill="#34A853" stroke="#FFFFFF" strokeWidth="3" />
        {/* Vault wheel spokes */}
        <line x1="-22" y1="0" x2="22" y2="0" stroke="#030507" strokeWidth="5" strokeLinecap="round" />
        <line x1="0" y1="-22" x2="0" y2="22" stroke="#030507" strokeWidth="5" strokeLinecap="round" />
        <circle cx="0" cy="0" r="10" fill="#FFB81C" stroke="#030507" strokeWidth="3" />
        {/* Hinges */}
        <rect x="-74" y="-36" width="14" height="22" rx="4" fill="#FFB81C" stroke="#030507" strokeWidth="3" />
        <rect x="-74" y="14" width="14" height="22" rx="4" fill="#FFB81C" stroke="#030507" strokeWidth="3" />
      </g>

      {/* Lock shackle accent */}
      <circle cx="300" cy="56" r="22" fill="#FFFFFF" stroke="#030507" strokeWidth="3" />
      <path d="M293 55V51C293 47 296 44 300 44C304 44 307 47 307 51V55" stroke="#030507" strokeWidth="3" strokeLinecap="round" />
      <rect x="290" y="54" width="20" height="13" rx="3" fill="#1A73E8" stroke="#030507" strokeWidth="2.5" />
    </svg>
  );
}

/**
 * Interactive Ledger & Listbox Vector Illustration for Stacked Deck Card 4
 */
export function LedgerCardsIllustration({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Back card */}
      <rect x="52" y="26" width="256" height="150" rx="18" fill="#FFB81C" stroke="#030507" strokeWidth="3.5" />
      {/* Front ledger card */}
      <rect x="38" y="42" width="256" height="150" rx="18" fill="#FFFFFF" stroke="#030507" strokeWidth="3.5" />
      {/* Rows */}
      <rect x="56" y="64" width="110" height="16" rx="6" fill="#030507" />
      <rect x="210" y="64" width="66" height="16" rx="6" fill="#34A853" stroke="#030507" strokeWidth="2" />

      <rect x="56" y="96" width="136" height="14" rx="6" fill="#E5E7EB" stroke="#030507" strokeWidth="2" />
      <rect x="210" y="96" width="66" height="14" rx="6" fill="#FEE2E2" stroke="#030507" strokeWidth="2" />

      <rect x="56" y="124" width="120" height="14" rx="6" fill="#E5E7EB" stroke="#030507" strokeWidth="2" />
      <rect x="210" y="124" width="66" height="14" rx="6" fill="#DBEAFE" stroke="#030507" strokeWidth="2" />

      <rect x="56" y="152" width="90" height="18" rx="9" fill="#007749" stroke="#030507" strokeWidth="2.5" />
      <circle cx="294" cy="144" r="24" fill="#DE3831" stroke="#030507" strokeWidth="3.5" />
      <path d="M285 144L291 150L304 137" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Custom crisp SVG monograms for major South African banks
 */
export function BankBadgeIcon({
  bank,
  className = 'w-9 h-9',
}: {
  bank: SouthAfricanBankCode;
  className?: string;
}) {
  const palette: Record<SouthAfricanBankCode, { bg: string; fg: string; abbr: string }> = {
    fnb: { bg: '#00969E', fg: '#FFFFFF', abbr: 'FNB' },
    capitec: { bg: '#00486D', fg: '#FFFFFF', abbr: 'CAP' },
    standard: { bg: '#0033A1', fg: '#FFFFFF', abbr: 'SB' },
    absa: { bg: '#AF144B', fg: '#FFFFFF', abbr: 'ABSA' },
    nedbank: { bg: '#006341', fg: '#FFFFFF', abbr: 'NED' },
    discovery: { bg: '#1E293B', fg: '#FFB81C', abbr: 'DSC' },
    tymebank: { bg: '#FFB81C', fg: '#030507', abbr: 'TYME' },
    easyequities: { bg: '#E11D48', fg: '#FFFFFF', abbr: 'EE' },
  };
  const info = palette[bank];

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        fill={info.bg}
        stroke="#030507"
        strokeWidth="2.5"
      />
      <text
        x="20"
        y="24"
        textAnchor="middle"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontWeight="800"
        fontSize={info.abbr.length > 3 ? '9.5' : '11.5'}
        fill={info.fg}
      >
        {info.abbr}
      </text>
    </svg>
  );
}
