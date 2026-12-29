import { useEffect, useRef, useState } from 'react';
import { Check, Mail, MessageCircle, Phone, Volume2, VolumeX } from 'lucide-react';
import { LANGUAGE_OPTIONS, useI18n, type LanguageOption } from '../utils/i18n';

interface TopRightLanguageSupportProps {
  /** 'floating' sits in the top-right corner of full-bleed screens (Login/Sign Up); 'inline' sits inside top nav bars */
  variant?: 'floating' | 'inline';
  /** Hide the text "Help & Support" label on narrow dashboard headers if space is tight */
  showSupportLink?: boolean;
  /** Optional Cape morning Hadeda & Table Bay sound toggle on the Login screen */
  soundControl?: {
    enabled: boolean;
    onToggle: () => void;
  };
  onOpenTerms?: () => void;
}

/** Crisp vector flag icon so Windows/Linux browsers never render fallback two-letter country text */
function RegionFlagIcon({ flag, className = 'w-4 h-3' }: { flag: LanguageOption['flag']; className?: string }) {
  if (flag === 'PT') {
    return (
      <svg viewBox="0 0 24 16" aria-hidden="true" className={`${className} rounded-[2px] shrink-0 shadow-[0_0_0_0.6px_rgba(35,33,29,0.22)]`}>
        <rect width="10" height="16" fill="#046A38" />
        <rect x="10" width="14" height="16" fill="#DA291C" />
        <circle cx="10" cy="8" r="3.1" fill="#FFE900" />
      </svg>
    );
  }
  if (flag === 'FR') {
    return (
      <svg viewBox="0 0 24 16" aria-hidden="true" className={`${className} rounded-[2px] shrink-0 shadow-[0_0_0_0.6px_rgba(35,33,29,0.22)]`}>
        <rect width="8" height="16" fill="#002395" />
        <rect x="8" width="8" height="16" fill="#FFFFFF" />
        <rect x="16" width="8" height="16" fill="#ED2939" />
      </svg>
    );
  }
  // Default: Official South African Y-Flag
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" className={`${className} rounded-[2px] shrink-0 shadow-[0_0_0_0.6px_rgba(35,33,29,0.22)]`}>
      <rect width="24" height="8" fill="#E03C31" />
      <rect y="8" width="24" height="8" fill="#001489" />
      {/* White fimbriation */}
      <path d="M0,0 L10.5,8 L0,16 M9.5,6.2 L24,6.2 L24,9.8 L9.5,9.8" fill="none" stroke="#FFFFFF" strokeWidth="3.8" />
      {/* Green Y */}
      <path d="M0,0 L10.2,8 L0,16 M8.6,8 L24,8" fill="none" stroke="#007749" strokeWidth="2.5" />
      {/* Black hoist triangle with gold border */}
      <polygon points="0,2.2 7.2,8 0,13.8" fill="#FFB81C" />
      <polygon points="0,3.5 5.6,8 0,12.5" fill="#111315" />
    </svg>
  );
}

