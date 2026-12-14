import { useRef, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Plus, Sparkles, Upload, X } from 'lucide-react';
import type { BankAccount, ExpenseCategory, TransactionRecord } from '../types/finance';
import { ALL_EXPENSE_CATEGORIES, BANK_LABELS, formatZAR } from '../utils/finance';
import {
  loadCustomCategoryRules,
  parseSaBankCsv,
  saveCustomCategoryRules,
  type BankImportPreview,
  type CustomCategoryRule,
  type ParsedBankRow,
} from '../utils/saBankImport';

interface BankStatementImportModalProps {
  accounts: BankAccount[];
  existingTransactions: TransactionRecord[];
  onImportRows: (
    accountId: string,
    rows: Array<Omit<TransactionRecord, 'id' | 'cleared'>>
  ) => Promise<void>;
  onClose: () => void;
}

export function BankStatementImportModal({
  accounts,
  existingTransactions,
  onImportRows,
  onClose,
}: BankStatementImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id ?? '');
  const [rawCsv, setRawCsv] = useState<string>('');
  const [preview, setPreview] = useState<BankImportPreview | null>(null);
  const [editableRows, setEditableRows] = useState<ParsedBankRow[]>([]);
  const [customRules, setCustomRules] = useState<CustomCategoryRule[]>(() =>
    loadCustomCategoryRules()
  );
  const [ruleKeyword, setRuleKeyword] = useState('');
  const [ruleCategory, setRuleCategory] = useState<ExpenseCategory>('Fuel & Transport');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runParse = (csvText: string, rules: CustomCategoryRule[]) => {
    setError(null);
    const parsed = parseSaBankCsv(csvText, existingTransactions, rules);
    if (parsed.rows.length === 0) {
      setError(
        'Could not find any transactions in that CSV. Make sure it has Date, Description, and Amount columns.'
      );
      setPreview(null);
      setEditableRows([]);
      return;
    }
    setPreview(parsed);
    setEditableRows(parsed.rows);
  };

  const handleFile = async (file: File) => {
    const text = await file.text();
    setRawCsv(text);
    runParse(text, customRules);
  };

  const handleAddRule = () => {
    const kw = ruleKeyword.trim();
    if (!kw) return;
    const next: CustomCategoryRule[] = [
      { id: `rule_${Date.now()}`, keyword: kw, category: ruleCategory },
      ...customRules,
    ];
    setCustomRules(next);
    saveCustomCategoryRules(next);
    setRuleKeyword('');
    if (rawCsv) {
      runParse(rawCsv, next);
    }
  };

  const handleChangeRowCategory = (rowId: string, nextCat: ExpenseCategory) => {
    setEditableRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, category: nextCat } : r))
    );
  };

  const handleConfirmImport = async () => {
    if (!selectedAccountId) {
      setError('Please add or choose a bank account first.');
      return;
    }
    const toImport = editableRows.filter((r) => !r.isDuplicate);
    if (toImport.length === 0) {
      setError('All rows in this file are already in your FinFlow history.');
      return;
    }
    setImporting(true);
    try {
      await onImportRows(
        selectedAccountId,
        toImport.map((r) => ({
          accountId: selectedAccountId,
          merchant: r.merchant,
          category: r.category,
          type: r.type,
          amount: r.amount,
          date: r.date,
          note: r.note,
        }))
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to import transactions.');
    } finally {
      setImporting(false);
    }
  };

  const readyRows = editableRows.filter((r) => !r.isDuplicate);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import South African bank statement"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] rv-bezel-shell flex flex-col">
        <div className="rv-bezel-core p-5 sm:p-6 flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                No Manual Typing Needed
              </p>
              <h2 className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
                Import SA Bank Statement (CSV)
              </h2>
              <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                Works with FNB, Capitec, Standard Bank, Absa, Nedbank, TymeBank &amp; Discovery Bank.
                Duplicates are skipped automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close import modal"
              className="w-8 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step 1: Target Account */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-display font-bold text-[var(--rv-ink)]">
                1. Which bank account is this for?
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold text-[var(--rv-ink)]"
              >
                {accounts.length === 0 ? (
                  <option value="">Add a bank account first</option>
                ) : (
                  accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {BANK_LABELS[acc.bank]} — {acc.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-display font-bold text-[var(--rv-ink)]">
                2. Drop or choose your CSV file
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-10 px-4 rounded-xl border-[1.5px] border-dashed border-[#1F513F] bg-[#1F513F]/5 text-xs font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] inline-flex items-center justify-center gap-2 hover:bg-[#1F513F]/10 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{preview ? 'Choose Another CSV' : 'Select Bank CSV Statement'}</span>
              </button>
            </div>
          </div>

          {/* Optional Simple Auto-Rule Builder */}
          <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/70 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[var(--rv-ink)]">
              <Sparkles className="w-3.5 h-3.5 text-[#D89A32]" />
              <span>Custom Auto-Tag Rule (Optional)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={ruleKeyword}
                onChange={(e) => setRuleKeyword(e.target.value)}
                placeholder="If text contains e.g. UBER"
                className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs"
              />
              <select
                value={ruleCategory}
                onChange={(e) => setRuleCategory(e.target.value as ExpenseCategory)}
                className="h-9 px-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-semibold"
              >
                {ALL_EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddRule}
                className="h-9 px-3 rounded-lg bg-[#1F513F] text-[#FFFDF8] text-xs font-display font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Rule</span>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-bold text-[#C94A4A]">
              {error}
            </p>
          )}

          {/* Step 3: Preview Table */}
          {preview && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Detected: {preview.detectedBank}</span>
                </span>
                <span className="text-[var(--rv-ink-muted)] font-semibold">
                  <strong className="text-[#1F513F] dark:text-[#6EE7B7]">{readyRows.length} new</strong>
                  {preview.duplicateCount > 0
                    ? ` · ${preview.duplicateCount} duplicates skipped`
                    : ''}
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--rv-border)] divide-y divide-[var(--rv-hairline)]">
                {editableRows.slice(0, 50).map((row) => (
                  <div
                    key={row.id}
                    className={`px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                      row.isDuplicate ? 'opacity-45 bg-[var(--rv-surface)]' : 'bg-[var(--rv-surface-elevated)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[var(--rv-ink)] truncate">
                        {row.merchant}{' '}
                        {row.isDuplicate && (
                          <span className="text-[10px] font-normal text-[var(--rv-ink-muted)]">
                            (Already imported)
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-[var(--rv-ink-muted)] font-mono-num">
                        {row.date}
                      </div>
                    </div>

                    {!row.isDuplicate && (
                      <select
                        value={row.category}
                        onChange={(e) =>
                          handleChangeRowCategory(row.id, e.target.value as ExpenseCategory)
                        }
                        className="h-7 px-2 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-semibold"
                      >
                        {ALL_EXPENSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    )}

                    <span
                      className={`font-mono-num font-bold ${
                        row.type === 'income' ? 'text-[#1F513F]' : 'text-[#C94A4A]'
                      }`}
                    >
                      {row.type === 'income' ? '+' : '-'}
                      {formatZAR(row.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--rv-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-full border border-[var(--rv-border)] text-xs font-display font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importing || readyRows.length === 0 || !selectedAccountId}
              onClick={handleConfirmImport}
              className="h-10 px-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#E4A93C]" />
              <span>
                {importing
                  ? 'Importing…'
                  : `Import ${readyRows.length} ${readyRows.length === 1 ? 'Entry' : 'Entries'}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
