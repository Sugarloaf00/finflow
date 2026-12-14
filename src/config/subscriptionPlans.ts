export type SubscriptionTier = 'free' | 'beta' | 'pro';
export type BillingInterval = 'monthly' | 'annual';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'cancelled' | 'none';

export interface SubscriptionRecord {
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  interval: BillingInterval | null;
  paystackCustomerCode?: string | null;
  paystackSubscriptionCode?: string | null;
  paystackEmailToken?: string | null;
  nextBillingDateIso?: string | null;
  cancelAtPeriodEnd?: boolean;
  updatedAtIso: string;
}

export interface PlanDefinition {
  id: BillingInterval;
  name: string;
  priceZar: number;
  amountCents: number; // Paystack ZAR subunits (cents)
  paystackInterval: 'monthly' | 'annually';
  badge?: string;
  priceLabel: string;
  subLabel: string;
}

export const FREE_TIER_MAX_ACCOUNTS = 2;

export const FINFLOW_PLANS: Record<BillingInterval, PlanDefinition> = {
  monthly: {
    id: 'monthly',
    name: 'FinFlow Pro Monthly',
    priceZar: 49,
    amountCents: 4900,
    paystackInterval: 'monthly',
    priceLabel: 'R 49 / month',
    subLabel: 'Billed monthly via Paystack · Cancel anytime',
  },
  annual: {
    id: 'annual',
    name: 'FinFlow Pro Annual',
    priceZar: 490,
    amountCents: 49000,
    paystackInterval: 'annually',
    badge: 'Save R 98 · 2 Months Free',
    priceLabel: 'R 490 / year',
    subLabel: 'Works out to R 40.83 / month · Cancel anytime',
  },
};

export interface TierFeatureRow {
  label: string;
  free: string;
  pro: string;
}

export const TIER_COMPARISON_ROWS: readonly TierFeatureRow[] = [
  { label: 'Bank Accounts & Cards', free: 'Up to 2 accounts', pro: 'Unlimited accounts (63 currencies)' },
  { label: 'Manual Money In, Out & Transfers', free: 'Included', pro: 'Included' },
  { label: 'Auto-Recurring Debit Orders & Salary', free: 'Manual only', pro: 'Automatic monthly posting' },
  { label: 'SA Bank Statement CSV Import', free: '—', pro: 'FNB, Capitec, Standard, Absa, Nedbank, Discovery' },
  { label: 'SARS TFSA Cap & RA Tax-Back Calculator', free: 'Basic TFSA', pro: 'Full SARS TFSA + RA Refund + Debt Simulator' },
  { label: 'Payday Cycles & 5-Min Payday Routine', free: 'Standard month', pro: 'Custom 15th/25th cycles + Partner Split' },
  { label: 'Excel / CSV / JSON Full Export', free: 'Included', pro: 'Included' },
];

export function hasProAccess(sub: SubscriptionRecord | null | undefined): boolean {
  if (!sub) return true; // Default Founding 50 Beta access
  if (sub.tier === 'beta') return true;
  if (sub.tier === 'pro' && (sub.status === 'active' || sub.status === 'trialing')) {
    return true;
  }
  return false;
}

export function createDefaultBetaSubscription(): SubscriptionRecord {
  return {
    tier: 'beta',
    status: 'active',
    interval: null,
    updatedAtIso: new Date().toISOString(),
  };
}

const SUB_STORAGE_KEY = 'finflow_subscription_v1';

export function loadStoredSubscription(): SubscriptionRecord {
  try {
    const raw = localStorage.getItem(SUB_STORAGE_KEY);
    if (!raw) return createDefaultBetaSubscription();
    const parsed = JSON.parse(raw) as Partial<SubscriptionRecord>;
    if (parsed.tier === 'free' || parsed.tier === 'beta' || parsed.tier === 'pro') {
      return {
        tier: parsed.tier,
        status: parsed.status ?? (parsed.tier === 'free' ? 'none' : 'active'),
        interval: parsed.interval ?? null,
        paystackCustomerCode: parsed.paystackCustomerCode ?? null,
        paystackSubscriptionCode: parsed.paystackSubscriptionCode ?? null,
        nextBillingDateIso: parsed.nextBillingDateIso ?? null,
        cancelAtPeriodEnd: Boolean(parsed.cancelAtPeriodEnd),
        updatedAtIso: parsed.updatedAtIso ?? new Date().toISOString(),
      };
    }
    return createDefaultBetaSubscription();
  } catch {
    return createDefaultBetaSubscription();
  }
}

export function saveStoredSubscription(sub: SubscriptionRecord): void {
  try {
    localStorage.setItem(SUB_STORAGE_KEY, JSON.stringify(sub));
  } catch {
    // ignore storage errors
  }
}
