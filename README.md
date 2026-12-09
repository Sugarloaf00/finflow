# FinFlow South Africa — Zero-Knowledge Personal Finance & Wealth Tracker

**FinFlow** is a high-performance South African personal finance, SARS Tax-Free Savings Account (TFSA), Stokvel, and household cashflow platform built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Web Crypto AES-256-GCM**, **RFC 6238 TOTP 2FA**, **Firebase Auth & Cloud Firestore (`europe-west2`)**, and a persistent **Node.js 24 `node:sqlite` REST Backend**.

- **Live Production App (Firebase Hosting):** [https://finflow-za.web.app](https://finflow-za.web.app)
- **Currency & Domain:** South African Rand (`ZAR`), SA major banks (`FNB`, `Capitec`, `Standard Bank`, `Absa`, `Nedbank`, `Discovery Bank`, `TymeBank`, `EasyEquities`), SARS `R36,000` annual TFSA tracking (`40%` excess contribution alert), and South African botanical/Ndebele heritage design system.

---

## System Architecture Graph

```mermaid
flowchart TB
  subgraph Client["Browser Client (React 19 + Tailwind CSS v4 + Vite 8)"]
    Login["TwoFactorLoginScreen\n(Cape Town 3D Parallax + QR 2FA)"]
    Shell["Lazy-Loaded DashboardShell\n(Overview · Banks · Spending · Budgets/TFSA · SA Advice · Security)"]
    Crypto["Web Crypto Engine\nPBKDF2-SHA256 (310k) + AES-256-GCM + AAD\nRFC 6238 HMAC-SHA1 TOTP"]
    LocalVault["O(1) Incremental Encrypted Cache\n(localStorage Ciphertext Envelopes)"]
    Adapter["Unified Backend Adapter\n(src/lib/jwtApi.ts)"]
  end

  subgraph FirebaseLive["Live Production Backend (Serverless Firebase — europe-west2)"]
    FBAuth["Firebase Authentication\n(Email/Password + Google OAuth)"]
    Rules["Firestore Security Rules\n(Strict Owner UID + Schema & Timestamp Validation)"]
    Firestore[("Cloud Firestore Enterprise\n/users/{uid}\n├── accounts/{id} (AES-256-GCM)\n├── transactions/{id} (AES-256-GCM)\n├── budgets/{id} (AES-256-GCM)\n├── goals/{id} (AES-256-GCM)\n├── bills/{id} (AES-256-GCM)\n├── security/twoFactor\n└── auditLog/{entryId}")]
  end

  subgraph NodeLocal["Local Full-Stack Server (Express 4 + Node 24 node:sqlite)"]
    API["Express Banking REST API\n(HS256 JWT + scrypt + Rate Limiting + SHA-256 Digest)"]
    SQLite[("SQLite WAL Database\n(data/finflow.sqlite)\nUsers · 2FA · Revoked JTIs · Audit Logs\nAccounts · Atomic Transactions · Budgets · Goals · Bills\nEncrypted Vault Snapshots")]
  end

  Login --> Adapter
  Shell --> Crypto
  Crypto --> LocalVault
  Shell --> Adapter

  Adapter -->|"*.web.app / Static Origin"| FBAuth
  Adapter -->|"*.web.app / Ciphertext CRUD"| Rules
  Rules --> Firestore

  Adapter -->|"Local Dev (/api/health -> 200)"| API
  API --> SQLite
```

---

## Authentication, RFC 6238 2FA & E2EE Sync Sequence

```mermaid
sequenceDiagram
  autonumber
  actor User as FinFlow User
  participant UI as TwoFactorLoginScreen / App
  participant Crypto as Web Crypto (PBKDF2 + AES-GCM + TOTP)
  participant Auth as Backend Auth (Firebase Auth / Express JWT)
  participant DB as Persistent Store (Cloud Firestore / SQLite WAL)

  User->>UI: Enter Email + Password (+ Optional 2FA Setup)
  UI->>Auth: Authenticate Credentials
  alt 2FA Enabled on Account
    Auth-->>UI: 2FA Challenge (5-min Single-Use Token, Masked Email)
    User->>UI: Enter 6-Digit Authenticator Code (or Single-Use Recovery Code)
    UI->>Auth: Verify RFC 6238 TOTP (±1 Step, Replay Guard) / Salted Recovery Hash
    Auth->>DB: Persist lastUsedStep / Remaining Recovery Hashes + Append Audit Log
  end
  Auth-->>UI: Signed Session Token (In-Memory Only — Never Stored in localStorage)
  UI->>Crypto: Derive Non-Extractable 256-bit AES-GCM Key (PBKDF2 310,000 Rounds)
  UI->>DB: Fetch Encrypted Subcollections / Persistent Workspace
  DB-->>UI: Ciphertext Envelopes + User Preferences
  UI->>Crypto: Verify AAD & Decrypt Records into React Memory
  UI-->>User: 340ms 3D Parallax Transition into FinFlow Dashboard
```

---

## Database Entity-Relationship (ER) Schema

```mermaid
erDiagram
  USERS ||--o| TWO_FACTOR : "protects"
  USERS ||--o{ AUDIT_LOGS : "records"
  USERS ||--o{ ACCOUNTS : "owns"
  USERS ||--o{ TRANSACTIONS : "logs"
  ACCOUNTS ||--o{ TRANSACTIONS : "settles_against"
  USERS ||--o{ BUDGETS : "allocates"
  USERS ||--o{ GOALS : "saves_toward"
  USERS ||--o{ RECURRING_BILLS : "schedules"
  USERS ||--o| ENCRYPTED_VAULTS : "backs_up"

  USERS {
    string id PK
    string email UK
    string name
    string salt_hex
    string hash_hex
    string avatar_id
    string theme
    string created_at_iso
  }

  TWO_FACTOR {
    string user_id PK, FK
    boolean enabled
    string secret_base32
    string enabled_at_iso
    int last_used_step
    json recovery_hashes_json
  }

  AUDIT_LOGS {
    string id PK
    string user_id FK
    string timestamp_iso
    string event
    string detail
    string jti_prefix
  }

  ACCOUNTS {
    string id PK
    string user_id PK, FK
    string name
    string bank
    string kind
    string last4
    float balance
    float credit_limit
    float interest_rate
    string accent_color
    string updated_at_iso
  }

  TRANSACTIONS {
    string id PK
    string user_id PK, FK
    string account_id FK
    string merchant
    string category
    string type
    float amount
    string date
    string note
    boolean cleared
    string reference_code
  }

  BUDGETS {
    string id PK
    string user_id PK, FK
    string category
    float monthly_limit
    string accent
    string description
  }

  GOALS {
    string id PK
    string user_id PK, FK
    string title
    string kind
    float current_amount
    float target_amount
    float monthly_contribution
    string target_date
    string institution
  }

  RECURRING_BILLS {
    string id PK
    string user_id PK, FK
    string title
    string provider
    string category
    string account_id FK
    float amount
    int due_day
    string frequency
    boolean paid_for_current_month
    string reference
  }

  ENCRYPTED_VAULTS {
    string user_id PK, FK
    json payload_json
    string digest_sha256
    string synced_at_iso
  }
```

---

## Frontend & Backend Module Graph

```mermaid
flowchart LR
  main["src/main.tsx"] --> App["src/App.tsx"]
  App --> Login["src/components/TwoFactorLoginScreen.tsx"]
  App -.->|"React.lazy"| Shell["src/components/DashboardShell.tsx"]
  App -.->|"React.lazy"| Overview["src/components/DashboardOverviewView.tsx"]
  App -.->|"React.lazy"| Banks["src/components/AccountsAndFocusgroup.tsx"]
  App -.->|"React.lazy"| Ledger["src/components/LedgerAndListbox.tsx"]
  App -.->|"React.lazy"| Budgets["src/components/BudgetsAndTfsa.tsx"]
  App -.->|"React.lazy"| Advice["src/components/FinancialAdviceView.tsx"]
  App -.->|"React.lazy"| Security["src/components/SecurityVaultPanel.tsx"]
  App -.->|"React.lazy"| Modals["src/components/VaultModals.tsx"]

  Overview --> Charts["src/components/AnalyticsChartsDashboard.tsx"]
  Overview --> Botanical["src/components/BotanicalIllustrations.tsx\n(Pre-Baked Static WebP Etchings)"]
  Shell --> Sidebar["src/components/TableOfContentsSidebar.tsx"]
  Shell --> TopNav["src/components/TopNavHeader.tsx"]

  App --> JwtApi["src/lib/jwtApi.ts"]
  App --> VaultStore["src/lib/vaultStorage.ts"]
  VaultStore --> Crypto["src/utils/crypto.ts"]
  JwtApi --> FBBackend["src/lib/firebaseBackend.ts"]
  FBBackend --> TotpClient["src/utils/totpClient.ts"]
  FBBackend --> FirebaseSDK["src/lib/firebase.ts"]

  Server["server.ts"] --> ServerDB["server/db.ts (node:sqlite)"]
  Server --> ServerSec["server/security.ts (HS256 + scrypt)"]
  Server --> ServerTotp["server/totp.ts (RFC 6238)"]
```

---

## Performance & Optimization Highlights

| Optimization Area | Previous Bottleneck | Current Architecture | Measured Gain |
| :--- | :--- | :--- | :--- |
| **Botanical & Tab Etchings** | Runtime `<canvas>` 560x560 Sobel convolution + 6x 320x320 pixel loops on main thread | Pre-baked static transparent WebP assets (`src/assets/images/etched/*.webp`) | **0 ms** runtime `<canvas>` CPU; tab art reduced from **2.37 MB -> 64 KB** |
| **Bundled Artwork & Icons** | ~8.5 MB active PNG/JPG/ICO assets + ~88 MB unreferenced scratch files | Quantized 8-bit alpha PNGs, progressive horizon JPEG, multi-size ICO | **91% image payload reduction** (`6.1 MB -> 547 KB`) |
| **Cold Boot to Login Card** | 310,000-round PBKDF2 ran on mount before showing login screen (`isBooting`) | Synchronous metadata read; PBKDF2 deferred until credential unlock | **Frame-1 (<16 ms)** login paint |
| **Sign-In 3D Transition** | Hardcoded `1,100 ms` `setTimeout` hold | Tuned `340 ms` GPU `translate3d` parallax + idle dashboard chunk prefetch | **3.2x faster** dashboard entry |
| **Vault Mutation Speed** | Re-encrypted *all* accounts, transactions, budgets & goals on every click | `O(1)` incremental single-record AES-256-GCM `upsertLocalEncryptedRecords` | **<2 ms** per transaction/goal edit |
| **Bundle Code-Splitting** | Monolithic upfront bundle of all 6 tabs, modals & Firebase SDK | `React.lazy` per view/modal + split `vendor-react`, `vendor-firebase-auth`, `vendor-firestore` chunks | **35.2 KB gzipped** core app entry chunk |

---

## Complete Project Structure

```text
finflow/
├── index.html                          # Entry HTML & typography setup
├── package.json                        # Scripts & dependencies (React 19, Vite 8, Express 4)
├── tsconfig.json                       # Strict TypeScript configuration
├── vite.config.ts                      # Tailwind v4 + Rollup vendor/view chunk splitting
├── firebase.json                       # Firebase Auth, Firestore Rules & CDN Hosting config
├── .firebaserc                         # Target Firebase project mapping
├── firebase-applet-config.json         # Firebase Web SDK & named Firestore DB config
├── firestore.rules                     # Strict owner-only schema-validated Firestore rules
├── firestore.rules.test.ts             # Automated Firestore security rules invariant tests
├── security_spec.md                    # Cryptographic & threat-model specification
├── server.ts                           # Express 4 Banking API + Vite dev/static server
├── server/
│   ├── db.ts                           # Persistent Node 24 node:sqlite WAL database layer
│   ├── security.ts                     # HS256 JWT, scrypt KDF & SHA-256 payload digest engine
│   ├── totp.ts                         # Server RFC 6238 TOTP & salted single-use recovery codes
│   ├── api.test.ts                     # Full-stack SQLite persistence & restart survival tests
│   ├── jwt.test.ts                     # JWT signature, expiry, and revocation tests
│   └── totp.test.ts                    # RFC 6238 test vectors & replay-protection tests
├── src/
│   ├── main.tsx                        # React 19 root mount with ErrorBoundary
│   ├── App.tsx                         # Auth gate, O(1) E2EE state & lazy dashboard router
│   ├── index.css                       # South African botanical palette, bevels & GPU keyframes
│   ├── assets/images/                  # Optimized transparent watercolors, avatars & WebP etchings
│   ├── components/
│   │   ├── TwoFactorLoginScreen.tsx    # Full-bleed Table Mountain 3D login, Sign Up & QR 2FA
│   │   ├── OtpCodeInput.tsx            # 6-digit auto-advancing authenticator input
│   │   ├── ProfileAvatarPicker.tsx     # South African wildlife & botanical avatar selector
│   │   ├── DashboardShell.tsx          # Responsive sidebar + top header layout shell
│   │   ├── TableOfContentsSidebar.tsx  # Navigation sidebar with Ndebele beadwork divider
│   │   ├── TopNavHeader.tsx            # Quick actions, theme toggle & status bar
│   │   ├── DashboardOverviewView.tsx   # Net worth KPIs, monthly cashflow & category insights
│   │   ├── AnalyticsChartsDashboard.tsx# Interactive SVG cashflow area & Ndebele donut charts
│   │   ├── AccountsAndFocusgroup.tsx   # SA bank accounts & Discovery credit utilization
│   │   ├── LedgerAndListbox.tsx        # Filterable ZAR transaction ledger & recurring bills
│   │   ├── BudgetsAndTfsa.tsx          # Monthly category budgets & SARS R36k TFSA tracker
│   │   ├── FinancialAdviceView.tsx     # SA risk profiles, Satrix/RSA Bonds & compound planner
│   │   ├── SecurityVaultPanel.tsx      # Live 2FA manager, passphrase rotation & audit trail
│   │   ├── JwtBankingAuthCard.tsx      # Session token rotation & SHA-256 snapshot controls
│   │   ├── VaultModals.tsx             # Add Account, Transaction, Goal & CSV/JSON/E2EE Export
│   │   ├── WrappedHeroDeck.tsx         # Stacked editorial financial summary cards
│   │   ├── BotanicalIllustrations.tsx  # Pre-baked botanical etchings & Ndebele SVG strips
│   │   ├── SouthAfricanArt.tsx         # Vector brand marks & geometric Cape Town art
│   │   └── ErrorBoundary.tsx           # Graceful crash recovery UI
│   ├── data/
│   │   └── saSeedData.ts               # Optional South African ZAR demo dataset
│   ├── lib/
│   │   ├── firebase.ts                 # Modular Firebase Auth & Firestore Enterprise init
│   │   ├── firebaseBackend.ts          # Serverless Firebase Auth + TOTP 2FA + Firestore engine
│   │   ├── jwtApi.ts                   # Unified REST / Firebase backend adapter
│   │   └── vaultStorage.ts             # O(1) local & Cloud Firestore AES-256-GCM envelopes
│   ├── types/
│   │   └── finance.ts                  # Strict TypeScript domain models
│   └── utils/
│       ├── crypto.ts                   # Web Crypto PBKDF2 (310k) + AES-256-GCM + AAD
│       ├── totpClient.ts               # Browser Web Crypto RFC 6238 TOTP & recovery codes
│       ├── finance.ts                  # ZAR formatting, SARS tax year & TFSA math
│       ├── charts.ts                   # Time-series cashflow & donut segment math
│       ├── exportData.ts               # Formula-safe CSV & readable JSON builders
│       └── *.test.ts                   # Unit test suites for crypto, TOTP, charts & finance
└── docs/
    └── superpowers/
        ├── specs/                      # Approved architecture & performance design spec
        └── plans/                      # Step-by-step TDD implementation plan
```

---

## REST API Reference (`server.ts` + `server/db.ts`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Liveness & SQLite WAL engine discovery |
| `GET` | `/api/security/status` | Public | Cryptographic protocol & KDF posture |
| `POST` | `/api/auth/register` | Public | Scrypt-hashed account creation + HS256 JWT pair |
| `POST` | `/api/auth/login` | Public | Credential check -> JWT pair or 5-min TOTP 2FA challenge |
| `POST` | `/api/auth/2fa/verify-login` | Public | Verify 6-digit RFC 6238 TOTP or single-use recovery code |
| `GET` | `/api/auth/2fa/status` | Bearer JWT | Current 2FA status & remaining recovery codes |
| `POST` | `/api/auth/2fa/setup` | Bearer JWT | Generate CSPRNG Base32 secret & QR code Data URL |
| `POST` | `/api/auth/2fa/confirm` | Bearer JWT | Verify live TOTP code, activate 2FA & issue 8 recovery codes |
| `POST` | `/api/auth/2fa/recovery-codes` | Bearer JWT | Regenerate 8 single-use recovery codes |
| `POST` | `/api/auth/2fa/disable` | Bearer JWT | Disable 2FA after live TOTP or recovery code check |
| `POST` | `/api/auth/refresh` | Public | Single-use refresh token rotation & JTI revocation |
| `POST` | `/api/auth/logout` | Bearer JWT | Revoke active access & refresh JTIs in SQLite |
| `GET` | `/api/security/audit` | Bearer JWT | Retrieve persistent per-user security audit log |
| `GET` | `/api/workspace` | Bearer JWT | Fetch user's accounts, transactions, budgets, goals, bills & prefs |
| `PUT` | `/api/preferences` | Bearer JWT | Persist selected South African avatar & light/dark theme |
| `POST/PUT/DELETE` | `/api/accounts/:id?` | Bearer JWT | Manage South African bank & credit accounts |
| `POST/DELETE` | `/api/transactions/:id?` | Bearer JWT | Atomic SQLite `BEGIN IMMEDIATE` ledger + account balance update |
| `POST/PUT/DELETE` | `/api/budgets/:id?` | Bearer JWT | Manage monthly ZAR category budget envelopes |
| `POST/DELETE` | `/api/goals/:id?` | Bearer JWT | Manage SARS TFSA, Stokvel & emergency goals |
| `POST` | `/api/goals/:id/contribute` | Bearer JWT | Add ZAR contribution toward a savings goal |
| `POST` | `/api/bills/:id/pay` | Bearer JWT | Mark recurring debit order paid & record atomic transaction |
| `GET/POST` | `/api/vault/sync` | Bearer JWT | SHA-256 verified zero-knowledge AES-256-GCM snapshot sync |

---

## Local Development & Verification

**Prerequisites:** Node.js `>= 22.5` (tested on Node `v24.18.0` for native `node:sqlite`).

```bash
# 1. Install dependencies
npm install

# 2. Run TypeScript check + all 40 unit, security rules & SQLite integration tests
npm run lint
npm test

# 3. Start full-stack Express + SQLite WAL server + Vite HMR on http://localhost:3000
npm run dev

# 4. Build optimized production bundle
npm run build
```
