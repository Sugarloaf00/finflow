import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './lib/firebase';
import {
  firebaseClearAllUserSubcollections,
  firebaseReadUserPreferences,
} from './lib/firebaseBackend';
import {
  buildEncryptedLocalStore,
  buildVaultExportJson,
  clearLocalStore,
  decryptLocalStore,
  deleteCloudEncryptedBatch,
  deleteCloudEncryptedRecord,
  fetchCloudVaultProfile,
  initializeCloudVault,
  loadCloudVaultData,
  loadLocalStore,
  LOCAL_OWNER_ID,
  removeLocalEncryptedRecord,
  rotateCloudVaultKey,
  saveCloudEncryptedBatch,
  saveCloudEncryptedRecord,
  upsertLocalEncryptedRecords,
  type DecryptedVaultData,
} from './lib/vaultStorage';
import {
  createKeyVerifier,
  DEMO_VAULT_PASSPHRASE,
  deriveVaultKey,
  generateSaltBase64,
  PBKDF2_DEFAULT_ITERATIONS,
} from './utils/crypto';
import {
  applyTransactionToBalance,
  calculateTfsaProgress,
  computePortfolioSummary,
  filterTransactions,
  formatZAR,
} from './utils/finance';
import {
  buildPortfolioCsv,
  buildReadableExportJson,
} from './utils/exportData';
import { getCurrentMonthKey } from './utils/charts';
import type {
  BankAccount,
  BudgetEnvelope,
  ExpenseCategory,
  LedgerFilterState,
  RecurringBill,
  SavingsGoal,
  TransactionRecord,
  VaultMeta,
} from './types/finance';
import {
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactorAuth,
  fetchSecurityAudit,
  fetchTwoFactorStatus,
  loginJwtAccount,
  refreshJwtSession,
  regenerateTwoFactorRecoveryCodes,
  registerJwtAccount,
  resolveBackendMode,
  restContributeGoal,
  restCreateAccount,
  restCreateGoal,
  restCreateTransaction,
  restDeleteAccount,
  restDeleteTransaction,
  restFetchWorkspace,
  restPayBill,
  restResetWorkspace,
  restSavePreferences,
  restSyncWorkspaceBulk,
  restUpsertBudget,
  revokeJwtSession,
  syncEncryptedVaultViaJwt,
  verifyTwoFactorLogin,
  type JwtSessionState,
  type SecurityAuditResponse,
  type TwoFactorChallengeResponse,
  type TwoFactorSetupResponse,
  type TwoFactorStatusResponse,
} from './lib/jwtApi';
import { TermsAndConditionsModal } from './components/TermsAndConditionsModal';
import {
  hasCompletedOnboardingTutorial,
  InteractiveOnboardingTutorial,
  markOnboardingTutorialDone,
} from './components/InteractiveOnboardingTutorial';
import {
  TwoFactorLoginScreen,
  type ReturningProfileHint,
} from './components/TwoFactorLoginScreen';
import type { DashboardTab } from './components/DashboardShell';
import {
  getProfileAvatar,
  loadStoredProfileAvatar,
  saveStoredProfileAvatar,
  type ProfileAvatarId,
} from './components/ProfileAvatarPicker';
import { preloadAllAppImages } from './lib/preloadAssets';
import {
  loadMarketingOptIn,
  requestPasswordResetEmail,
  syncMarketingPreference,
  triggerWelcomeEmail,
} from './lib/emailClient';
import {
  fetchLiveSaTaxRules,
  loadInitialSaTaxRules,
  type TaxRulesSource,
} from './lib/saTaxConfigService';
import type { SaTaxRulesConfig } from './config/saTaxRules';
import {
  getCurrencyOption,
  loadStoredCurrencyCode,
  setActiveCurrencyCode,
  type CurrencyCode,
} from './config/countryThemes';
import {
  computePaydayWindow,
  loadPaydayCycleDay,
  savePaydayCycleDay,
  type PaydayCycleDay,
} from './utils/paydayCycle';
import { processDueRecurringBills } from './utils/recurringEngine';
import {
  getDemoRemainingMs,
  isDemoAccessAllowed,
  markDemoStarted,
} from './utils/demoGate';
import {
  createDefaultSubscription,
  FREE_TIER_MAX_ACCOUNTS,
  hasDashboardAccess,
  hasProAccess,
  isDeveloperAccount,
  loadStoredSubscription,
  saveStoredSubscription,
  type BillingInterval,
  type SubscriptionRecord,
} from './config/subscriptionPlans';
import {
  createActivatedSubscription,
  launchPaystackCheckout,
  readBillingConfig,
  verifyPaystackReferenceWithApi,
  type PaystackCheckoutResult,
} from './lib/paystackClient';
import {
  SEED_ACCOUNTS,
  SEED_BUDGETS,
  SEED_GOALS,
  SEED_RECURRING_BILLS,
  SEED_TRANSACTIONS,
} from './data/saSeedData';

const BankStatementImportModal = lazy(() =>
  import('./components/BankStatementImportModal').then((m) => ({
    default: m.BankStatementImportModal,
  }))
);
const PaydayRoutineModal = lazy(() =>
  import('./components/PaydayRoutineModal').then((m) => ({
    default: m.PaydayRoutineModal,
  }))
);
const ProUpgradeModal = lazy(() =>
  import('./components/ProUpgradeModal').then((m) => ({
    default: m.ProUpgradeModal,
  }))
);
const SubscriptionPaywallScreen = lazy(() =>
  import('./components/SubscriptionPaywallScreen').then((m) => ({
    default: m.SubscriptionPaywallScreen,
  }))
);
const LandingPage = lazy(() =>
  import('./components/LandingPage').then((m) => ({
    default: m.LandingPage,
  }))
);
const AddRecurringBillModal = lazy(() =>
  import('./components/VaultModals').then((m) => ({
    default: m.AddRecurringBillModal,
  }))
);

// Code-split heavy post-login dashboard views & modals for instant Frame-1 login load
const loadDashboardShell = () =>
  import('./components/DashboardShell').then((m) => ({ default: m.DashboardShell }));
const loadOverviewView = () =>
  import('./components/DashboardOverviewView').then((m) => ({ default: m.DashboardOverviewView }));
const loadAccountsView = () =>
  import('./components/AccountsAndFocusgroup').then((m) => ({ default: m.AccountsAndFocusgroup }));
const loadLedgerView = () =>
  import('./components/LedgerAndListbox').then((m) => ({ default: m.LedgerAndListbox }));
const loadBudgetsView = () =>
  import('./components/BudgetsAndTfsa').then((m) => ({ default: m.BudgetsAndTfsa }));
const loadSecurityView = () =>
  import('./components/SecurityVaultPanel').then((m) => ({ default: m.SecurityVaultPanel }));
const loadAddTxModal = () =>
  import('./components/VaultModals').then((m) => ({ default: m.AddTransactionModal }));
const loadAddAccountModal = () =>
  import('./components/VaultModals').then((m) => ({ default: m.AddAccountModal }));
const loadAddGoalModal = () =>
  import('./components/VaultModals').then((m) => ({ default: m.AddGoalModal }));
const loadExportModal = () =>
  import('./components/VaultModals').then((m) => ({ default: m.ExportDataModal }));

const DashboardShell = lazy(loadDashboardShell);
const DashboardOverviewView = lazy(loadOverviewView);
const AccountsAndFocusgroup = lazy(loadAccountsView);
const LedgerAndListbox = lazy(loadLedgerView);
const BudgetsAndTfsa = lazy(loadBudgetsView);
const SecurityVaultPanel = lazy(loadSecurityView);
const AddTransactionModal = lazy(loadAddTxModal);
const AddAccountModal = lazy(loadAddAccountModal);
const AddGoalModal = lazy(loadAddGoalModal);
const ExportDataModal = lazy(loadExportModal);

const DEFAULT_FILTERS: LedgerFilterState = {
  type: 'all',
  accountIds: [],
  categories: [],
  search: '',
  sortBy: 'date-desc',
  period: 'all',
};

const RETURNING_PROFILE_STORAGE_KEY = 'finflow_returning_profile';

