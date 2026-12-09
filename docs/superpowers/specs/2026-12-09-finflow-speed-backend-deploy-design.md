# FinFlow South Africa — Speed Optimization, Login Spacing Fix, Full Backend & Firebase/GitHub Deployment Design

**Date:** 2026-12-09  
**Project:** FinFlow (`c:\Users\heinr\Downloads\Finflow`)  
**Size:** Project (Full Written Design)

---

## 1. Intent & Why

FinFlow is a South African personal finance & zero-knowledge wealth tracker (`ZAR`, TFSA tracking, SA banks, botanical & Ndebele/Cape Town visual identity) built with React 19, TypeScript, Tailwind CSS v4, and Vite. Currently, the source code lives archived inside `randvault.zip` alongside ~120 MB of raw high-resolution design/logo reference images in the workspace root.

The owner put extensive effort into FinFlow's South African UI, illustrations, animations, and dashboard layout and wants **100% of that visual design and component work preserved** while solving four concrete problems:
1. **Login Screen Spacing (`TwoFactorLoginScreen.tsx`):** Fix the wide-screen horizontal cutoff on the Table Mountain/ocean backdrop (`max-w-[1680px]` leaving empty cream vertical side gaps above the full-width Ndebele chevron strip), fix the vertical crowding where the lower Hadeda bird grazes the top border of the login card while the bottom of the card overlaps the mountain/sun, and refine internal card padding/spacing around the logo and inputs.
2. **Application Speed:** Make boot, login transition, tab switching, dark-mode toggling, and financial CRUD mutations feel instant by eliminating main-thread `<canvas>` pixel loops, removing the hardcoded `1.1s` login transition delay, eliminating full-vault re-encryption on single-record edits, lazy-loading heavy dashboard views/SDKs, and compressing oversized bundled images.
3. **Full Persistent Backend:** Replace the volatile in-memory `Map` stub in `server.ts` with a real persistent full-stack backend that works **both** live on **Firebase Hosting** (serverless, zero-cost Free/Spark-compatible via Firebase Auth + Cloud Firestore + strict `firestore.rules`) **and** locally via Node.js 24's built-in persistent SQLite (`node:sqlite`) REST API (`server.ts`).
4. **Live Firebase Hosting & GitHub Showcase (`Sugarloaf00/finflow`):** Deploy the live production app to Firebase Hosting and push a clean, well-structured repository (excluding bloated `.aistudio` scratch dumps and 50 MB raw assets) to GitHub with comprehensive Mermaid architecture, ER schema, auth/2FA sequence, and directory-structure graphs in `README.md`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Preserve Existing UI/UX:** Keep React 19 + Tailwind CSS v4 + all existing tabs (`Overview`, `Accounts`, `Transactions`, `Budgets & TFSA`, `Financial Advice`, `Security & 2FA`), theme variables, South African illustrations, and avatars intact.
- **Fix Login Screen Spacing:**
  - Seamless edge-to-edge horizon & ocean backdrop across all viewport widths (including `1920px+` and `2560px+` ultrawide screens) matching the full-width Ndebele bottom border, with Proteas anchored cleanly to the screen corners.
  - Balanced vertical breathing room between the flying Hadeda birds above the card, the centered login card, and the Table Mountain/sunrise horizon below, plus balanced internal logo/input spacing inside the card.
- **Sub-100ms Perceived Interactions & Fast Cold Load:**
  - Eliminate runtime `<canvas>` Sobel edge-detection (`560x560` pixel loops) and pen-and-ink transparency loops (`320x320` x 6 images) from `BotanicalIllustrations.tsx` by pre-computing static optimized WebP/PNG assets at build/setup time.
  - Trim `finflow_login_logo.png` excess transparent whitespace (if present) and optimize heavy `src/assets/images/*` assets (WebP / compressed PNG/JPG) while removing ~25 MB of unused `public/assets/aistudio/*` bloat from the web bundle.
  - Replace hardcoded `1100ms` `play3DParallaxTransition` wait with a snappy `320ms` GPU transition, and run initial vault preparation lazily/non-blockingly so the login screen renders on frame 1 without waiting for 310,000 PBKDF2 rounds on boot (`isBooting` eliminated for unauthenticated visitors).
  - Switch single-record mutations (add/delete transaction, add/delete account, update budget, add/contribute goal, mark recurring bill paid) to incremental per-record encryption (`encryptPayload` for only the changed record(s)) + debounced/async persistence rather than re-encrypting every record in all collections on every click.
  - Code-split dashboard tabs (`React.lazy` + `Suspense`) and Vite manual chunks so the login screen loads minimal JS.
