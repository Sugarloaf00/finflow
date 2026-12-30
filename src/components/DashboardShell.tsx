import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  Download,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  Settings,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  HeaderBotanicalGarland,
  NdebeleBeadStrip,
  SidebarBotanicalWatermark,
  SidebarBrandEmblem,
  SidebarTabIllustration,
} from './BotanicalIllustrations';
import { ProfileAvatarBadge, type ProfileAvatarId } from './ProfileAvatarPicker';
import { useI18n } from '../utils/i18n';

export type DashboardTab = 'overview' | 'accounts' | 'transactions' | 'budgets' | 'security';

interface DashboardShellProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  theme: 'light' | 'dark';
  onToggleTheme: (next: 'light' | 'dark') => void;
  userName: string;
  userEmail: string;
  avatarId: ProfileAvatarId;
  statusBanner: string | null;
  privacyBlur: boolean;
  onTogglePrivacyBlur: () => void;
  isDemoMode?: boolean;
  onExitDemoToSignUp?: () => void;
  onOpenAddTx: () => void;
  onOpenExport: () => void;
  onLockAndSignOut: () => void;
  children: ReactNode;
}

const SIDEBAR_ITEMS: {
  id: DashboardTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Home', shortLabel: 'Home', subtitle: 'Money overview', icon: LayoutDashboard },
  { id: 'accounts', label: 'My Banks', shortLabel: 'Banks', subtitle: 'Accounts & cards', icon: Wallet },
  { id: 'transactions', label: 'Spending', shortLabel: 'Spend', subtitle: 'Money in & out', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Budgets & Goals', shortLabel: 'Goals', subtitle: 'Limits & savings', icon: PiggyBank },
  { id: 'security', label: 'Settings', shortLabel: 'Settings', subtitle: 'Export & reset', icon: Settings },
];

const TAB_TITLES: Record<DashboardTab, { title: string; shortTitle: string; subtitle: string }> = {
  overview: { title: 'Home', shortTitle: 'Home', subtitle: 'Your South African money at a glance' },
  accounts: { title: 'My Banks', shortTitle: 'My Banks', subtitle: 'Keep all your SA bank accounts in one place' },
  transactions: { title: 'Money In & Out', shortTitle: 'Spending', subtitle: 'Every payment in and out' },
  budgets: { title: 'Budgets & Savings Goals', shortTitle: 'Budgets', subtitle: 'Set monthly limits and grow your savings' },
  security: { title: 'Settings & Backup', shortTitle: 'Settings', subtitle: 'Export your data, connect Google, or start fresh' },
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function DashboardShell({
  activeTab,
  onSelectTab,
  userName,
  userEmail,
  avatarId,
  statusBanner,
  privacyBlur,
  onTogglePrivacyBlur,
  onOpenAddTx,
  onOpenExport,
  onLockAndSignOut,
  children,
}: DashboardShellProps) {
  const { t, tx } = useI18n();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('finflow_sidebar_hidden') === '1';
    } catch {
      return false;
    }
  });
  const toggleSidebar = () => {
    setSidebarHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('finflow_sidebar_hidden', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosInstallHint, setShowIosInstallHint] = useState(false);
  const [installDismissed, setInstallDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('finflow_pwa_dismissed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (!isStandalone) {
        setInstallPrompt(e as BeforeInstallPromptEvent);
      }
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    const ua = window.navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    if (isIos && !isStandalone) {
      setShowIosInstallHint(true);
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const dismissInstallBanner = () => {
    setInstallDismissed(true);
    setInstallPrompt(null);
    setShowIosInstallHint(false);
    try {
      localStorage.setItem('finflow_pwa_dismissed', '1');
    } catch {
      // ignore
    }
  };

  const handleNavClick = (tab: DashboardTab) => {
    setMobileNavOpen(false);
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(() => onSelectTab(tab));
    } else {
      onSelectTab(tab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const translatedNav: Record<DashboardTab, { label: string; subtitle: string; title: string; shortTitle: string; pageSub: string }> = {
    overview: {
      label: t.navHome,
      subtitle: t.navHomeSub,
      title: t.titleHome,
      shortTitle: t.navHome,
      pageSub: t.subHome,
    },
    accounts: {
      label: t.navBanks,
      subtitle: t.navBanksSub,
      title: t.titleBanks,
      shortTitle: t.navBanks,
      pageSub: t.subBanks,
    },
    transactions: {
      label: t.navSpending,
      subtitle: t.navSpendingSub,
      title: t.titleSpending,
      shortTitle: t.navSpending,
      pageSub: t.subSpending,
    },
    budgets: {
      label: t.navBudgets,
      subtitle: t.navBudgetsSub,
      title: t.titleBudgets,
      shortTitle: t.navBudgets,
      pageSub: t.subBudgets,
    },
    security: {
      label: t.navSettings,
      subtitle: t.navSettingsSub,
      title: t.titleSettings,
      shortTitle: t.navSettings,
      pageSub: t.subSettings,
    },
  };

  const currentMeta = {
    title: translatedNav[activeTab].title ?? TAB_TITLES[activeTab].title,
    shortTitle: translatedNav[activeTab].shortTitle ?? TAB_TITLES[activeTab].shortTitle,
    subtitle: translatedNav[activeTab].pageSub ?? TAB_TITLES[activeTab].subtitle,
  };
  const initials = userName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarBody = () => (
    <div className="relative flex flex-col h-full justify-between px-4 py-4 gap-4 overflow-hidden">
      {/* Fine-art sepia-gold botanical King Protea engraving rising across lower-left sidebar */}
      <SidebarBotanicalWatermark className="absolute inset-x-0 bottom-20 h-[330px] z-0" />

      <div className="relative z-10 space-y-4">
        {/* FinFlow App Brand */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="group flex items-center gap-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] rounded-xl"
          >
            <SidebarBrandEmblem className="w-14 h-12 -ml-1.5" />
            <div>
              <span className="block font-display text-[20px] font-extrabold tracking-tight leading-none text-[var(--rv-ink)]">
                FinFlow
              </span>
              <div className="text-[11px] font-medium text-[var(--rv-ink-muted)] mt-1">
                {tx('Simple Money')}
              </div>
            </div>
          </button>

          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileNavOpen(false)}
            className="md:hidden w-8 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dense Traditional Ndebele Geometric Beadwork Ribbon */}
        <NdebeleBeadStrip orientation="horizontal" />

        {/* Sidebar Navigation Links */}
        <nav aria-label="Dashboard navigation" className="space-y-1 pt-0.5">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
                className={`group relative overflow-hidden w-full flex items-center gap-2.5 pl-3 py-2.5 rounded-[14px] border text-left transition-all duration-200 cursor-pointer ${
                  active
                    ? 'pr-[62px] bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72] shadow-[0_10px_20px_-10px_rgba(31,81,63,0.55)] dark:bg-[#235D48] dark:border-[#DDA234]'
                    : 'pr-3.5 bg-transparent text-[var(--rv-ink-muted)] border-transparent hover:bg-[var(--rv-surface-elevated)]/85 hover:text-[var(--rv-ink)] hover:border-[var(--rv-border)]/70'
                }`}
              >
                {active && <SidebarTabIllustration tabId={item.id} active />}
                <Icon className="relative z-10 w-4 h-4 shrink-0" strokeWidth={1.85} />
                <div className="relative z-10 min-w-0">
                  <div className="font-display text-[13.5px] font-bold leading-tight truncate">
                    {translatedNav[item.id]?.label ?? item.label}
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      active ? 'text-[#E7EFE9]/85' : 'text-[var(--rv-ink-muted)]'
                    }`}
                  >
                    {translatedNav[item.id]?.subtitle ?? item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Signed-in User Card with Custom South African Profile Avatar */}
      <div className="relative z-10 rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/95 p-3 space-y-2.5 shadow-[0_10px_22px_-14px_rgba(102,78,42,0.22)]">
        <div className="flex items-center gap-2.5">
          <ProfileAvatarBadge avatarId={avatarId} initials={initials} className="w-11 h-11" />
          <div className="min-w-0 flex-1">
            <div className="font-display text-[11.5px] font-extrabold tracking-[-0.01em] text-[var(--rv-ink)] truncate">
              {userName}
            </div>
            <div className="font-mono-num text-[10.5px] text-[var(--rv-ink-muted)] truncate">
              {userEmail}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLockAndSignOut}
          className="w-full h-9 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-canvas)] text-xs font-bold text-[var(--rv-ink)] inline-flex items-center justify-center gap-1.5 hover:border-[#C94A4A] hover:text-[#C94A4A] transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="ff-dash-enter min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex">
        {/* Collapsible Left Botanical Sidebar + Vertical Ndebele Beadwork Divider on md+ */}
        <div
          aria-hidden={sidebarHidden}
          className={`hidden md:block sticky top-0 h-[100dvh] shrink-0 z-40 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            sidebarHidden ? 'w-0' : 'md:w-[234px] lg:w-[258px]'
          }`}
        >
          <div
            className={`flex h-full md:w-[234px] lg:w-[258px] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              sidebarHidden
                ? '-translate-x-4 opacity-0 pointer-events-none'
                : 'translate-x-0 opacity-100'
            }`}
          >
            <aside className="md:w-56 lg:w-[248px] shrink-0 bg-[var(--rv-surface)] h-full overflow-y-auto">
              {renderSidebarBody()}
            </aside>
            <NdebeleBeadStrip orientation="vertical" className="h-full shrink-0" />
          </div>
        </div>

        {/* Phone Drawer Overlay (< md) */}
        {mobileNavOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile dashboard menu"
            className="fixed inset-0 z-50 md:hidden flex"
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-10 flex h-full max-w-[85vw]">
              <aside className="w-72 bg-[var(--rv-surface)] h-full overflow-y-auto">
                {renderSidebarBody()}
              </aside>
              <NdebeleBeadStrip orientation="vertical" className="h-full" />
            </div>
          </div>
        )}

        {/* Main Dashboard Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Botanical Parchment Top Utility Bar with Centered South African Floral Garland */}
          <header className="sticky top-0 z-30 h-[72px] bg-[var(--rv-canvas)]/95 backdrop-blur-md border-b border-[var(--rv-border)] px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2.5 sm:gap-4 overflow-visible">
            <div className="relative z-10 flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileNavOpen(true)}
                className="md:hidden w-9 h-9 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>

              <button
                type="button"
                data-testid="toggle-sidebar-btn"
                aria-label={sidebarHidden ? tx('Show side panel') : tx('Hide side panel')}
                aria-expanded={!sidebarHidden}
                title={sidebarHidden ? tx('Show side panel') : tx('Hide side panel')}
                onClick={toggleSidebar}
                className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] active:scale-[0.96] transition-all shrink-0 cursor-pointer"
              >
                {sidebarHidden ? (
                  <PanelLeftOpen className="w-4 h-4" strokeWidth={2} />
                ) : (
                  <PanelLeftClose className="w-4 h-4" strokeWidth={2} />
                )}
              </button>

              <SidebarBrandEmblem className="w-10 h-9 md:hidden" />

              <div className="min-w-0">
                <h1 className="font-display text-[15px] sm:text-lg font-extrabold tracking-tight truncate leading-tight text-[var(--rv-ink)]">
                  <span className="sm:hidden">{currentMeta.shortTitle}</span>
                  <span className="hidden sm:inline">{currentMeta.title}</span>
                </h1>
                <p className="hidden lg:block text-xs text-[var(--rv-ink-muted)] truncate">
                  {currentMeta.subtitle}
                </p>
              </div>
            </div>

            {/* Centered Watercolor Botanical Garland (King Proteas, Bird of Paradise & Sunbird) */}
            <div className="hidden xl:flex items-center justify-center pointer-events-none select-none flex-1 max-w-[490px] h-full overflow-hidden">
              <HeaderBotanicalGarland className="w-[480px] h-[142px] scale-[1.24] translate-y-1.5" />
            </div>

            <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                data-testid="privacy-blur-toggle"
                onClick={onTogglePrivacyBlur}
                aria-label={privacyBlur ? tx('Show balances') : tx('Hide balances')}
                title={privacyBlur ? tx('Show balances') : tx('Hide balances')}
                className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border-[1.5px] transition-all cursor-pointer shrink-0 ${
                  privacyBlur
                    ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72]'
                    : 'border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:bg-[var(--rv-surface)]'
                }`}
              >
                {privacyBlur ? (
                  <EyeOff className="w-4 h-4" strokeWidth={2.1} />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={2.1} />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenExport}
                aria-label="Export all data"
                className="inline-flex items-center justify-center gap-1.5 w-9 sm:w-auto sm:px-4 h-9 sm:h-10 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] active:scale-[0.98] transition-all shadow-[0_4px_12px_-6px_rgba(102,78,42,0.2)] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[var(--rv-ink-muted)]" strokeWidth={2.1} />
                <span className="hidden xl:inline">{t.exportData}</span>
                <span className="hidden sm:inline xl:hidden">{t.exportShort}</span>
              </button>

              <button
                type="button"
                onClick={onOpenAddTx}
                className="group inline-flex items-center gap-1.5 sm:gap-2.5 pl-3.5 sm:pl-4 pr-1 sm:pr-1.5 h-9 sm:h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.65)] cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">{t.addShort}</span>
                <span className="hidden sm:inline">{t.addEntry}</span>
                <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
                </span>
              </button>
            </div>
          </header>

          {statusBanner && (
            <div
              role="status"
              className="bg-[#1F513F] text-[#FFFDF8] text-xs font-display font-bold py-2 px-4 text-center border-b border-[#C9AA72]"
            >
              {statusBanner}
            </div>
          )}

          {/* Installable Mobile App Banner (Android Chrome prompt or iOS Add-to-Home-Screen hint) */}
          {!installDismissed && (installPrompt || showIosInstallHint) && (
            <div className="md:hidden bg-[var(--rv-surface)] border-b border-[var(--rv-border)] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[#1F513F] text-[#FFFDF8] inline-flex items-center justify-center shrink-0">
                  <Smartphone className="w-3.5 h-3.5" />
                </span>
                <p className="text-[var(--rv-ink)] leading-snug">
                  {installPrompt ? (
                    <span>
                      <strong>Install FinFlow</strong> for instant app access.
                    </span>
                  ) : (
                    <span>
                      Tap <strong>Share</strong> → <strong>Add to Home Screen</strong> to install FinFlow.
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {installPrompt && (
                  <button
                    type="button"
                    onClick={() => void handleInstallPwa()}
                    className="px-3 h-7 rounded-full bg-[#1F513F] text-[#FFFDF8] font-display font-bold text-[11px] cursor-pointer"
                  >
                    {tx('Install')}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Dismiss install banner"
                  onClick={dismissInstallBanner}
                  className="p-1 text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Active Dashboard View Canvas (padded for mobile bottom navigation bar) */}
          <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-7 py-4 md:py-5 pb-24 md:pb-6 rv-view-panel">
            {children}
          </main>
        </div>
      </div>

      {/* 3-Tap Mobile Quick-Add Floating Button (< md) */}
      <button
        type="button"
        onClick={onOpenAddTx}
        aria-label="Quick add spending or income"
        className="md:hidden fixed right-4 bottom-20 z-40 w-13 h-13 rounded-full bg-[#1F513F] text-[#FFFDF8] border-2 border-[#C9AA72] shadow-[0_12px_28px_-6px_rgba(31,81,63,0.65)] inline-flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
      >
        <Plus className="w-6 h-6 text-[#E4A93C]" strokeWidth={2.6} />
      </button>

      {/* Native-Feel Mobile Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--rv-surface-elevated)]/96 backdrop-blur-md border-t border-[var(--rv-border)] shadow-[0_-8px_24px_-12px_rgba(31,81,63,0.22)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
          {SIDEBAR_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-display font-bold transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                    : 'text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                }`}
              >
                <span
                  className={`w-9 h-7 rounded-full inline-flex items-center justify-center transition-colors ${
                    active ? 'bg-[#1F513F]/12 dark:bg-[#6EE7B7]/15' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.8} />
                </span>
                <span className="truncate">
                  {item.id === 'overview'
                    ? t.navHome
                    : item.id === 'accounts'
                      ? tx('Banks')
                      : item.id === 'transactions'
                        ? tx('Spend')
                        : item.id === 'budgets'
                          ? tx('Goals')
                          : t.navSettings}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