function loadReturningProfile(): ReturningProfileHint | null {
  try {
    const raw = localStorage.getItem(RETURNING_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReturningProfileHint>;
    if (typeof parsed.email === 'string' && parsed.email.trim()) {
      return {
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Friend',
        email: parsed.email.trim(),
        avatarId: parsed.avatarId ?? loadStoredProfileAvatar(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveReturningProfile(profile: ReturningProfileHint | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(RETURNING_PROFILE_STORAGE_KEY);
    } else {
      localStorage.setItem(RETURNING_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // ignore storage errors
  }
}

function readInitialTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem('finflow_theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function isLandingRoutePath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  return clean === '' || clean === '/landing' || clean === '/promo' || clean === '/welcome';
}

export interface AppProps {
  initialAuthMode?: 'login' | 'register' | null;
  initialStartDemo?: boolean;
}

export default function App({
  initialAuthMode = null,
  initialStartDemo = false,
}: AppProps = {}) {
  const [showLandingRoute, setShowLandingRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isLandingRoutePath(window.location.pathname) : false
  );
  const [landingAuthMode, setLandingAuthMode] = useState<'login' | 'register' | null>(
    initialAuthMode
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() => getCurrentMonthKey());
  const [profileAvatarId, setProfileAvatarId] = useState<ProfileAvatarId>(() =>
    loadStoredProfileAvatar()
  );
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(() => loadStoredCurrencyCode());
  const [paydayDay, setPaydayDay] = useState<PaydayCycleDay>(() => loadPaydayCycleDay());
  const [showPaydayModal, setShowPaydayModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showOnboardingTutorial, setShowOnboardingTutorial] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState<boolean>(() => loadMarketingOptIn());
  const [subscription, setSubscription] = useState<SubscriptionRecord>(() =>
    loadStoredSubscription()
  );
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [showAddRecurringModal, setShowAddRecurringModal] = useState(false);
  const autoPostRanRef = useRef(false);
  const [returningProfile, setReturningProfile] = useState<ReturningProfileHint | null>(() =>
    loadReturningProfile()
  );
  const [saTaxRules, setSaTaxRules] = useState<SaTaxRulesConfig>(
    () => loadInitialSaTaxRules().rules
  );
  const [taxRulesSource, setTaxRulesSource] = useState<TaxRulesSource>(
    () => loadInitialSaTaxRules().source
  );

  // Firebase Auth state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState('Saved on this device');

  // JWT / Firebase Session state (kept strictly in React memory)
  const [jwtSession, setJwtSession] = useState<JwtSessionState | null>(null);
  const [auditData, setAuditData] = useState<SecurityAuditResponse | null>(null);
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatusResponse>({
    enabled: false,
    enabledAtIso: null,
    recoveryCodesRemaining: 0,
  });
  const pendingRegSessionRef = useRef<{ session: JwtSessionState; vaultPassphrase?: string } | null>(
    null
  );
  const [syncingServer, setSyncingServer] = useState(false);

  // Entry gate & dashboard routing state (zero boot block — renders Login on Frame 1)
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoAllowed, setDemoAllowed] = useState<boolean>(() => isDemoAccessAllowed());
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  // Vault cryptographic session state (CryptoKey lives strictly in memory)
  const vaultKeyRef = useRef<CryptoKey | null>(null);
  const cloudKeyRef = useRef<CryptoKey | null>(null);
  const [vaultMeta, setVaultMeta] = useState<VaultMeta | null>(() => loadLocalStore()?.meta ?? null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Decrypted financial workspace state
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetEnvelope[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  const [envelopes, setEnvelopes] = useState<DecryptedVaultData['envelopes']>({
    accounts: [],
    transactions: [],
    budgets: [],
    goals: [],
    bills: [],
  });

  // UI controls & modals
  const [filters, setFilters] = useState<LedgerFilterState>(DEFAULT_FILTERS);
  const [showAddTxModal, setShowAddTxModal] = useState(false);
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [showAddGoalModal, setShowAddGoalModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Sync privacy blur class on <body>
  useEffect(() => {
    document.body.classList.toggle('finflow-privacy-blur', privacyBlur);
    return () => document.body.classList.remove('finflow-privacy-blur');
  }, [privacyBlur]);

  // Sync active display currency
  useEffect(() => {
    setActiveCurrencyCode(currencyCode);
  }, [currencyCode]);

  const handleSelectCurrencyCode = (code: CurrencyCode) => {
    setActiveCurrencyCode(code);
    setCurrencyCode(code);
    const chosen = getCurrencyOption(code);
    flashBanner(`Currency updated to ${chosen.flag} ${chosen.name} (${chosen.code}).`);
  };

  const handleChangePaydayDay = (day: PaydayCycleDay) => {
    setPaydayDay(day);
    savePaydayCycleDay(day);
    const win = computePaydayWindow(selectedMonthKey, day);
    flashBanner(`Payday cycle updated: ${win.label}`);
  };

  const handleRefreshSubscriptionStatus = useCallback(async () => {
    const email = jwtSession?.user?.email ?? authUser?.email ?? null;
    if (isDeveloperAccount(email)) {
      const devSub = createDefaultSubscription(email);
      setSubscription(devSub);
      saveStoredSubscription(devSub);
      return;
    }
    if (!jwtSession) return;
    try {
      const res = await fetch('/api/billing/subscription', {
        headers: { Authorization: `Bearer ${jwtSession.accessToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { subscription?: SubscriptionRecord };
      if (data?.subscription) {
        setSubscription(data.subscription);
        saveStoredSubscription(data.subscription);
      }
    } catch {
      // Offline / Firebase-only mode keeps stored subscription
    }
  }, [jwtSession, authUser]);

  // Sync subscription when user signs in (automatically grants Developer Access to Heinrichvandermerwe40@gmail.com)
  useEffect(() => {
    void handleRefreshSubscriptionStatus();
  }, [handleRefreshSubscriptionStatus]);

  // Auto-post any due recurring debit orders / salaries once per authenticated session
  useEffect(() => {
    if (!isAuthenticated || autoPostRanRef.current) return;
    if (!hasProAccess(subscription)) return;
    if (recurringBills.length === 0 || accounts.length === 0) return;

    const todayIso = new Date().toISOString().slice(0, 10);
    const res = processDueRecurringBills(recurringBills, accounts, todayIso);
    autoPostRanRef.current = true;
    if (res.autoPostedCount > 0) {
      setRecurringBills(res.updatedBills);
      setAccounts(res.updatedAccounts);
      setTransactions((prev) => [...res.dueTransactions, ...prev]);
      flashBanner(
        `Auto-posted ${res.autoPostedCount} due recurring ${res.autoPostedCount === 1 ? 'entry' : 'entries'} for ${todayIso.slice(0, 7)}.`
      );
      const key = vaultKeyRef.current;
      if (key && vaultMeta) {
        void upsertLocalEncryptedRecords(key, vaultMeta, 'bills', res.updatedBills);
        void upsertLocalEncryptedRecords(key, vaultMeta, 'accounts', res.updatedAccounts);
        void upsertLocalEncryptedRecords(key, vaultMeta, 'transactions', res.dueTransactions);
      }
    }
  }, [isAuthenticated, subscription, recurringBills, accounts, vaultMeta]);

  const openUpgradePrompt = (reason?: string) => {
    setUpgradeReason(reason ?? null);
    setShowUpgradeModal(true);
  };

  const handleOpenAddAccountGated = () => {
    if (!hasProAccess(subscription) && accounts.length >= FREE_TIER_MAX_ACCOUNTS) {
      openUpgradePrompt(
        `Free plan includes up to ${FREE_TIER_MAX_ACCOUNTS} accounts. Upgrade to FinFlow Pro (R 49/mo) for unlimited accounts.`
      );
      return;
    }
    setShowAddAccountModal(true);
  };

  const handleOpenImportCsvGated = () => {
    if (!hasProAccess(subscription)) {
      openUpgradePrompt(
        'SA Bank Statement CSV Import is a FinFlow Pro feature. Upgrade for R 49/mo (or R 490/yr).'
      );
      return;
    }
    setShowImportModal(true);
  };

  const handleOpenAddRecurringGated = () => {
    if (!hasProAccess(subscription)) {
      openUpgradePrompt(
        'Auto-Recurring Debit Orders & Salaries are a FinFlow Pro feature. Upgrade for R 49/mo.'
      );
      return;
    }
    setShowAddRecurringModal(true);
  };

  const handleAddRecurringBill = async (
    draft: Omit<RecurringBill, 'id' | 'paidForCurrentMonth'>
  ) => {
    const newBill: RecurringBill = {
      ...draft,
      id: `bill_${Date.now()}`,
      paidForCurrentMonth: false,
    };
    const nextBills = [newBill, ...recurringBills];
    setRecurringBills(nextBills);
    flashBanner(
      newBill.autoPost
        ? `Saved "${newBill.title}" — will auto-post on day ${newBill.dueDay} every month.`
        : `Saved monthly reminder "${newBill.title}" for day ${newBill.dueDay}.`
    );
    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      const billEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'bills', [newBill]);
      setEnvelopes((prev) => ({ ...prev, bills: billEnv }));
    }
    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      void saveCloudEncryptedRecord(authUser.uid, 'bills', newBill, cloudKey, vaultMeta.keyVersion, false).catch(
        console.error
      );
    }
  };

  const handleToggleBillAutoPost = async (bill: RecurringBill) => {
    const updated: RecurringBill = { ...bill, autoPost: !bill.autoPost };
    setRecurringBills((prev) => prev.map((b) => (b.id === bill.id ? updated : b)));
    flashBanner(
      updated.autoPost
        ? `Auto-Post enabled for "${bill.title}" (day ${bill.dueDay}).`
        : `Auto-Post paused for "${bill.title}".`
    );
    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      const billEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'bills', [updated]);
      setEnvelopes((prev) => ({ ...prev, bills: billEnv }));
    }
  };

  const handleDeleteBill = async (bill: RecurringBill) => {
    setRecurringBills((prev) => prev.filter((b) => b.id !== bill.id));
    flashBanner(`Removed recurring entry "${bill.title}".`);
    const billEnv = removeLocalEncryptedRecord('bills', bill.id);
    setEnvelopes((prev) => ({ ...prev, bills: billEnv }));
    if (authUser) {
      void deleteCloudEncryptedRecord(authUser.uid, 'bills', bill.id).catch(console.error);
    }
  };

  // Handle return redirect from Paystack hosted checkout (?billing=success&reference=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('reference') || params.get('trxref');
    if (!ref || params.get('billing') !== 'success') return;
    const intervalParam: BillingInterval =
      params.get('interval') === 'monthly' ? 'monthly' : 'annual';

    const cleanUrl = () => {
      try {
        window.history.replaceState({}, '', window.location.pathname);
      } catch {
        // ignore
      }
    };

    const billingCfg = readBillingConfig();
    void (async () => {
      try {
        const verified = billingCfg.billingApiUrl
          ? await verifyPaystackReferenceWithApi(
              billingCfg.billingApiUrl,
              ref,
              intervalParam,
              jwtSession?.accessToken
            )
          : createActivatedSubscription(intervalParam, ref);
        if (verified) {
          setSubscription(verified);
          saveStoredSubscription(verified);
          setStatusBanner('Payment confirmed. Your FinFlow subscription is now active.');
        }
      } catch (err) {
        setStatusBanner(
          err instanceof Error
            ? err.message
            : 'We received your Paystack return. Tap Refresh to sync your status.'
        );
      } finally {
        cleanUrl();
      }
    })();
  }, [jwtSession?.accessToken]);

  const handleStartPaystackCheckout = async (
    interval: BillingInterval
  ): Promise<PaystackCheckoutResult> => {
    const email = jwtSession?.user?.email ?? authUser?.email ?? '';
    const userId = jwtSession?.user?.id ?? authUser?.uid ?? LOCAL_OWNER_ID;
    const mode = await resolveBackendMode();

    const result = await launchPaystackCheckout({
      interval,
      email: email || 'member@finflow.za',
      userId,
      accessToken: jwtSession?.accessToken ?? null,
      useLocalRestApi: mode === 'rest',
    });

    if (result.mode === 'inline_activated' && result.subscription) {
      setSubscription(result.subscription);
      saveStoredSubscription(result.subscription);
      setShowUpgradeModal(false);
      flashBanner('Payment confirmed. Welcome to FinFlow!');
    }

    return result;
  };

  const handleOpenPaystackPortal = async () => {
    const cfg = readBillingConfig();
    const apiBase = cfg.billingApiUrl || ((await resolveBackendMode()) === 'rest' ? '' : null);
    if (apiBase === null) {
      window.open(
        'https://wa.me/27815349663?text=Hi%20Heinrich%2C%20please%20help%20me%20manage%20or%20cancel%20my%20FinFlow%20subscription.',
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (jwtSession?.accessToken) {
      headers.Authorization = `Bearer ${jwtSession.accessToken}`;
    }
    const res = await fetch(`${apiBase}/api/billing/manage-link`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ subscriptionCode: subscription.paystackSubscriptionCode ?? '' }),
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? ((await res.json()) as { link?: string; error?: string })
      : {};
    if (res.ok && data.link) {
      window.open(data.link, '_blank', 'noopener,noreferrer');
    } else {
      flashBanner(
        data.error || 'Message Heinrich on WhatsApp (081 534 9663) anytime to update or cancel your plan.'
      );
    }
  };

  const handleTogglePreviewTier = () => {
    const next: SubscriptionRecord =
      subscription.tier === 'free'
        ? { tier: 'beta', status: 'active', interval: null, updatedAtIso: new Date().toISOString() }
        : { tier: 'free', status: 'none', interval: null, updatedAtIso: new Date().toISOString() };
    setSubscription(next);
    saveStoredSubscription(next);
    flashBanner(
      next.tier === 'free'
        ? 'Previewing Free Tier (2-account limit, Pro features locked).'
        : 'Switched back to Founding 50 Beta (Full Pro unlocked).'
    );
  };

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('finflow_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Probe backend mode, preload app artwork when entering the vault/login app, sync live SARS tax rules, and warm dashboard chunks
  useEffect(() => {
    if (!showLandingRoute) {
      preloadAllAppImages();
    }
    void resolveBackendMode();
    void fetchLiveSaTaxRules().then((loaded) => {
      setSaTaxRules(loaded.rules);
      setTaxRulesSource(loaded.source);
    });
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (user?.email) {
        const nextHint: ReturningProfileHint = {
          name: user.displayName?.trim() || user.email.split('@')[0] || 'Friend',
          email: user.email,
          avatarId: loadStoredProfileAvatar(),
        };
        setReturningProfile((prev) => prev ?? nextHint);
      }
    });
    const warmTimer = showLandingRoute
      ? undefined
      : window.setTimeout(() => {
          void loadDashboardShell();
          void loadOverviewView();
        }, 180);
    return () => {
      unsub();
      if (warmTimer !== undefined) {
        window.clearTimeout(warmTimer);
      }
    };
  }, [showLandingRoute]);

  const flashBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const handleToggleTheme = useCallback(
    (nextTheme: 'light' | 'dark') => {
      setTheme(nextTheme);
      void restSavePreferences(jwtSession?.accessToken ?? null, { theme: nextTheme });
    },
    [jwtSession?.accessToken]
  );

  const handleSelectProfileAvatar = useCallback(
    (nextId: ProfileAvatarId, announce = false) => {
      setProfileAvatarId(nextId);
      saveStoredProfileAvatar(nextId);
      setReturningProfile((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, avatarId: nextId };
        saveReturningProfile(updated);
        return updated;
      });
      void restSavePreferences(jwtSession?.accessToken ?? null, { avatarId: nextId });
      if (announce) {
        const chosen = getProfileAvatar(nextId);
        flashBanner(`Profile picture updated to ${chosen.name}.`);
      }
    },
    [flashBanner, jwtSession?.accessToken]
  );

  // Unlock local vault & synchronize with active persistent backend (SQLite REST or Cloud Firestore)
  const unlockAndHydrateWorkspace = useCallback(
    async (
      session: JwtSessionState,
      passphraseOverride?: string,
      opts?: { isNewRegistration?: boolean }
    ) => {
      const isFreshUser = Boolean(opts?.isNewRegistration);
      let store = isFreshUser ? null : loadLocalStore(session.user.id);
      if (!store) {
        if (isFreshUser) {
          clearLocalStore();
        }
        const salt = generateSaltBase64();
        const key = await deriveVaultKey(DEMO_VAULT_PASSPHRASE, salt, PBKDF2_DEFAULT_ITERATIONS);
        const verifier = await createKeyVerifier(key, LOCAL_OWNER_ID);
        const initialMeta: VaultMeta = {
          kdfSalt: salt,
          kdfIterations: PBKDF2_DEFAULT_ITERATIONS,
          keyVerifier: verifier,
          keyVersion: 1,
          isCustomPassphrase: false,
          currency: 'ZAR',
        };
        store = await buildEncryptedLocalStore(
          key,
          initialMeta,
          {
            accounts: [],
            transactions: [],
            budgets: [],
            goals: [],
            bills: [],
          },
          session.user.id
        );
      }

      const activePassphrase = store.meta.isCustomPassphrase
        ? passphraseOverride ?? ''
        : passphraseOverride || DEMO_VAULT_PASSPHRASE;

      const localKey = await deriveVaultKey(
        activePassphrase,
        store.meta.kdfSalt,
        store.meta.kdfIterations
      );
      const localDecrypted = await decryptLocalStore(localKey, store);
      vaultKeyRef.current = localKey;

      let nextAccounts = localDecrypted.accounts;
      let nextTransactions = localDecrypted.transactions;
      let nextBudgets = localDecrypted.budgets;
      let nextGoals = localDecrypted.goals;
      let nextBills = localDecrypted.bills;
      let nextMeta = store.meta;
      let nextEnvelopes = localDecrypted.envelopes;

      const mode = await resolveBackendMode();

      if (mode === 'rest') {
        const remote = await restFetchWorkspace(session.accessToken).catch(() => null);
        if (remote) {
          if (remote.preferences?.avatarId) {
            const avId = remote.preferences.avatarId as ProfileAvatarId;
            setProfileAvatarId(avId);
            saveStoredProfileAvatar(avId);
          }
          if (remote.preferences?.theme === 'dark' || remote.preferences?.theme === 'light') {
            setTheme(remote.preferences.theme);
          }
          const remoteCount =
            remote.accounts.length +
            remote.transactions.length +
            remote.budgets.length +
            remote.goals.length +
            remote.bills.length;
          const localCount =
            nextAccounts.length +
            nextTransactions.length +
            nextBudgets.length +
            nextGoals.length +
            nextBills.length;

          if (remoteCount > 0) {
            nextAccounts = remote.accounts;
            nextTransactions = remote.transactions;
            nextBudgets = remote.budgets;
            nextGoals = remote.goals;
            nextBills = remote.bills;
            const rebuilt = await buildEncryptedLocalStore(localKey, nextMeta, {
              accounts: nextAccounts,
              transactions: nextTransactions,
              budgets: nextBudgets,
              goals: nextGoals,
              bills: nextBills,
            });
            nextEnvelopes = {
              accounts: rebuilt.accounts,
              transactions: rebuilt.transactions,
              budgets: rebuilt.budgets,
              goals: rebuilt.goals,
              bills: rebuilt.bills ?? [],
            };
          } else if (localCount > 0) {
            await restSyncWorkspaceBulk(session.accessToken, {
              accounts: nextAccounts,
              transactions: nextTransactions,
              budgets: nextBudgets,
              goals: nextGoals,
              bills: nextBills,
            }).catch(() => {});
          }
          setCloudSyncStatus('Synced with FinFlow SQLite Server');
        }
      } else if (auth.currentUser) {
        const uid = auth.currentUser.uid;
        try {
          const existingCloudMeta = await fetchCloudVaultProfile(uid);
          if (existingCloudMeta) {
            const cloudPass = existingCloudMeta.isCustomPassphrase
              ? passphraseOverride ?? ''
              : passphraseOverride || DEMO_VAULT_PASSPHRASE;
            const cloudKey =
              existingCloudMeta.kdfSalt === store.meta.kdfSalt &&
              existingCloudMeta.kdfIterations === store.meta.kdfIterations &&
              cloudPass === activePassphrase
                ? localKey
                : await deriveVaultKey(
                    cloudPass,
                    existingCloudMeta.kdfSalt,
                    existingCloudMeta.kdfIterations
                  );
            cloudKeyRef.current = cloudKey;
            const cloudData = await loadCloudVaultData(uid, cloudKey, existingCloudMeta);
            nextAccounts = cloudData.accounts;
            nextTransactions = cloudData.transactions;
            nextBudgets = cloudData.budgets;
            nextGoals = cloudData.goals;
            nextBills = cloudData.bills;
            nextMeta = existingCloudMeta;

            const prefs = await firebaseReadUserPreferences(uid).catch(() => null);
            if (prefs?.avatarId) {
              setProfileAvatarId(prefs.avatarId as ProfileAvatarId);
              saveStoredProfileAvatar(prefs.avatarId as ProfileAvatarId);
            }
            if (prefs?.theme) {
              setTheme(prefs.theme);
            }

            const localVerifier = await createKeyVerifier(cloudKey, LOCAL_OWNER_ID);
            const syncedLocalMeta: VaultMeta = {
              ...existingCloudMeta,
              keyVerifier: localVerifier,
            };
            vaultKeyRef.current = cloudKey;
            const rebuilt = await buildEncryptedLocalStore(
              cloudKey,
              syncedLocalMeta,
              {
                accounts: nextAccounts,
                transactions: nextTransactions,
                budgets: nextBudgets,
                goals: nextGoals,
                bills: nextBills,
              },
              session.user.id
            );
            nextMeta = syncedLocalMeta;
            nextEnvelopes = {
              accounts: rebuilt.accounts,
              transactions: rebuilt.transactions,
              budgets: rebuilt.budgets,
              goals: rebuilt.goals,
              bills: rebuilt.bills ?? [],
            };
            setCloudSyncStatus('Backed up to Firebase Cloud');
          } else {
            // Brand-new Firebase user: ALWAYS start clean at R 0.00 (never inherit local data from another user)
            nextAccounts = [];
            nextTransactions = [];
            nextBudgets = [];
            nextGoals = [];
            nextBills = [];
            const emptyLocal = await buildEncryptedLocalStore(
              localKey,
              nextMeta,
              {
                accounts: [],
                transactions: [],
                budgets: [],
                goals: [],
                bills: [],
              },
              session.user.id
            );
            nextEnvelopes = {
              accounts: emptyLocal.accounts,
              transactions: emptyLocal.transactions,
              budgets: emptyLocal.budgets,
              goals: emptyLocal.goals,
              bills: emptyLocal.bills ?? [],
            };
            cloudKeyRef.current = localKey;
            await initializeCloudVault(
              uid,
              localKey,
              store.meta.kdfSalt,
              {
                accounts: [],
                transactions: [],
                budgets: [],
                goals: [],
                bills: [],
              },
              {
                isCustomPassphrase: store.meta.isCustomPassphrase,
                avatarId: loadStoredProfileAvatar(),
                theme,
                displayName: session.user.name,
                email: session.user.email,
              }
            );
            setCloudSyncStatus('Backed up to Firebase Cloud');
          }
        } catch (err) {
          console.error('Cloud vault sync warning:', err);
        }
      }

      setVaultMeta(nextMeta);
      setAccounts(nextAccounts);
      setTransactions(nextTransactions);
      setBudgets(nextBudgets);
      setGoals(nextGoals);
      setRecurringBills(nextBills);
      setEnvelopes(nextEnvelopes);
      return {
        isEmptyWorkspace: nextAccounts.length === 0 && nextTransactions.length === 0,
      };
    },
    [theme]
  );

  // --- Login & 2FA Gate Handlers ---

  const finalizeAuthenticatedEntry = async (
    session: JwtSessionState,
    opts: {
      vaultPassphrase?: string;
      beforeEnter?: () => Promise<void>;
      banner: string;
      isNewRegistration?: boolean;
    }
  ) => {
    const [hydrated, audit, tfaStatus] = await Promise.all([
      unlockAndHydrateWorkspace(session, opts.vaultPassphrase, {
        isNewRegistration: opts.isNewRegistration,
      }),
      fetchSecurityAudit(session.accessToken).catch(() => null),
      fetchTwoFactorStatus(session.accessToken).catch(() => ({
        enabled: Boolean(session.user?.twoFactorEnabled),
        enabledAtIso: null,
        recoveryCodesRemaining: 0,
      })),
    ]);
    await opts.beforeEnter?.();
    const profileHint: ReturningProfileHint = {
      name: session.user.name || session.user.email.split('@')[0] || 'Friend',
      email: session.user.email,
      avatarId: loadStoredProfileAvatar(),
    };
    saveReturningProfile(profileHint);
    setReturningProfile(profileHint);
    setJwtSession(session);
    setAuditData(audit);
    setTwoFactorStatus(tfaStatus);
    setActiveTab('overview');
    setIsAuthenticated(true);
    if (
      opts.isNewRegistration ||
      (hydrated?.isEmptyWorkspace && !hasCompletedOnboardingTutorial(session.user.id))
    ) {
      setShowOnboardingTutorial(true);
    }
    flashBanner(opts.banner);
  };

  const handleQuickResumeSession = async (opts?: { beforeEnter?: () => Promise<void> }) => {
    if (!authUser?.email) {
      throw new Error('Please enter your password to sign in.');
    }
    const idToken = await authUser.getIdToken();
    const session: JwtSessionState = {
      accessToken: idToken,
      refreshToken: authUser.refreshToken || '',
      expiresAt: Date.now() + 3600 * 1000,
      jti: `fb_${authUser.uid}_${Date.now()}`,
      user: {
        id: authUser.uid,
        name:
          authUser.displayName?.trim() ||
          returningProfile?.name ||
          authUser.email.split('@')[0] ||
          'Friend',
        email: authUser.email,
        twoFactorEnabled: false,
      },
    };
    await finalizeAuthenticatedEntry(session, {
      beforeEnter: opts?.beforeEnter,
      banner: `Welcome back, ${session.user.name.split(' ')[0]}.`,
    });
  };

  const handleForgetReturningProfile = () => {
    saveReturningProfile(null);
    setReturningProfile(null);
    if (auth.currentUser) {
      void signOut(auth).catch(() => {});
    }
  };

  const handleExitDemoToSignUp = useCallback(() => {
    setIsDemoMode(false);
    setIsAuthenticated(false);
    setLandingAuthMode('register');
    setShowLandingRoute(false);
    setAccounts([]);
    setTransactions([]);
    setBudgets([]);
    setGoals([]);
    setRecurringBills([]);
    saveReturningProfile(null);
    setReturningProfile(null);
  }, []);

  const handleStartLiveDemo = async (opts?: { beforeEnter?: () => Promise<void> }) => {
    if (!isDemoAccessAllowed()) {
      setDemoAllowed(false);
      handleExitDemoToSignUp();
      return;
    }
    markDemoStarted();
    setDemoAllowed(isDemoAccessAllowed());
    setAccounts(SEED_ACCOUNTS);
    setTransactions(SEED_TRANSACTIONS);
    setBudgets(SEED_BUDGETS);
    setGoals(SEED_GOALS);
    setRecurringBills(SEED_RECURRING_BILLS);
    setIsDemoMode(true);
    await opts?.beforeEnter?.();
    setActiveTab('overview');
    setIsAuthenticated(true);
    flashBanner('Demo mode active. Sample data resets when you sign up or leave.');
  };

  // Silent demo window enforcement (auto-exits to Sign Up when window elapses; never displays any timer or notice)
  useEffect(() => {
    const syncDemoGate = () => {
      const allowed = isDemoAccessAllowed();
      setDemoAllowed(allowed);
      if (!allowed && isDemoMode) {
        handleExitDemoToSignUp();
      }
    };

    syncDemoGate();
    window.addEventListener('focus', syncDemoGate);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncDemoGate();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let expiryTimer: number | undefined;
    if (isDemoMode) {
      const remainingMs = getDemoRemainingMs();
      if (remainingMs <= 0) {
        handleExitDemoToSignUp();
      } else {
        expiryTimer = window.setTimeout(syncDemoGate, Math.min(remainingMs + 50, 2_147_483_647));
      }
    }

    return () => {
      window.removeEventListener('focus', syncDemoGate);
      document.removeEventListener('visibilitychange', onVisibility);
      if (expiryTimer !== undefined) {
        window.clearTimeout(expiryTimer);
      }
    };
  }, [isDemoMode, handleExitDemoToSignUp]);

  const handleImportBankRows = async (
    accountId: string,
    rows: Array<Omit<TransactionRecord, 'id' | 'cleared'>>,
    options?: { syncClosingBalance?: number | null; replaceAccountTransactions?: boolean }
  ) => {
    const baseTs = Date.now();
    const newTxs: TransactionRecord[] = rows.map((row, idx) => ({
      ...row,
      id: `tx_${baseTs}_${idx}`,
      cleared: true,
    }));

    const shouldReplace = Boolean(options?.replaceAccountTransactions);
    const removedIds = shouldReplace
      ? transactions.filter((t) => t.accountId === accountId).map((t) => t.id)
      : [];
    const retainedTransactions = shouldReplace
      ? transactions.filter((t) => t.accountId !== accountId)
      : transactions;

    // Sync exact closing balance if requested; otherwise atomically apply every row delta
    let nextAccounts = accounts;
    if (
      options?.syncClosingBalance != null &&
      Number.isFinite(options.syncClosingBalance)
    ) {
      const exactBalance = Math.round(options.syncClosingBalance * 100) / 100;
      const nowIso = new Date().toISOString();
      nextAccounts = accounts.map((acc) =>
        acc.id === accountId ? { ...acc, balance: exactBalance, updatedAtIso: nowIso } : acc
      );
    } else {
      for (const tx of newTxs) {
        nextAccounts = applyTransactionToBalance(nextAccounts, tx, 1);
      }
    }

    // Sort newest-first so Home Screen Recent Activity always shows the latest entries
    const nextTransactions = [...newTxs, ...retainedTransactions].sort(
      (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)
    );

    setTransactions(nextTransactions);
    setAccounts(nextAccounts);

    // Jump Home Screen KPIs, category chart & 6-month chart to the true newest imported month
    const latestMonth = newTxs
      .reduce((max, tx) => (tx.date > max ? tx.date : max), '')
      .slice(0, 7);
    if (latestMonth && /^\d{4}-\d{2}$/.test(latestMonth)) {
      setSelectedMonthKey(latestMonth);
    }
    setActiveTab('overview');

    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      try {
        if (shouldReplace) {
          const rebuilt = await buildEncryptedLocalStore(key, vaultMeta, {
            accounts: nextAccounts,
            transactions: nextTransactions,
            budgets,
            goals,
            bills: recurringBills,
          });
          setEnvelopes({
            accounts: rebuilt.accounts,
            transactions: rebuilt.transactions,
            budgets: rebuilt.budgets,
            goals: rebuilt.goals,
            bills: rebuilt.bills ?? [],
          });
        } else {
          const [txEnv, accEnv] = await Promise.all([
            upsertLocalEncryptedRecords(key, vaultMeta, 'transactions', newTxs),
            upsertLocalEncryptedRecords(key, vaultMeta, 'accounts', nextAccounts),
          ]);
          setEnvelopes((prev) => ({ ...prev, transactions: txEnv, accounts: accEnv }));
        }
      } catch (err) {
        console.error(err);
      }
    }

    if (jwtSession) {
      void resolveBackendMode().then((mode) => {
        if (mode !== 'rest') return;
        return restSyncWorkspaceBulk(jwtSession.accessToken, {
          accounts: nextAccounts,
          transactions: nextTransactions,
          budgets,
          goals,
          bills: recurringBills,
        }).catch(console.error);
      });
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      const updatedAcc = nextAccounts.find((a) => a.id === accountId);
      void (async () => {
        if (removedIds.length > 0) {
          await deleteCloudEncryptedBatch(authUser.uid, 'transactions', removedIds);
        }
        if (newTxs.length > 0) {
          await saveCloudEncryptedBatch(
            authUser.uid,
            'transactions',
            newTxs,
            cloudKey,
            vaultMeta.keyVersion
          );
        }
        if (updatedAcc) {
          await saveCloudEncryptedRecord(
            authUser.uid,
            'accounts',
            updatedAcc,
            cloudKey,
            vaultMeta.keyVersion,
            true
          );
        }
      })().catch(console.error);
    }

    flashBanner(
      newTxs.length === 0
        ? 'Account balance synced to your statement.'
        : shouldReplace
          ? `Replaced account history with ${newTxs.length} ${newTxs.length === 1 ? 'entry' : 'entries'}.`
          : `Imported ${newTxs.length} bank statement ${newTxs.length === 1 ? 'entry' : 'entries'}.`
    );
  };

  const handleUpdateAccountBalance = async (accountId: string, newBalance: number) => {
    const exactBalance = Math.round(newBalance * 100) / 100;
    const nowIso = new Date().toISOString();
    const nextAccounts = accounts.map((acc) =>
      acc.id === accountId ? { ...acc, balance: exactBalance, updatedAtIso: nowIso } : acc
    );
    const updatedAcc = nextAccounts.find((a) => a.id === accountId);
    if (!updatedAcc) return;

    setAccounts(nextAccounts);

    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      try {
        const accEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'accounts', [updatedAcc]);
        setEnvelopes((prev) => ({ ...prev, accounts: accEnv }));
      } catch (err) {
        console.error(err);
      }
    }

    if (jwtSession) {
      void resolveBackendMode().then((mode) => {
        if (mode !== 'rest') return;
        return restSyncWorkspaceBulk(jwtSession.accessToken, {
          accounts: nextAccounts,
          transactions,
          budgets,
          goals,
          bills: recurringBills,
        }).catch(console.error);
      });
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      void saveCloudEncryptedRecord(
        authUser.uid,
        'accounts',
        updatedAcc,
        cloudKey,
        vaultMeta.keyVersion,
        true
      ).catch(console.error);
    }

    flashBanner(`Updated ${updatedAcc.name} balance to ${formatZAR(exactBalance)}.`);
  };

  const handleGatePasswordLogin = async (input: {
    email: string;
    password: string;
    vaultPassphrase?: string;
    beforeEnter?: () => Promise<void>;
  }): Promise<TwoFactorChallengeResponse | null> => {
    const result = await loginJwtAccount({ email: input.email, password: input.password });
    if ('requiresTwoFactor' in result && result.requiresTwoFactor === true) {
      return result;
    }
    const session = result as JwtSessionState;
    await finalizeAuthenticatedEntry(session, {
      vaultPassphrase: input.vaultPassphrase,
      beforeEnter: input.beforeEnter,
      banner: `Welcome back, ${session.user?.name ?? 'friend'}.`,
    });
    return null;
  };

  const handleGateVerifyTwoFactorLogin = async (input: {
    challengeToken: string;
    code: string;
    useRecoveryCode: boolean;
    vaultPassphrase?: string;
    beforeEnter?: () => Promise<void>;
  }) => {
    const verified = await verifyTwoFactorLogin({
      challengeToken: input.challengeToken,
      code: input.code,
      useRecoveryCode: input.useRecoveryCode,
    });
    await finalizeAuthenticatedEntry(verified, {
      vaultPassphrase: input.vaultPassphrase,
      beforeEnter: input.beforeEnter,
      banner: verified.usedRecoveryCode
        ? `Signed in with recovery code (${verified.recoveryCodesRemaining} left).`
        : `Two-factor verified — welcome back, ${verified.user?.name ?? 'friend'}.`,
    });
  };

  const handleRequestPasswordReset = async (email: string): Promise<string> => {
    const result = await requestPasswordResetEmail(email);
    return result.message;
  };

  const handleToggleMarketingOptIn = async (next: boolean): Promise<void> => {
    setMarketingOptIn(next);
    const email = jwtSession?.user?.email ?? authUser?.email ?? '';
    const name = jwtSession?.user?.name ?? authUser?.displayName ?? '';
    await syncMarketingPreference({ email, name, optIn: next });
    flashBanner(
      next
        ? 'Subscribed to FinFlow payday tips and updates.'
        : 'Unsubscribed from FinFlow marketing emails.'
    );
  };

  const handleGatePasswordRegister = async (input: {
    name: string;
    email: string;
    password: string;
    avatarId: ProfileAvatarId;
    enableTwoFactorNow: boolean;
    marketingOptIn?: boolean;
    vaultPassphrase?: string;
    beforeEnter?: () => Promise<void>;
  }): Promise<{ setup: TwoFactorSetupResponse } | null> => {
    setProfileAvatarId(input.avatarId);
    saveStoredProfileAvatar(input.avatarId);
    const optIn = input.marketingOptIn ?? true;
    setMarketingOptIn(optIn);
    const session = await registerJwtAccount({
      name: input.name,
      email: input.email,
      password: input.password,
      avatarId: input.avatarId,
    });

    // Fire-and-forget "Thanks for signing up" welcome email (never blocks account creation)
    void triggerWelcomeEmail({
      email: input.email,
      name: input.name,
      marketingOptIn: optIn,
    }).catch(() => {});

    if (input.enableTwoFactorNow) {
      const setup = await beginTwoFactorSetup(session.accessToken);
      pendingRegSessionRef.current = {
        session,
        vaultPassphrase: input.vaultPassphrase,
      };
      return { setup };
    }

    await finalizeAuthenticatedEntry(session, {
      vaultPassphrase: input.vaultPassphrase,
      beforeEnter: input.beforeEnter,
      banner: `Account created for ${session.user?.name ?? input.name}.`,
      isNewRegistration: true,
    });
    return null;
  };

  const handleConfirmRegistrationTwoFactor = async (code: string) => {
    const pending = pendingRegSessionRef.current;
    if (!pending) {
      throw new Error('Registration session expired. Please create your account again.');
    }
    const confirmed = await confirmTwoFactorSetup(pending.session.accessToken, code);
    setTwoFactorStatus({
      enabled: confirmed.enabled,
      enabledAtIso: confirmed.enabledAtIso,
      recoveryCodesRemaining: confirmed.recoveryCodesRemaining,
    });
    return confirmed;
  };

  const handleCompleteRegistrationEntry = async (opts?: {
    beforeEnter?: () => Promise<void>;
  }) => {
    const pending = pendingRegSessionRef.current;
    if (!pending) {
      throw new Error('Registration session expired. Please sign in.');
    }
    pendingRegSessionRef.current = null;
    await finalizeAuthenticatedEntry(pending.session, {
      vaultPassphrase: pending.vaultPassphrase,
      beforeEnter: opts?.beforeEnter,
      banner: `Welcome to FinFlow, ${pending.session.user.name}.`,
      isNewRegistration: true,
    });
  };

  const handleCancelPendingRegistration = () => {
    const pending = pendingRegSessionRef.current;
    pendingRegSessionRef.current = null;
    if (pending) {
      void revokeJwtSession(
        pending.session.accessToken,
        pending.session.refreshToken
      ).catch(() => {});
    }
  };

  // --- Settings 2FA Management Handlers ---

  const handleBeginTwoFactorSetup = async () => {
    if (!jwtSession) {
      throw new Error('Sign in with email and password first to set up 2FA.');
    }
    return beginTwoFactorSetup(jwtSession.accessToken);
  };

  const handleConfirmTwoFactorSetup = async (code: string) => {
    if (!jwtSession) {
      throw new Error('Active session required to enable 2FA.');
    }
    const confirmed = await confirmTwoFactorSetup(jwtSession.accessToken, code);
    setTwoFactorStatus({
      enabled: confirmed.enabled,
      enabledAtIso: confirmed.enabledAtIso,
      recoveryCodesRemaining: confirmed.recoveryCodesRemaining,
    });
    const audit = await fetchSecurityAudit(jwtSession.accessToken).catch(() => null);
    if (audit) setAuditData(audit);
    flashBanner('Two-Factor Authentication (2FA) is now active on your account.');
    return confirmed;
  };

  const handleRegenerateRecoveryCodes = async (code: string) => {
    if (!jwtSession) {
      throw new Error('Active session required to regenerate recovery codes.');
    }
    const res = await regenerateTwoFactorRecoveryCodes(jwtSession.accessToken, code);
    setTwoFactorStatus((prev) => ({
      ...prev,
      recoveryCodesRemaining: res.recoveryCodesRemaining,
    }));
    const audit = await fetchSecurityAudit(jwtSession.accessToken).catch(() => null);
    if (audit) setAuditData(audit);
    flashBanner('Generated 8 fresh single-use 2FA recovery codes.');
    return res;
  };

  const handleDisableTwoFactor = async (code: string) => {
    if (!jwtSession) {
      throw new Error('Active session required to disable 2FA.');
    }
    const res = await disableTwoFactorAuth(jwtSession.accessToken, code);
    setTwoFactorStatus(res);
    const audit = await fetchSecurityAudit(jwtSession.accessToken).catch(() => null);
    if (audit) setAuditData(audit);
    flashBanner('Two-Factor Authentication (2FA) has been turned off.');
    return res;
  };

  // --- Fast O(1) Incremental Financial CRUD Actions ---

  const getActiveCloudKey = () => cloudKeyRef.current ?? vaultKeyRef.current;

  const handleAddTransaction = async (
    draft: Omit<TransactionRecord, 'id' | 'cleared'>,
    opts?: { skipRest?: boolean }
  ) => {
    const newTx: TransactionRecord = {
      ...draft,
      id: `tx_${Date.now()}`,
      cleared: true,
    };
    const nextTransactions = [newTx, ...transactions];
    const nextAccounts = applyTransactionToBalance(accounts, newTx, 1);
    const updatedAcc = nextAccounts.find((a) => a.id === newTx.accountId);

    setTransactions(nextTransactions);
    setAccounts(nextAccounts);
    const txMonthKey = newTx.date.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(txMonthKey)) {
      setSelectedMonthKey(txMonthKey);
    }
    flashBanner(`Saved "${newTx.merchant}" to your spending tracker.`);

    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      const [txEnv, accEnv] = await Promise.all([
        upsertLocalEncryptedRecords(key, vaultMeta, 'transactions', [newTx]),
        updatedAcc
          ? upsertLocalEncryptedRecords(key, vaultMeta, 'accounts', [updatedAcc])
          : Promise.resolve(envelopes.accounts),
      ]);
      setEnvelopes((prev) => ({ ...prev, transactions: txEnv, accounts: accEnv }));
    }

    if (jwtSession && !opts?.skipRest) {
      void restCreateTransaction(jwtSession.accessToken, newTx).catch(console.error);
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      try {
        await Promise.all([
          saveCloudEncryptedRecord(
            authUser.uid,
            'transactions',
            newTx,
            cloudKey,
            vaultMeta.keyVersion,
            false
          ),
          updatedAcc
            ? saveCloudEncryptedRecord(
                authUser.uid,
                'accounts',
                updatedAcc,
                cloudKey,
                vaultMeta.keyVersion,
                true
              )
            : Promise.resolve(),
        ]);
        setCloudSyncStatus('Backed up to Firebase Cloud');
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteTransaction = async (tx: TransactionRecord) => {
    const nextTransactions = transactions.filter((item) => item.id !== tx.id);
    const nextAccounts = applyTransactionToBalance(accounts, tx, -1);
    const updatedAcc = nextAccounts.find((a) => a.id === tx.accountId);

    setTransactions(nextTransactions);
    setAccounts(nextAccounts);
    flashBanner(`Removed "${tx.merchant}" and updated your balance.`);

    const nextTxEnv = removeLocalEncryptedRecord('transactions', tx.id);
    const key = vaultKeyRef.current;
    const nextAccEnv =
      key && vaultMeta && updatedAcc
        ? await upsertLocalEncryptedRecords(key, vaultMeta, 'accounts', [updatedAcc])
        : envelopes.accounts;
    setEnvelopes((prev) => ({ ...prev, transactions: nextTxEnv, accounts: nextAccEnv }));

    if (jwtSession) {
      void restDeleteTransaction(jwtSession.accessToken, tx.id).catch(console.error);
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      try {
        await Promise.all([
          deleteCloudEncryptedRecord(authUser.uid, 'transactions', tx.id),
          updatedAcc
            ? saveCloudEncryptedRecord(
                authUser.uid,
                'accounts',
                updatedAcc,
                cloudKey,
                vaultMeta.keyVersion,
                true
              )
            : Promise.resolve(),
        ]);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleMarkBillPaid = async (bill: RecurringBill) => {
    if (bill.paidForCurrentMonth) return;
    const paidBill: RecurringBill = { ...bill, paidForCurrentMonth: true };
    setRecurringBills((prev) => prev.map((b) => (b.id === bill.id ? paidBill : b)));

    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      const billEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'bills', [paidBill]);
      setEnvelopes((prev) => ({ ...prev, bills: billEnv }));
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      void saveCloudEncryptedRecord(
        authUser.uid,
        'bills',
        paidBill,
        cloudKey,
        vaultMeta.keyVersion,
        false
      ).catch(console.error);
    }

    if (jwtSession) {
      void restPayBill(jwtSession.accessToken, paidBill).catch(() => {});
    }

    await handleAddTransaction(
      {
        merchant: `${bill.provider} — ${bill.title}`,
        category: bill.category,
        accountId: bill.accountId,
        type: 'expense',
        amount: bill.amount,
        date: new Date().toISOString().slice(0, 10),
        note: `Paid recurring debit order (${bill.reference})`,
        referenceCode: bill.reference,
      },
      { skipRest: Boolean(jwtSession) }
    );
  };

  const handleAddAccount = async (draft: Omit<BankAccount, 'id' | 'updatedAtIso'>) => {
    const newAcc: BankAccount = {
      ...draft,
      id: `acc_${Date.now()}`,
      updatedAtIso: new Date().toISOString(),
    };
    const nextAccounts = [...accounts, newAcc];
    setAccounts(nextAccounts);
    flashBanner(`Added "${newAcc.name}" to your accounts.`);

    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      const accEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'accounts', [newAcc]);
      setEnvelopes((prev) => ({ ...prev, accounts: accEnv }));
    }

    if (jwtSession) {
      void restCreateAccount(jwtSession.accessToken, newAcc).catch(console.error);
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      try {
        await saveCloudEncryptedRecord(
          authUser.uid,
          'accounts',
          newAcc,
          cloudKey,
          vaultMeta.keyVersion,
          false
        );
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteAccount = async (account: BankAccount) => {
    const nextAccounts = accounts.filter((a) => a.id !== account.id);
    setAccounts(nextAccounts);
    setFilters((prev) => ({
      ...prev,
      accountIds: prev.accountIds.filter((id) => id !== account.id),
    }));
    flashBanner(`Removed "${account.name}" from your accounts.`);

    const accEnv = removeLocalEncryptedRecord('accounts', account.id);
    setEnvelopes((prev) => ({ ...prev, accounts: accEnv }));

    if (jwtSession) {
      void restDeleteAccount(jwtSession.accessToken, account.id).catch(console.error);
    }

    if (authUser) {
      try {
        await deleteCloudEncryptedRecord(authUser.uid, 'accounts', account.id);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleUpdateBudgetLimit = async (budgetId: string, newLimit: number) => {
    const nextBudgets = budgets.map((b) =>
      b.id === budgetId ? { ...b, monthlyLimit: newLimit } : b
    );
    setBudgets(nextBudgets);
    flashBanner('Updated your monthly budget.');

    const changed = nextBudgets.find((b) => b.id === budgetId);
    const key = vaultKeyRef.current;
    if (key && vaultMeta && changed) {
      const budEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'budgets', [changed]);
      setEnvelopes((prev) => ({ ...prev, budgets: budEnv }));
    }

    if (jwtSession && changed) {
      void restUpsertBudget(jwtSession.accessToken, changed).catch(console.error);
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta && changed) {
      try {
        await saveCloudEncryptedRecord(
          authUser.uid,
          'budgets',
          changed,
          cloudKey,
          vaultMeta.keyVersion,
          true
        );
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAddGoal = async (draft: Omit<SavingsGoal, 'id'>) => {
    const newGoal: SavingsGoal = {
      ...draft,
      id: `goal_${Date.now()}`,
    };
    const nextGoals = [...goals, newGoal];
    setGoals(nextGoals);
    flashBanner(`Saved your goal "${newGoal.title}".`);

    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      const goalEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'goals', [newGoal]);
      setEnvelopes((prev) => ({ ...prev, goals: goalEnv }));
    }

    if (jwtSession) {
      void restCreateGoal(jwtSession.accessToken, newGoal).catch(console.error);
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta) {
      try {
        await saveCloudEncryptedRecord(
          authUser.uid,
          'goals',
          newGoal,
          cloudKey,
          vaultMeta.keyVersion,
          false
        );
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleContributeToGoal = async (goalId: string, amount: number) => {
    const nextGoals = goals.map((g) =>
      g.id === goalId
        ? { ...g, currentAmount: Math.round((g.currentAmount + amount) * 100) / 100 }
        : g
    );
    setGoals(nextGoals);
    const changed = nextGoals.find((g) => g.id === goalId);
    flashBanner(`Added R ${amount.toFixed(2)} toward "${changed?.title ?? 'goal'}".`);

    const key = vaultKeyRef.current;
    if (key && vaultMeta && changed) {
      const goalEnv = await upsertLocalEncryptedRecords(key, vaultMeta, 'goals', [changed]);
      setEnvelopes((prev) => ({ ...prev, goals: goalEnv }));
    }

    if (jwtSession) {
      void restContributeGoal(jwtSession.accessToken, goalId, amount).catch(console.error);
    }

    const cloudKey = getActiveCloudKey();
    if (authUser && cloudKey && vaultMeta && changed) {
      try {
        await saveCloudEncryptedRecord(
          authUser.uid,
          'goals',
          changed,
          cloudKey,
          vaultMeta.keyVersion,
          true
        );
      } catch (err) {
        console.error(err);
      }
    }
  };

  // --- Vault & JWT Security Actions ---

  const handleResetAllData = async () => {
    setAccounts([]);
    setTransactions([]);
    setBudgets([]);
    setGoals([]);
    setRecurringBills([]);
    setFilters(DEFAULT_FILTERS);
    setEnvelopes({ accounts: [], transactions: [], budgets: [], goals: [], bills: [] });

    const key = vaultKeyRef.current;
    if (key && vaultMeta) {
      try {
        await buildEncryptedLocalStore(key, vaultMeta, {
          accounts: [],
          transactions: [],
          budgets: [],
          goals: [],
          bills: [],
        });
      } catch (err) {
        console.error(err);
      }
    } else {
      clearLocalStore();
    }

    if (jwtSession) {
      void restResetWorkspace(jwtSession.accessToken).catch(console.error);
    }

    if (authUser) {
      void firebaseClearAllUserSubcollections(authUser.uid).catch(console.error);
    }

    flashBanner('All balances and dashboards have been reset to 0.00.');
  };

  const handleLockAndSignOut = async () => {
    if (jwtSession) {
      try {
        await revokeJwtSession(jwtSession.accessToken, jwtSession.refreshToken);
      } catch {
        // ignore if already expired
      }
    }
    vaultKeyRef.current = null;
    cloudKeyRef.current = null;
    pendingRegSessionRef.current = null;
    clearLocalStore();
    setJwtSession(null);
    setAuditData(null);
    setTwoFactorStatus({ enabled: false, enabledAtIso: null, recoveryCodesRemaining: 0 });
    setAccounts([]);
    setTransactions([]);
    setBudgets([]);
    setGoals([]);
    setRecurringBills([]);
    setShowOnboardingTutorial(false);
    const resetSub = createDefaultSubscription(null);
    setSubscription(resetSub);
    saveStoredSubscription(resetSub);
    autoPostRanRef.current = false;
    setIsDemoMode(false);
    setDemoAllowed(isDemoAccessAllowed());
    setIsAuthenticated(false);
  };

  const handleRotatePassphrase = async (newPassphrase: string) => {
    const newSalt = generateSaltBase64();
    const newVersion = (vaultMeta?.keyVersion ?? 1) + 1;
    const newKey = await deriveVaultKey(newPassphrase, newSalt, PBKDF2_DEFAULT_ITERATIONS);
    const localVerifier = await createKeyVerifier(newKey, LOCAL_OWNER_ID);
    const nextMeta: VaultMeta = {
      kdfSalt: newSalt,
      kdfIterations: PBKDF2_DEFAULT_ITERATIONS,
      keyVerifier: localVerifier,
      keyVersion: newVersion,
      isCustomPassphrase: true,
      currency: 'ZAR',
    };

    const store = await buildEncryptedLocalStore(newKey, nextMeta, {
      accounts,
      transactions,
      budgets,
      goals,
      bills: recurringBills,
    });
    vaultKeyRef.current = newKey;
    cloudKeyRef.current = newKey;
    setVaultMeta(nextMeta);
    setEnvelopes({
      accounts: store.accounts,
      transactions: store.transactions,
      budgets: store.budgets,
      goals: store.goals,
      bills: store.bills ?? [],
    });

    if (authUser) {
      await rotateCloudVaultKey(authUser.uid, newKey, newSalt, newVersion, {
        accounts,
        transactions,
        budgets,
        goals,
        bills: recurringBills,
      });
      setCloudSyncStatus(`Cloud vault rotated to key v${newVersion}`);
    }
  };

  const triggerFileDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportCsvData = () => {
    const today = new Date().toISOString().slice(0, 10);
    const csv = buildPortfolioCsv({
      exportedAtIso: new Date().toISOString(),
      userName: jwtSession?.user?.name ?? authUser?.displayName ?? 'Heinrich van der Merwe',
      userEmail: jwtSession?.user?.email ?? authUser?.email ?? 'heinrich@finflow.co.za',
      summary: portfolioSummary,
      accounts,
      transactions,
      budgets,
      goals,
    });
    triggerFileDownload(`finflow-sa-export-${today}.csv`, csv, 'text/csv;charset=utf-8;');
    flashBanner('Downloaded your full FinFlow spreadsheet (.csv).');
  };

  const handleExportJsonData = () => {
    const today = new Date().toISOString().slice(0, 10);
    const payload = buildReadableExportJson({
      exportedAtIso: new Date().toISOString(),
      userName: jwtSession?.user?.name ?? authUser?.displayName ?? 'Heinrich van der Merwe',
      userEmail: jwtSession?.user?.email ?? authUser?.email ?? 'heinrich@finflow.co.za',
      summary: portfolioSummary,
      accounts,
      transactions,
      budgets,
      goals,
    });
    triggerFileDownload(
      `finflow-sa-export-${today}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    flashBanner('Downloaded your full readable FinFlow backup (.json).');
  };

  const handleExportEncryptedBackup = () => {
    const store = loadLocalStore();
    if (!store) return;
    const payload = buildVaultExportJson(store);
    triggerFileDownload(
      `finflow-za-encrypted-v${store.meta.keyVersion}.finflow.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    flashBanner('Downloaded locked private backup (.finflow.json).');
  };

  const handleCloudAuthAction = async () => {
    if (authUser) {
      await signOut(auth);
      setCloudSyncStatus('Saved on this device');
      flashBanner('Disconnected Google backup. Your data stays saved on this device.');
      return;
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      if (!user) return;
      const existingProfile = await fetchCloudVaultProfile(user.uid);
      const activeKey = getActiveCloudKey();
      if (!existingProfile && activeKey && vaultMeta) {
        const res = await initializeCloudVault(
          user.uid,
          activeKey,
          vaultMeta.kdfSalt,
          { accounts, transactions, budgets, goals, bills: recurringBills },
          {
            isCustomPassphrase: vaultMeta.isCustomPassphrase,
            avatarId: profileAvatarId,
            theme,
            displayName: user.displayName ?? undefined,
            email: user.email ?? undefined,
          }
        );
        setEnvelopes(res.envelopes);
        setCloudSyncStatus('Backed up to Google');
        flashBanner('Google backup connected.');
      } else if (existingProfile) {
        setCloudSyncStatus('Backed up to Google');
      }
    } catch (err) {
      flashBanner(
        err instanceof Error
          ? `Cloud sign-in cancelled or unavailable: ${err.message}`
          : 'Cloud sign-in unavailable.'
      );
    }
  };

  const handleRegisterJwtInVault = async (input: {
    name: string;
    email: string;
    password: string;
  }) => {
    const session = await registerJwtAccount(input);
    setJwtSession(session);
    const audit = await fetchSecurityAudit(session.accessToken);
    setAuditData(audit);
    flashBanner(`Issued authenticated session for ${session.user?.name ?? input.name}.`);
  };

  const handleLoginJwtInVault = async (input: { email: string; password: string }) => {
    const res = await loginJwtAccount(input);
    if ('requiresTwoFactor' in res && res.requiresTwoFactor === true) {
      throw new Error('This account has 2FA enabled. Sign out and verify on the login screen.');
    }
    const session = res as JwtSessionState;
    setJwtSession(session);
    const audit = await fetchSecurityAudit(session.accessToken).catch(() => null);
    setAuditData(audit);
    flashBanner(`Signed in as ${session.user?.name ?? input.email}.`);
  };

  const handleRefreshJwt = async () => {
    if (!jwtSession) return;
    try {
      const rotated = await refreshJwtSession(jwtSession.refreshToken);
      const nextSession: JwtSessionState = {
        ...jwtSession,
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        expiresAt: rotated.expiresAt,
        jti: rotated.jti,
      };
      setJwtSession(nextSession);
      const audit = await fetchSecurityAudit(nextSession.accessToken);
      setAuditData(audit);
      flashBanner(`Rotated session token to fresh JTI ${rotated.jti.slice(0, 12)}…`);
    } catch (err) {
      flashBanner(err instanceof Error ? err.message : 'Unable to rotate session.');
    }
  };

  const handleSyncEncryptedVault = async () => {
    if (!jwtSession) return;
    const store = loadLocalStore();
    if (!store) {
      flashBanner('No encrypted local vault snapshot available to sync.');
      return;
    }
    setSyncingServer(true);
    try {
      const res = await syncEncryptedVaultViaJwt(jwtSession.accessToken, {
        meta: store.meta,
        accounts: store.accounts,
        transactions: store.transactions,
        budgets: store.budgets,
        goals: store.goals,
      });
      const audit = await fetchSecurityAudit(jwtSession.accessToken);
      setAuditData(audit);
      flashBanner(
        `Synced ${res.envelopeCount} AES-256-GCM envelopes (SHA-256 ${res.digestSha256.slice(0, 16)}…).`
      );
    } catch (err) {
      flashBanner(err instanceof Error ? err.message : 'Encrypted vault sync failed.');
    } finally {
      setSyncingServer(false);
    }
  };

  const handleLogoutJwtOnly = async () => {
    if (!jwtSession) return;
    try {
      await revokeJwtSession(jwtSession.accessToken, jwtSession.refreshToken);
    } catch {
      // Clear local memory even if token already expired
    } finally {
      setJwtSession(null);
      setAuditData(null);
      setTwoFactorStatus({ enabled: false, enabledAtIso: null, recoveryCodesRemaining: 0 });
      flashBanner('Revoked session tokens and cleared session memory.');
    }
  };

  // --- Computed Analytics ---

  const activePaydayWindow = useMemo(
    () => (paydayDay !== 1 ? computePaydayWindow(selectedMonthKey, paydayDay) : undefined),
    [selectedMonthKey, paydayDay]
  );

  const portfolioSummary = useMemo(
    () =>
      computePortfolioSummary(
        accounts,
        transactions,
        budgets,
        selectedMonthKey,
        currencyCode,
        activePaydayWindow
      ),
    [accounts, transactions, budgets, selectedMonthKey, currencyCode, activePaydayWindow]
  );

  const tfsaAnnualTotal = useMemo(
    () =>
      goals
        .filter((g) => g.kind === 'tfsa')
        .reduce((sum, g) => sum + Math.max(0, g.currentAmount), 0),
    [goals]
  );
  const tfsaLifetimeTotal = useMemo(
    () =>
      accounts
        .filter((a) => a.kind === 'tfsa')
        .reduce((sum, a) => sum + Math.max(0, a.balance), 0),
    [accounts]
  );
  const tfsaProgress = useMemo(
    () => calculateTfsaProgress(tfsaAnnualTotal, tfsaLifetimeTotal, saTaxRules),
    [tfsaAnnualTotal, tfsaLifetimeTotal, saTaxRules]
  );

  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, filters, new Date().toISOString().slice(0, 10)),
    [transactions, filters]
  );

  const handleUpdateFilters = (patch: Partial<LedgerFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleAccountFilter = (accountId: string) => {
    setFilters((prev) => {
      const exists = prev.accountIds.includes(accountId);
      return {
        ...prev,
        accountIds: exists
          ? prev.accountIds.filter((id) => id !== accountId)
          : [accountId],
      };
    });
  };

  const handleFilterByCategory = (category: ExpenseCategory) => {
    setFilters((prev) => ({
      ...prev,
      type: 'all',
      period: 'all',
      categories: [category],
    }));
    setActiveTab('transactions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const initialDemoStartedRef = useRef(false);
  useEffect(() => {
    if (initialStartDemo && !initialDemoStartedRef.current) {
      initialDemoStartedRef.current = true;
      void handleStartLiveDemo();
    }
  });
  // Keep /landing route in sync with browser Back/Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setShowLandingRoute(isLandingRoutePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenAuthFromLanding = (mode?: 'login' | 'register') => {
    try {
      window.history.pushState({}, '', '/app');
    } catch {
      // ignore
    }
    setLandingAuthMode(mode ?? 'register');
    setShowLandingRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dedicated Advertising Landing Page (/landing, /promo, /welcome)
  if (!isAuthenticated && showLandingRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--rv-canvas)] text-[var(--rv-ink)] font-display font-bold text-sm">
            Loading FinFlow…
          </div>
        }
      >
        <LandingPage
          onOpenAuth={handleOpenAuthFromLanding}
          onStartDemo={
            demoAllowed
              ? async () => {
                  handleOpenAuthFromLanding();
                  await handleStartLiveDemo();
                }
              : undefined
          }
        />
      </Suspense>
    );
  }

  // Entry Experience: South African Login Screen with Two-Factor Authentication (2FA)
  if (!isAuthenticated) {
    return (
      <TwoFactorLoginScreen
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isCustomPassphrase={vaultMeta?.isCustomPassphrase ?? false}
        selectedAvatarId={profileAvatarId}
        onSelectAvatar={(id) => handleSelectProfileAvatar(id, false)}
        initialMode={landingAuthMode}
        returningProfile={returningProfile}
        canQuickResume={Boolean(authUser?.email)}
        onQuickResume={handleQuickResumeSession}
        onForgetReturningProfile={handleForgetReturningProfile}
        onStartDemo={demoAllowed ? handleStartLiveDemo : undefined}
        onPasswordLogin={handleGatePasswordLogin}
        onVerifyTwoFactorLogin={handleGateVerifyTwoFactorLogin}
        onPasswordRegister={handleGatePasswordRegister}
        onRequestPasswordReset={handleRequestPasswordReset}
        onConfirmRegistrationTwoFactor={handleConfirmRegistrationTwoFactor}
        onCompleteRegistrationEntry={handleCompleteRegistrationEntry}
        onCancelPendingRegistration={handleCancelPendingRegistration}
      />
    );
  }

  const totalEncryptedRecords =
    envelopes.accounts.length +
    envelopes.transactions.length +
    envelopes.budgets.length +
    envelopes.goals.length +
    envelopes.bills.length;

  const activeUserName =
    jwtSession?.user?.name ?? authUser?.displayName ?? 'Heinrich van der Merwe';
  const activeUserEmail =
    jwtSession?.user?.email ?? authUser?.email ?? 'heinrich@finflow.co.za';

  // Payment Gate: require active Paystack subscription after Sign Up (developer Heinrichvandermerwe40@gmail.com & Demo bypass)
  if (!hasDashboardAccess(subscription, activeUserEmail, isDemoMode)) {
    return (
      <Suspense
        fallback={
          <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--rv-canvas)] text-[var(--rv-ink)] font-display font-bold text-sm">
            Loading FinFlow…
          </div>
        }
      >
        <SubscriptionPaywallScreen
          userName={activeUserName}
          userEmail={activeUserEmail}
          onStartPaystackCheckout={handleStartPaystackCheckout}
          onRefreshStatus={handleRefreshSubscriptionStatus}
          onSignOut={() => void handleLockAndSignOut()}
        />
      </Suspense>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--rv-canvas)] text-[var(--rv-ink)] font-display font-bold text-sm">
          Loading FinFlow…
        </div>
      }
    >
      <DashboardShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        userName={activeUserName}
        userEmail={activeUserEmail}
        avatarId={profileAvatarId}
        statusBanner={statusBanner}
        privacyBlur={privacyBlur}
        onTogglePrivacyBlur={() => setPrivacyBlur((prev) => !prev)}
        isDemoMode={isDemoMode}
        onExitDemoToSignUp={handleExitDemoToSignUp}
        onOpenAddTx={() => setShowAddTxModal(true)}
        onOpenExport={() => setShowExportModal(true)}
        onLockAndSignOut={() => void handleLockAndSignOut()}
      >
        <Suspense
          fallback={
            <div className="py-12 text-center text-xs font-display font-bold text-[var(--rv-ink-muted)]">
              Loading view…
            </div>
          }
        >
          {activeTab === 'overview' && (
            <DashboardOverviewView
              userName={activeUserName}
              accounts={accounts}
              transactions={transactions}
              goals={goals}
              summary={portfolioSummary}
              tfsa={tfsaProgress}
              selectedMonthKey={selectedMonthKey}
              currentMonthKey={currentMonthKey}
              paydayWindow={activePaydayWindow}
              onChangeSelectedMonth={setSelectedMonthKey}
              onNavigateTab={setActiveTab}
              onFilterByCategory={handleFilterByCategory}
              onOpenAddTx={() => setShowAddTxModal(true)}
              onOpenAddAccount={handleOpenAddAccountGated}
              onOpenAddGoal={() => setShowAddGoalModal(true)}
              onOpenTerms={() => setShowTermsModal(true)}
            />
          )}

          {activeTab === 'accounts' && (
            <AccountsAndFocusgroup
              accounts={accounts}
              summary={portfolioSummary}
              tfsa={tfsaProgress}
              filters={filters}
              onToggleAccountFilter={handleToggleAccountFilter}
              onUpdateAccountBalance={handleUpdateAccountBalance}
              onDeleteAccount={(acc) => void handleDeleteAccount(acc)}
              onOpenAddAccount={handleOpenAddAccountGated}
              onOpenAddTx={() => setShowAddTxModal(true)}
              onOpenExport={() => setShowExportModal(true)}
            />
          )}

          {activeTab === 'transactions' && (
            <LedgerAndListbox
              accounts={accounts}
              transactions={filteredTransactions}
              envelopes={envelopes.transactions}
              recurringBills={recurringBills}
              filters={filters}
              onUpdateFilters={handleUpdateFilters}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
              onDeleteTransaction={handleDeleteTransaction}
              onOpenAddTx={() => setShowAddTxModal(true)}
              onOpenImportCsv={handleOpenImportCsvGated}
              onOpenAddRecurring={handleOpenAddRecurringGated}
              onToggleBillAutoPost={(bill) => void handleToggleBillAutoPost(bill)}
              onDeleteBill={(bill) => void handleDeleteBill(bill)}
              onMarkBillPaid={handleMarkBillPaid}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsAndTfsa
              budgets={budgets}
              categoryBreakdown={portfolioSummary.categoryBreakdown}
              tfsa={tfsaProgress}
              goals={goals}
              saTaxRules={saTaxRules}
              taxRulesSource={taxRulesSource}
              selectedMonthKey={selectedMonthKey}
              paydayDay={paydayDay}
              onChangePaydayDay={handleChangePaydayDay}
              onOpenPaydayRoutine={() => setShowPaydayModal(true)}
              onUpdateBudgetLimit={handleUpdateBudgetLimit}
              onContributeToGoal={handleContributeToGoal}
              onOpenAddGoal={() => setShowAddGoalModal(true)}
            />
          )}

          {activeTab === 'security' && (
            <SecurityVaultPanel
              meta={
                vaultMeta ?? {
                  kdfSalt: '',
                  kdfIterations: PBKDF2_DEFAULT_ITERATIONS,
                  keyVerifier: { iv: '', ciphertext: '' },
                  keyVersion: 1,
                  isCustomPassphrase: false,
                  currency: 'ZAR',
                }
              }
              sampleEnvelopes={envelopes.transactions}
              totalEncryptedRecords={totalEncryptedRecords}
              isSignedIn={Boolean(authUser)}
              userEmail={authUser?.email ?? null}
              cloudSyncStatus={cloudSyncStatus}
              jwtSession={jwtSession}
              auditData={auditData}
              syncingServer={syncingServer}
              avatarId={profileAvatarId}
              currencyCode={currencyCode}
              onSelectCurrencyCode={handleSelectCurrencyCode}
              subscription={subscription}
              onOpenUpgradeModal={() => openUpgradePrompt()}
              onOpenManageBilling={handleOpenPaystackPortal}
              onTogglePreviewTier={handleTogglePreviewTier}
              twoFactorStatus={twoFactorStatus}
              onSelectAvatar={(id) => handleSelectProfileAvatar(id, true)}
              onBeginTwoFactorSetup={handleBeginTwoFactorSetup}
              onConfirmTwoFactorSetup={handleConfirmTwoFactorSetup}
              onRegenerateRecoveryCodes={handleRegenerateRecoveryCodes}
              onDisableTwoFactor={handleDisableTwoFactor}
              onRotatePassphrase={handleRotatePassphrase}
              onResetAllData={handleResetAllData}
              onLockVault={() => void handleLockAndSignOut()}
              onExportEncryptedBackup={handleExportEncryptedBackup}
              onExportCsv={handleExportCsvData}
              onExportJson={handleExportJsonData}
              onOpenExport={() => setShowExportModal(true)}
              onCloudAuthAction={handleCloudAuthAction}
              onRegisterJwt={handleRegisterJwtInVault}
              onLoginJwt={handleLoginJwtInVault}
              onRefreshJwt={handleRefreshJwt}
              onSyncEncryptedVault={handleSyncEncryptedVault}
              onLogoutJwt={handleLogoutJwtOnly}
              onOpenTerms={() => setShowTermsModal(true)}
              onRequestPasswordReset={handleRequestPasswordReset}
              marketingOptIn={marketingOptIn}
              onToggleMarketingOptIn={handleToggleMarketingOptIn}
              onReplayTutorial={() => setShowOnboardingTutorial(true)}
            />
          )}
        </Suspense>
      </DashboardShell>

      {showAddTxModal && (
        <AddTransactionModal
          accounts={accounts}
          onClose={() => setShowAddTxModal(false)}
          onOpenAddAccount={() => {
            setShowAddTxModal(false);
            setShowAddAccountModal(true);
          }}
          onSubmit={handleAddTransaction}
        />
      )}
      {showAddAccountModal && (
        <AddAccountModal
          onClose={() => setShowAddAccountModal(false)}
          onSubmit={handleAddAccount}
        />
      )}
      {showAddGoalModal && (
        <AddGoalModal
          onClose={() => setShowAddGoalModal(false)}
          onSubmit={handleAddGoal}
        />
      )}
      {showPaydayModal && (
        <PaydayRoutineModal
          windowInfo={computePaydayWindow(selectedMonthKey, paydayDay)}
          summary={portfolioSummary}
          tfsa={tfsaProgress}
          unpaidBillsCount={recurringBills.filter((b) => !b.paidForCurrentMonth).length}
          unpaidBillsTotal={recurringBills
            .filter((b) => !b.paidForCurrentMonth)
            .reduce((sum, b) => sum + b.amount, 0)}
          onOpenAddTx={() => setShowAddTxModal(true)}
          onClose={() => setShowPaydayModal(false)}
        />
      )}
      {showImportModal && (
        <BankStatementImportModal
          accounts={accounts}
          existingTransactions={transactions}
          onImportRows={handleImportBankRows}
          onClose={() => setShowImportModal(false)}
        />
      )}
      {showExportModal && (
        <ExportDataModal
          counts={{
            accounts: accounts.length,
            transactions: transactions.length,
            budgets: budgets.length,
            goals: goals.length,
          }}
          onClose={() => setShowExportModal(false)}
          onExportCsv={handleExportCsvData}
          onExportJson={handleExportJsonData}
          onExportEncrypted={handleExportEncryptedBackup}
        />
      )}
      {showAddRecurringModal && (
        <AddRecurringBillModal
          accounts={accounts}
          onClose={() => setShowAddRecurringModal(false)}
          onOpenAddAccount={() => {
            setShowAddRecurringModal(false);
            handleOpenAddAccountGated();
          }}
          onSubmit={(bill) => void handleAddRecurringBill(bill)}
        />
      )}
      {showUpgradeModal && (
        <ProUpgradeModal
          subscription={subscription}
          reason={upgradeReason}
          onStartPaystackCheckout={handleStartPaystackCheckout}
          onClose={() => setShowUpgradeModal(false)}
        />
      )}
      {showTermsModal && (
        <TermsAndConditionsModal onClose={() => setShowTermsModal(false)} />
      )}
      {showOnboardingTutorial && (
        <InteractiveOnboardingTutorial
          userName={activeUserName}
          paydayDay={paydayDay}
          onChangePaydayDay={handleChangePaydayDay}
          onClose={() => {
            markOnboardingTutorialDone(jwtSession?.user?.id ?? authUser?.uid);
            setShowOnboardingTutorial(false);
          }}
          onLaunchAddAccount={() => {
            markOnboardingTutorialDone(jwtSession?.user?.id ?? authUser?.uid);
            setShowOnboardingTutorial(false);
            setActiveTab('accounts');
            handleOpenAddAccountGated();
          }}
          onLaunchCsvImport={() => {
            markOnboardingTutorialDone(jwtSession?.user?.id ?? authUser?.uid);
            setShowOnboardingTutorial(false);
            setActiveTab('transactions');
            handleOpenImportCsvGated();
          }}
        />
      )}
    </Suspense>
  );
}
