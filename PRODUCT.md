# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **South African salary earners and households** who get paid on the 25th, 20th, 15th, or month-end, juggle multiple local bank accounts (cheque, savings, credit card, TFSA, stokvel), pay monthly debit orders, and want to stay inside SARS's R 46,000 annual / R 500,000 lifetime Tax-Free Savings Account (TFSA) caps without spreadsheet headaches or handing over banking passwords.
2. **Multi-currency earners, expats, remote workers, and freelancers** holding USD, EUR, GBP, AUD, CAD, or other foreign accounts alongside ZAR across 63 world currencies.

## Product Purpose

FinFlow ("Simple Money") is a private personal finance manager built in South Africa that lets ordinary people see their true combined balance, import South African bank CSV statements accurately, track custom payday budget windows, automate recurring debit orders, and check SARS tax-free limits in plain language.

## Positioning

Unlike global budgeting apps (YNAB, Monarch, Copilot) that force 1st-to-31st calendar months, lack South African bank CSV parsers, and ignore SARS TFSA 40% over-contribution rules—and unlike local screen-scraping apps that ask for live internet-banking credentials—FinFlow imports official CSV statements from all 8 major South African financial institutions with zero bank-login sharing and encrypts user records with AES-256-GCM plus optional TOTP 2FA.

## Operating Context

- **Live web app & PWA:** `https://finflow-za.web.app` (landing route: `https://finflow-za.web.app/landing`).
- **Supported South African statement workflows:** FNB, Capitec (including 12-column CSV with pending holds and R 30 reserve reconciliation), Standard Bank, Absa, Nedbank, Discovery Bank, TymeBank, and EasyEquities.
- **Payday & tax rituals:** Monthly salary payday routines (`1st`, `15th`, `20th`, `25th`, or `Last day`), monthly debit orders, stokvel & holiday sinking funds, and the 28/29 February SARS tax-year deadline (`FY 2026/27`: R 46,000 annual TFSA cap, R 500,000 lifetime cap, 40% excess penalty; RA tax-back estimator up to 27.5% / R 350,000).

## Capabilities and Constraints

- **Confirmed shipping features:**
  - Multi-account management (Cheque, Savings, TFSA, Stokvel/Goals, Credit Card, Cash) across 63 display currencies.
  - Drag-and-drop South African bank CSV import with occurrence-counted duplicate skipping, internal-transfer exclusion, and local merchant auto-categorization (Woolworths, Checkers, Pick n Pay, Engen, Vodacom, Eskom, Takealot, Afrihost, Discovery) plus custom rules.
  - Custom Payday Cycles (`1st`, `15th`, `20th`, `25th`, `Last day`) + guided 5-minute Payday Routine checklist.
  - Idempotent recurring debit orders & salary auto-posting.
  - SARS TFSA cap tracker (`R 46,000` / `R 500,000`), RA tax-back calculator, and Debt Snowball / Avalanche payoff simulator.
  - Household / Partner shared category split while keeping personal accounts private.
  - AES-256-GCM device/cloud vault encryption, RFC 6238 TOTP 2FA with single-use recovery codes, 1-tap Privacy Blur (`R ••••••`) for screenshots, 8-language UI switcher (`EN`, `AF`, `ZU`, `XH`, `ST`, `TN`, `PT`, `FR`), and 1-click Excel CSV / JSON export.
- **Confirmed pricing & billing:**
  - **FinFlow Pro Monthly:** `R 49 / month` via Paystack (SA debit/credit card & Instant EFT).
  - **FinFlow Pro Annual:** `R 490 / year` (`R 40.83 / month`, saving `R 98` — 2 months free).
  - **Interactive Live Demo:** Visitors can explore realistic South African sample data via **Try live demo** before signing up or paying.
  - **Cancel & ownership:** Cancel anytime in 1 click from Settings; full CSV/JSON data export anytime.
- **Founder & direct human support:** Heinrich van der Merwe — WhatsApp / Call `081 534 9663` (`https://wa.me/27815349663`), Email `Heinrichvandermerwe40@gmail.com`.

## Brand Commitments

- **Logo (keep as-is):** Soaring Sunbird with ascending stock bars (`src/assets/images/finflow_brand_logo.png` and `SidebarBrandEmblem`). Render once in the header and once in the footer—never duplicate inside the hero.
- **Real UI & assets:** Keep real FinFlow UI components, official 512px South African bank badges (`src/assets/banks/{fnb,capitec,standard,absa,nedbank,discovery,tymebank,easyequities}.png`), Mzansi Wildlife Squad avatars, Ndebele geometric beadwork trim, and Cape botanical watercolor illustrations (`finflow_sa_mountain_horizon.webp`, `landing_cape_botanical_vignette.webp`, `category_sugarbird_basket.webp`, `goals_penguins_signpost.webp`, `protea_corner_sprig.png`).
- **Voice:** Straight-talking, warm, practical South African founder voice ("Simple Money", plain verbs, concrete numbers, zero AI hype vocabulary, zero negative parallelisms like "not just X, it's Y").

## Evidence on Hand

- Real interactive product components, live sample South African ledger math, 8 real SA bank CSV parsers, verified SARS FY 2026/27 tax brackets (`config/sa-tax-rules.json`), and direct founder WhatsApp/phone contact (`081 534 9663`).
- **Absences not to fabricate:** Do not invent fake customer testimonials, fictional star ratings, unverified user counts, or fake press logos. Use real interactive product proof, verifiable math, bank statement compatibility, encryption mechanics, and direct founder accountability instead.

## Product Principles

1. **Plain numbers for normal people:** Every chart, balance, and tax limit must make immediate sense without accounting jargon.
2. **Zero bank-password risk:** Never ask for internet banking credentials; CSV import + client-side encryption keeps users in control.
3. **Built around real South African money life:** Payday on the 25th/20th/15th, debit orders, stokvels, and SARS TFSA caps come first, with 63-currency support for global earners.
4. **Honest ownership:** Transparent ZAR pricing, instant live demo before sign-up, 1-click cancellation, and unrestricted CSV/Excel export.

## Accessibility & Inclusion

- Target WCAG 2.2 AA contrast (`4.5:1+`), full keyboard navigation with visible focus rings, `44×44px` minimum mobile touch targets, zero horizontal overflow at `390px` and `1440px`, intentional `prefers-reduced-motion` handling, and Lighthouse Mobile Performance & Accessibility `90+`.