export function TopRightLanguageSupport({
  variant = 'floating',
  showSupportLink = true,
  soundControl,
  onOpenTerms,
}: TopRightLanguageSupportProps) {
  const { lang, option, t, setLanguage } = useI18n();
  const [openMenu, setOpenMenu] = useState<'lang' | 'support' | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  const wrapperClass =
    variant === 'floating'
      ? 'fixed top-3.5 right-4 sm:top-5 sm:right-7 z-30 flex items-center gap-4 sm:gap-5'
      : 'relative z-30 inline-flex items-center gap-3 sm:gap-4';

  return (
    <div ref={rootRef} data-testid="top-right-lang-support" className={wrapperClass}>
      {/* Optional Cape Morning Hadeda & Surf Sound Toggle */}
      {soundControl && (
        <button
          type="button"
          data-testid="hadeda-sound-toggle"
          aria-pressed={soundControl.enabled}
          aria-label={
            soundControl.enabled
              ? 'Mute Hadeda and Table Bay sound'
              : 'Play Hadeda Ibis and Table Bay morning sound'
          }
          title={
            soundControl.enabled
              ? 'Mute Hadeda & Cape morning sound'
              : 'Hear Hadeda Ibis & Table Bay sound'
          }
          onClick={soundControl.onToggle}
          className={`inline-flex items-center justify-center w-7 h-7 rounded-full border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
            soundControl.enabled
              ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72]'
              : 'border-[var(--rv-border)]/80 bg-[var(--rv-surface)]/70 text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:bg-[var(--rv-surface)]'
          }`}
        >
          {soundControl.enabled ? (
            <Volume2 className="w-3.5 h-3.5" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
        </button>
      )}

      {/* Language Switcher: [SA Flag] EN | ZA */}
      <div className="relative">
        <button
          type="button"
          data-testid="language-switcher-btn"
          aria-label={t.languageMenuLabel}
          aria-expanded={openMenu === 'lang'}
          aria-haspopup="listbox"
          onClick={() => setOpenMenu((prev) => (prev === 'lang' ? null : 'lang'))}
          className="inline-flex items-center gap-1.5 py-1.5 px-2 rounded-lg text-xs transition-colors hover:bg-[var(--rv-surface)]/80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
        >
          <RegionFlagIcon flag={option.flag} className="w-[17px] h-[11.5px]" />
          <span className="font-display font-bold tracking-tight text-[var(--rv-ink)]">
            {option.codeLabel}
          </span>
          <span aria-hidden="true" className="h-3.5 w-[1px] bg-[var(--rv-ink)]/28 mx-0.5" />
          <span className="font-display font-medium text-[var(--rv-ink-muted)]">
            {option.regionLabel}
          </span>
        </button>

        {openMenu === 'lang' && (
          <div
            role="listbox"
            aria-label={t.languageMenuLabel}
            data-testid="language-switcher-menu"
            className="absolute right-0 mt-1.5 w-52 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] p-1.5 shadow-[0_18px_38px_-14px_rgba(35,33,29,0.28)] z-50"
          >
            <div className="px-2.5 py-1 text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] border-b border-[var(--rv-hairline)] mb-1">
              {t.languageMenuLabel}
            </div>
            <div className="max-h-64 overflow-y-auto space-y-0.5">
              {LANGUAGE_OPTIONS.map((item) => {
                const active = item.code === lang;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="option"
                    aria-selected={active}
                    data-testid={`lang-option-${item.code}`}
                    onClick={() => {
                      setLanguage(item.code);
                      setOpenMenu(null);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E2EFE7] dark:bg-[#1F513F]/40 text-[#1F513F] dark:text-[#6EE7B7] font-bold'
                        : 'text-[var(--rv-ink)] hover:bg-[var(--rv-surface)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <RegionFlagIcon flag={item.flag} className="w-4 h-[11px]" />
                      <span className="truncate">{item.nativeName}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0 font-mono-num text-[10.5px] text-[var(--rv-ink-muted)]">
                      <span>
                        {item.codeLabel} | {item.regionLabel}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Help & Support Link + Direct Contact Popover */}
      {showSupportLink && (
        <div className="relative">
          <button
            type="button"
            data-testid="help-support-btn"
            aria-expanded={openMenu === 'support'}
            onClick={() => setOpenMenu((prev) => (prev === 'support' ? null : 'support'))}
            className="py-1.5 px-1.5 rounded-lg text-xs font-display font-medium text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
          >
            {t.helpAndSupport}
          </button>

          {openMenu === 'support' && (
            <div
              role="dialog"
              aria-label={t.supportTitle}
              data-testid="help-support-popover"
              className="absolute right-0 mt-1.5 w-68 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] p-3.5 shadow-[0_18px_38px_-14px_rgba(35,33,29,0.28)] space-y-2.5 z-50"
            >
              <div>
                <div className="font-display text-xs font-bold text-[var(--rv-ink)]">
                  {t.supportTitle}
                </div>
                <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug mt-0.5">
                  {t.supportSubtitle}
                </p>
              </div>

              <div className="space-y-1.5 pt-0.5">
                <a
                  href="https://wa.me/27815349663"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpenMenu(null)}
                  className="w-full h-9 px-3 rounded-xl bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-semibold flex items-center gap-2 hover:bg-[#184132] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#E4A93C] shrink-0" />
                  <span>{t.whatsappSupport}</span>
                </a>

                <a
                  href="tel:+27815349663"
                  onClick={() => setOpenMenu(null)}
                  className="w-full h-8.5 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-semibold text-[var(--rv-ink)] flex items-center gap-2 hover:border-[#1F513F] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                  <span>{t.callSupport}</span>
                </a>

                <a
                  href="mailto:Heinrichvandermerwe40@gmail.com?subject=FinFlow%20Support"
                  onClick={() => setOpenMenu(null)}
                  className="w-full h-8.5 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-semibold text-[var(--rv-ink)] flex items-center gap-2 hover:border-[#1F513F] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                  <span>{t.emailSupport}</span>
                </a>
              </div>

              {onOpenTerms && (
                <div className="pt-1.5 border-t border-[var(--rv-hairline)] text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenTerms();
                    }}
                    className="text-[10.5px] font-display font-semibold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] underline cursor-pointer"
                  >
                    {t.termsAndConditions}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
