# Complete Stripe Payment Integration - Vue 3 + Backend API

A production-ready Stripe Payment Intents integration with Vue 3 frontend and Node.js/Express backend. This implementation follows Stripe best practices and includes webhook handling, error handling, and secure payment processing.

## 🏗️ Project Structure

```
stripe-payment-integration/
├── backend/
│   ├── server.js              # Express server with Payment Intent & Webhook endpoints
│   ├── package.json           # Backend dependencies
│   ├── .env.example           # Environment variables template
│   └── .gitignore
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── PaymentForm.vue    # Main payment form with Stripe Elements
│   │   ├── App.vue
│   │   ├── main.js
│   │   └── style.css
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .gitignore
│
└── README.md                   # This file
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Stripe account (test mode is fine)
- Stripe CLI installed (for webhooks)

### Step 1: Get Stripe API Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)
2. Copy your **Publishable key** (starts with `pk_test_`)
3. Copy your **Secret key** (starts with `sk_test_`)

⚠️ **Important**: Never commit secret keys to Git!

### Step 2: Set Up Backend

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Copy environment template and add your keys
# Create .env file and add:
# STRIPE_SECRET_KEY=sk_test_your_secret_key_here
# STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here (see Step 4)
# PORT=3001
# FRONTEND_URL=http://localhost:5173

# Start backend server
npm start
# or for development with auto-reload:
npm run dev
```

The backend will run on `http://localhost:3001`

### Step 3: Set Up Frontend

```bash
# Open a new terminal, navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create .env.local file and add:
# VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
# VITE_API_BASE_URL=http://localhost:3001

# Start development server
npm run dev
```

The frontend will run on `http://localhost:5173` and open automatically.

### Step 4: Set Up Stripe Webhooks (Local Development)

Stripe Webhooks allow your backend to receive payment events (success, failure) even if the user closes the browser.

#### Option A: Using Stripe CLI (Recommended for Development)

