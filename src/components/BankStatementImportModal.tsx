import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  BookmarkPlus,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { AnimatedCheckmark } from './AnimatedCheckmark';
import type {
  BankAccount,
  ExpenseCategory,
  TransactionRecord,
  TransactionType,
} from '../types/finance';
import { ALL_EXPENSE_CATEGORIES, BANK_LABELS, formatZAR } from '../utils/finance';
import {
  aiCategorizeBankRows,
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
    rows: Array<Omit<TransactionRecord, 'id' | 'cleared'>>,
    options?: { syncClosingBalance?: number | null }
  ) => Promise<void>;
  onClose: () => void;
}

function getSourceBadge(row: ParsedBankRow): { label: string; className: string } {
  if (row.categorizedBy === 'ai') {
    return {
      label: 'AI Sorted',
      className: 'bg-[#E2EFE7] text-[#1F513F] border-[#B8D6C5] dark:bg-[#1F513F]/30 dark:text-[#6EE7B7]',
    };
  }
  if (row.categorizedBy === 'rule') {
    return {
      label: 'Rule',
      className: 'bg-[#F9EFD8] text-[#8A5D12] border-[#E4C98A] dark:bg-[#DDA234]/20 dark:text-[#F4C76E]',
    };
  }
  if (row.categorizedBy === 'bank-hint') {
    return {
      label: 'Bank Hint',
      className: 'bg-[#E2ECF6] text-[#1A4375] border-[#B7CEE6] dark:bg-[#2B629E]/25 dark:text-[#93C5FD]',
    };
  }
  if (row.confidence === 'low' || row.category === 'Other Expenses') {
    return {
      label: 'Review',
      className: 'bg-[#F8E5E6] text-[#9E2D2D] border-[#E7BABA] dark:bg-[#C94A4A]/20 dark:text-[#FCA5A5]',
    };
  }
  return {
    label: row.categorizedBy === 'manual' ? 'Manual' : 'Matched',
    className: 'bg-[var(--rv-surface)] text-[var(--rv-ink-muted)] border-[var(--rv-border)]',
  };
}

