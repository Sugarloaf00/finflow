import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Eye,
  EyeOff,
  FileSpreadsheet,
  PiggyBank,
  Sparkles,
  X,
} from 'lucide-react';
import { NdebeleBeadStrip, ProteaCornerSprig } from './BotanicalIllustrations';
import { getProfileAvatar } from './ProfileAvatarPicker';
import { BankBadgeIcon } from './SouthAfricanArt';
import { useI18n } from '../utils/i18n';
import type { SouthAfricanBankCode } from '../types/finance';
import type { PaydayCycleDay } from '../utils/paydayCycle';

export interface InteractiveOnboardingTutorialProps {
  userName: string;
  paydayDay: PaydayCycleDay;
  onChangePaydayDay: (day: PaydayCycleDay) => void;
  onClose: () => void;
  onLaunchAddAccount: () => void;
  onLaunchCsvImport: () => void;
}

const TUTORIAL_BANKS: ReadonlyArray<{ id: SouthAfricanBankCode; label: string }> = [
  { id: 'fnb', label: 'FNB' },
  { id: 'capitec', label: 'Capitec' },
  { id: 'standard', label: 'Standard' },
  { id: 'absa', label: 'Absa' },
  { id: 'nedbank', label: 'Nedbank' },
  { id: 'discovery', label: 'Discovery' },
  { id: 'tymebank', label: 'TymeBank' },
  { id: 'easyequities', label: 'EasyEquities' },
];

const TUTORIAL_STORAGE_PREFIX = 'finflow_onboarding_tutorial_v1_';

export function hasCompletedOnboardingTutorial(userId?: string | null): boolean {
  if (!userId) return false;
  try {
    return localStorage.getItem(`${TUTORIAL_STORAGE_PREFIX}${userId}`) === 'done';
  } catch {
    return false;
  }
}

export function markOnboardingTutorialDone(userId?: string | null): void {
  if (!userId) return;
  try {
    localStorage.setItem(`${TUTORIAL_STORAGE_PREFIX}${userId}`, 'done');
  } catch {
    // ignore storage errors
  }
}

const SAMPLE_CSV_ROWS = [
  {
    merchant: 'CHECKERS HYPER CENTURION',
    amount: '-R 842.50',
    category: 'Groceries',
    color: '#1F513F',
    bg: '#E2EFE7',
  },
  {
    merchant: 'ENGEN 1-STOP N1 SOUTH',
    amount: '-R 650.00',
    category: 'Transport & Fuel',
    color: '#8A5A10',
    bg: '#FAF0D7',
  },
  {
    merchant: 'AFRIHOST FIBRE 100MBPS',
    amount: '-R 799.00',
    category: 'Connectivity',
    color: '#2B629E',
    bg: '#E6F0FA',
  },
] as const;

const PAYDAY_CHOICES: ReadonlyArray<{ day: PaydayCycleDay; label: string; hint: string }> = [
  { day: 25, label: '25th', hint: 'Most SA salaries' },
  { day: 20, label: '20th', hint: 'Mid-late month' },
  { day: 15, label: '15th', hint: 'Mid-month cycle' },
  { day: 1, label: '1st', hint: 'Calendar month' },
];

const TOTAL_STEPS = 5;