- **Dual-Target Persistent Backend (Live Firebase + Local Node/SQLite REST):**
  - **Unified Backend Adapter (`src/lib/backendAdapter.ts`):** Clean data/auth service interface used by `App.tsx` that automatically uses the local Express + SQLite REST API (`/api/*`) when running against the Node backend (or when `VITE_BACKEND_MODE=rest`), and seamlessly uses **Firebase Authentication + Cloud Firestore** in production on Firebase Hosting (when `/api/health` is absent or `VITE_BACKEND_MODE=firebase`).
  - **Local Persistent REST Backend (`server.ts` + `server/db.ts` using `node:sqlite`):**
    - Persistent SQLite database (`data/finflow.sqlite`, gitignored, auto-migrated with WAL mode) replacing all in-memory `Map`s (`users`, `two_factor`, `recovery_codes`, `revoked_jtis`, `audit_logs`, `accounts`, `transactions`, `budgets`, `goals`, `recurring_bills`, `user_preferences`, `encrypted_vaults`).
    - Full REST API for Auth & RFC 6238 TOTP 2FA (`/api/auth/register`, `/api/auth/login`, `/api/auth/2fa/*`, `/api/auth/refresh`, `/api/auth/logout`), Financial CRUD (`/api/workspace`, `/api/accounts`, `/api/transactions`, `/api/budgets`, `/api/goals`, `/api/bills`, `/api/preferences`), Zero-Knowledge Vault Sync (`/api/vault/sync`), and Security Audit (`/api/security/audit`, `/api/health`).
  - **Live Serverless Firebase Backend (Firebase Auth + Cloud Firestore + `firestore.rules`):**
    - Email/Password + Google Sign-In via Firebase Auth, backing the exact same `TwoFactorLoginScreen` UI (no visual change to the login card!).
    - App-level RFC 6238 TOTP 2FA & single-use SHA-256 hashed recovery codes + audit trail stored per-user under `users/{uid}` / `users/{uid}/security/*` and `users/{uid}/auditLog/{entryId}` (browser Web Crypto HMAC-SHA1 RFC 6238 TOTP + `qrcode` generator so QR 2FA enrollment, 6-digit verification, and recovery codes work identically on static Firebase Hosting without needing Cloud Functions/Blaze!).
    - Full per-user encrypted & structured financial collections in Cloud Firestore (`users/{uid}/accounts/{id}`, `transactions/{id}`, `budgets/{id}`, `goals/{id}`, `bills/{id}`) protected by strict owner-only schema-validated `firestore.rules` (authored via `firestore-rules-author`).
- **Firebase Deployment & GitHub Repository:**
  - Deploy `firestore.rules` and static `dist/` bundle to Firebase Hosting and verify the live `.web.app` URL end-to-end.
  - Initialize clean Git repository and push to GitHub (`Sugarloaf00/finflow`) with rich `README.md` containing Mermaid diagrams (System Architecture Graph, Auth + TOTP 2FA + E2EE Sequence Diagram, Database ER Diagram, Frontend/Backend Component Graph, and Complete Project Tree).

### Non-Goals
- Rewriting the frontend in Angular or replacing Tailwind CSS / custom SVG artwork.
- Integrating paid third-party South African open-banking screen-scrapers (Stitch/Mono live bank credentials).
- Requiring a paid GCP/Firebase Blaze billing plan or external Docker/Postgres servers to run or host the app.

