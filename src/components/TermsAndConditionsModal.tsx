import { AlertTriangle, FileText, ShieldCheck, X } from 'lucide-react';
import { NdebeleBeadStrip } from './BotanicalIllustrations';
import { DEFAULT_SA_TAX_RULES } from '../config/saTaxRules';

interface TermsAndConditionsModalProps {
  onClose: () => void;
}

export function TermsAndConditionsModal({ onClose }: TermsAndConditionsModalProps) {
  const annualCap = `R ${DEFAULT_SA_TAX_RULES.tfsaAnnualLimit.toLocaleString('en-US')}`;
  const lifetimeCap = `R ${DEFAULT_SA_TAX_RULES.tfsaLifetimeLimit.toLocaleString('en-US')}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="FinFlow Terms and Conditions and Accuracy Disclaimer"
      className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] rv-bezel-shell flex flex-col">
        <div className="rv-bezel-core overflow-hidden flex flex-col max-h-[90dvh]">
          <NdebeleBeadStrip
            orientation="horizontal"
            className="!rounded-none !border-x-0 !border-t-0 shrink-0"
          />

          <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs leading-relaxed text-[var(--rv-ink)]">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Terms &amp; Conditions · South Africa</span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--rv-ink)]">
                  Terms of Use &amp; Accuracy Disclaimer
                </h2>
                <p className="text-[11px] text-[var(--rv-ink-muted)]">
                  Effective date: 1 March 2026 · Operated by Heinrich van der Merwe
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Terms and Conditions"
                className="w-8 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Highlighted Accuracy & Double-Check Warning */}
            <div className="rounded-xl border border-[#D89A32] bg-[#F9EFD8]/65 dark:bg-[#DDA234]/15 p-3.5 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#8A5D12] dark:text-[#F4C76E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-display font-bold text-[var(--rv-ink)]">
                  Important: figures and insights can contain inaccuracies — always double-check
                </div>
                <p className="text-[var(--rv-ink-muted)]">
                  FinFlow calculates balances, category totals, and insights from the CSV files and
                  entries you upload or type in. Pending card holds, bank minimum reserves, skipped
                  or duplicate statement rows, currency conversions, and auto-categorized merchants
                  can be incomplete or inaccurate. Always verify your actual balance, debit orders,
                  and tax figures directly against your official bank statements and SARS eFiling
                  before acting on them.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <section className="space-y-1">
                <h3 className="font-display font-bold text-sm text-[var(--rv-ink)]">
                  1. Personal tracking tool only (not financial or tax advice)
                </h3>
                <p className="text-[var(--rv-ink-muted)]">
                  FinFlow is a personal budgeting and record-keeping application. FinFlow is not a
                  bank, not a registered Financial Services Provider (FSP) under the South African
                  Financial Advisory and Intermediary Services Act (FAIS Act 37 of 2002), and not a
                  registered tax practitioner. Finance insights, budget comparisons, debt payoff
                  projections, Retirement Annuity refund estimates, and SARS Tax-Free Savings
                  trackers ({annualCap} annual / {lifetimeCap} lifetime) are mathematical summaries
                  of your own entries for informational purposes only — never personalized
                  investment, tax, or legal advice.
                </p>
              </section>

              <section className="space-y-1">
                <h3 className="font-display font-bold text-sm text-[var(--rv-ink)]">
                  2. Bank statement imports &amp; automated categorization
                </h3>
                <p className="text-[var(--rv-ink-muted)]">
                  Banks change CSV layouts, date formats, pending hold behaviour, and fee columns
                  without notice. While FinFlow checks for duplicate rows, pending holds, and
                  common South African merchant names, automated sorting (including rule-based and
                  AI-assisted sorting) can misclassify entries or treat internal transfers as
                  income/spending if a bank description is ambiguous. Review imported entries and
                  confirm your synced account balance after every upload.
                </p>
              </section>

              <section className="space-y-1">
                <h3 className="font-display font-bold text-sm text-[var(--rv-ink)]">
                  3. SARS tax rules &amp; regulatory updates
                </h3>
                <p className="text-[var(--rv-ink-muted)]">
                  FinFlow updates SARS tax brackets and TFSA limits when National Budget changes
                  take effect, but tax rules depend on your full personal circumstances across all
                  financial institutions (withdrawals do not restore TFSA room, and limits apply per
                  person across all banks combined). You remain solely responsible for confirming
                  your exact contribution totals with your product providers and SARS.
                </p>
              </section>

              <section className="space-y-1">
                <h3 className="font-display font-bold text-sm text-[var(--rv-ink)]">
                  4. Privacy, client-side encryption &amp; backups
                </h3>
                <p className="text-[var(--rv-ink-muted)]">
                  FinFlow never asks for your online banking login or PIN. Financial records are
                  encrypted on your device with AES-256-GCM before optional cloud sync. Keep your
                  login password, vault passphrase, and 2FA recovery codes safe, and export regular
                  CSV or JSON backups from Settings.
                </p>
              </section>

              <section className="space-y-1">
                <h3 className="font-display font-bold text-sm text-[var(--rv-ink)]">
                  5. Limitation of liability &amp; subscriptions
                </h3>
                <p className="text-[var(--rv-ink-muted)]">
                  FinFlow is provided &quot;as is&quot; without warranty of uninterrupted or
                  error-free calculation. To the maximum extent permitted by South African law
                  (including the Consumer Protection Act where applicable), FinFlow and its founder
                  are not liable for overdraft fees, SARS penalties, missed debit orders, or
                  financial losses resulting from reliance on app figures. Paid subscriptions are
                  billed via Paystack and can be cancelled anytime in Settings.
                </p>
              </section>

              <section className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-3 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                <div className="text-[11px] text-[var(--rv-ink-muted)]">
                  <strong className="text-[var(--rv-ink)]">Questions or support:</strong> Contact
                  Heinrich van der Merwe on WhatsApp / phone at{' '}
                  <span className="font-mono-num font-semibold text-[var(--rv-ink)]">
                    081 534 9663
                  </span>{' '}
                  or email{' '}
                  <span className="font-semibold text-[var(--rv-ink)]">
                    Heinrichvandermerwe40@gmail.com
                  </span>
                  .
                </div>
              </section>
            </div>

            <div className="pt-2 border-t border-[var(--rv-hairline)] flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-6 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] cursor-pointer"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
