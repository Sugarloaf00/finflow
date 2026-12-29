import Papa from 'papaparse';
import type { ExpenseCategory, TransactionRecord, TransactionType } from '../types/finance';
import { ALL_EXPENSE_CATEGORIES } from './finance';

export interface CustomCategoryRule {
  id: string;
  keyword: string;
  category: ExpenseCategory;
}

export type CategorizationConfidence = 'high' | 'medium' | 'low';
export type CategorizationSource = 'rule' | 'ai' | 'smart-match' | 'bank-hint' | 'manual';

export interface ParsedBankRow {
  id: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  rawDescription: string;
  amount: number;
  type: TransactionType;
  category: ExpenseCategory;
  note: string;
  isDuplicate: boolean;
  confidence: CategorizationConfidence;
  categorizedBy: CategorizationSource;
}

export interface BankImportPreview {
  detectedBank: string;
  rows: ParsedBankRow[];
  newCount: number;
  duplicateCount: number;
  skippedLines: number;
  closingBalance: number | null;
  latestMonth: string | null;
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
        r &&
        typeof r.id === 'string' &&
        typeof r.keyword === 'string' &&
        typeof r.category === 'string' &&
        (ALL_EXPENSE_CATEGORIES as readonly string[]).includes(r.category)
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
      'PNP/',
      'P N P',
      'WOOLWORTHS FOOD',
      'WOOLIES FOOD',
      'WOOLWORTHS',
      'WOOLIES',
      'SUPERSPAR',
      'KWIKSPAR',
      'SPAR ',
      'TOPS AT SPAR',
      'SHOPRITE',
      'FOOD LOVER',
      'MAKRO',
      'BOXER',
      'USAVE',
      'OK FOODS',
      'OK GROCER',
      'CAMBRIDGE FOOD',
      'FRUIT & VEG',
      'FRUIT AND VEG',
      'BUTCHER',
      'MEAT MARKET',
      'BAKERY',
      'GROCER',
      'SUPERMARKET',
      'DIS-CHEM FOOD',
      'HYPERMARKET',
      'FRESHSTOP',
    ],
    category: 'Groceries',
  },
  {
    patterns: [
      'ENGEN',
      'SHELL',
      'BP ',
      'BP/',
      'BP EXPRESS',
      'SASOL',
      'CALTEX',
      'ASTRON',
      'TOTALENERGIES',
      'TOTAL ',
      'PUMA ENERGY',
      'UBER ',
      'UBER*',
      'UBER TRIP',
      'BOLT',
      'GAUTRAIN',
      'MYCITI',
      'REA VAYA',
      'SANRAL',
      'E-TOLL',
      'ETOLL',
      'TOLL PLAZA',
      'PARKING',
      'FLYSAFAIR',
      'SAFAIR',
      'LIFT AIRLINE',
      'AIRLINK',
      'KULULA',
      'SAA ',
      'AVIS',
      'HERTZ',
      'EUROPCAR',
      'SIXT ',
      'TIGER WHEEL',
      'SUPA QUICK',
      'AUTOZONE',
      'MIDAS',
      'TRACKER',
      'CARTRACK',
      'NETSTAR',
      'CAR WASH',
      'PETROL',
      'DIESEL',
      'FUEL',
      'SERVICE STATION',
      'GARAGE',
    ],
    category: 'Fuel & Transport',
  },
  {
    patterns: [
      'ESKOM',
      'CITY POWER',
      'CITY OF CAPE TOWN',
      'COCT',
      'ETHEKWINI',
      'TSHWANE',
      'EKURHULENI',
      'PREPAID ELEC',
      'PREPAID24',
      'ELECTRICITY',
      'WATER ',
      'MUNICIPAL',
      'RATES & TAXES',
      'RATES AND TAXES',
      'AFROX',
      'LPG GAS',
      'GAS ',
      'SOLAR',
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
      'OPENSERVE',
      'OPEN SERVE',
      'FROGFOOT',
      'METROFIBRE',
      'SUPERSONIC',
      'VOX TELECOM',
      'VOX ',
      'MWEB',
      'STARLINK',
      'FIBRE',
      'FIBER',
      'AIRTIME',
      'DATA BUNDLE',
      'MOBILE DATA',
      'SIM CARD',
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
      'FEDHEALTH',
      'GEMS ',
      'MEDICAL AID',
      'CLICKS',
      'DIS-CHEM',
      'DISCHEM',
      'PHARMACY',
      'APTEEK',
      'NETCARE',
      'MEDICLINIC',
      'LIFE HEALTHCARE',
      'LANCET',
      'PATHCARE',
      'AMPATH',
      'OPTOMETRIST',
      'SPECSAVERS',
      'TORGA',
      'DENTIST',
      'DENTAL',
      'PHYSIO',
      'DOCTOR',
      'DR ',
      'HOSPITAL',
      'CLINIC',
      'VET ',
      'VETERINARY',
    ],
    category: 'Medical Aid',
  },
  {
    patterns: [
      'RENT ',
      'RENTAL',
      'LEVY',
      'LEVIES',
      'BODY CORP',
      'HOME LOAN',
      'BOND PAYMENT',
      'BOND ',
      'MORTGAGE',
      'RAWSON',
      'PAM GOLDING',
      'SEEFF',
      'REMAX',
      'RE/MAX',
      'CHAS EVERITT',
      'TRAFALGAR',
      'HOMEOWNERS',
      'ESTATE ',
      'PROPERTY',
      'ADT ',
      'FIDELITY',
      'ARMED RESPONSE',
      'SECURITY CO',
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
      'MUGG AND BEAN',
      'SPUR',
      'ROCOMAMAS',
      'KFC',
      'MCDONALD',
      'BURGER KING',
      'DEBONAIRS',
      'ROMAN',
      'PANAROTTIS',
      'OCEAN BASKET',
      'FISHAWAYS',
      'CHICKEN LICKEN',
      'MOCHACHOS',
      'SIMPLY ASIA',
      'COLCACCHIO',
      'TASHAS',
      'PAUL ',
      'KRISPY KREME',
      'MR D',
      'MRD ',
      'UBER EATS',
      'UBEREATS',
      'RESTAURANT',
      'COFFEE',
      'CAFE',
      'BISTRO',
      'DINER',
      'PIZZERIA',
      'SUSHI',
      'BRAAI',
      'LIQUOR',
      'CHECKERS LIQUOR',
      'TOPS ',
      'BOTTLE STORE',
      'WINE ',
      'PUB ',
      'BAR ',
    ],
    category: 'Dining & Braai',
  },
  {
    patterns: [
      'TAKEALOT',
      'AMAZON',
      'SUPERBALIST',
      'SHEIN',
      'TEMU',
      'MR PRICE',
      'MRP ',
      'ZARA',
      'COTTON ON',
      'ACKERMANS',
      'PEP ',
      'PEP STORES',
      'JET ',
      'EDGARS',
      'FOSCHINI',
      'TFG ',
      'TRUWORTHS',
      'SPORTSCENE',
      'TOTALSPORTS',
      'MARKHAM',
      'H&M',
      'NIKE',
      'ADIDAS',
      'BUILDERS WAREHOUSE',
      'BUILDERS ',
      'LEROY MERLIN',
      'GAME ',
      'INCREDIBLE CONNECTION',
      'ISTORE',
      'APPLE STORE',
      'HIFI CORP',
      'HIRSCH',
      '@HOME',
      'YUPPIECHEF',
      'DECATHLON',
      'CAPE UNION MART',
      'OUTDOOR WAREHOUSE',
      'EXCLUSIVE BOOKS',
      'PNA ',
      'CRAZY STORE',
      'WEST PACK',
      'CASH CRUSADERS',
      'DISCOUNT',
      'HOMEWARE',
      'FURNITURE',
      'CORICRAFT',
      'WEYLANDTS',
      'MRPHOME',
      'TYP0',
      'TYPO',
    ],
    category: 'Shopping & Retail',
  },
  {
    patterns: [
      'NETFLIX',
      'SHOWMAX',
      'SPOTIFY',
      'APPLE.COM/BILL',
      'ITUNES',
      'YOUTUBE',
      'DISNEY+',
      'DISNEY PLUS',
      'DSTV',
      'MULTICHOICE',
      'PRIME VIDEO',
      'AMAZON PRIME',
      'AUDIBLE',
      'KINDLE',
      'STEAM',
      'PLAYSTATION',
      'XBOX',
      'NINTENDO',
      'OPENAI',
      'CHATGPT',
      'ANTHROPIC',
      'CLAUDE',
      'GOOGLE ONE',
      'GOOGLE *',
      'ICLOUD',
      'MICROSOFT 365',
      'OFFICE 365',
      'ADOBE',
      'CANVA',
      'NOTION',
      'GITHUB',
      'VERCEL',
      'FIGMA',
      'DROPBOX',
      'VIRGIN ACTIVE',
      'PLANET FITNESS',
      'ZONE FITNESS',
      'VIVA GYM',
      'STER-KINEKOR',
      'STER KINEKOR',
      'NU METRO',
      'QUICKET',
      'WEBTICKETS',
      'TICKETMASTER',
      'COMPUTICKET',
      'CINEMA',
      'SUBSCRIPTION',
    ],
    category: 'Subscriptions & Entertainment',
  },
  {
    patterns: [
      'MONTHLY ACCOUNT FEE',
      'ACCOUNT FEE',
      'ADMIN FEE',
      'SERVICE FEE',
      'CARD FEE',
      'ATM ',
      'CASH WITHDRAWAL',
      'WITHDRAWAL FEE',
      'IMMEDIATE PAYMENT FEE',
      'NOTIFICATION FEE',
      'SMS NOTIFICATION',
      'INTEREST CHARGED',
      'OVERDRAFT',
      'HONOURING FEE',
      'BANK CHARGE',
      'SASWITCH',
      'DECLINED FEE',
      'DEBIT ORDER FEE',
      'INTER-ACCOUNT',
      'INTERNAL TRF',
      'OWN ACCOUNT',
      'TRANSFER TO',
      'TRANSFER FROM',
    ],
    category: 'Bank Fees & Transfers',
  },
  {
    patterns: [
      'STOKVEL',
      'EASYEQUITIES',
      'EASY EQUITIES',
      'TFSA',
      'TAX FREE',
      'GOALSAVE',
      'SAVINGS',
      'UNIT TRUST',
      'SYGNIA',
      'ALLAN GRAY',
      'SATRIX',
      'CORONATION',
      'NINETY ONE',
      '10X ',
      'LUNO',
      'VALR',
      'RETIREMENT ANNUITY',
      'RA CONTRIB',
      'INVESTMENT',
    ],
    category: 'Stokvel & Savings',
  },
  {
    patterns: [
      'SARS',
      'EFILING',
      'OUTSURANCE',
      'NAKED INS',
      'KING PRICE',
      'SANTAM',
      'MIWAY',
      'OLD MUTUAL',
      'SANLAM',
      'DISCOVERY INSURE',
      'DISCOVERY LIFE',
      'MOMENTUM',
      'HOLLARD',
      'AUTO & GENERAL',
      'AUTO AND GENERAL',
      'DIALDIRECT',
      'PINEAPPLE',
      'BUDGET INSURANCE',
      'INSURANCE',
      'SHORT TERM INS',
      'LIFE COVER',
    ],
    category: 'SARS & Insurance',
  },
  {
    patterns: [
      'SALARY',
      'PAYROLL',
      'WAGES',
      'COMMISSION',
      'BONUS',
      'DIVIDEND',
      'INTEREST RECEIVED',
      'REFUND',
      'CASHBACK',
      'VITALITY CASHBACK',
      'EBUCKS',
      'INVOICE PAID',
      'FREELANCE',
      'WISE TRANSFER IN',
      'DEPOSIT FROM',
    ],
    category: 'Income & Salary',
  },
];

