# Graph Report - Finflow  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 853 nodes · 2293 edges · 41 communities (38 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 51 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4a8884b5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40

## God Nodes (most connected - your core abstractions)
1. `App()` - 116 edges
2. `createApp()` - 60 edges
3. `FinFlowDatabase` - 41 edges
4. `BankAccount` - 35 edges
5. `TransactionRecord` - 30 edges
6. `resolveBackendMode()` - 30 edges
7. `formatZAR()` - 23 edges
8. `react` - 23 edges
9. `SavingsGoal` - 21 edges
10. `lucide-react` - 21 edges

## Surprising Connections (you probably didn't know these)
- `createApp()` --indirect_call--> `hashRecoveryCode()`  [INFERRED]
  server.ts → server/totp.ts
- `PaystackCheckoutRequest` --references--> `BillingInterval`  [EXTRACTED]
  server/paystack.ts → src/config/subscriptionPlans.ts
- `MappedWebhookUpdate` --references--> `SubscriptionRecord`  [EXTRACTED]
  server/paystack.ts → src/config/subscriptionPlans.ts
- `createApp()` --calls--> `buildOtpAuthUri()`  [EXTRACTED]
  server.ts → server/totp.ts
- `createApp()` --calls--> `consumeRecoveryCode()`  [EXTRACTED]
  server.ts → server/totp.ts

## Import Cycles
- None detected.

## Communities (41 total, 3 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (42): lucide-react, loadAccountsView(), loadAdviceView(), loadLedgerView(), AccountsAndFocusgroup(), AccountsAndFocusgroupProps, AfricanPenguinProteaScene(), BouldersBeachPenguinsScene() (+34 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (54): handleSelectCurrencyCode(), loadAddAccountModal(), loadAddGoalModal(), loadAddTxModal(), loadExportModal(), AnalyticsChartsDashboardProps, BankStatementImportModal(), handleAddRule() (+46 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (54): AccountsAndFocusgroup, AddAccountModal, AddGoalModal, AddRecurringBillModal, AddTransactionModal, App(), finalizeAuthenticatedEntry(), handleCompleteRegistrationEntry() (+46 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (42): handleChangePaydayDay(), loadBudgetsView(), CategorySugarbirdBasketScene(), SavingsGoalsPenguinSignpostScene(), BudgetsAndTfsa(), toggleSharedCategory(), updatePartner(), BudgetsAndTfsaProps (+34 more)

### Community 4 - "Community 4"
Cohesion: 0.10
Nodes (3): createApp(), computeBalanceDelta(), FinFlowDatabase

