# FinFlow Speed, Spacing, Full Backend & Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix login screen spacing, make FinFlow fast, build a persistent full-stack backend (Node 24 `node:sqlite` REST locally + serverless Firebase Auth & Cloud Firestore live), deploy live to Firebase Hosting, and push the full documented project with Mermaid graphs to GitHub.

**Architecture:** Preserve 100% of the React 19 + Tailwind CSS v4 South African UI while fixing `TwoFactorLoginScreen.tsx` layout geometry and pre-baking runtime `<canvas>` botanical filters into static assets. Introduce a unified `backendAdapter` in `src/lib/backendAdapter.ts` that talks to persistent `node:sqlite` REST endpoints (`server/db.ts` + `server.ts`) when local `/api/health` is reachable and talks directly to Firebase Auth + Cloud Firestore + Web-Crypto RFC 6238 TOTP (`src/lib/firebaseBackend.ts` + `src/utils/totpClient.ts`) on static Firebase Hosting.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Vite 8, Express 4, Node.js 24 (`node:sqlite`), Web Crypto API (PBKDF2 + AES-256-GCM + HMAC-SHA1 TOTP), Firebase Auth, Cloud Firestore (Enterprise Native `europe-west2`), Firebase Hosting.

**Spec:** `docs/superpowers/specs/2026-12-09-finflow-speed-backend-deploy-design.md`

## Global Constraints
- Preserve 100% of existing React 19 + Tailwind CSS v4 South African visual theme, tabs, illustrations, and avatars.
- Do not commit `_design_archive/`, `.aistudio/`, `.env`, or `data/*.sqlite` to Git.
- Delegate `firestore.rules` modifications to `firestore-rules-author`.
- Verify tests, TypeScript typecheck, production build, and live HTTP status before claiming completion.

## Review Focus
1. **Email/Password Firebase sign-up (`email_verified == false`):** New Email/Password accounts on Firebase Hosting must not get `PERMISSION_DENIED` from `firestore.rules` when creating their vault profile, 2FA config, or financial envelopes.
2. **Cold-visit login responsiveness:** Unauthenticated users opening the live URL must see `TwoFactorLoginScreen` immediately without blocking on 310,000 PBKDF2 rounds or `/api/health` timeouts (cap health probe at `600ms` or detect static hosting cleanly).
3. **2FA parity on static Firebase Hosting:** Enrolling 2FA during sign-up or in Settings, scanning the QR code, confirming a 6-digit TOTP code, and signing in with TOTP or single-use recovery codes must work identically on `*.web.app` without a Node server.
4. **Atomic balance consistency:** Adding or deleting a transaction must update the linked `BankAccount.balance` consistently in memory, local vault cache, SQLite (`BEGIN IMMEDIATE` transaction), and Firestore (`writeBatch`).
5. **Ultrawide viewport geometry (`1920px`–`2560px`):** `.ff-horizon-layer` and foreground Proteas must span full viewport width without left/right cream gaps or Hadeda-to-card overlap.

---

### Task 1: Dependencies, Pre-Baked Botanical Assets & Image Compression
- Install npm packages and verify baseline `node --test` tests.
- Run Python Pillow optimizer to trim transparent whitespace on `finflow_login_logo.png`, compress active images/favicons, and pre-generate static sepia/dark botanical etching & 6 tab ink-line PNG/WebP assets so `BotanicalIllustrations.tsx` does zero runtime `<canvas>` pixel loops.

### Task 2: Login Screen Spacing & Frontend Speed Optimizations
- Update `src/components/TwoFactorLoginScreen.tsx` and `src/index.css`: remove `max-w-[1680px]` horizon cap, reposition Hadeda flight lanes higher, tune card vertical clearance above Table Mountain/sun, balance internal card padding, and trim transition wait to `320ms`.
- Update `src/lib/vaultStorage.ts` with `upsertLocalEncryptedRecord` & `removeLocalEncryptedRecord`, remove boot-time PBKDF2 derivation in `src/App.tsx`, lazy-load dashboard tabs with `React.lazy`, and add Rollup manual chunks in `vite.config.ts`.

### Task 3: Persistent Node 24 `node:sqlite` Full REST Backend
- Create `server/db.ts` using `node:sqlite` (`DatabaseSync`) for users, TOTP 2FA, recovery codes, revoked JTIs, audit logs, accounts, transactions, budgets, goals, recurring bills, preferences, and encrypted vault envelopes.
- Upgrade `server.ts` to use `server/db.ts` and expose `/api/health`, `/api/auth/*`, `/api/workspace`, `/api/accounts`, `/api/transactions`, `/api/budgets`, `/api/goals`, `/api/bills`, `/api/preferences`, `/api/vault/sync`, and `/api/security/audit`.
- Add `server/api.test.ts` testing persistence across DB reloads, atomic transaction balances, 2FA login, and E2EE sync.

### Task 4: Serverless Firebase Production Backend & Unified Adapter
- Create `src/utils/totpClient.ts` (Web Crypto RFC 6238 TOTP + QR data URL + SHA-256 recovery code hashing/verification) with `src/utils/totpClient.test.ts`.
- Create `src/lib/firebaseBackend.ts` and `src/lib/backendAdapter.ts` providing unified auth, 2FA, audit trail, preferences, recurring bills, and E2EE financial record persistence across both REST and Firebase modes, and wire into `src/App.tsx`.
- Delegate `firestore.rules` update to `firestore-rules-author` covering `users/{userId}` and subcollections (`accounts`, `transactions`, `budgets`, `goals`, `bills`, `security`, `auditLog`).

### Task 5: Verification, Firebase Hosting Deploy & GitHub Showcase Push
- Run `npm run lint`, all unit/API tests, and `npm run build`.
- Configure `firebase.json` & `.firebaserc`, deploy `firestore.rules` and `dist/` to Firebase Hosting, and verify the live URL via HTTP and browser check.
- Write `README.md` with Mermaid graphs (System Architecture, Auth/2FA/E2EE Sequence, Database ER Schema, Component Graph, Full Directory Tree) and push clean repo to `Sugarloaf00/finflow`.