### Anti-Goals (Failure Conditions Even If Technically Working)
- Altering the visual aesthetic, color palette, typography, or dashboard layout that the user built.
- Committing `.aistudio/` temp screenshots (~65 MB), raw 50 MB scratch PNGs (`Logo 2 8k.png`, `logo png.png`, `randvault.zip`), `.env` secrets, or `.sqlite` database files to GitHub.
- Deploying a Firebase Hosting site where Sign Up / Sign In / 2FA / saving transactions fails with `404 /api/auth/...` because `/api` only existed in local `server.ts`.

---

## 3. Constraints

- **Platform & Runtime:** Windows 11 PowerShell 5.1 workspace (`c:\Users\heinr\Downloads\Finflow`), Node.js `v24.18.0` (`node:sqlite` built-in), Git `2.54`, `gh` CLI authenticated as `Sugarloaf00`, Firebase CLI (`npx -y firebase-tools@latest` v15.38.1) authenticated as `heinrichvandermerwe40@gmail.com`.
- **Workspace Extraction:** `randvault.zip` is currently in `c:\Users\heinr\Downloads\Finflow\`. Raw design reference files (`Design.jpg`, `Logo *.png`, `Profile pics.jpg`, `randvault.zip`) in the root folder must not be deleted without care—keep reference files organized (e.g., move raw reference assets and `randvault.zip` into a gitignored `_design_Archive/` or `.gitignore` them cleanly) while extracting the clean project into the workspace root.
- **Firestore Rules Authoring Rule:** Any edits to `firestore.rules` MUST be delegated to the `firestore-rules-author` subagent and tested against existing/updated rules specs.

---

## 4. Approaches Considered

1. **Approach 1 — Dual-Target Serverless Firebase (Live) + Persistent Node/SQLite REST Backend (Local) [Selected — Builder's Call]**
   - **How it works:** Upgrades `server.ts` to a full persistent SQLite (`node:sqlite`) REST API for local full-stack execution and automated API tests, while wiring a clean `backendAdapter` so the live Firebase Hosting deployment runs 100% serverlessly on Firebase Auth + Cloud Firestore (including Web-Crypto TOTP 2FA + QR setup + AES-256-GCM E2EE vault envelopes + atomic Firestore batches).
   - **Trade-offs:** Slightly more adapter code (~250 LOC) so both REST and Firebase modes share identical TypeScript interfaces, in exchange for **100% live functionality on Firebase's free plan** AND a genuine persistent SQL/REST Node backend in the repository.

2. **Approach 2 — Express + SQLite Only (Deployed via Cloud Run / Cloud Functions)**
   - **Trade-offs:** Requires Firebase Blaze billing plan; SQLite ephemeral container filesystem loses data on Cloud Run cold starts unless paired with GCS/Litestream or Cloud SQL. Rejected because it breaks free-tier Firebase Hosting reliability.

3. **Approach 3 — Firestore Ciphertext-Only Without Upgrading `server.ts`**
   - **Trade-offs:** Leaves `server.ts` as an incomplete in-memory `Map` stub that loses data locally and misses recurring bills / preferences persistence. Rejected because the user asked to build out the entire backend properly.

---

## 5. Key Decisions & Builder Calls

- **Frontend Framework (User Decided):** Keep **React 19 + TypeScript + Tailwind CSS v4** so 100% of the existing UI and artwork remains intact.
- **Backend Architecture (Builder Call):** **Approach 1** (Persistent Node 24 `node:sqlite` full REST backend for local dev/tests + Firebase Auth & Cloud Firestore production backend behind a unified adapter) so live Firebase Hosting works out-of-the-box without server costs.
- **Firebase Target Project & Hosting Site (Builder Call):** Reuse existing Firebase project `gen-lang-client-0878009952` (already wired in `firebase-applet-config.json` with Firestore database `ai-studio-b7e9f3e0-0f7b-4ab3-a2c2-98276111a69d`) and create/configure a clean custom Firebase Hosting site ID (e.g. `finflow-za` -> `https://finflow-za.web.app`, falling back to default site or unique suffix like `finflow-sa-vault` if `finflow-za` is taken globally), plus enable Email/Password & Google Auth providers via `firebase.json` / Firebase config.
- **GitHub Repository (Builder Call):** Create **public** repository `Sugarloaf00/finflow` so all Mermaid graphs, architecture diagrams, badges, and live Firebase demo link render richly as a portfolio-ready showcase.
- **Default New-User Experience (Builder Call):** Keep zero-knowledge AES-256-GCM client-side encryption active for every financial record stored in Firestore and `/api/vault/sync`, while also persisting recurring bills, selected avatar, theme, and TOTP 2FA state per authenticated user, and offering an optional 1-click "Load SA Demo Data" or clean empty state seamlessly matching current app behavior.

