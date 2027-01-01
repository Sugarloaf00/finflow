# FinFlow 24/7 CRM & Growth Hub Setup (100% Free, Zero Brevo, Zero Branding)

Your full-stack **FinFlow CRM & Growth Hub** runs **24/7 on Cloudflare Workers + Cloudflare KV (`FINFLOW_CRM`) + Daily Cron (`09:00 SAST`)** at **R 0/month**, with zero third-party logos and zero paywalls.

## What Already Works Live Right Now
- **24/7 CRM Database (`FINFLOW_CRM` on Cloudflare KV):** Add, search, tag (*Lead / Trial / Beta / Pro / Paused*), WhatsApp, and delete contacts; new FinFlow sign-ups auto-sync into your CRM.
- **24/7 Automations:** Flip *Welcome on Sign-Up*, *Day 3 CSV Tip*, *Monthly 25th Payday*, and *Feb SARS R 46,000* ON or OFF straight from FinFlow **Settings → FinFlow CRM & Growth Hub**.
- **Social Queue:** Draft, schedule, or 1-click share posts to WhatsApp and X right now.
- **Password Reset Emails:** Already live 24/7 via Firebase Auth.

---

## Connect Your Dedicated FinFlow Brand Email (60 Seconds, Zero Brevo, Zero Branding)

### Option 1 (Recommended — R 0/mo, 100% Google, No Custom Domain Needed)
1. Create a free dedicated Gmail for FinFlow (for example `finflow.simplemoney@gmail.com`).
2. Sign in to https://script.google.com with that FinFlow Gmail -> click **New project**.
3. Paste the contents of `workers/paystack-billing/google-apps-script-mailer.gs` and replace `REPLACE_WITH_YOUR_RANDOM_SECRET` with any strong password you make up.
4. Click **Deploy -> New deployment -> Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Copy the Web App URL (`https://script.google.com/macros/s/.../exec`) and save both secrets in PowerShell:
   ```powershell
   cd "C:\Users\heinr\Downloads\etc\Finflow\workers\paystack-billing"
   npx wrangler secret put GOOGLE_MAILER_WEBHOOK_URL
   npx wrangler secret put GOOGLE_MAILER_SECRET
   ```
6. Open FinFlow **Settings -> FinFlow CRM & Growth Hub -> Brand & Activity** and set your brand email (`finflow.simplemoney@gmail.com`) -> **Save Brand Sender**.

### Option 2 (Custom Domain — Resend, 3,000 Free Emails/Month)
If you buy a custom domain (like `finflow.co.za`), sign up free at https://resend.com, verify your domain, and run:
```powershell
cd "C:\Users\heinr\Downloads\etc\Finflow\workers\paystack-billing"
npx wrangler secret put RESEND_API_KEY
```

---

## Optional: Direct Facebook, Instagram & WhatsApp API Publishing (R 0)
```powershell
cd "C:\Users\heinr\Downloads\etc\Finflow\workers\paystack-billing"
npx wrangler secret put META_PAGE_ACCESS_TOKEN
npx wrangler secret put META_PAGE_ID
npx wrangler secret put META_IG_ACCOUNT_ID
npx wrangler secret put WHATSAPP_ACCESS_TOKEN
npx wrangler secret put WHATSAPP_PHONE_NUMBER_ID
```
