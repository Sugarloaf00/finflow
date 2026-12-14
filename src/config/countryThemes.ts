export type CountryCode = 'ZA' | 'US' | 'GB' | 'EU';
export type CurrencyCode = 'ZAR' | 'USD' | 'GBP' | 'EUR';

export interface CountryCultureTheme {
  code: CountryCode;
  currency: CurrencyCode;
  symbol: string;
  flag: string;
  countryName: string;
  heritageName: string;
  greeting: string;
  tagline: string;
  /** Indicative exchange rate: 1 unit of this currency in ZAR (for multi-currency totals) */
  zarRate: number;
  taxFreeLabel: string;
  taxFreeAnnualLimit: number;
  taxFreeLifetimeLimit: number;
  monthlyProPrice: string;
  palette: {
    canvas: string;
    surface: string;
    surfaceElevated: string;
    primary: string;
    accent: string;
    rose: string;
    border: string;
  };
}

export const COUNTRY_THEMES: readonly CountryCultureTheme[] = [
  {
    code: 'ZA',
    currency: 'ZAR',
    symbol: 'R',
    flag: '🇿🇦',
    countryName: 'South Africa',
    heritageName: 'Cape Fynbos & Ndebele',
    greeting: 'Sawubona',
    tagline: 'Simple Money',
    zarRate: 1,
    taxFreeLabel: 'SARS Tax-Free Savings (TFSA)',
    taxFreeAnnualLimit: 36_000,
    taxFreeLifetimeLimit: 500_000,
    monthlyProPrice: 'R 50 / month',
    palette: {
      canvas: '#FAF6EE',
      surface: '#F4EFE4',
      surfaceElevated: '#FFFDF8',
      primary: '#1F513F',
      accent: '#DDA234',
      rose: '#D65572',
      border: '#DDD3BE',
    },
  },
  {
    code: 'US',
    currency: 'USD',
    symbol: '$',
    flag: '🇺🇸',
    countryName: 'United States',
    heritageName: 'Redwood & National Parks',
    greeting: 'Welcome back',
    tagline: 'Simple Money',
    zarRate: 18.2,
    taxFreeLabel: 'Roth IRA Annual Limit',
    taxFreeAnnualLimit: 7_000,
    taxFreeLifetimeLimit: 500_000,
    monthlyProPrice: '$3 / month',
    palette: {
      canvas: '#F9F6EE',
      surface: '#F1ECE0',
      surfaceElevated: '#FFFDF9',
      primary: '#1E3F35',
      accent: '#D99B2B',
      rose: '#C85A3F',
      border: '#D8CEBA',
    },
  },
  {
    code: 'GB',
    currency: 'GBP',
    symbol: '£',
    flag: '🇬🇧',
    countryName: 'United Kingdom',
    heritageName: 'Kew Botanical & Heritage',
    greeting: 'Cheers',
    tagline: 'Simple Money',
    zarRate: 23.1,
    taxFreeLabel: 'UK ISA Tax-Free Allowance',
    taxFreeAnnualLimit: 20_000,
    taxFreeLifetimeLimit: 500_000,
    monthlyProPrice: '£2.50 / month',
    palette: {
      canvas: '#F8F5EE',
      surface: '#EFECE3',
      surfaceElevated: '#FFFEFA',
      primary: '#193C2E',
      accent: '#C89B3C',
      rose: '#B44B63',
      border: '#D5CDBD',
    },
  },
  {
    code: 'EU',
    currency: 'EUR',
    symbol: '€',
    flag: '🇪🇺',
    countryName: 'Europe',
    heritageName: 'Mediterranean Olive & Terracotta',
    greeting: 'Bonjour',
    tagline: 'Simple Money',
    zarRate: 19.8,
    taxFreeLabel: 'Tax-Advantaged Savings Goal',
    taxFreeAnnualLimit: 10_000,
    taxFreeLifetimeLimit: 500_000,
    monthlyProPrice: '€3 / month',
    palette: {
      canvas: '#FBF7F0',
      surface: '#F3ECE0',
      surfaceElevated: '#FFFDF9',
      primary: '#2C4A34',
      accent: '#DCA032',
      rose: '#C75B44',
      border: '#DFD2BC',
    },
  },
] as const;

const COUNTRY_STORAGE_KEY = 'finflow_country_code';

let activeCountryCode: CountryCode = 'ZA';

export function isCountryCode(value: unknown): value is CountryCode {
  return value === 'ZA' || value === 'US' || value === 'GB' || value === 'EU';
}

export function getCountryTheme(code: CountryCode = activeCountryCode): CountryCultureTheme {
  return COUNTRY_THEMES.find((c) => c.code === code) ?? COUNTRY_THEMES[0];
}

export function loadStoredCountryCode(): CountryCode {
  try {
    const raw = localStorage.getItem(COUNTRY_STORAGE_KEY);
    if (isCountryCode(raw)) {
      activeCountryCode = raw;
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return activeCountryCode;
}

export function setActiveCountryCode(code: CountryCode): CountryCultureTheme {
  activeCountryCode = code;
  try {
    localStorage.setItem(COUNTRY_STORAGE_KEY, code);
  } catch {
    // ignore storage errors
  }
  const theme = getCountryTheme(code);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-country', code);
    if (!root.classList.contains('dark')) {
      root.style.setProperty('--rv-canvas', theme.palette.canvas);
      root.style.setProperty('--rv-surface', theme.palette.surface);
      root.style.setProperty('--rv-surface-elevated', theme.palette.surfaceElevated);
      root.style.setProperty('--rv-border', theme.palette.border);
    }
  }
  return theme;
}

export function getActiveCurrencySymbol(): string {
  return getCountryTheme(activeCountryCode).symbol;
}

/** Convert an amount between any two supported currencies (ZAR, USD, GBP, EUR) */
export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode
): number {
  if (from === to) return Math.round(amount * 100) / 100;
  const fromTheme = COUNTRY_THEMES.find((c) => c.currency === from) ?? COUNTRY_THEMES[0];
  const toTheme = COUNTRY_THEMES.find((c) => c.currency === to) ?? COUNTRY_THEMES[0];
  const inZar = amount * fromTheme.zarRate;
  return Math.round((inZar / toTheme.zarRate) * 100) / 100;
}