---

## 6. Architecture & Technical Specification

### 6.1 Login Screen Spacing Fixes (`src/components/TwoFactorLoginScreen.tsx` & `src/index.css`)
- **Full-Bleed Horizon & Ocean Layer:**
  - Remove `max-w-[1680px]` cap on `.ff-horizon-layer`'s inner wrapper (`w-full` across full viewport width) so the Table Mountain & Table Bay artwork, ambient wave SVG (`preserveAspectRatio="xMidYMax slice"`), and top parchment fade gradient span 100% edge-to-edge on 1080p, 1440p, and 4K/ultrawide displays—eliminating the left/right vertical cutoff bars above the full-width Ndebele chevron border.
  - Anchor the foreground swaying King Proteas to the viewport's left and right edges (`w-full px-2 sm:px-6` instead of `max-w-[1680px] mx-auto`) so they frame the screen corners cleanly at every resolution.
- **Vertical & Internal Card Spacing:**
  - Move the flying Hadeda layer higher (`top-3 sm:top-4`, wingman at `top-12 sm:top-14` instead of `top-20 sm:top-24`, scaled slightly cleaner) so the lower Hadeda flies gracefully in the upper sky with clear sky separation above the card rather than grazing its top border.
  - Adjust `<main>` vertical alignment and padding (`pt-16 sm:pt-20 pb-36 sm:pb-44` with responsive mountain height `h-[200px] sm:h-[260px] lg:h-[320px]`) so the login card sits cleanly in the warm sky zone above the mountain ridge/sun rather than colliding with both the birds and the mountain crest.
  - Crop excess transparent/cream margin on `finflow_login_logo.png` and refine card padding (`px-6 sm:px-7 py-6 space-y-4` and `space-y-3.5` on form fields) so the logo, Sign In/Sign Up pill toggle, inputs, and action button have balanced, uncrowded rhythm.

### 6.2 Speed & Bundle Optimizations
1. **Zero-Boot-Delay Login Screen:**
   - Do NOT run 310,000-iteration PBKDF2 `deriveVaultKey` on initial page mount before rendering `<TwoFactorLoginScreen />`! Read lightweight `vaultMeta` synchronously from `localStorage` so `TwoFactorLoginScreen` renders in `<16ms` on first paint (`isBooting` removed on cold visit), and derive/cache the `CryptoKey` during sign-in (or in parallel while credentials verify).
2. **Pre-Baked Botanical Etchings & Compressed Assets:**
   - Pre-generate static transparent WebP/PNG assets via a build/asset script (`scripts/optimize-assets.mjs` or Python Pillow during setup) for the sepia/dark botanical watermark and the 6 tab ink-line engravings, replacing `buildBotanicalEtchingUrl` (560x560 Sobel loop) and `buildInkLineArtUrl` (320x320 loop) in `BotanicalIllustrations.tsx` with instant `<img>` / CSS mask rendering (`0ms` main-thread CPU).
   - Remove unused ~25 MB `public/assets/aistudio/*` images and compress `src/assets/images/*` (saving ~75%+ transfer size while keeping crisp retina quality).
3. **Incremental Per-Record Encryption & Fast Transition:**
   - Add `upsertLocalEncryptedRecord` and `removeLocalEncryptedRecord` to `src/lib/vaultStorage.ts` so adding/editing/deleting a single account, transaction, budget, or goal encrypts **only the 1–2 affected records** (`<1ms`) instead of re-encrypting the entire vault every click.
   - Shorten `play3DParallaxTransition` from `1100ms` to `340ms` (matching tweaked CSS transition timings in `src/index.css`) so entering the dashboard feels silky and fast.