1. **Install Stripe CLI**:
   - macOS: `brew install stripe/stripe-cli/stripe`
   - Windows: Download from [stripe.com/docs/stripe-cli](https://stripe.com/docs/stripe-cli)
   - Linux: See [stripe.com/docs/stripe-cli](https://stripe.com/docs/stripe-cli)

2. **Login to Stripe CLI**:
   ```bash
   stripe login
   ```

3. **Forward webhooks to local server**:
   ```bash
   stripe listen --forward-to localhost:3001/stripe/webhook
   ```
   
   This will output a webhook signing secret like:
   ```
   Ready! Your webhook signing secret is whsec_xxxxxxxxxxxxx
   ```

4. **Copy the webhook secret** to your `backend/.env` file:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
   ```

5. **Keep this terminal running** while testing payments.

#### Option B: Using Stripe Dashboard (For Production)

1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/test/webhooks)
2. Click "Add endpoint"
3. Enter endpoint URL: `https://yourdomain.com/stripe/webhook`
4. Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`
5. Copy the "Signing secret" to your environment variables

## 🧪 Testing Payments

### Test Card Numbers

Use these test cards in the payment form:

| Card Number | Description |
|-------------|-------------|
| `4242 4242 4242 4242` | ✅ Success - Standard Visa |
| `4000 0000 0000 0002` | ❌ Decline - Card declined |
| `4000 0000 0000 9995` | ❌ Decline - Insufficient funds |
| `4000 0027 6000 3184` | ⚠️ 3D Secure authentication required |

**Use any:**
- Future expiry date (e.g., 12/34)
- Any 3-digit CVC
- Any ZIP code

### Testing Flow

1. **Start Backend**: `cd backend && npm start`
2. **Start Frontend**: `cd frontend && npm run dev`
3. **Start Webhook Listener**: `stripe listen --forward-to localhost:3001/stripe/webhook`
4. Open `http://localhost:5173`
5. Enter amount (e.g., `10.00`)
6. Enter test card: `4242 4242 4242 4242`
7. Click "Pay"
8. **Expected**: Success message displayed
9. **Check Backend Console**: Should see webhook event logged

## 📚 How It Works

### Payment Flow

1. **User enters card details** → Stripe Elements validates input
2. **User clicks "Pay"** → Frontend calls backend `/create-payment-intent`
3. **Backend creates Payment Intent** → Returns `client_secret` to frontend
4. **Frontend confirms payment** → `stripe.confirmCardPayment(client_secret, { card })`
5. **Stripe processes payment** → Handles 3D Secure, validation, etc.
6. **Result returned to frontend** → Success or error displayed
7. **Webhook sent to backend** → Backend updates database/fulfills order

### Why Payment Intents?

- ✅ Modern Stripe API (charges API is legacy)
- ✅ Supports 3D Secure automatically
- ✅ Better error handling
- ✅ Supports saved payment methods
- ✅ Works with payment methods beyond cards

### Security Notes

- ✅ **Secret key** only on backend (never in frontend)
- ✅ **Public key** safe to expose in frontend
- ✅ **Webhook signatures** verified to prevent fake events
- ✅ **Card data** never touches your server (handled by Stripe)

## 🐛 Common Issues & Solutions

### Issue: "Failed to load Stripe.js"

**Solution**: Check that `VITE_STRIPE_PUBLISHABLE_KEY` is set in frontend `.env.local`

### Issue: "No client secret returned"

**Solution**: 
- Check backend is running on correct port
- Verify `STRIPE_SECRET_KEY` is set in backend `.env`
- Check backend console for errors

### Issue: "Webhook signature verification failed"

**Solution**:
- Make sure `STRIPE_WEBHOOK_SECRET` matches the one from `stripe listen`
- Restart backend after updating `.env`
- Ensure webhook endpoint receives raw body (see `express.raw` middleware)

### Issue: CORS errors

**Solution**: 
- Verify `FRONTEND_URL` in backend `.env` matches frontend URL
- Check backend `cors` middleware configuration

### Issue: Payment succeeds but webhook not received

**Solution**:
- Make sure `stripe listen` is running
- Check webhook endpoint URL is correct: `/stripe/webhook`
- Verify `STRIPE_WEBHOOK_SECRET` is set correctly

## 🔧 API Endpoints

### POST `/create-payment-intent`

Creates a Payment Intent and returns client_secret.

**Request:**
```json
{
  "amount": 10.00,
  "currency": "usd"
}
```

**Response:**
```json
{
  "clientSecret": "pi_xxx_secret_xxx",
  "paymentIntentId": "pi_xxx"
}
```

### POST `/stripe/webhook`

Receives Stripe webhook events. Must verify signature.

**Events handled:**
- `payment_intent.succeeded`
- `payment_intent.payment_failed`

### GET `/payment-status/:paymentIntentId`

Optional endpoint to check payment status.

### GET `/health`

Health check endpoint.

## 📝 Code Comments

The code includes extensive comments explaining:
- **WHY** each step is needed
- Security considerations
- Payment flow explanations
- Error handling rationale

## 🚢 Production Checklist

Before deploying to production:

- [ ] Switch to **Live API keys** (starts with `pk_live_` and `sk_live_`)
- [ ] Set up webhook endpoint in Stripe Dashboard (not CLI)
- [ ] Use HTTPS for all endpoints
- [ ] Replace in-memory payment storage with database
- [ ] Add logging and monitoring
- [ ] Implement rate limiting
- [ ] Add input validation and sanitization
- [ ] Set up error alerting
- [ ] Test 3D Secure flow
- [ ] Review Stripe security best practices

## 📖 Additional Resources

- [Stripe Payment Intents Docs](https://stripe.com/docs/payments/payment-intents)
- [Stripe Elements Docs](https://stripe.com/docs/stripe-js/elements)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
- [Stripe CLI Docs](https://stripe.com/docs/stripe-cli)

## 📄 License

MIT License - Use freely for learning and portfolio projects.

---

**Built with ❤️ using Vue 3, Stripe, and Express**