### Community 5 - "Community 5"
Cohesion: 0.13
Nodes (31): handleCloudAuthAction(), handleRotatePassphrase(), handleFirestoreError(), decryptCollectionItems(), decryptLocalStore(), encryptCollectionItems(), fetchCloudVaultProfile(), fetchEncryptedSubcollection() (+23 more)

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (20): AnalyticsChartsDashboard(), CashflowChartMode, NdebeleDonutOrnament(), BankAllocationSlice, buildBankAllocationBreakdown(), buildCategoryDonutSegments(), buildMonthlyCashflowSeries(), buildSixMonthSlots() (+12 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (33): handleBeginTwoFactorSetup(), handleCancelPendingRegistration(), handleLoginJwtInVault(), handleLogoutJwtOnly(), handleRegenerateRecoveryCodes(), handleRegisterJwtInVault(), handleSyncEncryptedVault(), firebaseRevokeSession() (+25 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (28): RFC-7519, AuthenticatedRequest, requireBearerJwt(), CreateAppOptions, __dirname, DIST_DIR, DIST_INDEX_PATH, __filename (+20 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (25): handleRefreshJwt(), appendFirestoreAudit(), buildFirebaseJwtSession(), firebaseClearAllUserSubcollections(), firebaseFetchSecurityAudit(), firebaseFetchTwoFactorStatus(), firebaseLoginAccount(), firebaseRefreshSession() (+17 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (23): devDependencies, autoprefixer@^10.4.21, esbuild@^0.28.0, tailwindcss@^4.3.3, tsx@^4.21.0, @types/express@^4.17.21, @types/node@^22.14.0, @types/react@^19.3.0 (+15 more)

### Community 11 - "Community 11"
Cohesion: 0.17
Nodes (20): RFC-4180, AddAccountModalProps, AddGoalModalProps, AddRecurringBillModalProps, AddTransactionModalProps, RestWorkspacePayload, DecryptedVaultData, BankAccount (+12 more)

### Community 12 - "Community 12"
Cohesion: 0.19
Nodes (20): firebaseBeginTwoFactorSetup(), base32DecodeBytes(), base32EncodeBytes(), buildOtpAuthUriClient(), bytesToHex(), constantTimeEqualStrings(), consumeRecoveryCodeClient(), formatBase32SecretClient() (+12 more)

### Community 13 - "Community 13"
Cohesion: 0.19
Nodes (19): base32Decode(), base32Encode(), buildOtpAuthUri(), consumeRecoveryCode(), formatBase32Secret(), generateHotpCode(), generateRecoveryCodes(), generateTotpCode() (+11 more)

### Community 14 - "Community 14"
Cohesion: 0.15
Nodes (14): FinFlowLogo, KingProteaIllustration(), LedgerCardsIllustration(), RandiMascot(), RandVaultLogo(), TableMountainIllustration(), VaultShieldIllustration(), NAV_ITEMS (+6 more)

### Community 15 - "Community 15"
Cohesion: 0.10
Nodes (19): dependencies, dotenv@^17.2.3, eslint@^10.16.0, express@^4.21.2, firebase@^13.4.0, @firebase/eslint-plugin-security-rules@^0.0.2, @google/genai@^2.4.0, lucide-react@^0.546.0 (+11 more)

### Community 16 - "Community 16"
Cohesion: 0.16
Nodes (16): MappedWebhookUpdate, PaystackCheckoutRequest, ProUpgradeModalProps, INCLUDED_FEATURES, SubscriptionPaywallScreenProps, BillingInterval, createDefaultBetaSubscription(), DEVELOPER_BYPASS_EMAILS (+8 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (7): rulesContent, __dirname, __filename, main(), ROOT, toFirestoreValue(), startTestServer()

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (8): UserSaShieldAvatar(), DEFAULT_PROFILE_AVATAR_ID, isProfileAvatarId(), PROFILE_AVATAR_STORAGE_KEY, PROFILE_AVATARS, ProfileAvatarBadge(), ProfileAvatarOption, VALID_AVATAR_IDS

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, allowJs, experimentalDecorators, isolatedModules, jsx, lib, module (+9 more)

### Community 20 - "Community 20"
Cohesion: 0.21
Nodes (14): JwtBankingAuthCard(), JwtBankingAuthCardProps, SecurityVaultPanelProps, TwoFactorPanelMode, EncryptedVaultSyncPayload, JwtSessionState, SecurityAuditResponse, TwoFactorConfirmResponse (+6 more)

### Community 21 - "Community 21"
Cohesion: 0.17
Nodes (12): HeaderBotanicalGarland(), SidebarBotanicalWatermark(), SidebarBrandEmblem(), SidebarTabIllustration(), BeforeInstallPromptEvent, DashboardShell(), handleNavClick(), renderSidebarBody() (+4 more)

### Community 22 - "Community 22"
Cohesion: 0.32
Nodes (15): getActiveCloudKey(), handleAddAccount(), handleAddGoal(), handleAddRecurringBill(), handleAddTransaction(), handleContributeToGoal(), handleDeleteTransaction(), handleImportBankRows() (+7 more)

### Community 23 - "Community 23"
Cohesion: 0.22
Nodes (9): AuditEventName, AuditLogEntry, createEmptyTwoFactorState(), StoredEncryptedEnvelope, StoredEncryptedVault, StoredTwoFactorState, StoredUser, PasswordHashRecord (+1 more)

### Community 24 - "Community 24"
Cohesion: 0.24
Nodes (11): handleConfirmRegistrationTwoFactor(), handleConfirmTwoFactorSetup(), handleDisableTwoFactor(), firebaseConfirmTwoFactorSetup(), firebaseDisableTwoFactor(), firebaseRegenerateRecoveryCodes(), firebaseVerifyTwoFactorLogin(), readTwoFactorDoc() (+3 more)

### Community 26 - "Community 26"
Cohesion: 0.27
Nodes (8): ProfileAvatarId, AuthView, HadedaIbisSvg(), ReturningProfileHint, StaticKingProteaSvg(), StaticNdebeleRibbonSvg(), TwoFactorLoginScreenProps, TwoFactorChallengeResponse

### Community 27 - "Community 27"
Cohesion: 0.20
Nodes (5): NdebeleBeadStrip(), ProUpgradeModal(), SubscriptionPaywallScreen(), AddGoalModal(), AddRecurringBillModal()

### Community 28 - "Community 28"
Cohesion: 0.22
Nodes (6): @tailwindcss/vite@^4.3.3, vite@^8.3.0, @vitejs/plugin-react@^6.1.1, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 29 - "Community 29"
Cohesion: 0.22
Nodes (9): scripts, build, clean, dev, lint, preview, sars:publish, start (+1 more)

### Community 30 - "Community 30"
Cohesion: 0.25
Nodes (9): handleDeleteAccount(), handleDeleteBill(), handleExportCsvData(), handleExportEncryptedBackup(), triggerFileDownload(), buildVaultExportJson(), deleteCloudEncryptedRecord(), loadLocalStore() (+1 more)

### Community 31 - "Community 31"
Cohesion: 0.22
Nodes (5): BANK_PREVIEWS, LandingPage(), LandingPageProps, PAYDAY_CYCLES, SouthAfricanBankCode

### Community 33 - "Community 33"
Cohesion: 0.36
Nodes (5): fetchPaystackManageLink(), initializePaystackCheckout(), mapPaystackWebhookEvent(), PaystackCheckoutResponse, verifyPaystackSignature()

### Community 34 - "Community 34"
Cohesion: 0.29
Nodes (3): react, ErrorBoundary, State

### Community 35 - "Community 35"
Cohesion: 0.40
Nodes (4): OtpCodeInput(), handleKeyDown(), setDigitAt(), OtpCodeInputProps

### Community 36 - "Community 36"
Cohesion: 0.60
Nodes (5): handleOpenAddAccountGated(), handleOpenAddRecurringGated(), handleOpenImportCsvGated(), openUpgradePrompt(), hasProAccess()

### Community 37 - "Community 37"
Cohesion: 0.40
Nodes (5): handleResetAllData(), restResetWorkspace(), buildEncryptedLocalStore(), clearLocalStore(), saveLocalStore()

### Community 38 - "Community 38"
Cohesion: 0.40
Nodes (3): TableOfContentsSidebarProps, TOC_GROUPS, TocSection

### Community 39 - "Community 39"
Cohesion: 0.33
Nodes (4): qrcode@^1.5.4, react-dom@^19.0.1, qrcode, react-dom

## Knowledge Gaps
- **15 isolated node(s):** `RFC-4180`, `RFC-6238`, `RFC-4226`, `RFC-6238`, `RFC-6238` (+10 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 224 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `Community 2` to `Community 0`, `Community 1`, `Community 3`, `Community 36`, `Community 5`, `Community 37`, `Community 7`, `Community 9`, `Community 11`, `Community 22`, `Community 24`, `Community 25`, `Community 30`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Are the 34 inferred relationships involving `createApp()` (e.g. with `rateLimitAuth()` and `requireBearerJwt()`) actually correct?**
  _`createApp()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-4180`, `RFC-6238`, `RFC-4226` to the rest of the system?**
  _15 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05955734406438632 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 34` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 35`, `Community 6`, `Community 10`, `Community 14`, `Community 15`, `Community 16`, `Community 18`, `Community 20`, `Community 21`, `Community 26`, `Community 31`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06153846153846154 - nodes in this community are weakly interconnected._
- **Why does `BankAccount` connect `Community 11` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 5`, `Community 6`, `Community 7`, `Community 8`, `Community 23`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._