4. **Code Splitting (`React.lazy` + Vite Rollup Chunks):**
   - Lazy-load post-login `DashboardShell` and secondary tabs (`AccountsAndFocusgroup`, `LedgerAndListbox`, `BudgetsAndTfsa`, `FinancialAdviceView`, `SecurityVaultPanel`, `VaultModals`), and split `firebase/*` into its own vendor chunk in `vite.config.ts` (and prefetch dashboard chunk quietly once login screen is idle).

### 6.3 Full Persistent Backend (`server/` + Firebase Production Backend)
- **Local SQLite Backend (`server/db.ts` + `server.ts`):**
  - Uses Node 24 native `DatabaseSync` from `node:sqlite` (`WAL` journal mode, foreign keys enforced).
  - Tables:
    - `users` (`id`, `email`, `name`, `password_salt`, `password_hash`, `password_params`, `avatar_id`, `theme`, `created_at`)
    - `two_factor` (`user_id`, `enabled`, `secret_base32`, `enabled_at`, `last_used_step`, `pending_secret_base32`, `pending_created_at`)
    - `recovery_codes` (`id`, `user_id`, `salt`, `digest`, `used_at`)
    - `revoked_tokens` (`jti`, `expires_at`)
    - `audit_logs` (`id`, `user_id`, `event`, `detail`, `jti_prefix`, `created_at`)
    - `accounts`, `transactions`, `budgets`, `goals`, `recurring_bills` (structured authenticated user records with atomic SQLite transaction on `POST/DELETE /api/transactions` updating account balances)
    - `encrypted_vaults` & `encrypted_envelopes` (`user_id`, `collection`, `record_id`, `iv`, `ciphertext`, `key_version`, `aad`, `updated_at`) for zero-knowledge E2EE sync (`/api/vault/sync` & `/api/vault/:collection/:id`).
- **Firebase Live Backend (`src/lib/firebaseBackend.ts` + `firestore.rules`):**
  - Confirmed target: Firebase project `gen-lang-client-0878009952` with existing Firestore Enterprise Native database `ai-studio-b7e9f3e0-0f7b-4ab3-a2c2-98276111a69d` in `europe-west2` (free tier). Standard subcollection document reads/writes are intentionally used instead of server-side aggregation pipelines because financial records are stored as client-side AES-256-GCM zero-knowledge envelopes.
  - Uses Firebase Auth (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `signInWithPopup`, `signOut`) so users register/sign in with real persistent accounts on `*.web.app`.
  - Browser-compatible RFC 6238 TOTP module (`src/utils/totpClient.ts` sharing logic with `server/totp.ts` via Web Crypto `HMAC-SHA-1` + `qrcode`) stores TOTP state & SHA-256 hashed recovery codes in `users/{uid}/security/twoFactor` and audit events in `users/{uid}/auditLog/{id}`, enforcing the exact 2FA challenge screen before unlocking the dashboard!
  - Stores encrypted envelopes for `accounts`, `transactions`, `budgets`, `goals`, `bills`, and user profile preferences (`avatarId`, `theme`) in Cloud Firestore (`ai-studio-b7e9f3e0-0f7b-4ab3-a2c2-98276111a69d`) with strict owner-only `firestore.rules` (updated via `firestore-rules-author` so both Email/Password and Google Sign-In users have verified `request.auth.uid == userId` access without blocking new Email/Password sign-ups on `email_verified`).

### 6.4 What's Left to the Builder
- Exact responsive pixel tuning of Hadeda flight keyframes and login card padding across mobile (`375px`), tablet (`768px`), laptop (`1440px`), and desktop (`1920px+`).
- Exact SQLite index definitions, REST validation helpers, and Vitest/Node test runner wiring (`node --test` / unit tests for `crypto`, `finance`, `totp`, `jwt`, and new SQLite REST endpoints).
- Exact Mermaid diagram styling and section ordering in `README.md` and `docs/ARCHITECTURE.md`.