// Secondary NLP/heuristic cues for unknown descriptions (used when primary rules miss)
const SECONDARY_NLP_CUES: Array<{ regex: RegExp; category: ExpenseCategory }> = [
  { regex: /\b(fee|chg|charge|levy fee|comm|swift|atm|withdrawal|interest debit|int chg)\b/i, category: 'Bank Fees & Transfers' },
  { regex: /\b(trf|transfer|tfr|own acc|inter acc|pocket|vault)\b/i, category: 'Bank Fees & Transfers' },
  { regex: /\b(food|foods|fresh|mart|market|deli|bakery|butchery|produce|supermkt|grocer)\b/i, category: 'Groceries' },
  { regex: /\b(cafe|coffee|roasters|eatery|kitchen|grill|pizza|burger|sushi|bar|pub|tavern|bistro|restaurant|takeaway)\b/i, category: 'Dining & Braai' },
  { regex: /\b(fuel|petrol|gas station|motors|auto|tyre|tire|panel|parking|uber|taxi|cab|shuttle|flight|airline|toll|rail)\b/i, category: 'Fuel & Transport' },
  { regex: /\b(pharm|med|clinic|health|care|hosp|dental|physio|optom|surg|path|lab|vet)\b/i, category: 'Medical Aid' },
  { regex: /\b(fibre|fiber|broadband|wifi|wireless|telecom|mobile|cellular|hosting|cloud|isp)\b/i, category: 'Connectivity' },
  { regex: /\b(elec|power|energy|water|municip|metro|council|utility|utilities|prepaid)\b/i, category: 'Utilities & Eskom' },
  { regex: /\b(rent|lease|landlord|estate|body corp|levies|bond|mortgage|security|patrol)\b/i, category: 'Housing & Levies' },
  { regex: /\b(insur|underwrit|assur|policy|premium|sars|tax)\b/i, category: 'SARS & Insurance' },
  { regex: /\b(shop|store|retail|apparel|fashion|clothing|wear|shoes|books|tech|electronics|homeware|hardware|gift)\b/i, category: 'Shopping & Retail' },
  { regex: /\b(stream|music|video|movie|film|gym|fitness|sport club|ticket|event|software|saas|app store|subscr)\b/i, category: 'Subscriptions & Entertainment' },
  { regex: /\b(invest|fund|etf|saving|save|pension|annuity|crypto|tfsa|stokvel|dividend)\b/i, category: 'Stokvel & Savings' },
  { regex: /\b(salary|payroll|wage|payout|refund|cashback|rebate|bonus|invoice|retainer)\b/i, category: 'Income & Salary' },
];

