import { useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Lock, X } from 'lucide-react';
import type {
  AccountCurrency,
  AccountKind,
  BankAccount,
  ExpenseCategory,
  RecurringBill,
  SavingsGoal,
  SouthAfricanBankCode,
  TransactionRecord,
  TransactionType,
} from '../types/finance';
import {
  ALL_EXPENSE_CATEGORIES,
  BANK_LABELS,
  formatZAR,
  validateTransactionInput,
} from '../utils/finance';
import { getCurrencyOption, WORLD_CURRENCIES } from '../config/countryThemes';
import { DEMO_VAULT_PASSPHRASE } from '../utils/crypto';
import { NdebeleBeadStrip } from './BotanicalIllustrations';
import { RandiMascot } from './SouthAfricanArt';
import { useI18n } from '../utils/i18n';

interface AddTransactionModalProps {
  accounts: BankAccount[];
  onClose: () => void;
  onOpenAddAccount?: () => void;
  onSubmit: (tx: Omit<TransactionRecord, 'id' | 'cleared'>) => void;
}

export function AddTransactionModal({
  accounts,
  onClose,
  onOpenAddAccount,
  onSubmit,
}: AddTransactionModalProps) {
  const { tx, tCategory } = useI18n();
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<ExpenseCategory>('Groceries');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id ?? '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedAccount = accounts.find((a) => a.id === accountId) ?? accounts[0] ?? null;
  const destinationAccount = accounts.find((a) => a.id === toAccountId) ?? null;
  const parsedPreviewAmount = Number(amount.replace(/[,\s]/g, ''));
  const hasValidPreviewAmount = Number.isFinite(parsedPreviewAmount) && parsedPreviewAmount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateTransactionInput({
      merchant,
      amount,
      type,
      category,
      accountId: selectedAccount?.id ?? '',
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      date,
      note,
    });
    if (!result.ok || !result.value) {
      setErrors(result.errors);
      return;
    }
    onSubmit(result.value);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-tx-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rv-bezel-shell max-h-[92dvh] overflow-y-auto">
        <div className="rv-bezel-core overflow-hidden">
          <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-t-0" />
          <div className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="add-tx-title" className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
                {tx('Add entry')}
              </h2>
              <p className="text-xs text-[var(--rv-ink-muted)]">
                {tx('Record a payment out, money in, or transfer between accounts.')}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close transaction dialog"
              onClick={onClose}
              className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {accounts.length === 0 ? (
            <div
              data-testid="add-tx-requires-account"
              className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-6 text-center space-y-4"
            >
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-extrabold text-[var(--rv-ink)]">
                  {tx('First, add a bank account')}
                </h3>
                <p className="text-xs text-[var(--rv-ink-muted)] leading-relaxed max-w-sm mx-auto">
                  Every entry updates an account balance so your totals stay accurate.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-full border border-[var(--rv-border)] text-xs font-display font-bold cursor-pointer"
                >
                  Cancel
                </button>
                {onOpenAddAccount && (
                  <button
                    type="button"
                    data-testid="add-first-account-cta"
                    onClick={onOpenAddAccount}
                    className="h-10 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] cursor-pointer"
                  >
                    + Add Your First Account
                  </button>
                )}
              </div>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Clear Color-Coded Money Out (-) vs Money In (+) vs Move Money Tabs */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'expense', label: tx('− Money Out'), activeCls: 'border-[#C94A4A] bg-[#C94A4A] text-white' },
                  { id: 'income', label: tx('+ Money In'), activeCls: 'border-[#C9AA72] bg-[#1F513F] text-[#FFFDF8]' },
                  { id: 'transfer', label: tx('⇄ Move Money'), activeCls: 'border-[#2B629E] bg-[#2B629E] text-white' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={type === item.id}
                  onClick={() => {
                    setType(item.id);
                    if (item.id === 'income') {
                      setCategory('Income & Salary');
                    } else if (item.id === 'transfer') {
                      setCategory('Stokvel & Savings');
                      if (!toAccountId || toAccountId === accountId) {
                        const other = accounts.find((a) => a.id !== accountId);
                        setToAccountId(other?.id ?? '');
                      }
                    } else if (category === 'Income & Salary') {
                      setCategory('Groceries');
                    }
                  }}
                  className={`h-10 rounded-full border-[1.5px] text-xs font-display font-bold cursor-pointer transition-colors ${
                    type === item.id
                      ? item.activeCls
                      : 'border-[var(--rv-hairline)] bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] hover:text-[var(--rv-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="tx-merchant" className="block text-xs font-bold mb-1">
                {type === 'income'
                  ? tx('Where did this money come from?')
                  : type === 'transfer'
                    ? tx('Transfer Description')
                    : tx('Where did you spend?')}
              </label>
              <input
                id="tx-merchant"
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder={
                  type === 'income'
                    ? 'e.g. Monthly Salary, Freelance Client, Bonus'
                    : type === 'transfer'
                      ? 'e.g. Move to Emergency Savings'
                      : 'e.g. Checkers Sixty60, Engen, Eskom Prepaid'
                }
                className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
              />
              {errors.merchant && (
                <p role="alert" className="text-xs text-[#DE3831] font-semibold mt-1">
                  {errors.merchant}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="tx-amount" className="block text-xs font-bold mb-1">
                  Amount (ZAR)
                </label>
                <input
                  id="tx-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="845.50"
                  className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                />
                {errors.amount && (
                  <p role="alert" className="text-xs text-[#DE3831] font-semibold mt-1">
                    {errors.amount}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="tx-date" className="block text-xs font-bold mb-1">
                  {tx('Date')}
                </label>
                <input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                />
                {errors.date && (
                  <p role="alert" className="text-xs text-[#DE3831] font-semibold mt-1">
                    {errors.date}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="tx-category" className="block text-xs font-bold mb-1">
                  {tx('Category')}
                </label>
                <select
                  id="tx-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                >
                  {ALL_EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {tCategory(cat)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tx-account" className="block text-xs font-bold mb-1">
                  {type === 'transfer'
                    ? 'From Account'
                    : type === 'income'
                      ? 'Paid Into Account'
                      : 'Paid From Account'}
                </label>
                <select
                  id="tx-account"
                  value={selectedAccount?.id ?? ''}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatZAR(acc.balance)})
                    </option>
                  ))}
                </select>
                {errors.accountId && (
                  <p role="alert" className="text-xs text-[#DE3831] font-semibold mt-1">
                    {errors.accountId}
                  </p>
                )}
              </div>
            </div>

            {type === 'transfer' && (
              <div>
                <label htmlFor="tx-to-account" className="block text-xs font-bold mb-1">
                  To Account (Destination)
                </label>
                <select
                  id="tx-to-account"
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                >
                  {accounts.filter((a) => a.id !== selectedAccount?.id).length === 0 ? (
                    <option value="">Add a second account to transfer between accounts</option>
                  ) : (
                    accounts
                      .filter((a) => a.id !== selectedAccount?.id)
                      .map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({formatZAR(acc.balance)})
                        </option>
                      ))
                  )}
                </select>
                {errors.toAccountId && (
                  <p role="alert" className="text-xs text-[#DE3831] font-semibold mt-1">
                    {errors.toAccountId}
                  </p>
                )}
              </div>
            )}

            {/* Live Balance Sync Preview ("For Dummies") */}
            {selectedAccount && hasValidPreviewAmount && (
              <div
                data-testid="tx-live-math-preview"
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                  type === 'income'
                    ? 'bg-[#1F513F]/8 border-[#1F513F]/30 text-[#1F513F] dark:text-[#6EE7B7]'
                    : type === 'expense'
                      ? 'bg-[#C94A4A]/8 border-[#C94A4A]/30 text-[#B42318] dark:text-[#FCA5A5]'
                      : 'bg-[#2B629E]/8 border-[#2B629E]/30 text-[#1E4A7A] dark:text-[#93C5FD]'
                }`}
              >
                {type === 'income' && (
                  <span>
                    Adds <strong>+{formatZAR(parsedPreviewAmount)}</strong> to {selectedAccount.name}:{' '}
                    <span className="font-mono-num">
                      {formatZAR(selectedAccount.balance)} →{' '}
                      {formatZAR(Math.round((selectedAccount.balance + parsedPreviewAmount) * 100) / 100)}
                    </span>
                  </span>
                )}
                {type === 'expense' && (
                  <span>
                    Subtracts <strong>−{formatZAR(parsedPreviewAmount)}</strong> from {selectedAccount.name}:{' '}
                    <span className="font-mono-num">
                      {formatZAR(selectedAccount.balance)} →{' '}
                      {formatZAR(Math.round((selectedAccount.balance - parsedPreviewAmount) * 100) / 100)}
                    </span>
                  </span>
                )}
                {type === 'transfer' && destinationAccount && (
                  <span>
                    Moves <strong>{formatZAR(parsedPreviewAmount)}</strong> from {selectedAccount.name} to{' '}
                    {destinationAccount.name} (Total Balance stays unchanged).
                  </span>
                )}
              </div>
            )}

            <div>
              <label htmlFor="tx-note" className="block text-xs font-bold mb-1">
                {tx('Note (Optional)')}
              </label>
              <input
                id="tx-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Monthly groceries or petrol slip"
                className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] text-xs font-display font-bold hover:bg-[var(--rv-surface)] cursor-pointer"
              >
                {tx('Cancel')}
              </button>
              <button
                type="submit"
                className={`px-6 h-10 rounded-full text-[#FFFDF8] border text-xs font-display font-bold shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer ${
                  type === 'expense'
                    ? 'bg-[#C94A4A] border-[#C94A4A] hover:opacity-95'
                    : type === 'transfer'
                      ? 'bg-[#2B629E] border-[#2B629E] hover:opacity-95'
                      : 'bg-[#1F513F] border-[#C9AA72] hover:bg-[#184132]'
                }`}
              >
                {type === 'income'
                  ? tx('Save Money In (+)')
                  : type === 'transfer'
                    ? tx('Save Transfer')
                    : tx('Save Money Out (−)')}
              </button>
            </div>
          </form>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface AddAccountModalProps {
  onClose: () => void;
  onSubmit: (account: Omit<BankAccount, 'id' | 'updatedAtIso'>) => void;
}

