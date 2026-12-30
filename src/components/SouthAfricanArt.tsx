import type { SouthAfricanBankCode } from '../types/finance';
import finflowBrandLogoPng from '../assets/images/finflow_brand_logo.png';
import fnbLogo from '../assets/banks/fnb.png';
import capitecLogo from '../assets/banks/capitec.png';
import standardLogo from '../assets/banks/standard.png';
import absaLogo from '../assets/banks/absa.png';
import nedbankLogo from '../assets/banks/nedbank.png';
import discoveryLogo from '../assets/banks/discovery.png';
import tymebankLogo from '../assets/banks/tymebank.png';
import easyequitiesLogo from '../assets/banks/easyequities.png';

export function RandVaultLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <img
      src={finflowBrandLogoPng}
      alt="FinFlow King Protea crest logo"
      decoding="async"
      className={`ff-logo-mark select-none object-contain ${className}`}
      draggable={false}
    />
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

const BANK_LOGO_MAP: Record<SouthAfricanBankCode, { src: string; label: string }> = {
  fnb: { src: fnbLogo, label: 'FNB' },
  capitec: { src: capitecLogo, label: 'Capitec' },
  standard: { src: standardLogo, label: 'Standard Bank' },
  absa: { src: absaLogo, label: 'Absa' },
  nedbank: { src: nedbankLogo, label: 'Nedbank' },
  discovery: { src: discoveryLogo, label: 'Discovery Bank' },
  tymebank: { src: tymebankLogo, label: 'TymeBank' },
  easyequities: { src: easyequitiesLogo, label: 'EasyEquities' },
};

/**
 * Official South African bank logos bundled locally for instant Retina rendering
 */
export function BankBadgeIcon({
  bank,
  className = 'w-9 h-9',
  eager = false,
}: {
  bank: SouthAfricanBankCode;
  className?: string;
  eager?: boolean;
}) {
  const info = BANK_LOGO_MAP[bank];

  return (
    <img
      src={info.src}
      alt={info.label}
      title={info.label}
      width={36}
      height={36}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      draggable={false}
      className={`rounded-xl object-cover bg-white border border-[var(--rv-border)]/75 shadow-xs select-none shrink-0 ${className}`}
    />
  );
}
