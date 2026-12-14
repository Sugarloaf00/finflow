import bundledRules from '../../config/sa-tax-rules.json';

export interface PayeBracket {
  min: number;
  max: number | null;
  baseTax: number;
  marginalRate: number;
}

export interface SaTaxRulesConfig {
  version: string;
  taxYearLabel: string;
  effectiveFrom: string;
  effectiveTo: string;
  tfsaAnnualLimit: number;
  tfsaLifetimeLimit: number;
  tfsaPenaltyRate: number;
  raDeductionRate: number;
  raAnnualCap: number;
  interestExemptionUnder65: number;
  interestExemptionOver65: number;
  cgtAnnualExclusion: number;
  medicalCreditMain: number;
  medicalCreditFirstDependant: number;
  medicalCreditAdditionalDependant: number;
  uifRate: number;
  uifMonthlyCeiling: number;
  payeRebates: {
    primary: number;
    secondary65Plus: number;
    tertiary75Plus: number;
  };
  payeBrackets: PayeBracket[];
  sourceUrl: string;
  lastUpdatedIso: string;
}

export const DEFAULT_SA_TAX_RULES: SaTaxRulesConfig = bundledRules as SaTaxRulesConfig;

function isPositiveNumber(val: unknown, min = 0, max = 100_000_000): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

/**
 * Validates remote Firestore/REST SARS rules payload so malformed updates
 * can never corrupt financial calculations.
 */
export function validateSaTaxRules(raw: unknown): SaTaxRulesConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  if (
    typeof r.version !== 'string' ||
    typeof r.taxYearLabel !== 'string' ||
    typeof r.effectiveFrom !== 'string' ||
    typeof r.effectiveTo !== 'string' ||
    !isPositiveNumber(r.tfsaAnnualLimit, 1_000, 1_000_000) ||
    !isPositiveNumber(r.tfsaLifetimeLimit, 10_000, 10_000_000) ||
    !isPositiveNumber(r.tfsaPenaltyRate, 0.05, 1) ||
    !isPositiveNumber(r.raDeductionRate, 0.05, 0.75) ||
    !isPositiveNumber(r.raAnnualCap, 10_000, 5_000_000)
  ) {
    return null;
  }

  const rebates = r.payeRebates as Record<string, unknown> | undefined;
  const brackets = Array.isArray(r.payeBrackets) ? r.payeBrackets : null;
  if (
    !rebates ||
    !isPositiveNumber(rebates.primary, 0, 500_000) ||
    !brackets ||
    brackets.length < 3
  ) {
    return null;
  }

  return {
    ...DEFAULT_SA_TAX_RULES,
    ...(r as Partial<SaTaxRulesConfig>),
    payeRebates: {
      primary: Number(rebates.primary),
      secondary65Plus: isPositiveNumber(rebates.secondary65Plus)
        ? Number(rebates.secondary65Plus)
        : DEFAULT_SA_TAX_RULES.payeRebates.secondary65Plus,
      tertiary75Plus: isPositiveNumber(rebates.tertiary75Plus)
        ? Number(rebates.tertiary75Plus)
        : DEFAULT_SA_TAX_RULES.payeRebates.tertiary75Plus,
    },
    payeBrackets: brackets as PayeBracket[],
  };
}
