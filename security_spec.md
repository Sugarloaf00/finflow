# RandVault Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Zero-Knowledge Isolation**: Every subcollection document under `/users/{userId}/(accounts|transactions|budgets|goals)/{recordId}` MUST belong strictly to `userId == request.auth.uid`, and the parent `/users/{userId}` vault profile MUST exist with `ownerId == request.auth.uid` (Master Gate).
2. **Verified Identity & Strict Auth**: All reads and writes require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **No Plaintext Financial Fields or Shadow Fields**: Documents must strictly match allowed keys (`hasAll` + `hasOnly`). Sensitive data is strictly AES-256-GCM base64 ciphertext (`iv`, `ciphertext`).
4. **Immutable Ownership & Temporal Integrity**: `ownerId`, `id`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Path & Size Hardening**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every base64 string enforces strict `.size()` bounds (`ciphertext <= 8192`) to prevent Denial-of-Wallet attacks.
6. **Zero Blanket List Queries**: Every `allow list` explicitly evaluates `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: `auth = null` attempting `get` on `/users/uid1/transactions/tx1`. -> `PERMISSION_DENIED`
2. **Unverified Email Write**: `auth = { uid: 'uid1', token: { email_verified: false } }` creating `/users/uid1`. -> `PERMISSION_DENIED`
3. **Cross-Tenant Read**: `uid2` reading `/users/uid1/accounts/acc1`. -> `PERMISSION_DENIED`
4. **Cross-Tenant List Scraping**: `uid2` listing `/users/uid1/transactions`. -> `PERMISSION_DENIED`
5. **Identity Spoofing on Create**: `uid1` creating `/users/uid1/transactions/tx1` with `ownerId: 'uid2'`. -> `PERMISSION_DENIED`
6. **Shadow Field Injection**: `uid1` creating `/users/uid1/transactions/tx1` with extra field `isAdmin: true`. -> `PERMISSION_DENIED`
7. **Orphaned Subcollection Write**: `uid1` creating `/users/uid1/transactions/tx1` before parent `/users/uid1` exists. -> `PERMISSION_DENIED`
8. **ID Poisoning Attack**: `uid1` writing to `/users/uid1/transactions/<200-char-junk-id>`. -> `PERMISSION_DENIED`
9. **Denial-of-Wallet Oversized Ciphertext**: `uid1` writing `ciphertext` of 50,000 bytes (`> 8192`). -> `PERMISSION_DENIED`
10. **Immutable Field Mutation**: `uid1` updating `createdAt` or `ownerId` on `/users/uid1/accounts/acc1`. -> `PERMISSION_DENIED`
11. **Backdated Client Timestamp**: `uid1` creating record with client-forged `createdAt != request.time`. -> `PERMISSION_DENIED`
12. **Weak KDF Downgrade Attack**: `uid1` updating `/users/uid1` with `kdfIterations: 1` (`< 100000`). -> `PERMISSION_DENIED`
