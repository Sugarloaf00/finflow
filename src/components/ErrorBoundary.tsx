import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred in RandVault.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-[var(--rv-canvas)] text-[var(--rv-ink)]">
          <div className="max-w-lg w-full rv-bezel-shell">
            <div className="rv-bezel-core p-8 space-y-4">
              <h1 className="text-2xl font-extrabold tracking-tight">Vault Recovery Mode</h1>
              <p className="text-sm text-[var(--rv-ink-muted)] leading-relaxed">
                RandVault intercepted a runtime error to protect your session. Your encrypted records
                remain safely stored.
              </p>
              <pre className="p-3 rounded-xl bg-[var(--rv-surface)] border border-[var(--rv-hairline)] text-xs font-mono-num overflow-x-auto">
                {this.state.errorMessage}
              </pre>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-full bg-[#007749] text-white font-semibold text-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                Reload RandVault
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
