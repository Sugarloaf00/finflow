# FinFlow — Free (R 0/month) Email System Setup Guide

FinFlow's email system covers all three flows at **R 0/month**:
1. **Password Reset Emails** — **Already live right now!** Runs on Firebase Authentication (`sendPasswordResetEmail`) with zero API keys needed. Users click **Forgot password?** on the Sign In screen or **Send Password Reset Email** in Settings.
2. **"Thanks for Signing Up" Welcome Emails** — Automatically sent when a new user registers, matching FinFlow's warm parchment theme.
3. **Marketing & Payday Emails** — Built-in Developer Email Studio inside **Settings** (visible only when signed in as `Heinrichvandermerwe40@gmail.com`) with 4 South African campaigns + Custom Broadcast + POPIA 1-click unsubscribe.

---

## Step 1 (Optional, 30 sec): Customize Firebase's Password Reset Sender Name

Password resets already work out of the box. To make them show **"FinFlow Simple Money"** as the sender:
1. Open Firebase Console -> **Authentication** -> **Templates** -> **Password reset**.
2. Set **Sender name** to `FinFlow Simple Money` and **Reply-to** to `Heinrichvandermerwe40@gmail.com`.
3. Click **Save**.

---

## Step 2 (3 Minutes): Turn On Automatic Welcome & Marketing Emails (R 0/month)

We recommend **Brevo (Free Plan)** because it gives you **300 free emails per day (9,000/month)**, includes a free marketing contact list, and **works with your Gmail address right away** without buying a custom domain. (You can also use **Resend**, which gives 3,000 free emails/month once you connect a custom domain.)

### A. Get a Free Brevo API Key
1. Sign up free at https://www.brevo.com (no credit card needed).
2. Verify `Heinrichvandermerwe40@gmail.com` as your sender under **Senders & IP -> Senders**.
3. Go to **SMTP & API -> API Keys** and click **Generate a new API key**. Copy the key (`xkeysib-...`).

### B. Deploy Your Free FinFlow Cloudflare Worker (100,000 free requests/day)
Run these commands in PowerShell inside `C:\Users\heinr\Downloads\etc\Finflow\workers\paystack-billing`:

```powershell
npx wrangler login
npx wrangler secret put BREVO_API_KEY
# Paste your Brevo API key when prompted (never paste it into chat or Git)
npx wrangler deploy
```

*(If you use Resend instead of Brevo, run `npx wrangler secret put RESEND_API_KEY` instead.)*

Copy the Worker URL printed at the end, e.g.:
`https://finflow-paystack-billing.<your-subdomain>.workers.dev`

### C. Connect the Worker to FinFlow
Add the URL to `C:\Users\heinr\Downloads\etc\Finflow\.env`:

```env
VITE_EMAIL_API_URL=https://finflow-paystack-billing.<your-subdomain>.workers.dev
```

*(If you already set `VITE_BILLING_API_URL` to the same Worker URL, FinFlow reuses it automatically — you don't even need a second variable!)*

Then rebuild and deploy Firebase Hosting:

```powershell
npm run build
npx -y firebase-tools@latest deploy --only hosting --project gen-lang-client-0878009952 --non-interactive
```

---

## Using the Developer Email Studio
1. Sign in to FinFlow with `Heinrichvandermerwe40@gmail.com`.
2. Open **Settings** -> scroll to **Developer Email Studio** (hidden from all regular users).
3. Switch between **Marketing Campaigns**, **Thanks for Signing Up**, and **Password Reset** to preview every email live, copy the HTML, or send a campaign directly to recipients with 1-click POPIA unsubscribe included.
