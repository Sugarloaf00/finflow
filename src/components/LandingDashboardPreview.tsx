import { lazy, Suspense, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  Eye,
  EyeOff,
  LayoutDashboard,
  PiggyBank,
  Plus,
  Wallet,
} from 'lucide-react';
import type { ExpenseCategory, LedgerFilterState } from '../types/finance';
import { DEFAULT_SA_TAX_RULES } from '../config/saTaxRules';
import {
  calculateTfsaProgress,
  computePortfolioSummary,
  filterTransactions,
} from '../utils/finance';
import { computePaydayWindow, type PaydayCycleDay } from '../utils/paydayCycle';
import { useI18n } from '../utils/i18n';
import {
  LANDING_SHOWCASE_ACCOUNTS,
  LANDING_SHOWCASE_BILLS,
  LANDING_SHOWCASE_BUDGETS,
  LANDING_SHOWCASE_GOALS,
  LANDING_SHOWCASE_MONTH_KEY,
  LANDING_SHOWCASE_TRANSACTIONS,
  LANDING_SHOWCASE_USER,
} from '../data/landingShowcaseData';
import {
  HeaderBotanicalGarland,
  NdebeleBeadStrip,
  SidebarBotanicalWatermark,
  SidebarBrandEmblem,
  SidebarTabIllustration,
} from './BotanicalIllustrations';
import { DashboardOverviewView } from './DashboardOverviewView';
import type { DashboardTab } from './DashboardShell';
import { ProfileAvatarBadge } from './ProfileAvatarPicker';

const AccountsAndFocusgroup = lazy(() =>
  import('./AccountsAndFocusgroup').then((m) => ({ default: m.AccountsAndFocusgroup }))
);
const LedgerAndListbox = lazy(() =>
  import('./LedgerAndListbox').then((m) => ({ default: m.LedgerAndListbox }))
);
const BudgetsAndTfsa = lazy(() =>
  import('./BudgetsAndTfsa').then((m) => ({ default: m.BudgetsAndTfsa }))
);

interface LandingDashboardPreviewProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

const DEFAULT_PREVIEW_FILTERS: LedgerFilterState = {
  search: '',
  type: 'all',
  accountIds: [],
  categories: [],
  period: 'all',
  sortBy: 'date-desc',
};