export function InteractiveOnboardingTutorial({
  userName,
  paydayDay,
  onChangePaydayDay,
  onClose,
  onLaunchAddAccount,
  onLaunchCsvImport,
}: InteractiveOnboardingTutorialProps) {
  const { tx } = useI18n();
  const [step, setStep] = useState(0);

  // Interactive mini-sandbox states inside the tutorial
  const [demoBlurred, setDemoBlurred] = useState(false);
  const [triedBlur, setTriedBlur] = useState(false);
  const [selectedBank, setSelectedBank] = useState<SouthAfricanBankCode>('fnb');
  const [csvSorted, setCsvSorted] = useState(false);
  const [paydayPicked, setPaydayPicked] = useState(false);

  const firstName = userName.trim().split(/\s+/)[0] || 'Friend';

  const pebbles = getProfileAvatar('pebbles');
  const timon = getProfileAvatar('timon');
  const kiki = getProfileAvatar('kiki');
  const bokkie = getProfileAvatar('bokkie');
  const zuri = getProfileAvatar('zuri');

  const stepGuides = [
    {
      avatar: pebbles,
      guideName: 'Pebbles the Penguin',
      badge: tx('Step 1 of 5 · Welcome'),
      title: `Sawubona, ${firstName}!`,
      subtitle: tx(
        'Your dashboard starts clean at R 0.00. Let us take a quick 45-second tour so you know where everything lives.'
      ),
    },
    {
      avatar: timon,
      guideName: 'Timon the Meerkat',
      badge: tx('Step 2 of 5 · My Banks'),
      title: tx('Add your banks without passwords'),
      subtitle: tx(
        'In My Banks, add your cheque, savings, or credit card accounts. FinFlow never asks for your banking login or PIN.'
      ),
    },
    {
      avatar: kiki,
      guideName: 'Kiki the Sugarbird',
      badge: tx('Step 3 of 5 · Spending & CSV'),
      title: tx('Drop in a bank CSV to skip typing'),
      subtitle: tx(
        'Export a CSV from your banking app and drop it into Spending. Local shops get sorted for you and duplicates are skipped.'
      ),
    },
    {
      avatar: bokkie,
      guideName: 'Bokkie the Springbok',
      badge: tx('Step 4 of 5 · Payday & Goals'),
      title: tx('Pick the day your salary lands'),
      subtitle: tx(
        'Your budget resets on your real payday, and Budgets & Goals tracks your R 46,000 yearly SARS tax-free savings limit.'
      ),
    },
    {
      avatar: zuri,
      guideName: 'Zuri & the Mzansi Squad',
      badge: tx('Step 5 of 5 · Ready'),
      title: tx('You are ready to start'),
      subtitle: tx(
        'Pick your first move below. You can replay this tour anytime from Settings.'
      ),
    },
  ];

  const current = stepGuides[step];
  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="FinFlow interactive quick-start tutorial"
      data-testid="interactive-onboarding-tutorial"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1B1814]/60 backdrop-blur-[3px]"
    >
      <div className="relative w-full max-w-[540px] animate-[ffFadeIn_240ms_ease-out]">
        <ProteaCornerSprig
          variant="top-right"
          className="hidden sm:block absolute -top-7 -right-6 w-24 h-20 z-20 pointer-events-none"
        />

        <div className="rv-bezel-shell shadow-2xl">
          <div className="rv-bezel-core bg-[var(--rv-surface-elevated)] overflow-hidden">
            {/* Heritage Ndebele Trim */}
            <NdebeleBeadStrip
              orientation="horizontal"
              className="!rounded-none !border-x-0 !border-t-0"
            />

            {/* Header: Progress Bar + Skip */}
            <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-[var(--rv-border)] flex items-center justify-between gap-3">
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                  <span>{current.badge}</span>
                  <span className="font-mono-num text-[var(--rv-ink-muted)]">
                    {step + 1}/{TOTAL_STEPS}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--rv-surface)] overflow-hidden border border-[var(--rv-border)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1F513F] via-[#D89A32] to-[#1F513F] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                aria-label="Close tutorial"
                data-testid="tutorial-skip-btn"
                onClick={onClose}
                className="h-8 px-3 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-display font-bold text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)] hover:border-[#1F513F] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>{tx('Skip')}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mascot Guide Banner + Interactive Stage */}
            <div className="px-5 sm:px-6 py-5 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full p-1 bg-[#FAF6EE] dark:bg-[#1A211D] ring-2 ring-[#1F513F]/80 ring-offset-2 ring-offset-[var(--rv-surface-elevated)] shadow-sm shrink-0 flex items-center justify-center">
                  <img
                    src={current.avatar.src}
                    alt={current.guideName}
                    draggable={false}
                    className="w-full h-full object-contain select-none"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-display font-bold uppercase tracking-wide text-[#8A5A10] dark:text-[#F6C86E]">
                    <Sparkles className="w-3 h-3" />
                    <span>{current.guideName}</span>
                  </span>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--rv-ink)] leading-snug">
                    {current.title}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-[var(--rv-ink-muted)] leading-relaxed">
                    {current.subtitle}
                  </p>
                </div>
              </div>

              {/* === STEP 1 INTERACTIVE SANDBOX: Privacy Blur Eye Toggle === */}
              {step === 0 && (
                <div className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-display font-bold text-[var(--rv-ink)]">
                      {tx('Try it: tap the eye icon to hide your balance in public')}
                    </span>
                    {triedBlur && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E2EFE7] dark:bg-[#1F513F]/35 text-[#1F513F] dark:text-[#6EE7B7] text-[10.5px] font-bold">
                        <Check className="w-3 h-3" />
                        <span>{tx('Got it')}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)]">
                    <div>
                      <span className="text-[10.5px] font-display font-bold text-[var(--rv-ink-muted)] block">
                        Total Balance
                      </span>
                      <span
                        className={`font-mono-num text-xl font-extrabold text-[var(--rv-ink)] transition-all ${
                          demoBlurred ? 'blur-[6px] select-none' : ''
                        }`}
                      >
                        R 14,500.00
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="tutorial-privacy-try-btn"
                      onClick={() => {
                        setDemoBlurred((prev) => !prev);
                        setTriedBlur(true);
                      }}
                      className="h-9 px-3.5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-1.5 hover:bg-[#184132] active:scale-[0.97] transition-all cursor-pointer"
                    >
                      {demoBlurred ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[#E4A93C]" />
                          <span>{tx('Show balance')}</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#E4A93C]" />
                          <span>{tx('Hide balance')}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { icon: Building2, label: 'My Banks', desc: 'Accounts & cards' },
                      { icon: FileSpreadsheet, label: 'Spending', desc: 'CSV & bills' },
                      { icon: PiggyBank, label: 'Budgets & Goals', desc: 'Payday & SARS' },
                    ].map((nav) => (
                      <div
                        key={nav.label}
                        className="px-2 py-2 rounded-xl bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)]"
                      >
                        <nav.icon className="w-4 h-4 text-[#1F513F] dark:text-[#6EE7B7] mx-auto mb-1" />
                        <span className="block text-[11px] font-display font-bold text-[var(--rv-ink)]">
                          {nav.label}
                        </span>
                        <span className="block text-[10px] text-[var(--rv-ink-muted)]">
                          {nav.desc}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* === STEP 2 INTERACTIVE SANDBOX: Pick Your South African Bank === */}
              {step === 1 && (
                <div className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] p-4 space-y-3">
                  <span className="block text-[11px] font-display font-bold text-[var(--rv-ink)]">
                    {tx('Try it: tap your main bank to preview how it appears in My Banks')}
                  </span>

                  <div className="grid grid-cols-4 gap-2">
                    {TUTORIAL_BANKS.map((bank) => {
                      const active = selectedBank === bank.id;
                      return (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => setSelectedBank(bank.id)}
                          className={`p-2 rounded-xl border text-center flex flex-col items-center gap-1 transition-all cursor-pointer ${
                            active
                              ? 'border-[#1F513F] bg-[#E2EFE7]/70 dark:bg-[#1F513F]/30 shadow-xs'
                              : 'border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] hover:border-[#1F513F]/50'
                          }`}
                        >
                          <BankBadgeIcon bank={bank.id} className="w-7 h-7" eager />
                          <span className="text-[10px] font-display font-bold text-[var(--rv-ink)] truncate w-full">
                            {bank.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--rv-surface-elevated)] border border-[#1F513F]/35">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BankBadgeIcon bank={selectedBank} className="w-8 h-8 shrink-0" eager />
                      <div className="min-w-0">
                        <span className="block text-xs font-display font-extrabold text-[var(--rv-ink)] truncate">
                          {TUTORIAL_BANKS.find((b) => b.id === selectedBank)?.label ?? 'FNB'} Cheque Account
                        </span>
                        <span className="block text-[10.5px] text-[var(--rv-ink-muted)]">
                          {tx('Ready for CSV upload or quick manual entries')}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-extrabold text-[#1F513F] dark:text-[#6EE7B7] shrink-0">
                      R 0.00
                    </span>
                  </div>
                </div>
              )}

              {/* === STEP 3 INTERACTIVE SANDBOX: Auto-Sort SA Bank CSV === */}
              {step === 2 && (
                <div className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-display font-bold text-[var(--rv-ink)]">
                      {tx('Try it: see how FinFlow sorts a raw bank statement')}
                    </span>
                    <button
                      type="button"
                      data-testid="tutorial-sort-csv-btn"
                      onClick={() => setCsvSorted((prev) => !prev)}
                      className="h-8 px-3 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-[11px] font-display font-bold hover:bg-[#184132] active:scale-[0.97] transition-all cursor-pointer shrink-0"
                    >
                      {csvSorted ? tx('Reset example') : tx('Auto-sort rows')}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {SAMPLE_CSV_ROWS.map((row) => (
                      <div
                        key={row.merchant}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)]"
                      >
                        <div className="min-w-0">
                          <span className="block text-[11.5px] font-mono-num font-bold text-[var(--rv-ink)] truncate">
                            {row.merchant}
                          </span>
                          {csvSorted ? (
                            <span
                              className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-display font-bold"
                              style={{ backgroundColor: row.bg, color: row.color }}
                            >
                              {row.category}
                            </span>
                          ) : (
                            <span className="block text-[10px] text-[var(--rv-ink-muted)]">
                              Uncategorized CSV row
                            </span>
                          )}
                        </div>
                        <span className="font-mono-num text-xs font-extrabold text-[#C94A4A] shrink-0">
                          {row.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* === STEP 4 INTERACTIVE CONTROL: Real Payday Cycle Picker === */}
              {step === 3 && (
                <div className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold text-[var(--rv-ink)]">
                      <Calendar className="w-3.5 h-3.5 text-[#1F513F] dark:text-[#6EE7B7]" />
                      <span>{tx('Set your real payday now (updates your account live)')}</span>
                    </span>
                    {paydayPicked && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E2EFE7] dark:bg-[#1F513F]/35 text-[#1F513F] dark:text-[#6EE7B7] text-[10.5px] font-bold">
                        <Check className="w-3 h-3" />
                        <span>{tx('Saved')}</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PAYDAY_CHOICES.map((opt) => {
                      const active = paydayDay === opt.day;
                      return (
                        <button
                          key={opt.day}
                          type="button"
                          data-testid={`tutorial-payday-${opt.day}`}
                          onClick={() => {
                            onChangePaydayDay(opt.day);
                            setPaydayPicked(true);
                          }}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                            active
                              ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72] shadow-sm'
                              : 'bg-[var(--rv-surface-elevated)] text-[var(--rv-ink)] border-[var(--rv-border)] hover:border-[#1F513F]'
                          }`}
                        >
                          <span className="block font-display text-sm font-extrabold">
                            {opt.label}
                          </span>
                          <span
                            className={`block text-[10px] mt-0.5 ${
                              active ? 'text-[#FAF6EE]/80' : 'text-[var(--rv-ink-muted)]'
                            }`}
                          >
                            {opt.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* === STEP 5: Launch Actions with Full Squad === */}
              {step === 4 && (
                <div className="rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] p-4 space-y-3">
                  <div className="flex items-center justify-center gap-2">
                    {[pebbles, timon, kiki, bokkie, zuri].map((m) => (
                      <img
                        key={m.id}
                        src={m.src}
                        alt={m.name}
                        draggable={false}
                        className="w-10 h-10 rounded-full object-contain bg-[var(--rv-surface-elevated)] border border-[var(--rv-border)] p-0.5 select-none"
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      data-testid="tutorial-launch-add-bank"
                      onClick={onLaunchAddAccount}
                      className="h-11 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center justify-center gap-2 hover:bg-[#184132] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Building2 className="w-4 h-4 text-[#E4A93C]" />
                      <span>{tx('Add my first bank')}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="tutorial-launch-csv"
                      onClick={onLaunchCsvImport}
                      className="h-11 px-4 rounded-full border-[1.5px] border-[#1F513F] bg-[var(--rv-surface-elevated)] text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] inline-flex items-center justify-center gap-2 hover:bg-[#1F513F]/10 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>{tx('Upload a bank CSV')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Footer Step Navigation */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="h-10 px-4 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] inline-flex items-center gap-1.5 hover:border-[#1F513F] disabled:opacity-35 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{tx('Back')}</span>
                </button>

                {/* Step dots */}
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setStep(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === step
                          ? 'w-6 bg-[#1F513F]'
                          : idx < step
                            ? 'w-2 bg-[#D89A32]'
                            : 'w-2 bg-[var(--rv-border)]'
                      }`}
                    />
                  ))}
                </div>

                {step < TOTAL_STEPS - 1 ? (
                  <button
                    type="button"
                    data-testid="tutorial-next-btn"
                    onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
                    className="h-10 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-1.5 hover:bg-[#184132] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>{tx('Next')}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#E4A93C]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="tutorial-finish-btn"
                    onClick={onClose}
                    className="h-10 px-5 rounded-full border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] cursor-pointer"
                  >
                    {tx('Explore dashboard')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
