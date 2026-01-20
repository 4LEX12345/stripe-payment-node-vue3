# 🚀 Quick Start Guide

Get your Stripe payment integration running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- Stripe account (free at stripe.com)
- Stripe CLI (optional but recommended for webhooks)

## Step-by-Step Setup

### 1. Get Stripe API Keys (2 minutes)

1. Go to: https://dashboard.stripe.com/test/apikeys
2. Copy **Publishable key** (starts with `pk_test_`)
3. Copy **Secret key** (starts with `sk_test_`)

### 2. Set Up Backend (1 minute)

```bash
cd backend
npm install
```

Create `backend/.env` file:
```env
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_placeholder (we'll get this in step 4)
PORT=3001
FRONTEND_URL=http://localhost:5173
```

Start backend:
```bash
npm start
```

You should see: `🚀 Backend server running on http://localhost:3001`

### 3. Set Up Frontend (1 minute)

Open a **new terminal**:

```bash
cd frontend
npm install
```

Create `frontend/.env.local` file:
```env
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
VITE_API_BASE_URL=http://localhost:3001
```

Start frontend:
```bash
npm run dev
```

Frontend should open at: `http://localhost:5173`

### 4. Set Up Webhooks (1 minute)

Open a **third terminal**:

```bash
# Install Stripe CLI if you haven't
# macOS: brew install stripe/stripe-cli/stripe
# Windows: Download from https://stripe.com/docs/stripe-cli

stripe login
stripe listen --forward-to localhost:3001/stripe/webhook
```

Copy the webhook signing secret (starts with `whsec_`).

Update `backend/.env`:
```env
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

Restart backend (Ctrl+C, then `npm start` again).

### 5. Test Payment! ✨

1. Open `http://localhost:5173`
2. Enter amount: `10.00`
3. Card number: `4242 4242 4242 4242`
4. Expiry: `12/34`
5. CVC: `123`
6. ZIP: `12345`
7. Click **Pay**

You should see: ✅ Payment Successful!

## 🎉 You're Done!

Check your terminals:
- **Backend**: Should show payment logs
- **Webhook**: Should show webhook events
- **Frontend**: Should show success message

## Troubleshooting

**"Failed to load Stripe.js"**
→ Check `VITE_STRIPE_PUBLISHABLE_KEY` in `frontend/.env.local`

**"No client secret returned"**
→ Check backend is running and `STRIPE_SECRET_KEY` is set

**"Webhook signature verification failed"**
→ Make sure `STRIPE_WEBHOOK_SECRET` matches the one from `stripe listen`

**CORS errors**
→ Check `FRONTEND_URL` in `backend/.env` matches your frontend URL

## Next Steps

- Read `README.md` for detailed documentation
- Check `TEST_CARDS.md` for more test scenarios
- Review `COMMON_MISTAKES.md` to avoid pitfalls
- Customize the payment form styling

## Need Help?

- Stripe Docs: https://stripe.com/docs
- Stripe Testing: https://stripe.com/docs/testing
- Check console logs in browser and backend terminal

Happy coding! 💳✨
