# FinFlow 24/7 Growth Hub Setup (R 0/month, Zero Third-Party Branding)

Your **FinFlow Growth Hub** runs **24/7 on Cloudflare Workers** (free tier: 100,000 requests/day + daily 09:00 SAST Cron Trigger) — it never sleeps when your computer is off and uses zero RAM on your PC.

## 1. Use a Dedicated FinFlow Email (Keep Your Personal Gmail Private)

Your personal Gmail has been removed from FinFlow's landing page, support menus, Terms, and email templates.

Pick **one** dedicated FinFlow brand email:
- **Free option (2 minutes):** Create a free brand Gmail like `finflow.simplemoney@gmail.com` and verify it in Brevo under **Senders & IP -> Senders**.
- **Custom domain option (if you buy `finflow.co.za`):** Verify `hello@finflow.co.za` in Brevo or Resend and set up free **Cloudflare Email Routing** so replies forward silently to your inbox.

Then update the sender address in two places:
1. `workers/paystack-billing/wrangler.jsonc` (`EMAIL_FROM_ADDRESS` and `EMAIL_REPLY_TO`) -> run `npx wrangler deploy`.
2. `.env` (`VITE_SUPPORT_EMAIL="your-finflow-email@..."`) -> run `npm run build` and deploy Hosting.

## 2. Turn On 24/7 Automatic Scheduled Emails (Payday & SARS)

Your Cloudflare Worker already runs a daily Cron job at **09:00 SAST (07:00 UTC)**:
- **25th of every month:** Sends the Payday check-in email to opted-in CRM contacts.
- **1 Feb & 15 Feb:** Sends the SARS R 46,000 tax-free cap reminder.

To turn automatic scheduled emails ON once your brand sender is verified, change `"AUTO_EMAILS_ENABLED": "true"` in `workers/paystack-billing/wrangler.jsonc` and run `npx wrangler deploy`.

## 3. Optional: Direct Facebook, Instagram & WhatsApp Publishing (R 0)

Inside `workers/paystack-billing`, add these free official Meta API secrets whenever you're ready:

- **Facebook Page + Instagram Business (Meta Graph API — R 0):**
  ```powershell
  npx wrangler secret put META_PAGE_ACCESS_TOKEN
  npx wrangler secret put META_PAGE_ID
  npx wrangler secret put META_IG_ACCOUNT_ID
  ```
- **WhatsApp Business Cloud API (Meta — 1,000 free customer replies/month):**
  ```powershell
  npx wrangler secret put WHATSAPP_ACCESS_TOKEN
  npx wrangler secret put WHATSAPP_PHONE_NUMBER_ID
  ```