const PRESERVED_ACRONYMS = new Set([
  'FNB',
  'KFC',
  'MTN',
  'SARS',
  'TFSA',
  'ATM',
  'EFT',
  'BP',
  'PNP',
  'DSTV',
  'USD',
  'ZAR',
  'GBP',
  'EUR',
  'AUD',
  'CAD',
  'ADT',
  'MRP',
  'TFG',
  'PNA',
  'SAA',
  'RA',
  'VAT',
  'PAYE',
  'UIF',
  'SMS',
  'RTC',
  'POS',
]);

const BANK_PREFIX_RE =
  /^(?:POS\s+PURCHASE|CARD\s+PURCHASE|DEBIT\s+CARD\s+PURCHASE|CREDIT\s+CARD\s+PURCHASE|INT(?:ERNET)?\s+BANKING\s+PAYMENT(?:\s+TO)?|EFT\s+DEBIT|EFT\s+CREDIT|MAGTAPE\s+DEBIT|MAGTAPE\s+CREDIT|AUTOPAY|RTC\s+PMT(?:\s+TO)?|ACB\s+DEBIT(?:\s+EXTERNAL)?|IMMEDIATE\s+PMT(?:\s+TO)?|FNB\s+APP\s+PAYMENT\s+(?:TO|FROM)|CAPITEC\s+APP\s+(?:PAYMENT|TRANSFER)|CAPITEC\s+PAY|DEBIT\s+ORDER|STOP\s+ORDER|VISA\s+PURCHASE|MASTERCARD\s+PURCHASE)\s*[:\-]?\s*/i;