export function LandingDashboardPreview({ onOpenAuth }: LandingDashboardPreviewProps) {
  const { t, tx } = useI18n();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(LANDING_SHOWCASE_MONTH_KEY);
  const [paydayDay, setPaydayDay] = useState<PaydayCycleDay>(25);
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [filters, setFilters] = useState<LedgerFilterState>(DEFAULT_PREVIEW_FILTERS);
  const [budgets, setBudgets] = useState(LANDING_SHOWCASE_BUDGETS);
  const [goals, setGoals] = useState(LANDING_SHOWCASE_GOALS);

  const paydayWindow = useMemo(
    () => computePaydayWindow(selectedMonthKey, paydayDay),
    [selectedMonthKey, paydayDay]
  );

  const summary = useMemo(
    () =>
      computePortfolioSummary(
        LANDING_SHOWCASE_ACCOUNTS,
        LANDING_SHOWCASE_TRANSACTIONS,
        budgets,
        selectedMonthKey
      ),
    [budgets, selectedMonthKey]
  );

  const tfsa = useMemo(
    () => calculateTfsaProgress(30000, 148600, DEFAULT_SA_TAX_RULES),
    []
  );

  const filteredTransactions = useMemo(
    () => filterTransactions(LANDING_SHOWCASE_TRANSACTIONS, filters),
    [filters]
  );

  const navItems: {
    id: DashboardTab;
    label: string;
    shortLabel: string;
    subtitle: string;
    pageTitle: string;
    pageSubtitle: string;
    icon: typeof LayoutDashboard;
  }[] = [
    {
      id: 'overview',
      label: t.navHome,
      shortLabel: t.navHome,
      subtitle: t.navHomeSub,
      pageTitle: t.titleHome,
      pageSubtitle: t.subHome,
      icon: LayoutDashboard,
    },
    {
      id: 'accounts',
      label: t.navBanks,
      shortLabel: tx('Banks'),
      subtitle: t.navBanksSub,
      pageTitle: t.titleBanks,
      pageSubtitle: t.subBanks,
      icon: Wallet,
    },
    {
      id: 'transactions',
      label: t.navSpending,
      shortLabel: tx('Spend'),
      subtitle: t.navSpendingSub,
      pageTitle: t.titleSpending,
      pageSubtitle: t.subSpending,
      icon: ArrowLeftRight,
    },
    {
      id: 'budgets',
      label: t.navBudgets,
      shortLabel: tx('Goals'),
      subtitle: t.navBudgetsSub,
      pageTitle: t.titleBudgets,
      pageSubtitle: t.subBudgets,
      icon: PiggyBank,
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];

  const handleFilterByCategory = (category: ExpenseCategory) => {
    setFilters({
      ...DEFAULT_PREVIEW_FILTERS,
      categories: [category],
    });
    setActiveTab('transactions');
  };

  const handleToggleAccountFilter = (accountId: string) => {
    setFilters((prev) => ({
      ...prev,
      accountIds: prev.accountIds.includes(accountId)
        ? prev.accountIds.filter((id) => id !== accountId)
        : [...prev.accountIds, accountId],
    }));
    setActiveTab('transactions');
  };

  const handleUpdateBudgetLimit = (budgetId: string, newLimit: number) => {
    setBudgets((prev) =>
      prev.map((b) => (b.id === budgetId ? { ...b, monthlyLimit: newLimit } : b))
    );
  };

  const handleContributeToGoal = (goalId: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g))
    );
  };

  return (
    <div
      data-testid="landing-dashboard-preview"
      className="max-w-[960px] mx-auto rv-bezel-shell shadow-[0_20px_46px_-20px_rgba(31,81,63,0.28)]"
    >
      <div className="rv-bezel-core overflow-hidden flex bg-[var(--rv-canvas)] text-[var(--rv-ink)] max-h-[470px] sm:max-h-[520px] lg:max-h-[540px]">
        {/* Exact FinFlow Left Botanical Sidebar + Vertical Ndebele Beadwork Divider (lg+) */}
        <aside
          aria-label="Dashboard preview navigation"
          className="hidden lg:flex shrink-0 bg-[var(--rv-surface)]"
        >
          <div className="relative w-[196px] flex flex-col justify-between px-3 py-3 gap-3 overflow-hidden">
            <SidebarBotanicalWatermark className="absolute inset-x-0 bottom-14 h-[260px] z-0" />

            <div className="relative z-10 space-y-2.5">
              {/* FinFlow Brand Header */}
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="group flex items-center gap-1.5 text-left px-0.5 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
              >
                <SidebarBrandEmblem className="w-10 h-8 -ml-0.5" />
                <div>
                  <span className="block font-display text-[15px] font-extrabold tracking-tight leading-none text-[var(--rv-ink)]">
                    FinFlow
                  </span>
                  <span className="block text-[10px] font-medium text-[var(--rv-ink-muted)] mt-0.5">
                    {tx('Simple Money')}
                  </span>
                </div>
              </button>

              <NdebeleBeadStrip orientation="horizontal" />

              {/* Exact Botanical Sidebar Navigation Links */}
              <nav aria-label="Dashboard views" className="space-y-1 pt-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`preview-nav-${item.id}`}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setActiveTab(item.id)}
                      className={`group relative overflow-hidden w-full flex items-center gap-2 pl-2.5 py-2 rounded-xl border text-left transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                        active
                          ? 'pr-[48px] bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72] shadow-[0_8px_16px_-10px_rgba(31,81,63,0.55)] dark:bg-[#235D48] dark:border-[#DDA234]'
                          : 'pr-2.5 bg-transparent text-[var(--rv-ink-muted)] border-transparent hover:bg-[var(--rv-surface-elevated)]/85 hover:text-[var(--rv-ink)] hover:border-[var(--rv-border)]/70'
                      }`}
                    >
                      {active && <SidebarTabIllustration tabId={item.id} active />}
                      <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                      <div className="relative z-10 min-w-0">
                        <div className="font-display text-[12px] font-bold leading-tight truncate">
                          {item.label}
                        </div>
                        <div
                          className={`text-[10px] truncate ${
                            active ? 'text-[#E7EFE9]/85' : 'text-[var(--rv-ink-muted)]'
                          }`}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Exact Signed-in User Card with Custom South African Profile Avatar */}
            <div className="relative z-10 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/95 p-2.5 space-y-2 shadow-[0_8px_18px_-14px_rgba(102,78,42,0.22)]">
              <div className="flex items-center gap-2">
                <ProfileAvatarBadge
                  avatarId={LANDING_SHOWCASE_USER.avatarId}
                  initials="LM"
                  className="w-8 h-8"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[11px] font-extrabold tracking-[-0.01em] text-[var(--rv-ink)] truncate">
                    {LANDING_SHOWCASE_USER.name}
                  </div>
                  <div className="font-mono-num text-[10px] text-[var(--rv-ink-muted)] truncate">
                    {LANDING_SHOWCASE_USER.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="w-full h-8 px-2.5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-[10.5px] font-display font-bold inline-flex items-center justify-center hover:bg-[#184132] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.startYourAccount}
              </button>
            </div>
          </div>

          <NdebeleBeadStrip orientation="vertical" className="h-full shrink-0" />
        </aside>

        {/* Main FinFlow Dashboard Column */}
        <div className="flex-1 min-w-0 flex flex-col bg-[var(--rv-canvas)] overflow-hidden">
          {/* Exact Botanical Parchment Top Utility Bar with Centered Floral Garland */}
          <div className="h-[54px] shrink-0 bg-[var(--rv-canvas)]/95 border-b border-[var(--rv-border)] px-3 sm:px-5 flex items-center justify-between gap-2 overflow-hidden">
            <div className="relative z-10 flex items-center gap-2 min-w-0">
              <SidebarBrandEmblem className="w-8 h-7 lg:hidden" />
              <div className="min-w-0">
                <div className="font-display text-[14px] sm:text-[15px] font-extrabold tracking-tight truncate leading-tight text-[var(--rv-ink)]">
                  {activeNav.pageTitle}
                </div>
                <div className="hidden sm:block text-[10.5px] text-[var(--rv-ink-muted)] truncate">
                  {activeNav.pageSubtitle}
                </div>
              </div>
            </div>

            <div className="hidden xl:flex items-center justify-center pointer-events-none select-none flex-1 max-w-[300px] h-full overflow-hidden">
              <HeaderBotanicalGarland className="w-[290px] h-[92px] scale-[1.16] translate-y-1" />
            </div>

            <div className="relative z-10 flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="preview-privacy-blur-btn"
                aria-pressed={privacyBlur}
                aria-label={privacyBlur ? tx('Show balances') : tx('Hide balances')}
                title={privacyBlur ? tx('Show balances') : tx('Hide balances')}
                onClick={() => setPrivacyBlur((prev) => !prev)}
                className={`inline-flex items-center justify-center w-8 h-8 rounded-full border-[1.5px] transition-all cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                  privacyBlur
                    ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72]'
                    : 'border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:bg-[var(--rv-surface)]'
                }`}
              >
                {privacyBlur ? (
                  <EyeOff className="w-3.5 h-3.5" strokeWidth={2.1} />
                ) : (
                  <Eye className="w-3.5 h-3.5" strokeWidth={2.1} />
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3 h-8 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[11px] font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] transition-all cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[var(--rv-ink-muted)]" strokeWidth={2.1} />
                <span>{t.exportShort}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="group inline-flex items-center gap-1.5 pl-2.5 sm:pl-3 pr-1 h-8 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-[11px] font-display font-bold hover:bg-[#184132] transition-all shadow-[0_6px_14px_-8px_rgba(31,81,63,0.65)] cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">{t.addShort}</span>
                <span className="hidden sm:inline">{t.addEntry}</span>
                <span className="w-5.5 h-5.5 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center">
                  <Plus className="w-3 h-3" strokeWidth={2.6} />
                </span>
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Tab Strip (< lg) */}
          <div className="lg:hidden shrink-0 border-b border-[var(--rv-hairline)] bg-[var(--rv-surface)]/80 px-2.5 py-1.5 flex items-center gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-full text-[11px] font-display font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                      : 'bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] border border-[var(--rv-border)]'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Genuine Coded Main Dashboard Canvas (Compact Scaled Scrollable Viewport) */}
          <div
            className={`flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 lg:p-5 ${privacyBlur ? 'ff-preview-blur' : ''}`}
          >
            <div className="sm:[zoom:0.84] lg:[zoom:0.78]">
            {activeTab === 'overview' && (
              <DashboardOverviewView
                userName={LANDING_SHOWCASE_USER.name}
                accounts={LANDING_SHOWCASE_ACCOUNTS}
                transactions={LANDING_SHOWCASE_TRANSACTIONS}
                goals={goals}
                summary={summary}
                tfsa={tfsa}
                selectedMonthKey={selectedMonthKey}
                currentMonthKey={LANDING_SHOWCASE_MONTH_KEY}
                paydayWindow={paydayWindow}
                onChangeSelectedMonth={setSelectedMonthKey}
                onNavigateTab={(tab) => {
                  if (tab === 'security') {
                    onOpenAuth('register');
                  } else {
                    setActiveTab(tab);
                  }
                }}
                onFilterByCategory={handleFilterByCategory}
                onOpenAddTx={() => onOpenAuth('register')}
                onOpenAddAccount={() => onOpenAuth('register')}
                onOpenAddGoal={() => onOpenAuth('register')}
                onOpenTerms={() => {}}
                hideTermsNotice
              />
            )}

            {activeTab !== 'overview' && (
              <Suspense
                fallback={
                  <div className="py-14 text-center text-xs font-display font-bold text-[var(--rv-ink-muted)]">
                    FinFlow…
                  </div>
                }
              >
                {activeTab === 'accounts' && (
                  <AccountsAndFocusgroup
                    accounts={LANDING_SHOWCASE_ACCOUNTS}
                    summary={summary}
                    tfsa={tfsa}
                    filters={filters}
                    onToggleAccountFilter={handleToggleAccountFilter}
                    onDeleteAccount={() => onOpenAuth('register')}
                    onOpenAddAccount={() => onOpenAuth('register')}
                    onOpenAddTx={() => onOpenAuth('register')}
                    onOpenExport={() => onOpenAuth('register')}
                  />
                )}

                {activeTab === 'transactions' && (
                  <LedgerAndListbox
                    accounts={LANDING_SHOWCASE_ACCOUNTS}
                    transactions={filteredTransactions}
                    envelopes={[]}
                    recurringBills={LANDING_SHOWCASE_BILLS}
                    filters={filters}
                    onUpdateFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
                    onResetFilters={() => setFilters(DEFAULT_PREVIEW_FILTERS)}
                    onDeleteTransaction={() => onOpenAuth('register')}
                    onOpenAddTx={() => onOpenAuth('register')}
                    onOpenImportCsv={() => onOpenAuth('register')}
                    onOpenAddRecurring={() => onOpenAuth('register')}
                    onMarkBillPaid={() => onOpenAuth('register')}
                  />
                )}

                {activeTab === 'budgets' && (
                  <BudgetsAndTfsa
                    budgets={budgets}
                    categoryBreakdown={summary.categoryBreakdown}
                    tfsa={tfsa}
                    goals={goals}
                    saTaxRules={DEFAULT_SA_TAX_RULES}
                    taxRulesSource="bundled"
                    selectedMonthKey={selectedMonthKey}
                    paydayDay={paydayDay}
                    onChangePaydayDay={setPaydayDay}
                    onOpenPaydayRoutine={() => onOpenAuth('register')}
                    onUpdateBudgetLimit={handleUpdateBudgetLimit}
                    onContributeToGoal={handleContributeToGoal}
                    onOpenAddGoal={() => onOpenAuth('register')}
                  />
                )}
              </Suspense>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
