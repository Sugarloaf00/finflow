import { useMemo, useState } from 'react';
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
import { DEFAULT_SA_TAX_RULES } from '../config/saTaxRules';
import {
  BANK_LABELS,
  calculateTfsaProgress,
  computePortfolioSummary,
  formatZAR,
} from '../utils/finance';
import { buildCategoryDonutSegments, buildMonthlyCashflowSeries } from '../utils/charts';
import { useI18n } from '../utils/i18n';
import {
  LANDING_SHOWCASE_ACCOUNTS,
  LANDING_SHOWCASE_BUDGETS,
  LANDING_SHOWCASE_GOALS,
  LANDING_SHOWCASE_MONTH_KEY,
  LANDING_SHOWCASE_TRANSACTIONS,
  LANDING_SHOWCASE_USER,
} from '../data/landingShowcaseData';
import {
  HeaderBotanicalGarland,
  NdebeleBeadStrip,
  NdebeleDonutOrnament,
  SidebarBotanicalWatermark,
  SidebarBrandEmblem,
  SidebarTabIllustration,
} from './BotanicalIllustrations';
import type { DashboardTab } from './DashboardShell';
import { ProfileAvatarBadge } from './ProfileAvatarPicker';
import { BankBadgeIcon } from './SouthAfricanArt';

