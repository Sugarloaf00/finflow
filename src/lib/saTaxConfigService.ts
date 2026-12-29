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

function isAtLeastAsFresh(candidate: SaTaxRulesConfig, baseline: SaTaxRulesConfig): boolean {
  const cTime = Date.parse(candidate.lastUpdatedIso);
  const bTime = Date.parse(baseline.lastUpdatedIso);
  if (Number.isFinite(cTime) && Number.isFinite(bTime)) {
    if (cTime !== bTime) return cTime > bTime;
  }
  return candidate.version.localeCompare(baseline.version, undefined, { numeric: true }) >= 0;
}

/**
 * Synchronous Frame-1 loader: reads last cached live SARS rules only if they are
 * at least as fresh as the bundled ruleset, so stale localStorage caches never
 * override updated SARS tax laws.
 */
export function loadInitialSaTaxRules(): LoadedSaTaxRules {
  try {
    const raw = localStorage.getItem(TAX_RULES_CACHE_KEY);
    if (raw) {
      const parsed = validateSaTaxRules(JSON.parse(raw));
      if (parsed && isAtLeastAsFresh(parsed, DEFAULT_SA_TAX_RULES)) {
        return { rules: parsed, source: 'cache' };
      }
      saveCachedSaTaxRules(DEFAULT_SA_TAX_RULES);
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
 * Fetches live SARS tax & regulatory rules from Cloud Firestore (/config/saTaxRules),
 * static /sa-tax-rules.json, or the local Node/SQLite server (/api/config/sa-tax-rules)
 * without requiring a full rebuild, always keeping the newest valid ruleset.
 */
export async function fetchLiveSaTaxRules(): Promise<LoadedSaTaxRules> {
  const baseline = loadInitialSaTaxRules();
  const mode = await resolveBackendMode();

  if (mode === 'rest') {
    try {
      const res = await fetch('/api/config/sa-tax-rules', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const validated = validateSaTaxRules(await res.json());
        if (validated && isAtLeastAsFresh(validated, baseline.rules)) {
          saveCachedSaTaxRules(validated);
          return { rules: validated, source: 'live-rest' };
        }
      }
    } catch {
      // fall through to cache/default
    }
    return baseline;
  }

  let best: LoadedSaTaxRules = baseline;

  try {
    const snap = await getDoc(doc(db, 'config', 'saTaxRules'));
    if (snap.exists()) {
      const validated = validateSaTaxRules(snap.data());
      if (validated && isAtLeastAsFresh(validated, best.rules)) {
        best = { rules: validated, source: 'live-firestore' };
      }
    }
  } catch {
    // Offline or not yet seeded -> fall through to static JSON check
  }

  try {
    const res = await fetch('/sa-tax-rules.json', {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (res.ok && (res.headers.get('content-type') ?? '').includes('json')) {
      const validated = validateSaTaxRules(await res.json());
      if (validated && isAtLeastAsFresh(validated, best.rules)) {
        best = { rules: validated, source: best.source === 'live-firestore' ? 'live-firestore' : 'live-rest' };
      }
    }
  } catch {
    // Offline -> keep best
  }

  if (best.source !== 'bundled' && best.source !== 'cache') {
    saveCachedSaTaxRules(best.rules);
  }
  return best;
}
