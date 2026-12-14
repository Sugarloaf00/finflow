export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  flag: string;
  region: 'Africa' | 'Major Global' | 'Americas' | 'Europe' | 'Asia & Middle East';
  /** Indicative rate: 1 unit of this currency in ZAR (for multi-currency totals) */
  zarRate: number;
}

export const WORLD_CURRENCIES: readonly CurrencyOption[] = [
  // Africa
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', flag: '🇿🇦', region: 'Africa', zarRate: 1 },
  { code: 'NAD', symbol: 'N$', name: 'Namibian Dollar', flag: '🇳🇦', region: 'Africa', zarRate: 1 },
  { code: 'BWP', symbol: 'P', name: 'Botswana Pula', flag: '🇧🇼', region: 'Africa', zarRate: 1.35 },
  { code: 'LSL', symbol: 'L', name: 'Lesotho Loti', flag: '🇱🇸', region: 'Africa', zarRate: 1 },
  { code: 'SZL', symbol: 'E', name: 'Swazi Lilangeni', flag: '🇸🇿', region: 'Africa', zarRate: 1 },
  { code: 'ZMW', symbol: 'ZK', name: 'Zambian Kwacha', flag: '🇿🇲', region: 'Africa', zarRate: 0.68 },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', flag: '🇰🇪', region: 'Africa', zarRate: 0.14 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', flag: '🇳🇬', region: 'Africa', zarRate: 0.012 },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi', flag: '🇬🇭', region: 'Africa', zarRate: 1.18 },
  { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound', flag: '🇪🇬', region: 'Africa', zarRate: 0.37 },
  { code: 'MAD', symbol: 'MAD', name: 'Moroccan Dirham', flag: '🇲🇦', region: 'Africa', zarRate: 1.82 },
  { code: 'TZS', symbol: 'TSh', name: 'Tanzanian Shilling', flag: '🇹🇿', region: 'Africa', zarRate: 0.0068 },
  { code: 'UGX', symbol: 'USh', name: 'Ugandan Shilling', flag: '🇺🇬', region: 'Africa', zarRate: 0.0049 },
  { code: 'MUR', symbol: 'Rs', name: 'Mauritian Rupee', flag: '🇲🇺', region: 'Africa', zarRate: 0.39 },
  { code: 'MZN', symbol: 'MT', name: 'Mozambican Metical', flag: '🇲🇿', region: 'Africa', zarRate: 0.28 },
  { code: 'ETB', symbol: 'Br', name: 'Ethiopian Birr', flag: '🇪🇹', region: 'Africa', zarRate: 0.15 },
  { code: 'XOF', symbol: 'CFA', name: 'West African CFA Franc', flag: '🇸🇳', region: 'Africa', zarRate: 0.03 },

  // Major Global
  { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸', region: 'Major Global', zarRate: 18.2 },
  { code: 'EUR', symbol: '€', name: 'Euro', flag: '🇪🇺', region: 'Major Global', zarRate: 19.8 },
  { code: 'GBP', symbol: '£', name: 'British Pound', flag: '🇬🇧', region: 'Major Global', zarRate: 23.1 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', flag: '🇨🇦', region: 'Major Global', zarRate: 13.1 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', flag: '🇦🇺', region: 'Major Global', zarRate: 11.9 },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', flag: '🇳🇿', region: 'Major Global', zarRate: 10.8 },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', flag: '🇨🇭', region: 'Major Global', zarRate: 20.6 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', flag: '🇯🇵', region: 'Major Global', zarRate: 0.12 },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', flag: '🇨🇳', region: 'Major Global', zarRate: 2.52 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳', region: 'Major Global', zarRate: 0.215 },

  // Americas
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', flag: '🇧🇷', region: 'Americas', zarRate: 3.15 },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', flag: '🇲🇽', region: 'Americas', zarRate: 0.91 },
  { code: 'ARS', symbol: 'AR$', name: 'Argentine Peso', flag: '🇦🇷', region: 'Americas', zarRate: 0.018 },
  { code: 'COP', symbol: 'CO$', name: 'Colombian Peso', flag: '🇨🇴', region: 'Americas', zarRate: 0.0042 },
  { code: 'CLP', symbol: 'CL$', name: 'Chilean Peso', flag: '🇨🇱', region: 'Americas', zarRate: 0.019 },
  { code: 'PEN', symbol: 'S/', name: 'Peruvian Sol', flag: '🇵🇪', region: 'Americas', zarRate: 4.85 },
  { code: 'JMD', symbol: 'J$', name: 'Jamaican Dollar', flag: '🇯🇲', region: 'Americas', zarRate: 0.116 },

  // Europe
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', flag: '🇸🇪', region: 'Europe', zarRate: 1.71 },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone', flag: '🇳🇴', region: 'Europe', zarRate: 1.66 },
  { code: 'DKK', symbol: 'kr', name: 'Danish Krone', flag: '🇩🇰', region: 'Europe', zarRate: 2.65 },
  { code: 'PLN', symbol: 'zł', name: 'Polish Zloty', flag: '🇵🇱', region: 'Europe', zarRate: 4.58 },
  { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna', flag: '🇨🇿', region: 'Europe', zarRate: 0.78 },
  { code: 'HUF', symbol: 'Ft', name: 'Hungarian Forint', flag: '🇭🇺', region: 'Europe', zarRate: 0.049 },
  { code: 'RON', symbol: 'lei', name: 'Romanian Leu', flag: '🇷🇴', region: 'Europe', zarRate: 3.98 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', flag: '🇹🇷', region: 'Europe', zarRate: 0.52 },
  { code: 'ISK', symbol: 'kr', name: 'Icelandic Króna', flag: '🇮🇸', region: 'Europe', zarRate: 0.13 },
  { code: 'UAH', symbol: '₴', name: 'Ukrainian Hryvnia', flag: '🇺🇦', region: 'Europe', zarRate: 0.44 },

  // Asia & Middle East
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', flag: '🇦🇪', region: 'Asia & Middle East', zarRate: 4.96 },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', flag: '🇸🇦', region: 'Asia & Middle East', zarRate: 4.85 },
  { code: 'QAR', symbol: 'QR', name: 'Qatari Riyal', flag: '🇶🇦', region: 'Asia & Middle East', zarRate: 5.0 },
  { code: 'KWD', symbol: 'KD', name: 'Kuwaiti Dinar', flag: '🇰🇼', region: 'Asia & Middle East', zarRate: 59.3 },
  { code: 'BHD', symbol: 'BD', name: 'Bahraini Dinar', flag: '🇧🇭', region: 'Asia & Middle East', zarRate: 48.3 },
  { code: 'OMR', symbol: 'OMR', name: 'Omani Rial', flag: '🇴🇲', region: 'Asia & Middle East', zarRate: 47.3 },
  { code: 'ILS', symbol: '₪', name: 'Israeli New Shekel', flag: '🇮🇱', region: 'Asia & Middle East', zarRate: 4.95 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', flag: '🇸🇬', region: 'Asia & Middle East', zarRate: 13.6 },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', flag: '🇭🇰', region: 'Asia & Middle East', zarRate: 2.34 },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', flag: '🇰🇷', region: 'Asia & Middle East', zarRate: 0.013 },
  { code: 'TWD', symbol: 'NT$', name: 'New Taiwan Dollar', flag: '🇹🇼', region: 'Asia & Middle East', zarRate: 0.56 },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', flag: '🇹🇭', region: 'Asia & Middle East', zarRate: 0.53 },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', flag: '🇲🇾', region: 'Asia & Middle East', zarRate: 4.12 },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', flag: '🇮🇩', region: 'Asia & Middle East', zarRate: 0.00115 },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', flag: '🇵🇭', region: 'Asia & Middle East', zarRate: 0.315 },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Dong', flag: '🇻🇳', region: 'Asia & Middle East', zarRate: 0.00072 },
  { code: 'PKR', symbol: 'Rs', name: 'Pakistani Rupee', flag: '🇵🇰', region: 'Asia & Middle East', zarRate: 0.065 },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', flag: '🇧🇩', region: 'Asia & Middle East', zarRate: 0.152 },
  { code: 'LKR', symbol: 'Rs', name: 'Sri Lankan Rupee', flag: '🇱🇰', region: 'Asia & Middle East', zarRate: 0.061 },
] as const;

