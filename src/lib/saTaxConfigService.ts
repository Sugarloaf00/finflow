import { doc, getDoc } from 'firebase/firestore';
import {
  DEFAULT_SA_TAX_RULES,
  validateSaTaxRules,
  type SaTaxRulesConfig,
} from '../config/saTaxRules';
import { db } from './firebase';
import { resolveBackendMode } from './jwtApi';

const TAX_RULES_CACHE_KEY = 'finflow_sa_tax_rules_v1';

export type TaxRulesSource = 'bundled' | 'cache' | 'live-firestore' | 'live-rest';

export interface LoadedSaTaxRules {
  rules: SaTaxRulesConfig;
  source: TaxRulesSource;
}

/**
 * Synchronous Frame-1 loader: reads last cached live SARS rules (or bundled defaults)
 * with zero network wait so the UI renders immediately.
 */
export function loadInitialSaTaxRules(): LoadedSaTaxRules {
  try {
    const raw = localStorage.getItem(TAX_RULES_CACHE_KEY);
    if (raw) {
      const parsed = validateSaTaxRules(JSON.parse(raw));
      if (parsed) {
        return { rules: parsed, source: 'cache' };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { rules: DEFAULT_SA_TAX_RULES, source: 'bundled' };
}

function saveCachedSaTaxRules(rules: SaTaxRulesConfig): void {
  try {
    localStorage.setItem(TAX_RULES_CACHE_KEY, JSON.stringify(rules));
  } catch {
    // ignore storage errors
  }
}

/**
 * Fetches live SARS tax & regulatory rules from Cloud Firestore (/config/saTaxRules)
 * or the local Node/SQLite server (/api/config/sa-tax-rules) without requiring an app redeploy.
 */
export async function fetchLiveSaTaxRules(): Promise<LoadedSaTaxRules> {
  const mode = await resolveBackendMode();

  if (mode === 'rest') {
    try {
      const res = await fetch('/api/config/sa-tax-rules', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const validated = validateSaTaxRules(await res.json());
        if (validated) {
          saveCachedSaTaxRules(validated);
          return { rules: validated, source: 'live-rest' };
        }
      }
    } catch {
      // fall through to cache/default
    }
    return loadInitialSaTaxRules();
  }

  try {
    const snap = await getDoc(doc(db, 'config', 'saTaxRules'));
    if (snap.exists()) {
      const validated = validateSaTaxRules(snap.data());
      if (validated) {
        saveCachedSaTaxRules(validated);
        return { rules: validated, source: 'live-firestore' };
      }
    }
  } catch {
    // Offline or not yet seeded -> gracefully keep cached/bundled rules
  }

  return loadInitialSaTaxRules();
}
