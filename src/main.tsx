import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { isDemoAccessAllowed } from './utils/demoGate.ts';
import './index.css';

const LazyApp = lazy(() => import('./App.tsx'));
const LazyLandingPage = lazy(() =>
  import('./components/LandingPage.tsx').then((m) => ({ default: m.LandingPage }))
);

function isLandingPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  return clean === '/landing' || clean === '/promo' || clean === '/welcome';
}

export function RootEntry() {
  const [onLandingOnly, setOnLandingOnly] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isLandingPath(window.location.pathname) : false
  );
  const [launchState, setLaunchState] = useState<{
    authMode: 'login' | 'register' | null;
    startDemo: boolean;
  }>({ authMode: null, startDemo: false });
  const [demoAllowed, setDemoAllowed] = useState<boolean>(() => isDemoAccessAllowed());

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('finflow_theme');
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    } catch {
      // ignore storage restrictions
    }
    const onPop = () => {
      setOnLandingOnly(isLandingPath(window.location.pathname));
      setDemoAllowed(isDemoAccessAllowed());
    };
    const onFocus = () => setDemoAllowed(isDemoAccessAllowed());
    window.addEventListener('popstate', onPop);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  if (onLandingOnly) {
    return (
      <Suspense fallback={<div className="min-h-[100dvh] bg-[var(--rv-canvas)]" />}>
        <LazyLandingPage
          onOpenAuth={(mode) => {
            try {
              window.history.pushState({}, '', '/');
            } catch {
              // ignore
            }
            window.scrollTo({ top: 0, behavior: 'auto' });
            setLaunchState({ authMode: mode ?? 'register', startDemo: false });
            setOnLandingOnly(false);
          }}
          onStartDemo={
            demoAllowed
              ? async () => {
                  try {
                    window.history.pushState({}, '', '/');
                  } catch {
                    // ignore
                  }
                  window.scrollTo({ top: 0, behavior: 'auto' });
                  setLaunchState({ authMode: 'register', startDemo: true });
                  setOnLandingOnly(false);
                }
              : undefined
          }
        />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[var(--rv-canvas)]" />}>
      <LazyApp
        initialAuthMode={launchState.authMode}
        initialStartDemo={launchState.startDemo}
      />
    </Suspense>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <RootEntry />
  </ErrorBoundary>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is progressive enhancement
    });
  });
}
