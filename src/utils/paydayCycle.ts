export type PaydayCycleDay = 1 | 15 | 20 | 25 | 31;

export interface PaydayWindow {
  paydayDay: PaydayCycleDay;
  startIso: string;
  endIso: string;
  label: string;
}

export interface HouseholdPartnerConfig {
  partnerName: string;
  partnerEmail: string;
  yourSharePercent: number; // e.g. 50 for 50/50 split
  sharedCategories: string[];
}

const PAYDAY_STORAGE_KEY = 'finflow_payday_cycle_day';
const PARTNER_STORAGE_KEY = 'finflow_household_partner';

export function loadPaydayCycleDay(): PaydayCycleDay {
  try {
    const raw = Number(localStorage.getItem(PAYDAY_STORAGE_KEY));
    if (raw === 1 || raw === 15 || raw === 20 || raw === 25 || raw === 31) return raw;
  } catch {
    // ignore
  }
  return 1;
}

export function savePaydayCycleDay(day: PaydayCycleDay): void {
  try {
    localStorage.setItem(PAYDAY_STORAGE_KEY, String(day));
  } catch {
    // ignore
  }
}

export function loadHouseholdPartner(): HouseholdPartnerConfig {
  try {
    const raw = localStorage.getItem(PARTNER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HouseholdPartnerConfig>;
      return {
        partnerName: typeof parsed.partnerName === 'string' ? parsed.partnerName : '',
        partnerEmail: typeof parsed.partnerEmail === 'string' ? parsed.partnerEmail : '',
        yourSharePercent:
          typeof parsed.yourSharePercent === 'number' &&
          parsed.yourSharePercent >= 0 &&
          parsed.yourSharePercent <= 100
            ? parsed.yourSharePercent
            : 50,
        sharedCategories: Array.isArray(parsed.sharedCategories)
          ? parsed.sharedCategories.filter((c): c is string => typeof c === 'string')
          : ['Groceries', 'Housing & Levies', 'Utilities & Eskom'],
      };
    }
  } catch {
    // ignore
  }
  return {
    partnerName: '',
    partnerEmail: '',
    yourSharePercent: 50,
    sharedCategories: ['Groceries', 'Housing & Levies', 'Utilities & Eskom'],
  };
}

export function saveHouseholdPartner(config: HouseholdPartnerConfig): void {
  try {
    localStorage.setItem(PARTNER_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function daysInMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function fmtIso(year: number, month1Based: number, day: number): string {
  const maxD = daysInMonth(year, month1Based);
  const clamped = Math.min(maxD, Math.max(1, day));
  return `${year}-${String(month1Based).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
}

function fmtShort(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1] ?? 'Jan'} ${y}`;
}

/**
 * Computes the active budget cycle window (e.g. 1st-to-31st, 25th-to-24th, 15th-to-14th, or last day).
 */
export function computePaydayWindow(
  monthKey: string, // YYYY-MM
  paydayDay: PaydayCycleDay
): PaydayWindow {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  const year = match ? Number(match[1]) : 2026;
  const month = match ? Number(match[2]) : 12;

  if (paydayDay === 1) {
    const startIso = fmtIso(year, month, 1);
    const endIso = fmtIso(year, month, daysInMonth(year, month));
    return { paydayDay, startIso, endIso, label: `${fmtShort(startIso)} – ${fmtShort(endIso)}` };
  }

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;

  if (paydayDay === 31) {
    const startIso = fmtIso(prevYear, prevMonth, daysInMonth(prevYear, prevMonth));
    const endIso = fmtIso(year, month, daysInMonth(year, month) - 1);
    return { paydayDay, startIso, endIso, label: `${fmtShort(startIso)} – ${fmtShort(endIso)}` };
  }

  const startIso = fmtIso(prevYear, prevMonth, paydayDay);
  const endIso = fmtIso(year, month, paydayDay - 1);
  return { paydayDay, startIso, endIso, label: `${fmtShort(startIso)} – ${fmtShort(endIso)}` };
}