export function BankStatementImportModal({
  accounts,
  existingTransactions,
  onImportRows,
  onClose,
}: BankStatementImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const parseRunIdRef = useRef(0);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id ?? '');
  const [rawCsv, setRawCsv] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [preview, setPreview] = useState<BankImportPreview | null>(null);
  const [editableRows, setEditableRows] = useState<ParsedBankRow[]>([]);
  const [customRules, setCustomRules] = useState<CustomCategoryRule[]>(() =>
    loadCustomCategoryRules()
  );
  const [ruleKeyword, setRuleKeyword] = useState('');
  const [ruleCategory, setRuleCategory] = useState<ExpenseCategory>('Fuel & Transport');
  const [isDragging, setIsDragging] = useState(false);
  const [aiSorting, setAiSorting] = useState(false);
  const [aiModeLabel, setAiModeLabel] = useState<string | null>(null);
  const [syncClosingBalanceChecked, setSyncClosingBalanceChecked] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [manualEditedIds, setManualEditedIds] = useState<Record<string, boolean>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<{ count: number; bank: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) ?? null;

  const runAiSort = async (rowsToSort: ParsedBankRow[], rules: CustomCategoryRule[], runId: number) => {
    setAiSorting(true);
    setAiModeLabel(null);
    try {
      const result = await aiCategorizeBankRows(rowsToSort, rules);
      if (parseRunIdRef.current !== runId) return;
      setEditableRows(result.rows);
      if (result.mode === 'gemini-ai') {
        setAiModeLabel(
          `AI sorted ${result.improvedCount > 0 ? `${result.improvedCount} items` : 'all entries'}`
        );
      } else {
        setAiModeLabel(
          result.improvedCount > 0
            ? `Smart-sorted ${result.improvedCount} items`
            : 'Smart-sorted locally'
        );
      }
    } finally {
      if (parseRunIdRef.current === runId) {
        setAiSorting(false);
      }
    }
  };

  const runParse = (
    csvText: string,
    rules: CustomCategoryRule[],
    targetAccId = selectedAccountId
  ) => {
    setError(null);
    setSavedNotice(null);
    setManualEditedIds({});
    const parsed = parseSaBankCsv(csvText, existingTransactions, rules);
    if (parsed.rows.length === 0) {
      setError(
        'Could not find any transactions in that file. Check that it is a CSV, TSV, or TXT bank statement with Date, Description, and Amount columns.'
      );
      setPreview(null);
      setEditableRows([]);
      setSyncClosingBalanceChecked(false);
      return;
    }

    setPreview(parsed);
    setEditableRows(parsed.rows);
    const initialSelection: Record<string, boolean> = {};
    for (const r of parsed.rows) {
      initialSelection[r.id] = !r.isDuplicate;
    }
    setSelectedIds(initialSelection);

    const targetAcc = accounts.find((a) => a.id === targetAccId);
    const shouldDefaultSync =
      parsed.closingBalance !== null && (targetAcc ? Math.abs(targetAcc.balance) < 0.01 : false);
    setSyncClosingBalanceChecked(shouldDefaultSync);

    const runId = ++parseRunIdRef.current;
    void runAiSort(parsed.rows, rules, runId);
  };

  const handleFile = async (file: File) => {
    try {
      const text = await file.text();
      setFileName(file.name);
      setRawCsv(text);
      runParse(text, customRules);
    } catch {
      setError('Unable to read that file. Please try selecting a valid CSV statement.');
    }
  };

  const handleAccountChange = (nextAccId: string) => {
    setSelectedAccountId(nextAccId);
    if (preview && preview.closingBalance !== null) {
      const nextAcc = accounts.find((a) => a.id === nextAccId);
      setSyncClosingBalanceChecked(nextAcc ? Math.abs(nextAcc.balance) < 0.01 : false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleAddRule = (keywordOverride?: string, categoryOverride?: ExpenseCategory) => {
    const kw = (keywordOverride ?? ruleKeyword).trim();
    const cat = categoryOverride ?? ruleCategory;
    if (!kw) return;
    const exists = customRules.some(
      (r) => r.keyword.trim().toLowerCase() === kw.toLowerCase()
    );
    const next: CustomCategoryRule[] = exists
      ? customRules.map((r) =>
          r.keyword.trim().toLowerCase() === kw.toLowerCase() ? { ...r, category: cat } : r
        )
      : [{ id: `rule_${Date.now()}`, keyword: kw, category: cat }, ...customRules];
    setCustomRules(next);
    saveCustomCategoryRules(next);
    if (!keywordOverride) {
      setRuleKeyword('');
    }
    setSavedNotice(`Saved rule: "${kw}" → ${cat}`);
    if (rawCsv) {
      const kwUpper = kw.toUpperCase();
      setEditableRows((prev) =>
        prev.map((row) => {
          const hay = `${row.rawDescription} ${row.merchant}`.toUpperCase();
          if (hay.includes(kwUpper) && row.type === 'expense') {
            return {
              ...row,
              category: cat,
              confidence: 'high',
              categorizedBy: 'rule',
            };
          }
          return row;
        })
      );
    }
  };

  const handleChangeRowCategory = (rowId: string, nextCat: ExpenseCategory) => {
    setManualEditedIds((prev) => ({ ...prev, [rowId]: true }));
    setEditableRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? { ...r, category: nextCat, confidence: 'high', categorizedBy: 'manual' }
          : r
      )
    );
  };

  const handleChangeRowType = (rowId: string, nextType: TransactionType) => {
    setManualEditedIds((prev) => ({ ...prev, [rowId]: true }));
    setEditableRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        let nextCategory = r.category;
        if (nextType === 'income') nextCategory = 'Income & Salary';
        else if (nextType === 'transfer') nextCategory = 'Bank Fees & Transfers';
        else if (r.category === 'Income & Salary') nextCategory = 'Other Expenses';
        return {
          ...r,
          type: nextType,
          category: nextCategory,
          confidence: 'high',
          categorizedBy: 'manual',
        };
      })
    );
  };

  const handleConfirmImport = async () => {
    if (!selectedAccountId) {
      setError('Please add or choose a bank account first.');
      return;
    }
    const toImport = editableRows.filter((r) => Boolean(selectedIds[r.id]));
    if (toImport.length === 0) {
      setError('Select at least one row to import.');
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const syncClosingBalance =
        preview?.closingBalance !== null &&
        preview?.closingBalance !== undefined &&
        syncClosingBalanceChecked
          ? preview.closingBalance
          : null;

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
        })),
        { syncClosingBalance }
      );
      setImporting(false);
      setImportSuccess({
        count: toImport.length,
        bank: preview?.detectedBank ?? 'Bank',
      });
      closeTimerRef.current = setTimeout(
        () => {
          onClose();
        },
        prefersReducedMotion ? 450 : 850
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to import transactions.');
      setImporting(false);
    }
  };

  const readyRows = useMemo(
    () => editableRows.filter((r) => Boolean(selectedIds[r.id])),
    [editableRows, selectedIds]
  );

  const duplicateCount = useMemo(
    () => editableRows.filter((r) => r.isDuplicate).length,
    [editableRows]
  );

  const allRowsSelected =
    editableRows.length > 0 && editableRows.every((r) => Boolean(selectedIds[r.id]));

  const toggleAllRows = () => {
    const nextSelection: Record<string, boolean> = {};
    for (const r of editableRows) {
      nextSelection[r.id] = allRowsSelected ? !r.isDuplicate : true;
    }
    setSelectedIds(nextSelection);
  };

  const toggleRowSelection = (rowId: string) => {
    setSelectedIds((prev) => ({ ...prev, [rowId]: !prev[rowId] }));
  };

  const categorySummary = useMemo(() => {
    const map = new Map<ExpenseCategory, { count: number; total: number }>();
    for (const r of readyRows) {
      const cur = map.get(r.category) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total = Math.round((cur.total + r.amount) * 100) / 100;
      map.set(r.category, cur);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [readyRows]);

  const handleRerunAi = () => {
    if (editableRows.length === 0 || aiSorting) return;
    const runId = ++parseRunIdRef.current;
    void runAiSort(editableRows, customRules, runId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import South African bank statement"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-3xl max-h-[92dvh] rv-bezel-shell flex flex-col">
        <div className="rv-bezel-core p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto">
          {importSuccess ? (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="py-10 px-4 flex flex-col items-center text-center gap-4"
            >
              <AnimatedCheckmark size="lg" />
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-extrabold text-[var(--rv-ink)]">
                  Sorted &amp; Imported
                </h2>
                <p className="text-sm text-[var(--rv-ink-muted)] max-w-md mx-auto leading-relaxed">
                  {importSuccess.count} {importSuccess.count === 1 ? 'entry' : 'entries'} added from{' '}
                  {importSuccess.bank}. Your Home balance and charts are updated.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 h-10 px-6 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#C9AA72] text-xs font-display font-bold cursor-pointer hover:bg-[#184132] transition-colors"
              >
                Done
              </button>
            </motion.div>
          ) : (
            <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono-num font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                Smart CSV Import · AI Sorted
              </p>
              <h2 className="font-display text-xl font-extrabold text-[var(--rv-ink)]">
                Import Bank Statement
              </h2>
              <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
                Supports FNB, Capitec, Standard Bank, Absa, Nedbank, TymeBank, Discovery,
                EasyEquities &amp; international CSVs. Duplicates are skipped automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close import modal"
              className="w-8 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step 1 & 2: Target Account + Drag-and-Drop CSV Zone */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 space-y-1">
              <label className="block text-xs font-display font-bold text-[var(--rv-ink)]">
                1. Choose bank account
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => handleAccountChange(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold text-[var(--rv-ink)]"
              >
                {accounts.length === 0 ? (
                  <option value="">Add a bank account first</option>
                ) : (
                  accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {BANK_LABELS[acc.bank]} — {acc.name} ({formatZAR(acc.balance)})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-7 space-y-1">
              <label className="block text-xs font-display font-bold text-[var(--rv-ink)]">
                2. Drop or select your CSV statement
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                  e.target.value = '';
                }}
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`w-full h-11 px-4 rounded-xl border-[1.5px] border-dashed flex items-center justify-center gap-2 text-xs font-display font-bold transition-colors cursor-pointer ${
                  isDragging
                    ? 'border-[#1F513F] bg-[#1F513F]/15 text-[#1F513F] dark:text-[#6EE7B7]'
                    : 'border-[#1F513F] bg-[#1F513F]/5 text-[#1F513F] dark:text-[#6EE7B7] hover:bg-[#1F513F]/10'
                }`}
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {isDragging
                    ? 'Drop CSV statement here…'
                    : fileName
                      ? `Loaded: ${fileName} (click to replace)`
                      : 'Drag & drop CSV here, or click to browse'}
                </span>
              </div>
            </div>
          </div>

          {/* Optional Custom Auto-Rule Builder */}
          <div className="rounded-xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/70 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[var(--rv-ink)]">
                <Sparkles className="w-3.5 h-3.5 text-[#D89A32]" />
                <span>Custom Auto-Tag Rule (Optional)</span>
              </div>
              {savedNotice && (
                <span className="text-[11px] font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                  {savedNotice}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={ruleKeyword}
                onChange={(e) => setRuleKeyword(e.target.value)}
                placeholder="If text contains e.g. UBER or TAKEALOT"
                className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs text-[var(--rv-ink)]"
              />
              <select
                value={ruleCategory}
                onChange={(e) => setRuleCategory(e.target.value as ExpenseCategory)}
                className="h-9 px-2.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-xs font-semibold text-[var(--rv-ink)]"
              >
                {ALL_EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleAddRule()}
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

          {/* Step 3: Preview + Category Summary + Balance Sync */}
          {preview && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Detected: {preview.detectedBank}</span>
                  </span>
                  {aiSorting ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E2EFE7] dark:bg-[#1F513F]/30 text-[11px] font-bold text-[#1F513F] dark:text-[#6EE7B7]">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>AI sorting categories…</span>
                    </span>
                  ) : aiModeLabel ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F9EFD8] dark:bg-[#DDA234]/20 text-[11px] font-bold text-[#8A5D12] dark:text-[#F4C76E]">
                      <Sparkles className="w-3 h-3" />
                      <span>{aiModeLabel}</span>
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={aiSorting}
                    onClick={handleRerunAi}
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-display font-bold text-[var(--rv-ink)] hover:border-[#1F513F] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${aiSorting ? 'animate-spin' : ''}`} />
                    <span>Re-run AI Sort</span>
                  </button>
                  <span className="text-[var(--rv-ink-muted)] font-semibold">
                    <strong className="text-[#1F513F] dark:text-[#6EE7B7]">
                      {readyRows.length} selected
                    </strong>
                    {duplicateCount > 0
                      ? ` · ${duplicateCount} already in FinFlow`
                      : ''}
                  </span>
                  {duplicateCount > 0 && (
                    <button
                      type="button"
                      onClick={toggleAllRows}
                      className="inline-flex items-center px-2.5 h-7 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-display font-bold text-[#1F513F] dark:text-[#6EE7B7] hover:border-[#1F513F] cursor-pointer whitespace-nowrap"
                    >
                      {allRowsSelected ? 'Skip existing' : 'Include all rows'}
                    </button>
                  )}
                </div>
              </div>

              {/* Optional Exact Closing Balance Sync */}
              {preview.closingBalance !== null && (
                <label className="flex items-start gap-2.5 rounded-xl border border-[#C9AA72]/60 bg-[#F9EFD8]/45 dark:bg-[#1F513F]/20 px-3.5 py-2.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncClosingBalanceChecked}
                    onChange={(e) => setSyncClosingBalanceChecked(e.target.checked)}
                    className="mt-0.5 accent-[#1F513F]"
                  />
                  <span className="text-[var(--rv-ink)] leading-snug">
                    <strong>
                      Sync account balance to statement closing balance (
                      {formatZAR(preview.closingBalance)})
                    </strong>
                    <span className="block text-[11px] text-[var(--rv-ink-muted)] mt-0.5">
                      {selectedAccount && Math.abs(selectedAccount.balance) < 0.01
                        ? 'Recommended for your first import so Home Total Balance matches your bank statement exactly.'
                        : 'Leave unchecked to add these imported entries on top of your existing account balance.'}
                    </span>
                  </span>
                </label>
              )}

              {/* Category Summary Strip */}
              {categorySummary.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {categorySummary.map(([cat, info]) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-semibold text-[var(--rv-ink)]"
                    >
                      <span>{cat}</span>
                      <span className="font-mono-num text-[var(--rv-ink-muted)]">
                        ({info.count}) · {formatZAR(info.total)}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {/* Scrollable Full Preview Table (all parsed rows) */}
              <div className="max-h-64 overflow-y-auto rounded-xl border border-[var(--rv-border)] divide-y divide-[var(--rv-hairline)]">
                {editableRows.map((row) => {
                  const badge = getSourceBadge(row);
                  const isChecked = Boolean(selectedIds[row.id]);
                  const showRemember = manualEditedIds[row.id] && row.type === 'expense' && isChecked;
                  return (
                    <div
                      key={row.id}
                      className={`px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                        !isChecked
                          ? 'opacity-55 bg-[var(--rv-surface)]'
                          : 'bg-[var(--rv-surface-elevated)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleRowSelection(row.id)}
                        aria-label={`Select ${row.merchant} on ${row.date}`}
                        className="accent-[#1F513F] shrink-0 cursor-pointer"
                      />
                      <div className="min-w-[150px] flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-[var(--rv-ink)] truncate">
                            {row.merchant}
                          </span>
                          {isChecked && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full border text-[10px] font-bold leading-none ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          )}
                          {row.isDuplicate && (
                            <span className="text-[10px] font-normal text-[var(--rv-ink-muted)]">
                              (Already in FinFlow)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-[var(--rv-ink-muted)] mt-0.5">
                          <span className="font-mono-num">{row.date}</span>
                          {showRemember && (
                            <button
                              type="button"
                              onClick={() => handleAddRule(row.merchant, row.category)}
                              className="inline-flex items-center gap-1 text-[#1F513F] dark:text-[#6EE7B7] font-bold hover:underline cursor-pointer"
                            >
                              <BookmarkPlus className="w-3 h-3" />
                              <span>Remember for {row.merchant.slice(0, 20)}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isChecked && (
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label={`Type for ${row.merchant}`}
                            value={row.type}
                            onChange={(e) =>
                              handleChangeRowType(row.id, e.target.value as TransactionType)
                            }
                            className="h-7 px-1.5 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-semibold text-[var(--rv-ink)]"
                          >
                            <option value="expense">Expense</option>
                            <option value="income">Income</option>
                            <option value="transfer">Transfer</option>
                          </select>
                          <select
                            aria-label={`Category for ${row.merchant}`}
                            value={row.category}
                            onChange={(e) =>
                              handleChangeRowCategory(row.id, e.target.value as ExpenseCategory)
                            }
                            className="h-7 px-2 rounded-lg border border-[var(--rv-border)] bg-[var(--rv-surface)] text-[11px] font-semibold text-[var(--rv-ink)] max-w-[165px]"
                          >
                            {ALL_EXPENSE_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <span
                        className={`font-mono-num font-bold min-w-[84px] text-right ${
                          row.type === 'income'
                            ? 'text-[#1F513F] dark:text-[#6EE7B7]'
                            : row.type === 'transfer'
                              ? 'text-[#2B629E] dark:text-[#93C5FD]'
                              : 'text-[#C94A4A]'
                        }`}
                      >
                        {row.type === 'income' ? '+' : row.type === 'transfer' ? '⇄ ' : '-'}
                        {formatZAR(row.amount)}
                      </span>
                    </div>
                  );
                })}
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
                  ? 'Importing & Updating Home…'
                  : `Import ${readyRows.length} ${readyRows.length === 1 ? 'Entry' : 'Entries'}`}
              </span>
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