export function cleanBankMerchantName(raw: string): string {
  const original = raw.replace(/^["']|["']$/g, '').replace(/\s+/g, ' ').trim();
  if (!original) return 'Bank Transaction';

  let cleaned = original.replace(BANK_PREFIX_RE, '').trim();
  // Repeat once in case two prefixes are stacked (e.g. "DEBIT CARD PURCHASE POS PURCHASE ...")
  cleaned = cleaned.replace(BANK_PREFIX_RE, '').trim();

  // Strip trailing masked card numbers, terminal codes, and compact trailing dates
  cleaned = cleaned
    .replace(/\b\d{4,6}[*xX]+\d{2,4}\b/g, ' ')
    .replace(/\bCARD\s*(?:NO\.?|#)?\s*[*xX\d]{4,}\b/gi, ' ')
    .replace(/\b\d{2}\s?(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(?:\s?\d{2,4})?\b$/i, ' ')
    .replace(/\b\d{6,}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-*/:;.,]+|[\s\-*/:;.,]+$/g, '')
    .trim();

  if (!cleaned) {
    cleaned = original;
  }

  // Convert ALL-CAPS bank descriptions to crisp Title Case while keeping known acronyms
  const letters = cleaned.replace(/[^A-Za-z]/g, '');
  const isAllCaps = letters.length > 2 && letters === letters.toUpperCase();
  if (isAllCaps) {
    cleaned = cleaned
      .split(' ')
      .map((word) => {
        const bare = word.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        if (PRESERVED_ACRONYMS.has(bare)) return bare;
        if (bare === 'MR' && word.toUpperCase() === 'MR') return 'Mr';
        if (word.toUpperCase() === 'D' && cleaned.toUpperCase().includes('MR D')) return 'D';
        if (word.length <= 1) return word;
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(' ');
  }

  // Brand polish
  cleaned = cleaned
    .replace(/\bPick\s+N\s+Pay\b/gi, 'Pick n Pay')
    .replace(/\bDis-Chem\b/gi, 'Dis-Chem')
    .replace(/\bDischem\b/gi, 'Dis-Chem')
    .replace(/\bSixty60\b/gi, 'Sixty60')
    .replace(/\bMcdonalds?\b/gi, "McDonald's")
    .replace(/\bNandos\b/gi, "Nando's")
    .replace(/\bEasyequities\b/gi, 'EasyEquities')
    .replace(/\bTymebank\b/gi, 'TymeBank')
    .replace(/\bDstv\b/gi, 'DStv')
    .replace(/\bMr\s+D\b/gi, 'Mr D');

  return cleaned.slice(0, 80);
}

function mapBankHintCategory(hint: string, type: TransactionType): ExpenseCategory | null {
  if (type === 'income') return 'Income & Salary';
  const upper = hint.trim().toUpperCase();
  if (!upper) return null;
  if (/GROCER|SUPERMARKET|FOOD/.test(upper) && !/RESTAURANT|TAKEAWAY|FAST FOOD|DINING/.test(upper)) {
    return 'Groceries';
  }
  if (/RESTAURANT|TAKEAWAY|DINING|FAST FOOD|CAFE|COFFEE|ALCOHOL|ENTERTAIN.*EAT/.test(upper)) {
    return 'Dining & Braai';
  }
  if (/FUEL|PETROL|TRANSPORT|TRAVEL|VEHICLE|AUTO|PARKING|FLIGHT|TAXI/.test(upper)) {
    return 'Fuel & Transport';
  }
  if (/UTILIT|ELECTR|WATER|MUNICIP|RATES|ENERGY/.test(upper)) return 'Utilities & Eskom';
  if (/CELL|MOBILE|TELECOM|INTERNET|FIBRE|PHONE|DATA|AIRTIME|CONNECT/.test(upper)) {
    return 'Connectivity';
  }
  if (/HEALTH|MEDICAL|PHARM|DOCTOR|HOSPITAL|DENTAL/.test(upper)) return 'Medical Aid';
  if (/HOUS|RENT|BOND|MORTGAGE|LEVY|PROPERTY|ACCOMMOD/.test(upper)) return 'Housing & Levies';
  if (/SAVING|INVEST|RETIRE|STOKVEL|TFSA|PENSION/.test(upper)) return 'Stokvel & Savings';
  if (/TAX|SARS|INSUR/.test(upper)) return 'SARS & Insurance';
  if (/FEE|BANK|CHARGE|INTEREST|TRANSFER|CASH|ATM/.test(upper)) return 'Bank Fees & Transfers';
  if (/SUBSCRIP|ENTERTAIN|MEDIA|STREAM|GYM|FITNESS|LEISURE|SPORT/.test(upper)) {
    return 'Subscriptions & Entertainment';
  }
  if (/SHOP|RETAIL|CLOTH|APPAREL|HOME|HARDWARE|ELECTRON|GIFT|ONLINE/.test(upper)) {
    return 'Shopping & Retail';
  }
  if (/SALARY|WAGE|INCOME|PAYROLL/.test(upper)) return 'Income & Salary';
  return null;
}

export function classifySaMerchantDetailed(
  description: string,
  type: TransactionType,
  customRules: CustomCategoryRule[] = [],
  bankHintCategory?: string
): {
  category: ExpenseCategory;
  confidence: CategorizationConfidence;
  categorizedBy: CategorizationSource;
} {
  if (type === 'income') {
    return { category: 'Income & Salary', confidence: 'high', categorizedBy: 'smart-match' };
  }
  if (type === 'transfer') {
    return { category: 'Bank Fees & Transfers', confidence: 'high', categorizedBy: 'smart-match' };
  }

  const upper = description.toUpperCase();

  // 1. User custom rules always win
  for (const rule of customRules) {
    const kw = rule.keyword.trim().toUpperCase();
    if (kw && upper.includes(kw)) {
      return { category: rule.category, confidence: 'high', categorizedBy: 'rule' };
    }
  }

  // 2. High-confidence South African & global merchant catalog
  for (const entry of SA_MERCHANT_RULES) {
    if (entry.patterns.some((p) => upper.includes(p.toUpperCase()))) {
      return { category: entry.category, confidence: 'high', categorizedBy: 'smart-match' };
    }
  }

  // 3. Bank-supplied category hint (e.g. Capitec Parent Category / Category)
  if (bankHintCategory) {
    const mapped = mapBankHintCategory(bankHintCategory, type);
    if (mapped) {
      return { category: mapped, confidence: 'medium', categorizedBy: 'bank-hint' };
    }
  }

  // 4. Secondary NLP keyword heuristic cues
  for (const cue of SECONDARY_NLP_CUES) {
    if (cue.regex.test(description)) {
      return { category: cue.category, confidence: 'medium', categorizedBy: 'smart-match' };
    }
  }

  // 5. Honest fallback (never wrongly dump unknown merchants into Groceries)
  return { category: 'Other Expenses', confidence: 'low', categorizedBy: 'smart-match' };
}

export function autoCategorizeSaMerchant(
  description: string,
  type: TransactionType,
  customRules: CustomCategoryRule[] = []
): ExpenseCategory {
  return classifySaMerchantDetailed(description, type, customRules).category;
}

const MONTH_MAP: Record<string, string> = {
  JAN: '01',
  JANUARY: '01',
  FEB: '02',
  FEBRUARY: '02',
  MAR: '03',
  MARCH: '03',
  APR: '04',
  APRIL: '04',
  MAY: '05',
  JUN: '06',
  JUNE: '06',
  JUL: '07',
  JULY: '07',
  AUG: '08',
  AUGUST: '08',
  SEP: '09',
  SEPT: '09',
  SEPTEMBER: '09',
  OCT: '10',
  OCTOBER: '10',
  NOV: '11',
  NOVEMBER: '11',
  DEC: '12',
  DECEMBER: '12',
};

function validYmd(year: string, month: string, day: string): string | null {
  const y = Number(year);
  const mo = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || y < 1990 || y > 2100) return null;
  if (!Number.isInteger(mo) || mo < 1 || mo > 12) return null;
  if (!Number.isInteger(d) || d < 1 || d > 31) return null;
  return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function normalizeSaDate(raw: string): string | null {
  if (!raw) return null;
  // Strip quotes and trailing ISO or space-separated timestamps
  const clean = raw
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/T\d{2}:\d{2}.*$/, '')
    .replace(/\s+\d{1,2}:\d{2}(:\d{2})?.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return null;

  // YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(clean);
  if (m) return validYmd(m[1], m[2], m[3]);

  // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(clean);
  if (m) return validYmd(m[3], m[2], m[1]);

  // DD/MM/YY, DD-MM-YY
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/.exec(clean);
  if (m) return validYmd(`20${m[3]}`, m[2], m[1]);

  // DD MMM YYYY, DD-MMM-YYYY, DDMMMYYYY, DD MMM YY
  m = /^(\d{1,2})[\s\-/.]?([A-Za-z]{3,9})[\s\-/.]?(\d{2,4})$/.exec(clean);
  if (m) {
    const mo = MONTH_MAP[m[2].toUpperCase()];
    if (mo) {
      const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
      return validYmd(yr, mo, m[1]);
    }
  }

  // MMM DD, YYYY (e.g. Jan 15, 2026)
  m = /^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/.exec(clean);
  if (m) {
    const mo = MONTH_MAP[m[1].toUpperCase()];
    if (mo) return validYmd(m[3], mo, m[2]);
  }

  // YYYYMMDD (Standard Bank / Absa legacy)
  m = /^(\d{4})(\d{2})(\d{2})$/.exec(clean);
  if (m) return validYmd(m[1], m[2], m[3]);

  return null;
}

export function parseZarNumber(raw: string): number {
  if (!raw) return NaN;
  let s = raw
    .replace(/\u00A0/g, ' ')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
  if (!s) return NaN;

  let sign = 1;

  // Accounting parentheses (1,420.50)
  if (s.startsWith('(') && s.endsWith(')')) {
    sign = -1;
    s = s.slice(1, -1).trim();
  }

  // Trailing DR / CR (FNB / Absa / Nedbank)
  if (/\s*DR\.?$/i.test(s)) {
    sign = -1;
    s = s.replace(/\s*DR\.?$/i, '').trim();
  } else if (/\s*CR\.?$/i.test(s)) {
    sign = 1;
    s = s.replace(/\s*CR\.?$/i, '').trim();
  }

  // Trailing minus (e.g. 1420.50-)
  if (s.endsWith('-')) {
    sign = -1;
    s = s.slice(0, -1).trim();
  } else if (s.startsWith('-')) {
    sign = -1;
    s = s.slice(1).trim();
  } else if (s.startsWith('+')) {
    s = s.slice(1).trim();
  }

  // Strip currency codes & symbols
  s = s
    .replace(/^(?:ZAR|USD|GBP|EUR|AUD|CAD|R|\$|€|£)\s*/i, '')
    .replace(/\s*(?:ZAR|USD|GBP|EUR|AUD|CAD)$/i, '')
    .replace(/\s+/g, '');

  if (!s) return NaN;

  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');

  if (lastComma !== -1 && lastDot !== -1) {
    // Whichever separator appears last is the decimal separator
    if (lastComma > lastDot) {
      // European / SA comma decimal: 1.420,50
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      // Dot decimal: 1,420.50
      s = s.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    // Only comma present: comma decimal if followed by exactly 1 or 2 digits at the end (e.g. 1420,50)
    const afterComma = s.slice(lastComma + 1);
    const commaCount = (s.match(/,/g) || []).length;
    if (commaCount === 1 && /^\d{1,2}$/.test(afterComma)) {
      s = s.replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  }

  // Handle any leading minus that was after currency symbol (e.g. "R -120.50")
  if (s.startsWith('-')) {
    sign = -sign;
    s = s.slice(1);
  }

  const val = Number(s);
  if (!Number.isFinite(val)) return NaN;
  return sign * Math.abs(val);
}

function normalizeMerchantKey(merchant: string): string {
  return merchant
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 28);
}

function detectSaBankName(csvText: string, headerCols: string[] = []): string {
  const head = csvText.slice(0, 1200).toUpperCase();
  const hJoined = headerCols.join(' ').toUpperCase();

  if (head.includes('FIRST NATIONAL BANK') || head.includes('FNB')) return 'FNB';
  if (
    head.includes('CAPITEC') ||
    (hJoined.includes('MONEY IN') && hJoined.includes('MONEY OUT') && hJoined.includes('PARENT CATEGORY'))
  ) {
    return 'Capitec';
  }
  if (head.includes('STANDARD BANK') || /^HIST,/m.test(head)) return 'Standard Bank';
  if (head.includes('ABSA')) return 'Absa';
  if (head.includes('NEDBANK')) return 'Nedbank';
  if (head.includes('TYMEBANK') || head.includes('TYME')) return 'TymeBank';
  if (head.includes('DISCOVERY')) return 'Discovery Bank';
  if (
    head.includes('EASYEQUITIES') ||
    (hJoined.includes('COMMENT') && hJoined.includes('DEBIT/CREDIT'))
  ) {
    return 'EasyEquities';
  }
  if (head.includes('TRANSFERWISE') || (hJoined.includes('WISE') && hJoined.includes('TARGET'))) {
    return 'Wise';
  }
  if (head.includes('REVOLUT')) return 'Revolut';
  return 'South African Bank CSV';
}

function isTransferDescription(raw: string): boolean {
  return /\b(?:TRANSFER|INTER-ACCOUNT|INTERNAL\s+TRF|OWN\s+ACCOUNT|TRF\s+(?:TO|FROM))\b/i.test(raw);
}

export function parseSaBankCsv(
  csvText: string,
  existingTransactions: TransactionRecord[] = [],
  customRules: CustomCategoryRule[] = []
): BankImportPreview {
  const cleanedCsv = csvText.replace(/^\uFEFF/, '');
  const parsed = Papa.parse<string[]>(cleanedCsv, {
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t', '|'],
  });
  const matrix = parsed.data.map((row) => row.map((cell) => String(cell ?? '').trim()));

  // Build fast duplicate lookup set from existing transactions
  const existingKeys = new Set<string>(
    existingTransactions.map(
      (tx) => `${tx.date}|${Math.round(tx.amount * 100)}|${normalizeMerchantKey(tx.merchant)}`
    )
  );
  const existingDateAmountKeys = new Map<string, string[]>();
  for (const tx of existingTransactions) {
    const k = `${tx.date}|${Math.round(tx.amount * 100)}`;
    const arr = existingDateAmountKeys.get(k) ?? [];
    arr.push(normalizeMerchantKey(tx.merchant));
    existingDateAmountKeys.set(k, arr);
  }

  const checkDuplicate = (dateIso: string, absAmount: number, rawDesc: string, cleaned: string): boolean => {
    const cents = Math.round(absAmount * 100);
    const cleanedKey = normalizeMerchantKey(cleaned);
    const rawKey = normalizeMerchantKey(rawDesc);
    if (
      existingKeys.has(`${dateIso}|${cents}|${cleanedKey}`) ||
      existingKeys.has(`${dateIso}|${cents}|${rawKey}`)
    ) {
      return true;
    }
    const candidates = existingDateAmountKeys.get(`${dateIso}|${cents}`);
    if (candidates && candidates.length > 0) {
      return candidates.some(
        (cand) =>
          cand.length >= 6 &&
          (cleanedKey.includes(cand) || cand.includes(cleanedKey) || rawKey.includes(cand))
      );
    }
    return false;
  };

  // Detect Standard Bank headerless HIST format (HIST,YYYYMMDD,?,balance,amount,desc1,desc2)
  const histRows = matrix.filter((cols) => cols[0]?.toUpperCase() === 'HIST' && cols.length >= 6);
  if (histRows.length >= 1) {
    const rows: ParsedBankRow[] = [];
    const seenInUpload = new Set<string>();
    const balanceTrack: Array<{ date: string; balance: number; idx: number }> = [];

    histRows.forEach((cols, idx) => {
      const dateIso = normalizeSaDate(cols[1] ?? '');
      const signedAmount = parseZarNumber(cols[4] ?? '');
      if (!dateIso || !Number.isFinite(signedAmount) || signedAmount === 0) return;

      const rawDesc = [cols[5], cols[6]].filter(Boolean).join(' ').trim() || 'Standard Bank Entry';
      const balVal = parseZarNumber(cols[3] ?? '');
      if (Number.isFinite(balVal)) {
        balanceTrack.push({ date: dateIso, balance: Math.round(balVal * 100) / 100, idx });
      }

      const type: TransactionType = isTransferDescription(rawDesc)
        ? 'transfer'
        : signedAmount > 0
          ? 'income'
          : 'expense';
      const absAmount = Math.round(Math.abs(signedAmount) * 100) / 100;
      const merchant = cleanBankMerchantName(rawDesc);
      const classified = classifySaMerchantDetailed(rawDesc, type, customRules);
      const uploadKey = `${dateIso}|${Math.round(absAmount * 100)}|${normalizeMerchantKey(merchant)}`;
      const isDuplicate =
        checkDuplicate(dateIso, absAmount, rawDesc, merchant) || seenInUpload.has(uploadKey);
      seenInUpload.add(uploadKey);

      rows.push({
        id: `imp_hist_${idx}_${dateIso}`,
        date: dateIso,
        merchant,
        rawDescription: rawDesc,
        amount: absAmount,
        type,
        category: classified.category,
        note: 'Imported from Standard Bank statement',
        isDuplicate,
        confidence: classified.confidence,
        categorizedBy: classified.categorizedBy,
      });
    });

    rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const latestMonth = rows[0]?.date.slice(0, 7) ?? null;
    const closingBalance = pickClosingBalance(balanceTrack);
    const duplicateCount = rows.filter((r) => r.isDuplicate).length;

    return {
      detectedBank: 'Standard Bank',
      rows,
      newCount: rows.length - duplicateCount,
      duplicateCount,
      skippedLines: Math.max(0, matrix.length - rows.length),
      closingBalance,
      latestMonth,
    };
  }

  // Locate header row (handles SA banks that put 2–40 account summary lines above the table)
  let headerIdx = -1;
  let headerCols: string[] = [];
  let dateCol = -1;
  let descCol = -1;
  let origDescCol = -1;
  let hintCategoryCol = -1;
  let amountCol = -1;
  let debitCol = -1;
  let creditCol = -1;
  let feeCol = -1;
  let balanceCol = -1;

  for (let i = 0; i < Math.min(matrix.length, 40); i++) {
    const cols = matrix[i].map((c) => c.toLowerCase().replace(/\s+/g, ' ').trim());
    if (cols.filter(Boolean).length < 3) continue;

    const dIdx = cols.findIndex(
      (c) =>
        c === 'date' ||
        c.includes('transaction date') ||
        c.includes('posting date') ||
        c.includes('value date') ||
        c.includes('date')
    );
    const descIdx = cols.findIndex(
      (c) =>
        c === 'description' ||
        c === 'merchant' ||
        c === 'narrative' ||
        c === 'details' ||
        c === 'comment' ||
        c === 'payee' ||
        c === 'particulars' ||
        c.includes('description') ||
        c.includes('narrative') ||
        c.includes('merchant') ||
        c.includes('details') ||
        c.includes('reference')
    );
    const origIdx = cols.findIndex((c) => c.includes('original description'));
    const catIdx = cols.findIndex((c) => c.includes('parent category') || c === 'category');
    const amtIdx = cols.findIndex(
      (c) =>
        c === 'amount' ||
        c.includes('amount (zar)') ||
        c.includes('debit/credit') ||
        c === 'value' ||
        c.includes('amount')
    );
    const debIdx = cols.findIndex(
      (c) =>
        c.includes('money out') ||
        c.includes('debit') ||
        c.includes('withdrawal') ||
        c.includes('outflow') ||
        c === 'dr'
    );
    const credIdx = cols.findIndex(
      (c) =>
        c.includes('money in') ||
        c.includes('credit') ||
        c.includes('deposit') ||
        c.includes('inflow') ||
        c === 'cr'
    );
    const fIdx = cols.findIndex((c) => c === 'fee' || c.includes('service fee') || c.includes('charges'));
    const balIdx = cols.findIndex(
      (c) =>
        c === 'balance' ||
        c.includes('running balance') ||
        c.includes('closing balance') ||
        c.includes('available balance') ||
        c.includes('balance')
    );

    if (dIdx !== -1 && (amtIdx !== -1 || debIdx !== -1 || credIdx !== -1)) {
      headerIdx = i;
      headerCols = cols;
      dateCol = dIdx;
      descCol = descIdx !== -1 ? descIdx : dIdx + 1;
      origDescCol = origIdx;
      hintCategoryCol = catIdx;
      amountCol = amtIdx !== debIdx && amtIdx !== credIdx ? amtIdx : -1;
      debitCol = debIdx;
      creditCol = credIdx;
      feeCol = fIdx !== amtIdx && fIdx !== balIdx ? fIdx : -1;
      balanceCol = balIdx !== amtIdx && balIdx !== debIdx && balIdx !== credIdx ? balIdx : -1;
      break;
    }
  }

  const detectedBank = detectSaBankName(cleanedCsv, headerCols);
  const startRow = headerIdx !== -1 ? headerIdx + 1 : 0;

  if (headerIdx === -1) {
    dateCol = 0;
    descCol = 1;
    amountCol = 2;
  }

  const rows: ParsedBankRow[] = [];
  let skippedLines = 0;
  const seenInUpload = new Set<string>();
  const balanceTrack: Array<{ date: string; balance: number; idx: number }> = [];

  for (let i = startRow; i < matrix.length; i++) {
    const cols = matrix[i];
    if (cols.length < 3) {
      skippedLines++;
      continue;
    }
    const dateIso = normalizeSaDate(cols[dateCol] ?? '');
    if (!dateIso) {
      skippedLines++;
      continue;
    }

    const primaryDesc = (cols[descCol] ?? '').replace(/^["']|["']$/g, '').trim();
    const secondaryDesc =
      origDescCol !== -1 && origDescCol !== descCol
        ? (cols[origDescCol] ?? '').replace(/^["']|["']$/g, '').trim()
        : '';
    const rawDescription = primaryDesc || secondaryDesc || 'Bank Transaction';
    const hintCat = hintCategoryCol !== -1 ? (cols[hintCategoryCol] ?? '').trim() : undefined;

    if (balanceCol !== -1 && cols[balanceCol]) {
      const balVal = parseZarNumber(cols[balanceCol]);
      if (Number.isFinite(balVal)) {
        balanceTrack.push({ date: dateIso, balance: Math.round(balVal * 100) / 100, idx: i });
      }
    }

    let signedAmount = NaN;
    if (amountCol !== -1 && cols[amountCol]) {
      signedAmount = parseZarNumber(cols[amountCol]);
    }
    if (!Number.isFinite(signedAmount) || signedAmount === 0) {
      const deb = debitCol !== -1 ? parseZarNumber(cols[debitCol] ?? '') : NaN;
      const cred = creditCol !== -1 ? parseZarNumber(cols[creditCol] ?? '') : NaN;
      if (Number.isFinite(cred) && cred !== 0) {
        signedAmount = Math.abs(cred);
      } else if (Number.isFinite(deb) && deb !== 0) {
        signedAmount = -Math.abs(deb);
      }
    }

    if (Number.isFinite(signedAmount) && signedAmount !== 0) {
      const classifyText = secondaryDesc ? `${rawDescription} ${secondaryDesc}` : rawDescription;
      const type: TransactionType = isTransferDescription(classifyText)
        ? 'transfer'
        : signedAmount > 0
          ? 'income'
          : 'expense';
      const absAmount = Math.round(Math.abs(signedAmount) * 100) / 100;
      const merchant = cleanBankMerchantName(rawDescription);
      const classified = classifySaMerchantDetailed(classifyText, type, customRules, hintCat);
      const uploadKey = `${dateIso}|${Math.round(absAmount * 100)}|${normalizeMerchantKey(merchant)}`;
      const isDuplicate =
        checkDuplicate(dateIso, absAmount, rawDescription, merchant) || seenInUpload.has(uploadKey);
      seenInUpload.add(uploadKey);

      rows.push({
        id: `imp_${i}_${dateIso}`,
        date: dateIso,
        merchant,
        rawDescription,
        amount: absAmount,
        type,
        category: classified.category,
        note: `Imported from ${detectedBank} statement`,
        isDuplicate,
        confidence: classified.confidence,
        categorizedBy: classified.categorizedBy,
      });
    } else if (feeCol === -1) {
      skippedLines++;
    }

    // Separate Fee / Service Fee column (Capitec, FNB)
    if (feeCol !== -1 && cols[feeCol]) {
      const feeVal = parseZarNumber(cols[feeCol]);
      if (Number.isFinite(feeVal) && feeVal !== 0) {
        const feeAbs = Math.round(Math.abs(feeVal) * 100) / 100;
        const feeMerchant = cleanBankMerchantName(`Bank Fee: ${rawDescription}`);
        const feeKey = `${dateIso}|${Math.round(feeAbs * 100)}|${normalizeMerchantKey(feeMerchant)}`;
        const isFeeDup =
          checkDuplicate(dateIso, feeAbs, feeMerchant, feeMerchant) || seenInUpload.has(feeKey);
        seenInUpload.add(feeKey);

        rows.push({
          id: `imp_${i}_${dateIso}_fee`,
          date: dateIso,
          merchant: feeMerchant,
          rawDescription: `Fee: ${rawDescription}`,
          amount: feeAbs,
          type: 'expense',
          category: 'Bank Fees & Transfers',
          note: `Bank fee from ${detectedBank} statement`,
          isDuplicate: isFeeDup,
          confidence: 'high',
          categorizedBy: 'smart-match',
        });
      }
    }
  }

  // Sort strictly newest-first so preview and Home Recent Activity stay chronologically accurate
  rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const latestMonth = rows[0]?.date.slice(0, 7) ?? null;
  const closingBalance = pickClosingBalance(balanceTrack);
  const duplicateCount = rows.filter((r) => r.isDuplicate).length;

  return {
    detectedBank,
    rows,
    newCount: rows.length - duplicateCount,
    duplicateCount,
    skippedLines,
    closingBalance,
    latestMonth,
  };
}

function pickClosingBalance(
  entries: Array<{ date: string; balance: number; idx: number }>
): number | null {
  if (entries.length === 0) return null;
  const first = entries[0];
  const last = entries[entries.length - 1];
  const isDescending = first.date > last.date;

  let maxDate = entries[0].date;
  for (const e of entries) {
    if (e.date > maxDate) maxDate = e.date;
  }

  const onLatestDate = entries.filter((e) => e.date === maxDate);
  // Newest-first files put the closing balance on the FIRST row of maxDate; oldest-first on the LAST row
  const chosen = isDescending ? onLatestDate[0] : onLatestDate[onLatestDate.length - 1];
  return chosen.balance;
}

interface AiCategorizeApiItem {
  id: string;
  merchant?: string;
  category?: string;
  type?: TransactionType;
}

export async function aiCategorizeBankRows(
  rows: ParsedBankRow[],
  customRules: CustomCategoryRule[] = []
): Promise<{ rows: ParsedBankRow[]; mode: 'gemini-ai' | 'local-ai'; improvedCount: number }> {
  if (rows.length === 0) {
    return { rows, mode: 'local-ai', improvedCount: 0 };
  }

  // Deduplicate by normalized rawDescription so large CSVs only send unique merchants once
  const uniqueMap = new Map<string, ParsedBankRow>();
  for (const r of rows) {
    if (r.isDuplicate || r.categorizedBy === 'rule' || r.categorizedBy === 'manual') continue;
    const key = `${r.type}|${normalizeMerchantKey(r.rawDescription)}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, r);
    }
  }

  const uniqueItems = Array.from(uniqueMap.values()).slice(0, 150);
  if (uniqueItems.length === 0) {
    return { rows, mode: 'local-ai', improvedCount: 0 };
  }

  // 1. Try live Gemini AI backend endpoint
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3_500);
    const res = await fetch('/api/ai/categorize-transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        items: uniqueItems.map((item) => ({
          id: `${item.type}|${normalizeMerchantKey(item.rawDescription)}`,
          rawDescription: item.rawDescription,
          amount: item.amount,
          type: item.type,
          currentCategory: item.category,
        })),
      }),
    });
    clearTimeout(timer);

    const contentType = res.headers.get('content-type') ?? '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        mode?: string;
        results?: AiCategorizeApiItem[];
      };
      if (data.mode === 'gemini-ai' && Array.isArray(data.results) && data.results.length > 0) {
        const resultByKey = new Map<string, AiCategorizeApiItem>();
        for (const item of data.results) {
          if (item && typeof item.id === 'string') {
            resultByKey.set(item.id, item);
          }
        }

        let improvedCount = 0;
        const updated = rows.map((row) => {
          if (row.categorizedBy === 'rule' || row.categorizedBy === 'manual') return row;
          const key = `${row.type}|${normalizeMerchantKey(row.rawDescription)}`;
          const aiHit = resultByKey.get(key);
          if (!aiHit) return row;

          const validCat =
            aiHit.category && (ALL_EXPENSE_CATEGORIES as readonly string[]).includes(aiHit.category)
              ? (aiHit.category as ExpenseCategory)
              : row.category;
          const validType: TransactionType =
            aiHit.type === 'income' || aiHit.type === 'expense' || aiHit.type === 'transfer'
              ? aiHit.type
              : row.type;
          const cleanName =
            typeof aiHit.merchant === 'string' && aiHit.merchant.trim().length > 0
              ? aiHit.merchant.trim().slice(0, 80)
              : row.merchant;

          if (validCat !== row.category || cleanName !== row.merchant || validType !== row.type) {
            improvedCount++;
          }
          return {
            ...row,
            merchant: cleanName,
            category: validCat,
            type: validType,
            confidence: 'high' as const,
            categorizedBy: 'ai' as const,
          };
        });

        return { rows: updated, mode: 'gemini-ai', improvedCount };
      }
    }
  } catch {
    // Static hosting / offline / timeout -> seamlessly run second-pass local NLP sorter
  }

  // 2. Second-pass local smart NLP & SA merchant enhancer (zero errors even offline)
  let improvedCount = 0;
  const localUpdated = rows.map((row) => {
    if (row.categorizedBy === 'rule' || row.categorizedBy === 'manual') return row;
    const cleanedName = cleanBankMerchantName(row.rawDescription);
    const rechecked = classifySaMerchantDetailed(cleanedName, row.type, customRules);
    if (row.confidence === 'low' && rechecked.confidence !== 'low') {
      improvedCount++;
      return {
        ...row,
        merchant: cleanedName,
        category: rechecked.category,
        confidence: rechecked.confidence,
        categorizedBy: 'smart-match' as const,
      };
    }
    if (cleanedName !== row.merchant) {
      improvedCount++;
      return { ...row, merchant: cleanedName };
    }
    return row;
  });

  return { rows: localUpdated, mode: 'local-ai', improvedCount };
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
 * Simulates paying off a debt (credit card, store card, vehicle loan) with an optional extra monthly boost.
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
