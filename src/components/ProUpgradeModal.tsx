import { useState } from 'react';
import { Check, ShieldCheck, X } from 'lucide-react';
import {
  FINFLOW_PLANS,
  TIER_COMPARISON_ROWS,
  type BillingInterval,
  type SubscriptionRecord,
} from '../config/subscriptionPlans';
import type { PaystackCheckoutResult } from '../lib/paystackClient';
import { NdebeleBeadStrip } from './BotanicalIllustrations';
import { useI18n } from '../utils/i18n';

interface ProUpgradeModalProps {
  subscription: SubscriptionRecord;
  reason?: string | null;
  onStartPaystackCheckout: (interval: BillingInterval) => Promise<PaystackCheckoutResult>;
  onClose: () => void;
}

export function ProUpgradeModal({
  subscription,
  reason,
  onStartPaystackCheckout,
  onClose,
}: ProUpgradeModalProps) {
  const { tx } = useI18n();
  const [interval, setInterval] = useState<BillingInterval>('annual');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedPlan = FINFLOW_PLANS[interval];

  const handleCheckout = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await onStartPaystackCheckout(interval);
      if (res.mode === 'inline_activated') {
        onClose();
        return;
      }
      if (res.mode === 'live' && res.authorizationUrl) {
        window.location.href = res.authorizationUrl;
        return;
      }
      setNotice(
        res.message ||
          'Online card checkout is temporarily unavailable. Message support on WhatsApp (081 534 9663) to activate your account.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start Paystack checkout.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-upgrade-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl rv-bezel-shell max-h-[92dvh] overflow-y-auto">
        <div className="rv-bezel-core overflow-hidden">
          <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-t-0" />
          <div className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="pro-upgrade-title" className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rv-ink)]">
                  FinFlow Pro
                </h2>
                {reason ? (
                  <p className="text-xs font-semibold text-[#1F513F] dark:text-[#6EE7B7] mt-1">
                    {reason}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                    {tx('Unlimited accounts, bank statement CSV imports, and recurring bills.')}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close upgrade dialog"
                onClick={onClose}
                className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Monthly vs Annual Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]">
              <button
                type="button"
                onClick={() => setInterval('monthly')}
                className={`py-2.5 px-3 rounded-xl text-left transition-all cursor-pointer ${
                  interval === 'monthly'
                    ? 'bg-[#1F513F] text-[#FFFDF8] shadow-xs'
                    : 'text-[var(--rv-ink)] hover:bg-[var(--rv-surface-elevated)]'
                }`}
              >
                <div className="text-xs font-display font-extrabold">{tx('Monthly')}</div>
                <div className="text-sm font-mono-num font-extrabold mt-0.5">R 49 / mo</div>
              </button>
              <button
                type="button"
                onClick={() => setInterval('annual')}
                className={`py-2.5 px-3 rounded-xl text-left transition-all cursor-pointer relative ${
                  interval === 'annual'
                    ? 'bg-[#1F513F] text-[#FFFDF8] shadow-xs'
                    : 'text-[var(--rv-ink)] hover:bg-[var(--rv-surface-elevated)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-display font-extrabold">{tx('Annual')}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#E4A93C] text-[#1D2B22] text-[9.5px] font-display font-extrabold">
                    {tx('2 Months Free')}
                  </span>
                </div>
                <div className="text-sm font-mono-num font-extrabold mt-0.5">R 490 / yr</div>
              </button>
            </div>

            {/* Free vs Pro Comparison Table */}
            <div className="rounded-2xl border border-[var(--rv-border)] overflow-hidden bg-[var(--rv-surface)]/50">
              <div className="grid grid-cols-[1.4fr_0.8fr_1fr] gap-2 px-3.5 py-2 border-b border-[var(--rv-border)] bg-[var(--rv-surface)] text-[10.5px] font-display font-extrabold uppercase tracking-wider text-[var(--rv-ink-muted)]">
                <span>{tx('Feature')}</span>
                <span>{tx('Free (R 0)')}</span>
                <span className="text-[#1F513F] dark:text-[#6EE7B7]">Pro ({selectedPlan.priceLabel})</span>
              </div>
              <div className="divide-y divide-[var(--rv-hairline)]">
                {TIER_COMPARISON_ROWS.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[1.4fr_0.8fr_1fr] gap-2 px-3.5 py-2 text-[11.5px] items-center"
                  >
                    <span className="font-semibold text-[var(--rv-ink)]">{tx(row.label)}</span>
                    <span className="text-[var(--rv-ink-muted)]">{tx(row.free)}</span>
                    <span className="font-bold text-[#1F513F] dark:text-[#6EE7B7] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{tx(row.pro)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {notice && (
              <div className="rounded-xl border border-[#C9AA72] bg-[#FAF2DE] dark:bg-[#1E2A23] px-3.5 py-2.5 text-xs text-[var(--rv-ink)]">
                {notice}
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#C94A4A]">
                {error}
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--rv-ink-muted)]">
                <ShieldCheck className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0" />
                <span>{tx('Secured by Paystack SA · Card & Instant EFT · Cancel anytime')}</span>
              </div>
              <button
                type="button"
                data-testid="paystack-checkout-cta"
                disabled={busy}
                onClick={() => void handleCheckout()}
                className="h-10 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-extrabold hover:bg-[#184132] disabled:opacity-50 cursor-pointer whitespace-nowrap shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)]"
              >
                {busy
                  ? tx('Connecting Paystack…')
                  : subscription.tier === 'pro'
                    ? tx('Switch plan via Paystack')
                    : tx('Start Pro · {price}', { price: selectedPlan.priceLabel })}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
