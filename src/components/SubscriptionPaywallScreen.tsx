import { useState } from 'react';
import { ArrowUpRight, Check, Lock, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  FINFLOW_PLANS,
  type BillingInterval,
} from '../config/subscriptionPlans';
import {
  NdebeleBeadStrip,
  ProteaCornerSprig,
  SidebarBrandEmblem,
} from './BotanicalIllustrations';

interface SubscriptionPaywallScreenProps {
  userName: string;
  userEmail: string;
  onStartPaystackCheckout: (interval: BillingInterval) => Promise<{
    mode: 'live' | 'setup_required';
    authorizationUrl?: string;
    message?: string;
  }>;
  onRefreshStatus: () => Promise<void>;
  onSignOut: () => void;
}

const INCLUDED_FEATURES = [
  'Unlimited bank accounts across 63 currencies',
  'Auto-recurring monthly debit orders & salary tracking',
  'SA bank statement CSV import & auto-categorization',
  'Custom payday cycles & 5-minute payday routine',
  'SARS TFSA cap tracker, RA tax-back & debt payoff tools',
  'End-to-end encryption & Two-Factor Authentication (2FA)',
] as const;

export function SubscriptionPaywallScreen({
  userName,
  userEmail,
  onStartPaystackCheckout,
  onRefreshStatus,
  onSignOut,
}: SubscriptionPaywallScreenProps) {
  const [interval, setInterval] = useState<BillingInterval>('annual');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedPlan = FINFLOW_PLANS[interval];
  const firstName = userName.trim().split(' ')[0] || 'there';

  const handleSubscribe = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await onStartPaystackCheckout(interval);
      if (res.mode === 'live' && res.authorizationUrl) {
        window.location.href = res.authorizationUrl;
        return;
      }
      setNotice(
        res.message ||
          'Paystack checkout is configured and awaiting live API keys on the server.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open Paystack checkout.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckPayment = async () => {
    setError(null);
    setNotice(null);
    setChecking(true);
    try {
      await onRefreshStatus();
      setNotice('Checked your subscription status. Complete Paystack checkout to activate access.');
    } catch {
      setError('Unable to verify status right now. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      data-testid="subscription-paywall-screen"
      className="min-h-[100dvh] bg-[var(--rv-canvas)] text-[var(--rv-ink)] flex flex-col justify-between relative overflow-x-hidden"
    >
      {/* Top Bar */}
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SidebarBrandEmblem className="w-12 h-10" />
          <div>
            <span className="block font-display text-lg font-extrabold tracking-tight leading-none text-[var(--rv-ink)]">
              FinFlow
            </span>
            <span className="text-[11px] font-medium text-[var(--rv-ink-muted)]">
              Simple Money
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-xs font-mono-num text-[var(--rv-ink-muted)]">
            {userEmail}
          </span>
          <button
            type="button"
            data-testid="paywall-signout-btn"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#C94A4A] hover:text-[#C94A4A] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Paywall Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-lg relative">
          <ProteaCornerSprig
            variant="top-right"
            className="hidden sm:block absolute -top-9 -right-6 w-28 h-20 z-20 pointer-events-none"
          />
          <ProteaCornerSprig
            variant="bottom-left"
            className="hidden sm:block absolute -bottom-8 -left-6 w-28 h-20 z-20 pointer-events-none"
          />

          <div className="rv-bezel-shell relative z-10">
            <div className="rv-bezel-core overflow-hidden">
              <NdebeleBeadStrip
                orientation="horizontal"
                className="!rounded-none !border-x-0 !border-t-0"
              />

              <div className="p-6 sm:p-7 space-y-5">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Activate Your Account</span>
                  </div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--rv-ink)]">
                    Welcome, {firstName}
                  </h1>
                  <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">
                    Choose a plan below to unlock your FinFlow dashboard. Cancel anytime from Settings.
                  </p>
                </div>

                {/* Monthly / Annual Plan Selector */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="paywall-plan-monthly"
                    onClick={() => setInterval('monthly')}
                    className={`p-3.5 rounded-2xl border-[1.5px] text-left transition-all cursor-pointer ${
                      interval === 'monthly'
                        ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72] shadow-[0_10px_22px_-12px_rgba(31,81,63,0.65)]'
                        : 'bg-[var(--rv-surface)] text-[var(--rv-ink)] border-[var(--rv-border)] hover:border-[#1F513F]'
                    }`}
                  >
                    <div className="text-xs font-display font-bold opacity-90">Monthly</div>
                    <div className="font-mono-num text-xl font-extrabold mt-1">R 49</div>
                    <div className="text-[11px] opacity-80 mt-0.5">per month</div>
                  </button>

                  <button
                    type="button"
                    data-testid="paywall-plan-annual"
                    onClick={() => setInterval('annual')}
                    className={`p-3.5 rounded-2xl border-[1.5px] text-left transition-all cursor-pointer ${
                      interval === 'annual'
                        ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72] shadow-[0_10px_22px_-12px_rgba(31,81,63,0.65)]'
                        : 'bg-[var(--rv-surface)] text-[var(--rv-ink)] border-[var(--rv-border)] hover:border-[#1F513F]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-display font-bold opacity-90">Annual</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#E4A93C] text-[#1D2B22] text-[9.5px] font-display font-extrabold">
                        Save 2 Months
                      </span>
                    </div>
                    <div className="font-mono-num text-xl font-extrabold mt-1">R 490</div>
                    <div className="text-[11px] opacity-80 mt-0.5">per year (~R 41/mo)</div>
                  </button>
                </div>

                {/* Included Features List */}
                <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/70 p-4 space-y-2">
                  {INCLUDED_FEATURES.map((item) => (
                    <div key={item} className="flex items-start gap-2 text-xs text-[var(--rv-ink)]">
                      <Check className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                {notice && (
                  <p className="rounded-xl border border-[#C9AA72] bg-[#FAF2DE] dark:bg-[#1E2A23] px-3.5 py-2.5 text-xs text-[var(--rv-ink)]">
                    {notice}
                  </p>
                )}

                {error && (
                  <p role="alert" className="text-xs font-semibold text-[#C94A4A]">
                    {error}
                  </p>
                )}

                {/* Primary Subscribe CTA */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    data-testid="paywall-subscribe-btn"
                    disabled={busy}
                    onClick={() => void handleSubscribe()}
                    className="group w-full h-11 pl-5 pr-1.5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-bold text-xs flex items-center justify-between hover:bg-[#184132] active:scale-[0.98] transition-all shadow-[0_10px_22px_-10px_rgba(31,81,63,0.65)] disabled:opacity-50 cursor-pointer"
                  >
                    <span>
                      {busy
                        ? 'Opening Paystack Checkout…'
                        : `Continue to Payment — ${selectedPlan.priceLabel}`}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#E4A93C] text-[#1D2B22] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--rv-ink-muted)]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                      <span>Secured by Paystack · Card &amp; Instant EFT</span>
                    </span>
                    <button
                      type="button"
                      disabled={checking}
                      onClick={() => void handleCheckPayment()}
                      className="inline-flex items-center gap-1 text-[11px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${checking ? 'animate-spin' : ''}`} />
                      <span>Already paid? Refresh</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Heritage Ribbon */}
      <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-b-0" />
    </div>
  );
}