export type CurrencyCode = string;

const CURRENCY_STORAGE_KEY = 'finflow_currency_code';
const VALID_CURRENCY_MAP = new Map<string, CurrencyOption>(
  WORLD_CURRENCIES.map((c) => [c.code, c])
);

let activeCurrencyCode: CurrencyCode = 'ZAR';

export function getCurrencyOption(code: string = activeCurrencyCode): CurrencyOption {
  return VALID_CURRENCY_MAP.get(code.toUpperCase()) ?? WORLD_CURRENCIES[0];
}

export function loadStoredCurrencyCode(): CurrencyCode {
  try {
    const raw = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (raw && VALID_CURRENCY_MAP.has(raw.toUpperCase())) {
      activeCurrencyCode = raw.toUpperCase();
      return activeCurrencyCode;
    }
  } catch {
    // ignore storage errors
  }
  return activeCurrencyCode;
}

export function setActiveCurrencyCode(code: string): CurrencyOption {
  const opt = getCurrencyOption(code);
  activeCurrencyCode = opt.code;
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, opt.code);
  } catch {
    // ignore storage errors
  }
  return opt;
}

export function getActiveCurrencySymbol(): string {
  return getCurrencyOption(activeCurrencyCode).symbol;
}

/** Convert an amount between any two of the 63 supported world currencies */
export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode
): number {
  const f = from.toUpperCase();
  const t = to.toUpperCase();
  if (f === t) return Math.round(amount * 100) / 100;
  const fromOpt = getCurrencyOption(f);
  const toOpt = getCurrencyOption(t);
  const inZar = amount * fromOpt.zarRate;
  return Math.round((inZar / toOpt.zarRate) * 100) / 100;
}