export function AddAccountModal({ onClose, onSubmit }: AddAccountModalProps) {
  const { tx, tAccountKind } = useI18n();
  const [name, setName] = useState('');
  const [bank, setBank] = useState<SouthAfricanBankCode>('fnb');
  const [kind, setKind] = useState<AccountKind>('savings');
  const [currency, setCurrency] = useState<AccountCurrency>(() => getCurrencyOption().code);
  const [last4, setLast4] = useState('');
  const [balance, setBalance] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedBal = Number(balance.replace(/[,\s]/g, ''));
    if (!name.trim()) {
      setError('Account nickname is required.');
      return;
    }
    const trimmedLast4 = last4.trim();
    if (trimmedLast4 && !/^\d{4}$/.test(trimmedLast4)) {
      setError('Enter 4 digits for the card/account ending, or leave it blank.');
      return;
    }
    if (!balance.trim() || !Number.isFinite(parsedBal)) {
      setError('Enter a valid starting ZAR balance (e.g. 0 or 5000).');
      return;
    }
    const accentByBank: Record<SouthAfricanBankCode, BankAccount['accentColor']> = {
      fnb: 'green',
      capitec: 'blue',
      standard: 'blue',
      absa: 'red',
      nedbank: 'green',
      discovery: 'gold',
      tymebank: 'gold',
      easyequities: 'red',
    };
    onSubmit({
      name: name.trim(),
      bank,
      kind,
      currency,
      last4: trimmedLast4 || '0000',
      balance: Math.round(parsedBal * 100) / 100,
      accentColor: accentByBank[bank],
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-acc-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rv-bezel-shell">
        <div className="rv-bezel-core overflow-hidden">
          <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-t-0" />
          <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="add-acc-title" className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
              {tx('Add bank account')}
            </h2>
            <button
              type="button"
              aria-label="Close account dialog"
              onClick={onClose}
              className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="acc-name" className="block text-xs font-bold mb-1">
                {tx('Account Label')}
              </label>
              <input
                id="acc-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Nedbank Savvy Plus"
                className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="acc-bank" className="block text-xs font-bold mb-1">
                  {tx('Institution')}
                </label>
                <select
                  id="acc-bank"
                  value={bank}
                  onChange={(e) => setBank(e.target.value as SouthAfricanBankCode)}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                >
                  {(Object.keys(BANK_LABELS) as SouthAfricanBankCode[]).map((code) => (
                    <option key={code} value={code}>
                      {BANK_LABELS[code]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="acc-kind" className="block text-xs font-bold mb-1">
                  {tx('Account Type')}
                </label>
                <select
                  id="acc-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as AccountKind)}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                >
                  <option value="cheque">{tAccountKind('cheque')}</option>
                  <option value="savings">{tAccountKind('savings')}</option>
                  <option value="tfsa">{tAccountKind('tfsa')}</option>
                  <option value="stokvel">{tAccountKind('stokvel')}</option>
                  <option value="credit">{tAccountKind('credit')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="acc-currency" className="block text-xs font-bold mb-1">
                  {tx('Currency')}
                </label>
                <select
                  id="acc-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as AccountCurrency)}
                  className="w-full h-10 px-2.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num font-bold"
                >
                  {(['Africa', 'Major Global', 'Americas', 'Europe', 'Asia & Middle East'] as const).map(
                    (region) => (
                      <optgroup key={region} label={region}>
                        {WORLD_CURRENCIES.filter((c) => c.region === region).map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.code} ({c.symbol})
                          </option>
                        ))}
                      </optgroup>
                    )
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="acc-last4" className="block text-xs font-bold mb-1">
                  Last 4 (Opt)
                </label>
                <input
                  id="acc-last4"
                  type="text"
                  maxLength={4}
                  value={last4}
                  onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
                  placeholder="4821"
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="acc-balance" className="block text-xs font-bold mb-1">
                  Balance ({currency})
                </label>
                <input
                  id="acc-balance"
                  type="number"
                  step="0.01"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  placeholder="15000.00"
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#DE3831] font-semibold">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] text-xs font-display font-bold hover:bg-[var(--rv-surface)] cursor-pointer"
              >
                {tx('Cancel')}
              </button>
              <button
                type="submit"
                className="px-5 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer"
              >
                {tx('Save Account')}
              </button>
            </div>
          </form>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AddGoalModalProps {
  onClose: () => void;
  onSubmit: (goal: Omit<SavingsGoal, 'id'>) => void;
}

export function AddGoalModal({ onClose, onSubmit }: AddGoalModalProps) {
  const { tx, tAccountKind } = useI18n();
  const [title, setTitle] = useState('');
  const [institution, setInstitution] = useState('TymeBank GoalSave');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('2027-06-30');
  const [kind, setKind] = useState<SavingsGoal['kind']>('stokvel');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    const current = Number(currentAmount || '0');
    if (!title.trim()) {
      setError('Goal name is required.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('Enter a target ZAR amount above 0.');
      return;
    }
    onSubmit({
      title: title.trim(),
      institution: institution.trim() || 'South African Vault',
      targetAmount: Math.round(target * 100) / 100,
      currentAmount: Math.max(0, Math.round(current * 100) / 100),
      monthlyContribution: Math.round((target / 12) * 100) / 100,
      targetDate,
      kind,
      accent: kind === 'tfsa' ? 'gold' : kind === 'stokvel' ? 'blue' : 'green',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-goal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rv-bezel-shell">
        <div className="rv-bezel-core overflow-hidden">
          <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-t-0" />
          <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="add-goal-title" className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
              {tx('Create savings goal')}
            </h2>
            <button
              type="button"
              aria-label="Close goal dialog"
              onClick={onClose}
              className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="goal-title" className="block text-xs font-bold mb-1">
                {tx('Goal Name')}
              </label>
              <input
                id="goal-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Garden Route Roadtrip or Borehole Fund"
                className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="goal-kind" className="block text-xs font-bold mb-1">
                  {tx('Category')}
                </label>
                <select
                  id="goal-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as SavingsGoal['kind'])}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                >
                  <option value="stokvel">{tAccountKind('stokvel')}</option>
                  <option value="tfsa">{tAccountKind('tfsa')}</option>
                  <option value="emergency">{tAccountKind('emergency')}</option>
                  <option value="travel">{tAccountKind('travel')}</option>
                </select>
              </div>
              <div>
                <label htmlFor="goal-inst" className="block text-xs font-bold mb-1">
                  Bank / Platform
                </label>
                <input
                  id="goal-inst"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="goal-target" className="block text-xs font-bold mb-1">
                  Target (ZAR)
                </label>
                <input
                  id="goal-target"
                  type="number"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="25000"
                  className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="goal-current" className="block text-xs font-bold mb-1">
                  Saved So Far (ZAR)
                </label>
                <input
                  id="goal-current"
                  type="number"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label htmlFor="goal-date" className="block text-xs font-bold mb-1">
                Target Date
              </label>
              <input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#DE3831] font-semibold">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] text-xs font-display font-bold hover:bg-[var(--rv-surface)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer"
              >
                {tx('Save Goal')}
              </button>
            </div>
          </form>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LockedVaultGateProps {
  isCustomPassphrase: boolean;
  isCloudMode: boolean;
  errorMessage: string | null;
  unlocking: boolean;
  onUnlock: (passphrase: string) => Promise<void>;
}

export function LockedVaultGate({
  isCustomPassphrase,
  isCloudMode,
  errorMessage,
  unlocking,
  onUnlock,
}: LockedVaultGateProps) {
  const [passphrase, setPassphrase] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) return;
    await onUnlock(passphrase);
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-[var(--rv-canvas)] text-[var(--rv-ink)]">
      <div className="w-full max-w-md rv-bezel-shell">
        <div className="rv-bezel-core p-8 space-y-6 text-center">
          <div className="flex justify-center">
            <RandiMascot locked={true} className="w-36 h-36" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              FinFlow is Locked
            </h1>
            <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
              Your account is locked for your safety. Enter your password to open your{' '}
              {isCloudMode ? 'private cloud' : 'saved'} money dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-left">
            <div>
              <label htmlFor="unlock-passphrase" className="block text-xs font-bold mb-1">
                Password
              </label>
              <input
                id="unlock-passphrase"
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full h-11 px-4 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
              />
            </div>

            {!isCustomPassphrase && !isCloudMode && (
              <p className="text-xs text-[var(--rv-ink-muted)] font-mono-num">
                Demo password:{' '}
                <strong className="text-[var(--rv-ink)]">{DEMO_VAULT_PASSPHRASE}</strong>
              </p>
            )}

            {errorMessage && (
              <p role="alert" className="text-xs font-bold text-[#DE3831]">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={unlocking || !passphrase}
              className="w-full h-11 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#184132] disabled:opacity-50 shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{unlocking ? 'Unlocking…' : 'Unlock FinFlow'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

interface ExportDataModalProps {
  counts: {
    accounts: number;
    transactions: number;
    budgets: number;
    goals: number;
  };
  onClose: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onExportEncrypted?: () => void;
}

export function ExportDataModal({
  counts,
  onClose,
  onExportCsv,
  onExportJson,
}: ExportDataModalProps) {
  const { tx } = useI18n();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-data-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rv-bezel-shell">
        <div className="rv-bezel-core overflow-hidden">
          <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-t-0" />
          <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="export-data-title" className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
                {tx('Export All My Data')}
              </h2>
              <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                Download a full copy of your accounts, spending, budgets, and goals anytime.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close export dialog"
              onClick={onClose}
              className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl border border-[var(--rv-hairline)] bg-[var(--rv-surface)] px-4 py-2.5 text-xs font-mono-num text-[var(--rv-ink-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[var(--rv-ink)]">{counts.accounts}</strong>{' '}
              {counts.accounts === 1 ? 'account' : 'accounts'}
            </span>
            <span>·</span>
            <span>
              <strong className="text-[var(--rv-ink)]">{counts.transactions}</strong>{' '}
              {counts.transactions === 1 ? 'entry' : 'entries'}
            </span>
            <span>·</span>
            <span>
              <strong className="text-[var(--rv-ink)]">{counts.goals}</strong>{' '}
              {counts.goals === 1 ? 'goal' : 'goals'}
            </span>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onExportCsv();
                onClose();
              }}
              className="w-full p-4 rounded-2xl border border-[#C9AA72] bg-[#1F513F] text-[#FFFDF8] text-left flex items-center justify-between gap-3 hover:bg-[#184132] active:scale-[0.99] transition-all shadow-[0_8px_18px_-8px_rgba(31,81,63,0.55)] cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileSpreadsheet className="w-5 h-5 text-[#E4A93C] shrink-0" strokeWidth={2} />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold">
                    Download Excel / CSV Spreadsheet
                  </div>
                  <div className="text-xs opacity-90">
                    Opens in Excel, Google Sheets, or Numbers (.csv)
                  </div>
                </div>
              </div>
              <Download className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onExportJson();
                onClose();
              }}
              className="w-full p-4 rounded-2xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-left flex items-center justify-between gap-3 hover:bg-[var(--rv-surface)] active:scale-[0.99] transition-transform cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileJson className="w-5 h-5 text-[#2B629E] dark:text-[#7DD3FC] shrink-0" strokeWidth={2} />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[var(--rv-ink)]">
                    Download Full JSON Data
                  </div>
                  <div className="text-xs text-[var(--rv-ink-muted)]">
                    Complete readable backup of everything (.json)
                  </div>
                </div>
              </div>
              <Download className="w-4 h-4 text-[var(--rv-ink-muted)] shrink-0" />
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AddRecurringBillModalProps {
  accounts: BankAccount[];
  onClose: () => void;
  onOpenAddAccount?: () => void;
  onSubmit: (bill: Omit<RecurringBill, 'id' | 'paidForCurrentMonth'>) => void;
}

export function AddRecurringBillModal({
  accounts,
  onClose,
  onOpenAddAccount,
  onSubmit,
}: AddRecurringBillModalProps) {
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState<ExpenseCategory>('Housing & Levies');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('25');
  const [autoPost, setAutoPost] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amount.replace(/[,\s]/g, ''));
    const parsedDay = Math.max(1, Math.min(31, Math.round(Number(dueDay) || 1)));

    if (!title.trim()) {
      setError('Give this recurring item a short name (e.g. Home Fibre or Monthly Salary).');
      return;
    }
    if (!accountId) {
      setError('Choose which bank account this recurring entry belongs to.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid monthly amount greater than 0.');
      return;
    }

    onSubmit({
      title: title.trim(),
      provider: provider.trim() || title.trim(),
      category,
      accountId,
      amount: Math.round(parsedAmount * 100) / 100,
      dueDay: parsedDay,
      frequency: 'Monthly',
      type,
      autoPost,
      reference: `AUTO-${parsedDay}`,
      description: autoPost
        ? `Automatically posts on day ${parsedDay} every month.`
        : `Monthly reminder on day ${parsedDay} (manual confirmation).`,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-recurring-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rv-bezel-shell max-h-[92dvh] overflow-y-auto">
        <div className="rv-bezel-core overflow-hidden">
          <NdebeleBeadStrip orientation="horizontal" className="!rounded-none !border-x-0 !border-t-0" />
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 id="add-recurring-title" className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
                  Add recurring bill or salary
                </h2>
                <p className="text-xs text-[var(--rv-ink-muted)]">
                  Set rent, fibre, insurance, or salary once so it posts on schedule each month.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close recurring dialog"
                onClick={onClose}
                className="w-9 h-9 rounded-full border-[1.5px] border-[var(--rv-border)] inline-flex items-center justify-center hover:bg-[var(--rv-surface)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {accounts.length === 0 ? (
              <div className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)] p-5 text-center space-y-3">
                <p className="text-xs text-[var(--rv-ink-muted)]">
                  First add a bank account so your recurring debit order knows which balance to update.
                </p>
                {onOpenAddAccount && (
                  <button
                    type="button"
                    onClick={onOpenAddAccount}
                    className="h-9 px-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold cursor-pointer"
                  >
                    + Add Your First Account
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setType('expense');
                      if (category === 'Income & Salary') setCategory('Housing & Levies');
                    }}
                    className={`h-9 rounded-full border text-xs font-display font-bold cursor-pointer ${
                      type === 'expense'
                        ? 'bg-[#C94A4A] text-white border-[#C94A4A]'
                        : 'bg-[var(--rv-surface)] text-[var(--rv-ink)] border-[var(--rv-border)]'
                    }`}
                  >
                    − Monthly Debit Order
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setType('income');
                      setCategory('Income & Salary');
                    }}
                    className={`h-9 rounded-full border text-xs font-display font-bold cursor-pointer ${
                      type === 'income'
                        ? 'bg-[#1F513F] text-[#FFFDF8] border-[#C9AA72]'
                        : 'bg-[var(--rv-surface)] text-[var(--rv-ink)] border-[var(--rv-border)]'
                    }`}
                  >
                    + Monthly Salary / Income
                  </button>
                </div>

                <div>
                  <label htmlFor="rec-title" className="block text-xs font-bold mb-1">
                    Name
                  </label>
                  <input
                    id="rec-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Home Fibre / Rent'}
                    className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rec-amount" className="block text-xs font-bold mb-1">
                      Monthly Amount
                    </label>
                    <input
                      id="rec-amount"
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="1200.00"
                      className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="rec-day" className="block text-xs font-bold mb-1">
                      Day of Month (1–31)
                    </label>
                    <input
                      id="rec-day"
                      type="number"
                      min={1}
                      max={31}
                      value={dueDay}
                      onChange={(e) => setDueDay(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rec-account" className="block text-xs font-bold mb-1">
                      Bank Account
                    </label>
                    <select
                      id="rec-account"
                      value={accountId}
                      onChange={(e) => setAccountId(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="rec-cat" className="block text-xs font-bold mb-1">
                      Category
                    </label>
                    <select
                      id="rec-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                      className="w-full h-10 px-3 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold"
                    >
                      {ALL_EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="rec-provider" className="block text-xs font-bold mb-1">
                    Provider / Company (Optional)
                  </label>
                  <input
                    id="rec-provider"
                    type="text"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder="e.g. Afrihost, Discovery, Employer"
                    className="w-full h-10 px-3.5 rounded-xl border-[1.5px] border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPost}
                    onChange={(e) => setAutoPost(e.target.checked)}
                    className="mt-0.5 accent-[#1F513F]"
                  />
                  <span className="text-xs leading-snug text-[var(--rv-ink)]">
                    <strong>Auto-post each month.</strong> Adds this entry and updates the account
                    balance on day {dueDay || '1'}.
                  </span>
                </label>

                {error && (
                  <p role="alert" className="text-xs text-[#C94A4A] font-semibold">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 h-10 rounded-full border-[1.5px] border-[var(--rv-border)] text-xs font-display font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 h-10 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold hover:bg-[#184132] cursor-pointer"
                  >
                    Save Recurring Entry
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