interface LandingDashboardPreviewProps {
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

type PreviewTab = Exclude<DashboardTab, 'security'>;

export function LandingDashboardPreview({ onOpenAuth }: LandingDashboardPreviewProps) {
  const { t, tx, tCategory, tMonth } = useI18n();
  const [activeTab, setActiveTab] = useState<PreviewTab>('overview');
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [activeCategoryIdx, setActiveCategoryIdx] = useState(0);
  const [mobileChartPane, setMobileChartPane] = useState<'cashflow' | 'donut'>('cashflow');

  const summary = useMemo(
    () =>
      computePortfolioSummary(
        LANDING_SHOWCASE_ACCOUNTS,
        LANDING_SHOWCASE_TRANSACTIONS,
        LANDING_SHOWCASE_BUDGETS,
        LANDING_SHOWCASE_MONTH_KEY
      ),
    []
  );

  const tfsa = useMemo(() => calculateTfsaProgress(30000, 148600, DEFAULT_SA_TAX_RULES), []);

  const cashflowSeries = useMemo(
    () =>
      buildMonthlyCashflowSeries(
        LANDING_SHOWCASE_TRANSACTIONS,
        summary.netWorth,
        LANDING_SHOWCASE_MONTH_KEY,
        6
      ),
    [summary.netWorth]
  );

  const donutRadius = 60;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const donutSegments = useMemo(
    () => buildCategoryDonutSegments(summary.categoryBreakdown, donutCircumference).segments,
    [summary.categoryBreakdown, donutCircumference]
  );

  const maxBarValue = useMemo(
    () => Math.max(1, ...cashflowSeries.flatMap((pt) => [pt.income, pt.expenses])),
    [cashflowSeries]
  );

  const focusedSegment = donutSegments[activeCategoryIdx] ?? donutSegments[0] ?? null;

  const navItems: {
    id: PreviewTab;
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

  const kpis = [
    {
      testId: 'kpi-total-balance',
      label: t.kpiTotalBalance,
      value: formatZAR(summary.netWorth),
      desktopSub: t.kpiTotalBalanceDebtSub,
      mobileSub: tx('All accounts ({count})', { count: LANDING_SHOWCASE_ACCOUNTS.length }),
      barColor: 'bg-[#1F513F]',
    },
    {
      testId: 'kpi-money-in-month-',
      label: t.kpiMoneyIn,
      value: formatZAR(summary.monthlyIncome),
      desktopSub: t.kpiMoneyInSub,
      mobileSub: tMonth(LANDING_SHOWCASE_MONTH_KEY, true),
      barColor: 'bg-[#DDA234]',
    },
    {
      testId: 'kpi-money-out-month-',
      label: t.kpiMoneyOut,
      value: formatZAR(summary.monthlyExpenses),
      desktopSub: `${t.kpiLeftOver}: ${formatZAR(summary.monthlyCashflow)}`,
      mobileSub: `${t.kpiLeftOver}: ${formatZAR(summary.monthlyCashflow, { compact: true })}`,
      barColor: 'bg-[#D65572]',
    },
    {
      testId: 'kpi-tax-free-left',
      label: t.kpiTaxFreeLeft,
      value: formatZAR(tfsa.annualRemaining),
      desktopSub: `${tfsa.annualPercent}% / ${formatZAR(tfsa.annualLimit)}`,
      mobileSub: `${tfsa.annualPercent}% / ${formatZAR(tfsa.annualLimit, { compact: true })}`,
      barColor: 'bg-[#2B629E]',
    },
  ];

  const recentRows = LANDING_SHOWCASE_TRANSACTIONS.slice(0, 5);

  return (
    <div
      data-testid="landing-dashboard-preview"
      className="max-w-[1040px] mx-auto rv-bezel-shell shadow-[0_24px_54px_-22px_rgba(31,81,63,0.28)]"
    >
      <div className="rv-bezel-core overflow-hidden flex bg-[var(--rv-canvas)] text-[var(--rv-ink)]">
        {/* Exact FinFlow Left Botanical Sidebar + Vertical Ndebele Beadwork Divider (lg+) */}
        <aside
          aria-label="Dashboard snapshot navigation"
          className="hidden lg:flex shrink-0 bg-[var(--rv-surface)]"
        >
          <div className="relative w-[212px] flex flex-col justify-between px-3.5 py-4 gap-4 overflow-hidden">
            <SidebarBotanicalWatermark className="absolute inset-x-0 bottom-14 h-[270px] z-0" />

            <div className="relative z-10 space-y-3.5">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className="group flex items-center gap-2 text-left px-0.5 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F]"
              >
                <SidebarBrandEmblem className="w-11 h-9 -ml-0.5" />
                <div>
                  <span className="block font-display text-base font-extrabold tracking-tight leading-none text-[var(--rv-ink)]">
                    FinFlow
                  </span>
                  <span className="block text-[11px] font-medium text-[var(--rv-ink-muted)] mt-0.5">
                    {tx('Simple Money')}
                  </span>
                </div>
              </button>

              <NdebeleBeadStrip orientation="horizontal" />

              <nav aria-label="Dashboard snapshot views" className="space-y-1.5 pt-0.5">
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
                      className={`group relative overflow-hidden w-full flex items-center gap-2.5 pl-3 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                        active
                          ? 'pr-[50px] bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72] shadow-[0_8px_16px_-10px_rgba(31,81,63,0.55)] dark:bg-[#235D48] dark:border-[#DDA234]'
                          : 'pr-3 bg-transparent text-[var(--rv-ink-muted)] border-transparent hover:bg-[var(--rv-surface-elevated)]/85 hover:text-[var(--rv-ink)] hover:border-[var(--rv-border)]/70'
                      }`}
                    >
                      {active && <SidebarTabIllustration tabId={item.id} active />}
                      <Icon className="relative z-10 w-4 h-4 shrink-0" strokeWidth={1.85} />
                      <div className="relative z-10 min-w-0">
                        <div className="font-display text-[12.5px] font-bold leading-tight truncate">
                          {item.label}
                        </div>
                        <div
                          className={`text-[11px] truncate ${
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

            <div className="relative z-10 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)]/95 p-3 space-y-2.5 shadow-[0_8px_18px_-14px_rgba(102,78,42,0.22)]">
              <div className="flex items-center gap-2.5">
                <ProfileAvatarBadge
                  avatarId={LANDING_SHOWCASE_USER.avatarId}
                  initials="LM"
                  className="w-9 h-9"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[11.5px] font-extrabold tracking-[-0.01em] text-[var(--rv-ink)] truncate">
                    {LANDING_SHOWCASE_USER.name}
                  </div>
                  <div className="font-mono-num text-[10.5px] text-[var(--rv-ink-muted)] truncate">
                    {LANDING_SHOWCASE_USER.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="w-full h-8 px-3 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-[11px] font-display font-bold inline-flex items-center justify-center hover:bg-[#184132] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.startYourAccount}
              </button>
            </div>
          </div>

          <NdebeleBeadStrip orientation="vertical" className="h-full shrink-0" />
        </aside>

        {/* Main Snapshot Column — Airy, Zero Scrollbars, Responsive */}
        <div className="flex-1 min-w-0 flex flex-col bg-[var(--rv-canvas)] overflow-hidden">
          {/* Exact FinFlow Botanical Top Header */}
          <div className="h-[58px] shrink-0 bg-[var(--rv-canvas)]/95 border-b border-[var(--rv-border)] px-4 sm:px-6 flex items-center justify-between gap-2 overflow-hidden">
            <div className="relative z-10 flex items-center gap-2.5 min-w-0">
              <SidebarBrandEmblem className="w-8 h-7 lg:hidden" />
              <div className="min-w-0">
                <div className="font-display text-[14.5px] sm:text-base font-extrabold tracking-tight truncate leading-tight text-[var(--rv-ink)]">
                  {activeNav.pageTitle}
                </div>
                <div className="hidden sm:block text-[11px] text-[var(--rv-ink-muted)] truncate">
                  {activeNav.pageSubtitle}
                </div>
              </div>
            </div>

            <div className="hidden xl:flex items-center justify-center pointer-events-none select-none flex-1 max-w-[310px] h-full overflow-hidden">
              <HeaderBotanicalGarland className="w-[300px] h-[94px] scale-[1.16] translate-y-1" />
            </div>

            <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                data-testid="preview-privacy-blur-btn"
                aria-pressed={privacyBlur}
                aria-label={privacyBlur ? tx('Show balances') : tx('Hide balances')}
                title={privacyBlur ? tx('Show balances') : tx('Hide balances')}
                onClick={() => setPrivacyBlur((prev) => !prev)}
                className={`inline-flex items-center justify-center w-8.5 h-8.5 rounded-full border-[1.5px] transition-all cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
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
                className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 h-8.5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[11px] font-display font-bold text-[var(--rv-ink)] hover:bg-[var(--rv-surface)] transition-all cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[var(--rv-ink-muted)]" strokeWidth={2.1} />
                <span>{t.exportShort}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-1.5 pl-3 pr-1 h-8.5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-[11px] font-display font-bold hover:bg-[#184132] transition-all shadow-[0_6px_14px_-8px_rgba(31,81,63,0.65)] cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">{t.addShort}</span>
                <span className="hidden sm:inline">{t.addEntry}</span>
                <span className="w-6 h-6 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center">
                  <Plus className="w-3 h-3" strokeWidth={2.6} />
                </span>
              </button>
            </div>
          </div>

          {/* Mobile/Tablet Equal-Grid Tab Bar (< lg) — Never Cramped or Truncated */}
          <div className="lg:hidden border-b border-[var(--rv-hairline)] bg-[var(--rv-surface)]/80 px-3 py-2 grid grid-cols-4 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center justify-center gap-1 px-2 h-9 rounded-full text-[11px] font-display font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72]'
                      : 'bg-[var(--rv-surface-elevated)] text-[var(--rv-ink-muted)] border border-[var(--rv-border)]'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Snapshot Body — Generous Padding & Clean Proportions */}
          <div className={`p-4 sm:p-5 lg:p-6 space-y-4 sm:space-y-5 ${privacyBlur ? 'ff-preview-blur' : ''}`}>
            {activeTab === 'overview' && (
              <>
                {/* Snapshot Greeting & 4 Exact Colored-Bar KPI Bezel Cards */}
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                        {t.greeting}, Lerato
                      </div>
                      <div className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[var(--rv-ink)]">
                        {t.moneySnapshot}
                      </div>
                    </div>

                    {/* Mobile-only Chart Switcher so Mobile Doesn't Stack 2 Tall Charts Vertically */}
                    <div
                      role="group"
                      aria-label="Mobile chart toggle"
                      className="md:hidden inline-flex p-0.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)]"
                    >
                      {(
                        [
                          { id: 'cashflow', label: tx('Cashflow') },
                          { id: 'donut', label: tx('Categories') },
                        ] as const
                      ).map((pane) => {
                        const active = mobileChartPane === pane.id;
                        return (
                          <button
                            key={pane.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setMobileChartPane(pane.id)}
                            className={`px-2.5 h-7 rounded-full text-[11px] font-display font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1F513F] text-[#FFFDF8]'
                                : 'text-[var(--rv-ink-muted)]'
                            }`}
                          >
                            {pane.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
                    {kpis.map((kpi) => (
                      <div key={kpi.testId} className="rv-bezel-shell">
                        <div className="rv-bezel-core overflow-hidden h-full flex flex-col">
                          <div className={`h-1.5 w-full ${kpi.barColor}`} />
                          <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-1">
                            <div className="text-[11px] font-display font-bold text-[var(--rv-ink-muted)] leading-snug">
                              {kpi.label}
                            </div>
                            <div
                              data-testid={kpi.testId}
                              className="font-mono-num text-[14.5px] sm:text-base font-extrabold tracking-tight text-[var(--rv-ink)] whitespace-nowrap"
                            >
                              {kpi.value}
                            </div>
                            <div className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">
                              <span className="sm:hidden">{kpi.mobileSub}</span>
                              <span className="hidden sm:inline">{kpi.desktopSub}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual Snapshot Row: Side-by-Side on md+, Clean Toggleable Single Card on Mobile */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4">
                  {/* Left: Money In vs Money Out Bezel Card */}
                  <div
                    className={`md:col-span-7 rv-bezel-shell ${
                      mobileChartPane === 'donut' ? 'hidden md:block' : 'block'
                    }`}
                  >
                    <div className="rv-bezel-core p-4 sm:p-5 h-full flex flex-col justify-between gap-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-display text-sm sm:text-[15px] font-extrabold text-[var(--rv-ink)]">
                            {tx('Money in vs money out')}
                          </div>
                          <div className="text-[11px] font-mono-num text-[var(--rv-ink-muted)] mt-0.5">
                            {tMonth(cashflowSeries[0]?.monthKey ?? '2026-07', false)} –{' '}
                            {tMonth(LANDING_SHOWCASE_MONTH_KEY, true)}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#1F513F]/10 text-[#1F513F] dark:text-[#6EE7B7] font-mono-num text-[11px] font-bold">
                          {tx('Saved {pct}% ({amount} kept)', {
                            pct: summary.savingsRatePercent,
                            amount: formatZAR(summary.monthlyCashflow, { compact: true }),
                          })}
                        </span>
                      </div>

                      <div className="relative h-[142px] sm:h-[154px] flex items-end justify-between gap-2.5 pt-3 px-1.5 border-b border-[var(--rv-hairline)]">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-[52%] border-t border-dashed border-[#C88A22]/70"
                        />
                        {cashflowSeries.map((pt) => {
                          const inH = Math.max(12, Math.round((pt.income / maxBarValue) * 100));
                          const outH = Math.max(10, Math.round((pt.expenses / maxBarValue) * 100));
                          const isCurrent = pt.monthKey === LANDING_SHOWCASE_MONTH_KEY;
                          return (
                            <div
                              key={pt.monthKey}
                              className="flex-1 flex flex-col items-center justify-end h-full"
                            >
                              <div className="w-full h-full flex items-end justify-center gap-1 sm:gap-1.5">
                                <span
                                  style={{ height: `${inH}%` }}
                                  className="w-3 sm:w-3.5 rounded-t-md bg-[#2C6E54]"
                                />
                                <span
                                  style={{ height: `${outH}%` }}
                                  className={`w-3 sm:w-3.5 rounded-t-md ${
                                    isCurrent ? 'bg-[#DDA234]' : 'bg-[#D65572]'
                                  }`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between px-1.5 text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
                        {cashflowSeries.map((pt) => (
                          <span
                            key={pt.monthKey}
                            className={`flex-1 text-center ${
                              pt.monthKey === LANDING_SHOWCASE_MONTH_KEY
                                ? 'font-bold text-[#1F513F] dark:text-[#6EE7B7]'
                                : ''
                            }`}
                          >
                            {tMonth(pt.monthKey, false)}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2.5 border-t border-[var(--rv-hairline)] flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-3.5">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rv-ink)]">
                            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#2C6E54]" />
                            {tx('Money in')}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rv-ink)]">
                            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#D65572]" />
                            {tx('Money out')}
                          </span>
                        </div>
                        <span className="font-mono-num text-[var(--rv-ink-muted)]">
                          {tx('Showing {month}', {
                            month: tMonth(LANDING_SHOWCASE_MONTH_KEY, true),
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Exact Ndebele-Framed Penguin Donut Card */}
                  <div
                    className={`md:col-span-5 rv-ndebele-frame ${
                      mobileChartPane === 'cashflow' ? 'hidden md:block' : 'block'
                    }`}
                  >
                    <div className="bg-[var(--rv-surface-elevated)] rounded-[calc(1.25rem-5.5px)] p-4 sm:p-4.5 h-full flex flex-col justify-between gap-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="font-display text-sm sm:text-[15px] font-extrabold text-[var(--rv-ink)]">
                          {tx('Where your money goes')}
                        </div>
                        <span className="font-mono-num text-[11px] font-bold text-[var(--rv-ink)] whitespace-nowrap">
                          {formatZAR(summary.monthlyExpenses)}
                        </span>
                      </div>

                      <div className="flex items-center justify-center my-auto py-0.5">
                        <div
                          data-testid="where-money-goes-donut"
                          className="relative w-[192px] h-[192px] shrink-0 flex items-center justify-center"
                        >
                          <NdebeleDonutOrnament eager className="absolute inset-0 w-full h-full z-0" />
                          <svg
                            viewBox="0 0 144 144"
                            role="img"
                            aria-label="Category spend distribution ring chart"
                            className="relative z-10 w-[120px] h-[120px] -rotate-90"
                          >
                            <circle
                              cx="72"
                              cy="72"
                              r={donutRadius}
                              fill="var(--rv-surface-elevated)"
                              stroke="var(--rv-hairline)"
                              strokeWidth="8"
                            />
                            {donutSegments.map((seg, idx) => (
                              <circle
                                key={seg.category}
                                cx="72"
                                cy="72"
                                r={donutRadius}
                                fill="none"
                                stroke={seg.color}
                                strokeWidth={idx === activeCategoryIdx ? 9.5 : 7.5}
                                strokeDasharray={`${Math.max(0, seg.dashLength - 2)} ${donutCircumference}`}
                                strokeDashoffset={seg.dashOffset}
                                onMouseEnter={() => setActiveCategoryIdx(idx)}
                                onClick={() => setActiveCategoryIdx(idx)}
                                className="cursor-pointer transition-all duration-150"
                              />
                            ))}
                            <circle
                              cx="72"
                              cy="72"
                              r={donutRadius - 6}
                              fill="var(--rv-surface-elevated)"
                              pointerEvents="none"
                            />
                          </svg>

                          {/* Cleanly Sized Inner Readout With Generous Clearance Inside Ring */}
                          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center pointer-events-none">
                            <div className="w-[82px] flex flex-col items-center justify-center">
                              <span className="w-full text-[9.5px] font-display font-semibold leading-tight text-[var(--rv-ink-muted)] truncate">
                                {focusedSegment ? tCategory(focusedSegment.category) : ''}
                              </span>
                              <span className="font-mono-num text-[14px] font-extrabold text-[var(--rv-ink)] leading-tight mt-0.5">
                                {focusedSegment
                                  ? formatZAR(focusedSegment.spent, { compact: true })
                                  : formatZAR(0)}
                              </span>
                              {focusedSegment && (
                                <span className="font-mono-num text-[10px] font-bold text-[#1F513F] dark:text-[#6EE7B7] mt-0.5">
                                  {focusedSegment.sharePercent}%
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        {donutSegments.slice(0, 3).map((seg, idx) => (
                          <button
                            key={seg.category}
                            type="button"
                            onMouseEnter={() => setActiveCategoryIdx(idx)}
                            onClick={() => setActiveCategoryIdx(idx)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer ${
                              idx === activeCategoryIdx
                                ? 'bg-[var(--rv-surface)] font-bold'
                                : 'hover:bg-[var(--rv-surface)]/60'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: seg.color }}
                              />
                              <span className="truncate text-[var(--rv-ink)]">
                                {tCategory(seg.category)}
                              </span>
                            </span>
                            <span className="font-mono-num text-[var(--rv-ink-muted)] shrink-0">
                              {seg.sharePercent}%
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'accounts' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-base font-extrabold text-[var(--rv-ink)]">
                    {tx('My Banks & Cards')}
                  </div>
                  <span className="font-mono-num text-xs font-bold text-[#1F513F] dark:text-[#6EE7B7] whitespace-nowrap">
                    {t.kpiTotalBalance}: {formatZAR(summary.netWorth)}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {LANDING_SHOWCASE_ACCOUNTS.map((acc) => {
                    const bar =
                      acc.accentColor === 'gold'
                        ? 'bg-[#DDA234]'
                        : acc.accentColor === 'blue'
                          ? 'bg-[#2B629E]'
                          : acc.accentColor === 'red'
                            ? 'bg-[#D65572]'
                            : 'bg-[#1F513F]';
                    return (
                      <div key={acc.id} className="rv-bezel-shell">
                        <div className="rv-bezel-core overflow-hidden">
                          <div className={`h-1.5 w-full ${bar}`} />
                          <div className="p-3.5 space-y-2.5">
                            <div className="flex items-center gap-2.5">
                              <BankBadgeIcon bank={acc.bank} className="w-8 h-8 shrink-0" />
                              <div className="min-w-0">
                                <div className="font-display text-xs font-extrabold text-[var(--rv-ink)] truncate">
                                  {acc.name}
                                </div>
                                <div className="text-[11px] text-[var(--rv-ink-muted)] truncate">
                                  {BANK_LABELS[acc.bank]} · •••• {acc.last4}
                                </div>
                              </div>
                            </div>
                            <div className="pt-2 border-t border-[var(--rv-hairline)] flex items-baseline justify-between gap-2">
                              <span className="text-[11px] text-[var(--rv-ink-muted)]">
                                {acc.balance < 0 ? tx('Amount Owed') : tx('Current Balance')}
                              </span>
                              <span
                                className={`font-mono-num text-sm font-extrabold whitespace-nowrap ${
                                  acc.balance < 0 ? 'text-[#C94A4A]' : 'text-[var(--rv-ink)]'
                                }`}
                              >
                                {formatZAR(acc.balance)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'transactions' && (
              <div className="rv-bezel-shell">
                <div className="rv-bezel-core p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-display text-sm sm:text-base font-extrabold text-[var(--rv-ink)]">
                      {t.recentActivity}
                    </div>
                    <span className="text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
                      {tMonth(LANDING_SHOWCASE_MONTH_KEY, true)}
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--rv-hairline)]">
                    {recentRows.map((row) => {
                      const acc = LANDING_SHOWCASE_ACCOUNTS.find((a) => a.id === row.accountId);
                      return (
                        <div
                          key={row.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[var(--rv-ink)] truncate">
                              {row.merchant}
                            </div>
                            <div className="text-[11px] text-[var(--rv-ink-muted)] truncate">
                              {tCategory(row.category)} · {acc ? BANK_LABELS[acc.bank] : 'ZAR'}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`font-mono-num font-bold whitespace-nowrap ${
                                row.type === 'income'
                                  ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                                  : 'text-[var(--rv-ink)]'
                              }`}
                            >
                              {row.type === 'income' ? '+' : '−'}
                              {formatZAR(row.amount)}
                            </div>
                            <div className="font-mono-num text-[11px] text-[var(--rv-ink-muted)]">
                              {row.date}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'budgets' && (
              <div className="space-y-3.5">
                <div className="rv-bezel-shell">
                  <div className="rv-bezel-core p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display text-sm sm:text-base font-extrabold text-[var(--rv-ink)]">
                        {tx('Your Tax-Free Savings Limit')}
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                        {tx('Annual Used ({pct}%)', { pct: tfsa.annualPercent })}
                      </span>
                    </div>
                    <div className="h-3.5 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] overflow-hidden p-0.5">
                      <div
                        style={{ width: `${tfsa.annualPercent}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-[#D65572] to-[#DDA234]"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--rv-ink-muted)]">
                      <span>
                        {formatZAR(tfsa.annualContributed)} / {formatZAR(tfsa.annualLimit)}
                      </span>
                      <span>{tx('Lifetime Cap ({pct}%)', { pct: tfsa.lifetimePercent })}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {LANDING_SHOWCASE_GOALS.map((goal) => {
                    const pct = Math.min(
                      100,
                      Math.round((goal.currentAmount / Math.max(1, goal.targetAmount)) * 100)
                    );
                    return (
                      <div key={goal.id} className="rv-bezel-shell">
                        <div className="rv-bezel-core p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-display font-bold text-[var(--rv-ink)] truncate">
                              {goal.title}
                            </span>
                            <span className="font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7] shrink-0">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[var(--rv-surface)] border border-[var(--rv-hairline)] overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-[#1F513F] dark:bg-[#DDA234]"
                            />
                          </div>
                          <div className="font-mono-num text-[11px] text-[var(--rv-ink-muted)]">
                            {tx('{current} of {target}', {
                              current: formatZAR(goal.currentAmount, { compact: true }),
                              target: formatZAR(goal.targetAmount, { compact: true }),
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
