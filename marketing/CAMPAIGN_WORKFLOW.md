# FinFlow automated marketing campaign workflow

This workflow connects your installed skills (`marketingskills`, `humanizer`, and `impeccable`) to FinFlow's local South African and global multi-currency campaigns.

## The 3-step shipping pipeline (run for every campaign asset)

1. **Structure with `marketingskills`**
   - Landing pages: `.agents/skills/cro/SKILL.md` + `.agents/skills/copywriting/SKILL.md`
   - Paid social and posters: `.agents/skills/ad-creative/SKILL.md` + `.agents/skills/social/SKILL.md`
   - Onboarding and retention emails: `.agents/skills/emails/SKILL.md` + `.agents/skills/churn-prevention/SKILL.md`
   - App launch / Play Store / PWA: `.agents/skills/aso/SKILL.md` + `.agents/skills/launch/SKILL.md`
2. **Strip AI tells with `humanizer`**
   - Check every headline, caption, email, and button against `.agents/skills/humanizer/SKILL.md` and the 10 Anti-AI-Slop Rules in `AGENTS.md`.
   - Test out loud: would Heinrich actually say this to a mate over a braai or coffee in Cape Town? If it sounds like a press release, rewrite it.
3. **Lint visuals with `impeccable`**
   - For any landing page or HTML email, run:
     `npx impeccable detect https://finflow-za.web.app/landing` (or local dev URL)
   - Confirm alignment with `DESIGN.md` (warm parchment, real SA bank logos, Mzansi Wildlife Squad, single brand logo, zero dark AI boxes).

## Seasonal and always-on campaign waves

### Wave 1: Januworry recovery (2 January to 24 January)
- **Pain:** December holiday and festive spending left the cheque account thin and payday feels 90 days away.
- **Mzansi Wildlife Squad lead:** Timon the Meerkat (keeping watch over every Rand).
- **5-second proof:** Live "Safe to spend" snapshot + Woolworths / Checkers auto-tagged CSV import.
- **Lock-in CTA:** "Try live demo" or "Drop your December CSV and see your Januworry number in 60 seconds."
- **Hook examples (humanized):**
  - "January has 67 days. Know your exact Rand balance on day 4."
  - "Survived December? Drop your FNB or Capitec CSV and see where the braai budget went."

### Wave 2: Monthly payday ritual (24th to 27th of every month)
- **Pain:** Salary lands on the 25th, debit orders hit on the 1st, and by the 12th nobody knows what is actually safe to spend.
- **Mzansi Wildlife Squad lead:** Pebbles the Boulders Beach Penguin.
- **5-second proof:** 25th-to-24th Payday Cycle toggle + Automatic Recurring Debit Orders list (Rent, Afrihost Fibre, Discovery Medical Aid).
- **Lock-in CTA:** "Set your 25th payday cycle in 2 minutes."
- **Hook examples (humanized):**
  - "You get paid on the 25th. Why does your budget app still think your month starts on the 1st?"
  - "Set rent, fibre, and medical aid once. FinFlow posts them on time so no debit order catches you off guard."

### Wave 3: SARS TFSA deadline sprint (1 February to 28 February)
- **Pain:** South Africans forget how much of their R 36,000 annual tax free allowance they used and either leave tax free growth on the table or accidentally over-contribute and pay SARS's 40% penalty.
- **Mzansi Wildlife Squad lead:** FinFlow Soaring Sunbird + EasyEquities / Satrix TFSA bar.
- **5-second proof:** Live R 18,000 / R 36,000 SARS TFSA progress bar + RA tax refund estimator.
- **Lock-in CTA:** "Check your remaining R 36,000 SARS TFSA room."
- **Hook examples (humanized):**
  - "28 February is the SARS cut-off. Check how much of your R 36,000 tax free cap is left before midnight."
  - "Don't hand SARS a 40% penalty by mistake. Track your annual and R 500,000 lifetime TFSA cap in one bar."

### Wave 4: Global multi-currency and expats (always-on)
- **Pain:** Remote workers, freelancers, and South Africans abroad earn in USD, GBP, or EUR while still paying local ZAR bills or holding EasyEquities USD.
- **Mzansi Wildlife Squad lead:** Thandi the Blue Crane (soaring across borders).
- **5-second proof:** 63 World Currencies searchable switcher in Settings + mixed ZAR/USD wallet balances.
- **Lock-in CTA:** "Track ZAR, USD, and GBP in one private view."

## Customer-locking retention triggers

Pair every campaign signup with these 4 habit triggers:

1. **Day 0 (Signup):** Prompt user to pick their Mzansi Wildlife Squad avatar and add their first SA bank account (or drop one CSV).
2. **Day 1 (24 hours later):** "Add your 3 biggest debit orders (rent, fibre, medical aid) so FinFlow posts them automatically next month."
3. **Day 3 (72 hours later):** "Turn on your 25th payday cycle and check your safe to spend number for the rest of the month."
4. **Day 25 (Payday ritual):** "Salary day! Run your 5-minute Payday Routine: confirm recurring bills, top up your TFSA or stokvel goal, and blur balances before sharing your win."

## Quick command cheat sheet

- Run full UI anti-slop audit on live landing page:
  `npx impeccable detect https://finflow-za.web.app/landing`
- Generate next week's campaign batch with Antigravity:
  Ask: *"Using AGENTS.md, PRODUCT.md, DESIGN.md, and marketing/CAMPAIGN_WORKFLOW.md, build the [Wave name] pack (3 Instagram/TikTok posts, 1 WhatsApp broadcast, 1 Day-1 email) and run humanizer before showing me."*
