import { useCallback, useEffect, useState } from 'react';

const TERMS_AGREED_STORAGE_KEY = 'finflow_terms_agreed_v1';
const TERMS_AGREED_EVENT = 'finflow-terms-agreed-change';

export function hasAgreedToTerms(): boolean {
  try {
    return localStorage.getItem(TERMS_AGREED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markTermsAgreed(): void {
  try {
    localStorage.setItem(TERMS_AGREED_STORAGE_KEY, 'true');
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(TERMS_AGREED_EVENT));
  }
}

export function useTermsAgreement(): {
  agreed: boolean;
  agree: () => void;
} {
  const [agreed, setAgreed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? hasAgreedToTerms() : false
  );

  useEffect(() => {
    const sync = () => setAgreed(hasAgreedToTerms());
    window.addEventListener(TERMS_AGREED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TERMS_AGREED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const agree = useCallback(() => {
    markTermsAgreed();
    setAgreed(true);
  }, []);

  return { agreed, agree };
}
