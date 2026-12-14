import { useState } from 'react';
import { CheckCircle2, Circle, Sparkles, X } from 'lucide-react';
import { formatZAR, type PortfolioSummary, type TfsaProgress } from '../utils/finance';
import type { PaydayWindow } from '../utils/paydayCycle';

interface PaydayRoutineModalProps {
  windowInfo: PaydayWindow;
  summary: PortfolioSummary;
  tfsa: TfsaProgress;
  unpaidBillsTotal: number;
  unpaidBillsCount: number;
  onOpenAddTx: () => void;
  onClose: () => void;
}

export function PaydayRoutineModal({
  windowInfo,
  summary,
  tfsa,
  unpaidBillsTotal,
  unpaidBillsCount,
  onOpenAddTx,
  onClose,
}: PaydayRoutineModalProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const toggle = (id: string) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }));

  const steps = [
    {
      id: 'salary',
      title: '1. Log your salary or main income',
      desc:
        summary.monthlyIncome > 0
          ? `Great — you already logged ${formatZAR(summary.monthlyIncome)} coming in this cycle.`
          : 'Tap "+ Add Money In" to record your salary so your budget math starts fresh.',
    },
    {
      id: 'bills',
      title: '2. Set aside money for upcoming debit orders',
      desc:
        unpaidBillsCount > 0
          ? `You have ${unpaidBillsCount} upcoming bill(s) totaling ${formatZAR(unpaidBillsTotal)}. Keep this amount safe in your cheque account.`
          : 'All tracked recurring bills are marked paid for this cycle!',
    },
    {
      id: 'savings',
      title: '3. Pay yourself first (Savings & Tax-Free)',
      desc:
        tfsa.annualRemaining > 0
          ? `You still have ${formatZAR(tfsa.annualRemaining)} of tax-free room left this year. Even a small automatic transfer counts.`
          : 'Awesome — you reached your annual tax-free cap for this year!',
    },
    {
      id: 'safe',
      title: '4. Check your safe-to-spend leftover',
      desc: `After expenses so far, you have ${formatZAR(Math.max(0, summary.monthlyCashflow))} left over for this cycle (${windowInfo.label}).`,
    },
  ];

  const doneCount = steps.filter((s) => checked[s.id]).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="5-Minute Payday Routine"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rv-bezel-shell max-h-[90dvh] overflow-y-auto">
        <div className="rv-bezel-core p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                <Sparkles className="w-3.5 h-3.5 text-[#D89A32]" />
                <span>5-Minute Payday Checklist</span>
              </p>
              <h2 className="font-display text-xl font-extrabold text-[var(--rv-ink)] mt-0.5">
                Your Payday Routine
              </h2>
              <p className="text-xs text-[var(--rv-ink-muted)]">
                Active cycle: <strong>{windowInfo.label}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payday routine"
              className="w-8 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            {steps.map((step) => {
              const isDone = Boolean(checked[step.id]);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => toggle(step.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                    isDone
                      ? 'bg-[#1F513F]/8 border-[#1F513F]/35'
                      : 'bg-[var(--rv-surface)] border-[var(--rv-border)] hover:border-[#1F513F]/40'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-[#1F513F] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-[var(--rv-ink-muted)] shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div
                      className={`font-display text-sm font-extrabold ${
                        isDone ? 'line-through opacity-70' : 'text-[var(--rv-ink)]'
                      }`}
                    >
                      {step.title}
                    </div>
                    <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed">{step.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--rv-hairline)]">
            <span className="text-xs font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
              {doneCount} / {steps.length} done
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAddTx();
                }}
                className="h-9 px-4 rounded-full border border-[var(--rv-border)] text-xs font-display font-bold cursor-pointer"
              >
                + Add Money In
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
