import { useState } from 'react';
import { CheckCircle2, KeyRound, LogOut, RefreshCw, ShieldAlert, ShieldCheck, UploadCloud } from 'lucide-react';
import type {
  JwtSessionState,
  SecurityAuditResponse,
} from '../lib/jwtApi';

interface JwtBankingAuthCardProps {
  jwtSession: JwtSessionState | null;
  auditData: SecurityAuditResponse | null;
  syncingServer: boolean;
  onRegister: (input: { name: string; email: string; password: string }) => Promise<void>;
  onLogin: (input: { email: string; password: string }) => Promise<void>;
  onRefreshJwt: () => Promise<void>;
  onSyncEncryptedVault: () => Promise<void>;
  onLogoutJwt: () => Promise<void>;
}

export function JwtBankingAuthCard({
  jwtSession,
  auditData,
  syncingServer,
  onRegister,
  onLogin,
  onRefreshJwt,
  onSyncEncryptedVault,
  onLogoutJwt,
}: JwtBankingAuthCardProps) {
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (authMode === 'register') {
        await onRegister({ name, email, password });
      } else {
        await onLogin({ email, password });
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const expiresFormatted = jwtSession
    ? new Date(jwtSession.expiresAt * 1000).toLocaleTimeString('en-ZA', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="space-y-6">
      {/* 4-Stage Banking Data Transition Pipeline Diagram */}
      <div className="rounded-2xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold text-[var(--rv-ink)]">
              End-to-End Banking Data Transition Pipeline
            </h3>
            <p className="text-xs text-[var(--rv-ink-muted)]">
              Tokens stay strictly in React memory (zero localStorage JWT exposure) and payloads are
              authenticated with SHA-256 digests before storage.
            </p>
          </div>
          <span className="font-mono-num text-xs font-bold text-[#007749] dark:text-[#4ADE80]">
            {jwtSession ? 'HS256 Bearer Session Active' : 'Local AES-256 Vault Active'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              step: '01',
              title: 'Client AES-256-GCM',
              detail: 'PBKDF2 310k + random 96-bit IV + AAD binding',
              active: true,
              accent: 'bg-[#007749]',
            },
            {
              step: '02',
              title: 'SHA-256 Integrity',
              detail: 'X-Vault-Digest verified on server to stop tampering',
              active: Boolean(auditData?.lastDigestSha256),
              accent: 'bg-[#FFB81C]',
            },
            {
              step: '03',
              title: 'HS256 JWT Bearer',
              detail: '15-min memory-only JWT with JTI rotation & revoke',
              active: Boolean(jwtSession),
              accent: 'bg-[#1A73E8]',
            },
            {
              step: '04',
              title: 'Zero-Knowledge Store',
              detail: 'Server validates schema & persists ciphertext only',
              active: Boolean(auditData?.hasEncryptedBackup),
              accent: 'bg-[#DE3831]',
            },
          ].map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-[11px] font-bold text-[var(--rv-ink-muted)]">
                  STAGE {stage.step}
                </span>
                <span
                  className={`text-[11px] font-bold ${
                    stage.active
                      ? 'text-[#007749] dark:text-[#4ADE80]'
                      : 'text-[var(--rv-ink-muted)]'
                  }`}
                >
                  {stage.active ? 'Verified' : 'Standby'}
                </span>
              </div>
              <div className="font-display font-bold text-sm text-[var(--rv-ink)]">
                {stage.title}
              </div>
              <p className="text-[11px] text-[var(--rv-ink-muted)] leading-snug">{stage.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* JWT Auth Form / Active Banking Session + Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:p-6 space-y-4 h-full">
            {!jwtSession ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-extrabold">
                      JWT Banking Session Auth
                    </h3>
                    <p className="text-xs text-[var(--rv-ink-muted)]">
                      Passwords hashed server-side with scrypt; short-lived HS256 JWT issued in
                      memory.
                    </p>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="JWT authentication mode"
                  className="grid grid-cols-2 gap-1.5 p-1 rounded-full border-2 border-[var(--rv-border)] bg-[var(--rv-surface)]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'register'}
                    onClick={() => {
                      setAuthMode('register');
                      setError(null);
                    }}
                    className={`h-8 rounded-full text-xs font-bold cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-[#030507] text-white dark:bg-[#FFB81C] dark:text-[#030507]'
                        : 'text-[var(--rv-ink-muted)]'
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'login'}
                    onClick={() => {
                      setAuthMode('login');
                      setError(null);
                    }}
                    className={`h-8 rounded-full text-xs font-bold cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-[#030507] text-white dark:bg-[#FFB81C] dark:text-[#030507]'
                        : 'text-[var(--rv-ink-muted)]'
                    }`}
                  >
                    Sign In
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                  {authMode === 'register' && (
                    <div>
                      <label htmlFor="jwt-name" className="block text-xs font-bold mb-1">
                        Full Name
                      </label>
                      <input
                        id="jwt-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Thabo Mokoena"
                        className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="jwt-email" className="block text-xs font-bold mb-1">
                      Email Address
                    </label>
                    <input
                      id="jwt-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@mzansi.co.za"
                      autoComplete="email"
                      className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="jwt-password" className="block text-xs font-bold mb-1">
                      Banking Session Password
                    </label>
                    <input
                      id="jwt-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 10 chars, uppercase + number"
                      autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                      className="w-full h-10 px-3.5 rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-sm"
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-[#DE3831] flex items-center gap-1.5"
                    >
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-full bg-[#1A73E8] text-white border-2 border-[#030507] font-display font-bold text-xs hover:opacity-95 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting
                      ? 'Signing HS256 JWT…'
                      : authMode === 'register'
                        ? 'Create Account & Issue JWT'
                        : 'Sign In & Issue JWT'}
                  </button>
                </form>
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007749] dark:text-[#4ADE80]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Authenticated via HS256 JWT Bearer</span>
                    </div>
                    <h3 className="font-display text-lg font-extrabold mt-1">
                      {jwtSession.user?.name ?? 'FinFlow Member'}
                    </h3>
                    <p className="text-xs text-[var(--rv-ink-muted)] font-mono-num">
                      {jwtSession.user?.email ?? ''}
                    </p>
                  </div>
                </div>

                <div
                  data-testid="jwt-session-meta"
                  className="p-3.5 rounded-xl bg-[var(--rv-surface)] border border-[var(--rv-hairline)] font-mono-num text-xs space-y-1 text-[var(--rv-ink-muted)]"
                >
                  <div>
                    <strong className="text-[var(--rv-ink)]">Token Storage:</strong> React Memory
                    Only (0% localStorage)
                  </div>
                  <div>
                    <strong className="text-[var(--rv-ink)]">Active JTI:</strong>{' '}
                    {(jwtSession.jti ?? '').slice(0, 18)}…
                  </div>
                  <div>
                    <strong className="text-[var(--rv-ink)]">Expires At:</strong> {expiresFormatted}
                  </div>
                  {auditData?.lastDigestSha256 && (
                    <div className="truncate">
                      <strong className="text-[var(--rv-ink)]">Last SHA-256 Digest:</strong>{' '}
                      {auditData.lastDigestSha256.slice(0, 24)}…
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={syncingServer}
                    onClick={() => void onSyncEncryptedVault()}
                    className="w-full h-10 px-4 rounded-full bg-[#007749] text-white border-2 border-[#030507] text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>
                      {syncingServer
                        ? 'Computing SHA-256 & Syncing…'
                        : 'Sync Encrypted Snapshot via JWT'}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void onRefreshJwt()}
                      className="h-10 px-3 rounded-full border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--rv-surface-elevated)] cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Rotate JWT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onLogoutJwt()}
                      className="h-10 px-3 rounded-full border-2 border-[#DE3831] text-[#DE3831] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--rv-red-soft)] cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Revoke &amp; Exit</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Server Security Audit Trail */}
        <div className="lg:col-span-7 rv-bezel-shell">
          <div className="rv-bezel-core p-5 sm:p-6 space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#007749] dark:text-[#4ADE80]" />
                  <span>Banking Transition Audit Trail</span>
                </h3>
                <p className="text-xs text-[var(--rv-ink-muted)]">
                  Verified server-side log of JWT issuances, rotations, revocations, and SHA-256
                  ciphertext syncs.
                </p>
              </div>
              <KeyRound className="w-4 h-4 text-[var(--rv-ink-muted)] shrink-0" />
            </div>

            {!jwtSession || !auditData || auditData.auditLog.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-xl bg-[var(--rv-surface)] border border-[var(--rv-hairline)] space-y-2">
                <p className="font-display font-bold text-sm text-[var(--rv-ink)]">
                  No active JWT audit session yet
                </p>
                <p className="text-xs text-[var(--rv-ink-muted)] max-w-sm">
                  Create an account or sign in on the left to issue an HS256 Bearer token and verify
                  end-to-end encrypted vault transitions in real time.
                </p>
              </div>
            ) : (
              <div
                data-testid="security-audit-log"
                className="flex-1 overflow-y-auto max-h-[260px] divide-y divide-[var(--rv-hairline)] border border-[var(--rv-hairline)] rounded-xl bg-[var(--rv-surface)]"
              >
                {auditData.auditLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-mono-num font-bold text-[var(--rv-ink)]">
                        {entry.event}{' '}
                        {entry.jtiPrefix && (
                          <span className="font-normal text-[var(--rv-ink-muted)]">
                            · jti:{entry.jtiPrefix}
                          </span>
                        )}
                      </div>
                      <div className="text-[var(--rv-ink-muted)]">{entry.detail}</div>
                    </div>
                    <span className="font-mono-num text-[11px] text-[var(--rv-ink-muted)] shrink-0">
                      {new Date(entry.timestampIso).toLocaleTimeString('en-ZA', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
