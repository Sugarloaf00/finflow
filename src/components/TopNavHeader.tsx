import { useEffect, useState } from 'react';
import { Moon, Sun, Lock, Cloud } from 'lucide-react';
import { RandVaultLogo } from './SouthAfricanArt';

interface TopNavHeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: (next: 'light' | 'dark') => void;
  onNavigateSection: (sectionId: string) => void;
  onLockVault: () => void;
  onOpenAddTx: () => void;
  isSignedIn: boolean;
  userDisplayName: string | null;
  onCloudAuthAction: () => void;
}

const NAV_ITEMS = [
  { id: 'accounts-overview', label: 'Overview' },
  { id: 'analytics-charts', label: 'Analytics' },
  { id: 'encrypted-ledger', label: 'Ledger' },
  { id: 'budgets-tfsa', label: 'Budgets & TFSA' },
  { id: 'security-vault', label: 'Security Vault' },
];

export function TopNavHeader({
  theme,
  onToggleTheme,
  onNavigateSection,
  onLockVault,
  onOpenAddTx,
  isSignedIn,
  userDisplayName,
  onCloudAuthAction,
}: TopNavHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = (id: string) => {
    setMenuOpen(false);
    onNavigateSection(id);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--rv-canvas)]/95 backdrop-blur-md border-b-2 border-[var(--rv-border)]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('top');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A73E8] rounded-lg"
          >
            <RandVaultLogo className="w-8 h-8 shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[var(--rv-ink)]">
              RandVault
            </span>
          </a>

          {/* Zone 2: 4 Clean Single-Line Text Nav Links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-[var(--rv-ink-muted)]"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                className="whitespace-nowrap shrink-0 py-1 hover:text-[var(--rv-ink)] border-b-2 border-transparent hover:border-[#007749] transition-colors duration-200"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: CSS Wrapped 2026 Theme Pill + Menu + Overlay Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Theme"
              className="inline-flex items-center rounded-full border-2 border-[var(--rv-border)] p-0.5 bg-[var(--rv-surface)]"
            >
              <button
                type="button"
                aria-label="Light mode"
                aria-pressed={theme === 'light'}
                onClick={() => onToggleTheme('light')}
                className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[#030507] text-white'
                    : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                }`}
              >
                <Sun className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label="Dark mode"
                aria-pressed={theme === 'dark'}
                onClick={() => onToggleTheme('dark')}
                className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[#FFB81C] text-[#030507]'
                    : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                }`}
              >
                <Moon className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="rv-fluid-menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full border-2 border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-sm font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] active:scale-[0.98] transition-transform duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Menu</span>
              <span
                aria-hidden="true"
                className={`inline-block font-mono-num text-base leading-none transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  menuOpen ? 'rotate-45' : 'rotate-0'
                }`}
              >
                +
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* CSS Wrapped 2026 Full-Screen Fluid Overlay Drawer */}
      {menuOpen && (
        <div
          id="rv-fluid-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 bg-[var(--rv-canvas)]/95 backdrop-blur-2xl flex flex-col justify-between p-6 sm:p-10"
        >
          <div className="max-w-[1320px] w-full mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <RandVaultLogo className="w-8 h-8" />
              <span className="font-display text-lg font-extrabold">RandVault</span>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-full border-2 border-[var(--rv-border)] font-bold text-sm hover:bg-[var(--rv-surface)] cursor-pointer"
            >
              <span>Close</span>
              <span aria-hidden="true" className="text-base leading-none">
                ×
              </span>
            </button>
          </div>

          <div className="max-w-[1320px] w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 items-center my-auto py-8">
            <div className="md:col-span-7 flex flex-col gap-3">
              {NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  style={{ transitionDelay: `${idx * 45}ms` }}
                  className="group text-left flex items-baseline gap-4 py-2 border-b border-[var(--rv-hairline)] hover:border-[var(--rv-border)] transition-all cursor-pointer"
                >
                  <span className="font-mono-num text-sm text-[var(--rv-ink-muted)]">
                    0{idx + 1}.
                  </span>
                  <span className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight group-hover:translate-x-2 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="md:col-span-5 rv-bezel-shell">
              <div className="rv-bezel-core p-6 space-y-4">
                <h2 className="font-display text-xl font-extrabold">Quick Vault Controls</h2>
                <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
                  Every ZAR transaction, bank balance, and note is encrypted in your browser using
                  AES-256-GCM before being saved locally or synced to your private Firestore vault.
                </p>
                <div className="flex flex-col gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAddTx();
                    }}
                    className="w-full py-3 px-5 rounded-full bg-[#007749] text-white font-bold text-sm hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    Log New ZAR Transaction
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onCloudAuthAction();
                    }}
                    className="w-full py-3 px-5 rounded-full border-2 border-[var(--rv-border)] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[var(--rv-surface)] cursor-pointer"
                  >
                    <Cloud className="w-4 h-4" strokeWidth={1.75} />
                    <span>
                      {isSignedIn
                        ? `Signed in (${userDisplayName ?? 'Cloud Vault'}) — Sign Out`
                        : 'Sign in with Google for Cloud Sync'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLockVault();
                    }}
                    className="w-full py-3 px-5 rounded-full border-2 border-[#DE3831] text-[#DE3831] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[var(--rv-red-soft)] cursor-pointer"
                  >
                    <Lock className="w-4 h-4" strokeWidth={1.75} />
                    <span>Lock Vault Now</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-[1320px] w-full mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--rv-ink-muted)]">
            <span>South African Rand (ZAR) · SARS FY 2026/27 · POPIA Zero-Knowledge Vault</span>
            <span className="font-mono-num">AES-256-GCM · PBKDF2-SHA256</span>
          </div>
        </div>
      )}
    </>
  );
}
