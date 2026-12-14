import type { ExpenseCategory, TransactionRecord, TransactionType } from '../types/finance';

export interface CustomCategoryRule {
  id: string;
  keyword: string;
  category: ExpenseCategory;
}

export interface ParsedBankRow {
  id: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  amount: number;
  type: TransactionType;
  category: ExpenseCategory;
  note: string;
  isDuplicate: boolean;
}

export interface BankImportPreview {
  detectedBank: string;
  rows: ParsedBankRow[];
  newCount: number;
  duplicateCount: number;
  skippedLines: number;
}

const CUSTOM_RULES_STORAGE_KEY = 'finflow_custom_category_rules';

export function loadCustomCategoryRules(): CustomCategoryRule[] {
  try {
    const raw = localStorage.getItem(CUSTOM_RULES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is CustomCategoryRule =>
        r && typeof r.id === 'string' && typeof r.keyword === 'string' && typeof r.category === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomCategoryRules(rules: CustomCategoryRule[]): void {
  try {
    localStorage.setItem(CUSTOM_RULES_STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // ignore storage errors
  }
}

const SA_MERCHANT_RULES: Array<{ patterns: string[]; category: ExpenseCategory }> = [
  {
    patterns: [
      'CHECKERS',
      'SIXTY60',
      'PICK N PAY',
      'PNP ',
      'WOOLWORTHS',
      'WOOLIES',
      'SPAR ',
      'SUPERSPAR',
      'KWIKSPAR',
      'SHOPRITE',
      'FOOD LOVER',
      'MAKRO',
      'BOXER',
    ],
    category: 'Groceries',
  },
  {
    patterns: [
      'ENGEN',
      'SHELL',
      'BP ',
      'SASOL',
      'CALTEX',
      'ASTRON',
      'TOTALENERGIES',
      'UBER',
      'BOLT',
      'GAUTRAIN',
      'MYCITI',
      'SANRAL',
      'E-TOLL',
      'PARKING',
    ],
    category: 'Fuel & Transport',
  },
  {
    patterns: [
      'ESKOM',
      'CITY POWER',
      'CITY OF CAPE TOWN',
      'PREPAID ELEC',
      'ELECTRICITY',
      'WATER',
      'MUNICIPAL',
      'PREPAID24',
    ],
    category: 'Utilities & Eskom',
  },
  {
    patterns: [
      'VODACOM',
      'MTN',
      'TELKOM',
      'CELL C',
      'RAIN ',
      'VUMATEL',
      'AFRIHOST',
      'COOL IDEAS',
      'WEBAFRICA',
      'OPEN SERVE',
      'FIBRE',
      'FIBER',
      'AIRTIME',
      'DATA BUNDLE',
    ],
    category: 'Connectivity',
  },
  {
    patterns: [
      'DISCOVERY HEALTH',
      'BONITAS',
      'MOMENTUM HEALTH',
      'MEDIHELP',
      'BESTMED',
      'CLICKS',
      'DIS-CHEM',
      'DISCHEM',
      'PHARMACY',
      'NETCARE',
      'MEDICLINIC',
      'DR ',
    ],
    category: 'Medical Aid',
  },
  {
    patterns: [
      'RENT',
      'LEVY',
      'LEVIES',
      'BODY CORP',
      'HOME LOAN',
      'BOND',
      'RAWSON',
      'PAM GOLDING',
      'SEEFF',
      'REMAX',
    ],
    category: 'Housing & Levies',
  },
  {
    patterns: [
      'NANDO',
      'STEERS',
      'KAUAI',
      'VIDA E',
      'BOOTLEGGER',
      'SEATTLE COFFEE',
      'STARBUCKS',
      'WIMPY',
      'MUGG & BEAN',
      'SPUR',
      'ROCOMAMAS',
      'KFC',
      'MCDONALD',
      'MR D',
      'UBER EATS',
      'RESTAURANT',
      'COFFEE',
      'CAFE',
    ],
    category: 'Dining & Braai',
  },
  {
    patterns: [
      'STOKVEL',
      'EASYEQUITIES',
      'TFSA',
      'TAX FREE',
      'GOALSAVE',
      'SAVINGS',
      'UNIT TRUST',
      'SYGNIA',
      'ALLAN GRAY',
      'SATRIX',
    ],
    category: 'Stokvel & Savings',
  },
  {
    patterns: [
      'SARS',
      'OUTSURANCE',
      'NAKED INS',
      'KING PRICE',
      'SANTAM',
      'MIWAY',
      'OLD MUTUAL',
      'SANLAM',
      'DISCOVERY INSURE',
      'INSURANCE',
    ],
    category: 'SARS & Insurance',
  },
  {
    patterns: ['SALARY', 'PAYROLL', 'WAGES', 'COMMISSION', 'DIVIDEND', 'INTEREST RECEIVED'],
    category: 'Income & Salary',
  },
];

export function autoCategorizeSaMerchant(
  description: string,
  type: TransactionType,
  customRules: CustomCategoryRule[] = []
): ExpenseCategory {
  if (type === 'income') {
    return 'Income & Salary';
  }
  const upper = description.toUpperCase();
  for (const rule of customRules) {
    const kw = rule.keyword.trim().toUpperCase();
    if (kw && upper.includes(kw)) {
      return rule.category;
    }
  }
  for (const entry of SA_MERCHANT_RULES) {
    if (entry.patterns.some((p) => upper.includes(p))) {
      return entry.category;
    }
  }
  return 'Groceries';
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === ';') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeSaDate(raw: string): string | null {
  const clean = raw.trim().replace(/^["']|["']$/g, '').split(' ')[0];
  // YYYY-MM-DD or YYYY/MM/DD
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(clean);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  // DD/MM/YYYY or DD-MM-YYYY (common in SA bank CSVs)
  m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(clean);
  if (m) {
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  // YYYYMMDD (Standard Bank / Absa legacy)
  m = /^(\d{4})(\d{2})(\d{2})$/.exec(clean);
  if (m) {
    return `${m[1]}-${m[2]}-${m[3]}`;
  }
  return null;
}

function parseZarNumber(raw: string): number {
  if (!raw) return NaN;
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return NaN;
  const isParenNeg = trimmed.startsWith('(') && trimmed.endsWith(')');
  const stripped = trimmed
    .replace(/[()]/g, '')
    .replace(/^R\s*/i, '')
    .replace(/\s+/g, '')
    .replace(/,/g, '');
  const val = Number(stripped);
  if (!Number.isFinite(val)) return NaN;
  return isParenNeg ? -Math.abs(val) : val;
}

function normalizeMerchantKey(merchant: string): string {
  return merchant
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 24);
}

function detectSaBankName(csvText: string): string {
  const head = csvText.slice(0, 800).toUpperCase();
  if (head.includes('FIRST NATIONAL BANK') || head.includes('FNB')) return 'FNB';
  if (head.includes('CAPITEC')) return 'Capitec';
  if (head.includes('STANDARD BANK') || head.includes('HIST')) return 'Standard Bank';
  if (head.includes('ABSA')) return 'Absa';
  if (head.includes('NEDBANK')) return 'Nedbank';
  if (head.includes('TYMEBANK') || head.includes('TYME')) return 'TymeBank';
  if (head.includes('DISCOVERY')) return 'Discovery Bank';
  return 'South African Bank CSV';
}

export function parseSaBankCsv(
  csvText: string,
  existingTransactions: TransactionRecord[] = [],
  customRules: CustomCategoryRule[] = []
): BankImportPreview {
  const detectedBank = detectSaBankName(csvText);
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // Build fast duplicate lookup set from existing transactions
  const existingKeys = new Set<string>(
    existingTransactions.map(
      (tx) => `${tx.date}|${Math.round(tx.amount * 100)}|${normalizeMerchantKey(tx.merchant)}`
    )
  );

  // Locate header row (handles SA banks that put 2–6 account summary lines above the table)
  let headerIdx = -1;
  let dateCol = -1;
  let descCol = -1;
  let amountCol = -1;
  let debitCol = -1;
  let creditCol = -1;

  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const cols = splitCsvLine(lines[i]).map((c) => c.toLowerCase());
    const dIdx = cols.findIndex((c) => c.includes('date'));
    const descIdx = cols.findIndex(
      (c) =>
        c.includes('description') ||
        c.includes('merchant') ||
        c.includes('narrative') ||
        c.includes('details') ||
        c.includes('reference')
    );
    const amtIdx = cols.findIndex((c) => c === 'amount' || c.includes('amount (zar)') || c.includes('money'));
    const debIdx = cols.findIndex((c) => c.includes('debit') || c.includes('money out') || c.includes('withdrawal'));
    const credIdx = cols.findIndex((c) => c.includes('credit') || c.includes('money in') || c.includes('deposit'));

    if (dIdx !== -1 && (amtIdx !== -1 || debIdx !== -1 || credIdx !== -1)) {
      headerIdx = i;
      dateCol = dIdx;
      descCol = descIdx !== -1 ? descIdx : dIdx + 1;
      amountCol = amtIdx;
      debitCol = debIdx;
      creditCol = credIdx;
      break;
    }
  }

  // Fallback for headerless 3+ column bank exports (Date, Description, Amount)
  const startRow = headerIdx !== -1 ? headerIdx + 1 : 0;
  if (headerIdx === -1) {
    dateCol = 0;
    descCol = 1;
    amountCol = 2;
  }

  const rows: ParsedBankRow[] = [];
  let skippedLines = 0;
  const seenInUpload = new Set<string>();

  for (let i = startRow; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 3) {
      skippedLines++;
      continue;
    }
    const dateIso = normalizeSaDate(cols[dateCol] ?? '');
    if (!dateIso) {
      skippedLines++;
      continue;
    }

    const rawMerchant = (cols[descCol] ?? '').replace(/^["']|["']$/g, '').trim() || 'Bank Transaction';
    let signedAmount = NaN;

    if (amountCol !== -1 && cols[amountCol]) {
      signedAmount = parseZarNumber(cols[amountCol]);
    } else {
      const deb = debitCol !== -1 ? parseZarNumber(cols[debitCol] ?? '') : NaN;
      const cred = creditCol !== -1 ? parseZarNumber(cols[creditCol] ?? '') : NaN;
      if (Number.isFinite(cred) && cred !== 0) {
        signedAmount = Math.abs(cred);
      } else if (Number.isFinite(deb) && deb !== 0) {
        signedAmount = -Math.abs(deb);
      }
    }

    if (!Number.isFinite(signedAmount) || signedAmount === 0) {
      skippedLines++;
      continue;
    }

    const isTransfer =
      /TRANSFER|INTER-ACCOUNT|INTERNAL TRF|OWN ACCOUNT/i.test(rawMerchant);
    const type: TransactionType = isTransfer
      ? 'transfer'
      : signedAmount > 0
        ? 'income'
        : 'expense';
    const absAmount = Math.round(Math.abs(signedAmount) * 100) / 100;
    const category = autoCategorizeSaMerchant(rawMerchant, type, customRules);
    const dupKey = `${dateIso}|${Math.round(absAmount * 100)}|${normalizeMerchantKey(rawMerchant)}`;
    const isDuplicate = existingKeys.has(dupKey) || seenInUpload.has(dupKey);
    seenInUpload.add(dupKey);

    rows.push({
      id: `imp_${i}_${dateIso}`,
      date: dateIso,
      merchant: rawMerchant.slice(0, 80),
      amount: absAmount,
      type,
      category,
      note: `Imported from ${detectedBank} statement`,
      isDuplicate,
    });
  }

  const duplicateCount = rows.filter((r) => r.isDuplicate).length;
  return {
    detectedBank,
    rows,
    newCount: rows.length - duplicateCount,
    duplicateCount,
    skippedLines,
  };
}

/**
 * Estimates South African SARS Retirement Annuity (RA) annual tax refund
 * using 2026/27 individual marginal income tax brackets (27.5% / R 350,000 deduction cap).
 */
export function estimateSarsRaTaxBack(
  monthlyGrossSalary: number,
  monthlyRaContribution: number
): {
  annualContribution: number;
  maxDeductible: number;
  deductibleContribution: number;
  marginalRatePercent: number;
  estimatedAnnualTaxBack: number;
  netMonthlyCost: number;
} {
  const annualSalary = Math.max(0, monthlyGrossSalary * 12);
  const annualContribution = Math.max(0, Math.round(monthlyRaContribution * 12 * 100) / 100);
  const maxDeductible = Math.min(350_000, Math.round(annualSalary * 0.275 * 100) / 100);
  const deductibleContribution = Math.min(annualContribution, maxDeductible);

  // 2026/27 SARS individual marginal brackets
  let marginalRate = 0.18;
  if (annualSalary > 1_817_000) marginalRate = 0.45;
  else if (annualSalary > 857_900) marginalRate = 0.41;
  else if (annualSalary > 673_000) marginalRate = 0.39;
  else if (annualSalary > 512_800) marginalRate = 0.36;
  else if (annualSalary > 370_500) marginalRate = 0.31;
  else if (annualSalary > 237_100) marginalRate = 0.26;
  else if (annualSalary <= 95_750) marginalRate = 0;

  const estimatedAnnualTaxBack = Math.round(deductibleContribution * marginalRate * 100) / 100;
  const netMonthlyCost = Math.max(
    0,
    Math.round((monthlyRaContribution - estimatedAnnualTaxBack / 12) * 100) / 100
  );

  return {
    annualContribution,
    maxDeductible,
    deductibleContribution,
    marginalRatePercent: Math.round(marginalRate * 100),
    estimatedAnnualTaxBack,
    netMonthlyCost,
  };
}

/**
 * Simulates paying off a debt (credit card, store card, vehicle loan) with an optional extra monthly Rand boost.
 */
export function simulateDebtPayoff(
  balance: number,
  annualInterestRatePercent: number,
  monthlyPayment: number,
  extraMonthlyPayment = 0
): {
  baseMonths: number;
  boostedMonths: number;
  monthsSaved: number;
  baseInterest: number;
  boostedInterest: number;
  interestSaved: number;
  paymentTooLow: boolean;
} {
  const safeBal = Math.max(0, balance);
  const monthlyRate = Math.max(0, annualInterestRatePercent) / 100 / 12;

  const run = (payment: number) => {
    if (safeBal <= 0) return { months: 0, interest: 0, tooLow: false };
    const firstInterest = safeBal * monthlyRate;
    if (payment <= firstInterest + 0.01) {
      return { months: 600, interest: 0, tooLow: true };
    }
    let rem = safeBal;
    let months = 0;
    let totalInterest = 0;
    while (rem > 0.01 && months < 600) {
      const intr = rem * monthlyRate;
      totalInterest += intr;
      rem = rem + intr - payment;
      months++;
    }
    return { months, interest: Math.round(totalInterest * 100) / 100, tooLow: false };
  };

  const base = run(monthlyPayment);
  const boosted = run(monthlyPayment + Math.max(0, extraMonthlyPayment));
  return {
    baseMonths: base.months,
    boostedMonths: boosted.months,
    monthsSaved: base.tooLow || boosted.tooLow ? 0 : Math.max(0, base.months - boosted.months),
    baseInterest: base.interest,
    boostedInterest: boosted.interest,
    interestSaved:
      base.tooLow || boosted.tooLow
        ? 0
        : Math.max(0, Math.round((base.interest - boosted.interest) * 100) / 100),
    paymentTooLow: base.tooLow,
  };
}
