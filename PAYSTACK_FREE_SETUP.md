# FinFlow Free Payment Setup (R 0/month Fixed Cost)

FinFlow uses **Paystack South Africa** (R 0/month account fee — you only pay Paystack's standard ~2.9% + R 1 when someone actually pays you) paired with **Firebase Hosting (Free Spark Plan)** and an optional **Cloudflare Worker (Free Tier — 100,000 requests/day)**.

Supports South African **Visa/Mastercard debit & credit cards**, **Apple Pay**, and **Instant EFT** (FNB, Capitec, Standard Bank, Absa, Nedbank) with automatic monthly (`R 49/mo`) and annual (`R 490/yr`) subscriptions.

---

## Fastest Path (2 Minutes — Zero Backend Required!)

1. Sign up free at **https://paystack.com/za** (choose South Africa / ZAR).
2. In your Paystack Dashboard -> **Plans**, create two plans:
   - **FinFlow Monthly**: `R 49.00`, Interval: `Monthly` -> copy its Plan Code (`PLN_...`)
   - **FinFlow Annual**: `R 490.00`, Interval: `Annually` -> copy its Plan Code (`PLN_...`)
3. Go to **Settings -> API Keys & Webhooks** and copy your **Public Key** (`pk_test_...` for testing, or `pk_live_...` once verified).
4. Add these lines to your local `.env` file in `C:\Users\heinr\Downloads\etc\Finflow`:

```env
VITE_PAYSTACK_PUBLIC_KEY="pk_live_your_public_key_here"
VITE_PAYSTACK_PLAN_MONTHLY="PLN_your_monthly_plan_code"
VITE_PAYSTACK_PLAN_ANNUAL="PLN_your_annual_plan_code"
```

5. Rebuild and redeploy to Firebase Hosting (`npm run build` + `firebase deploy --only hosting`).
   - Clicking **Continue to payment** now opens the official **Paystack South Africa** card & Instant EFT popup right inside FinFlow and unlocks the user's dashboard as soon as Paystack confirms payment.

---

## Optional: Add Server-Side Receipt Verification (Still R 0/month via Cloudflare Workers)

To verify every Paystack transaction reference server-side with your `PAYSTACK_SECRET_KEY` and enable 1-click **Manage Card / Cancel** links inside Settings:

```powershell
cd workers\paystack-billing
npx wrangler login
npx wrangler secret put PAYSTACK_SECRET_KEY
npx wrangler secret put PAYSTACK_PLAN_MONTHLY
npx wrangler secret put PAYSTACK_PLAN_ANNUAL
npx wrangler deploy
```

Copy the deployed `https://finflow-paystack-billing.<your-subdomain>.workers.dev` URL into `.env`:

```env
VITE_BILLING_API_URL="https://finflow-paystack-billing.<your-subdomain>.workers.dev"
```

Then rebuild & deploy FinFlow to Firebase Hosting.
