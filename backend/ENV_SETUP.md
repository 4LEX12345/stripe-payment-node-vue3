# Backend Environment Variables Setup

Create a `.env` file in the `backend/` directory with the following variables:

```env
# Stripe API Keys
# Get these from: https://dashboard.stripe.com/test/apikeys
# Use TEST keys for development (starts with sk_test_ and pk_test_)

# Secret Key (starts with sk_test_ for test mode)
# WHY: Used by backend to create Payment Intents and verify webhooks
# NEVER expose this in frontend code!
STRIPE_SECRET_KEY=sk_test_your_secret_key_here

# Webhook Secret (starts with whsec_)
# WHY: Used to verify webhook signatures (get from Stripe CLI or Dashboard)
# Run: stripe listen --forward-to localhost:3001/stripe/webhook
# Then copy the webhook signing secret to this variable
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Server Configuration
PORT=3001

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
```

## How to Get These Values

### STRIPE_SECRET_KEY
1. Go to https://dashboard.stripe.com/test/apikeys
2. Copy the "Secret key" (starts with `sk_test_`)

### STRIPE_WEBHOOK_SECRET
1. Install Stripe CLI: https://stripe.com/docs/stripe-cli
2. Run: `stripe listen --forward-to localhost:3001/stripe/webhook`
3. Copy the webhook signing secret (starts with `whsec_`)
4. Add it to your `.env` file

### PORT and FRONTEND_URL
- Use default values unless you change ports
- Update `FRONTEND_URL` if your frontend runs on a different port
