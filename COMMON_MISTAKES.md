# Common Mistakes and How to Avoid Them

This document highlights common pitfalls when integrating Stripe payments and how to prevent them.

## 🔴 Critical Mistakes

### 1. Exposing Secret Keys in Frontend Code

**Mistake:**
```javascript
// ❌ NEVER DO THIS IN FRONTEND
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
```

**Why it's dangerous:**
- Secret keys can be extracted from frontend code
- Anyone can use your key to make API calls
- You'll be charged for unauthorized transactions

**Correct approach:**
```javascript
// ✅ Backend only
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// ✅ Frontend uses publishable key only
const stripe = await loadStripe('pk_test_...');
```

### 2. Not Verifying Webhook Signatures

**Mistake:**
```javascript
// ❌ Accepting webhooks without verification
app.post('/webhook', (req, res) => {
  const event = req.body; // DANGEROUS!
  // Process event...
});
```

**Why it's dangerous:**
- Anyone can POST fake events to your endpoint
- Could mark orders as paid when they're not
- Could trigger refunds or other operations

**Correct approach:**
```javascript
// ✅ Always verify webhook signature
const sig = req.headers['stripe-signature'];
const event = stripe.webhooks.constructEvent(
  req.body,
  sig,
  process.env.STRIPE_WEBHOOK_SECRET
);
```

### 3. Using Legacy Charges API Instead of Payment Intents

**Mistake:**
```javascript
// ❌ Legacy API (deprecated)
const charge = await stripe.charges.create({
  amount: 1000,
  currency: 'usd',
  source: token,
});
```

**Why it's problematic:**
- Charges API doesn't support 3D Secure well
- Limited error handling
- Doesn't support modern payment methods
- Stripe is deprecating it

**Correct approach:**
```javascript
// ✅ Modern Payment Intents API
const paymentIntent = await stripe.paymentIntents.create({
  amount: 1000,
  currency: 'usd',
  automatic_payment_methods: { enabled: true },
});
```

### 4. Not Handling 3D Secure Authentication

**Mistake:**
```javascript
// ❌ Assuming all payments complete immediately
const result = await stripe.confirmCardPayment(clientSecret);
if (result.error) {
  // Only handles immediate failures
}
```

**Why it's problematic:**
- Some cards require 3D Secure (SCA)
- Payment might be `requires_action` instead of `succeeded`
- User sees error even though payment needs authentication

**Correct approach:**
```javascript
// ✅ Stripe Elements handles 3D Secure automatically
// But check status properly:
if (paymentIntent.status === 'succeeded') {
  // Payment complete
} else if (paymentIntent.status === 'requires_action') {
  // 3D Secure needed - Elements handles this
}
```

### 5. Using Amount in Dollars Instead of Cents

**Mistake:**
```javascript
// ❌ This creates a $1000 payment instead of $10!
const paymentIntent = await stripe.paymentIntents.create({
  amount: 10, // Wrong!
  currency: 'usd',
});
```

**Why it's wrong:**
- Stripe expects amounts in smallest currency unit
- USD uses cents, so $10.00 = 1000 cents
- Customer will be charged wrong amount!

**Correct approach:**
```javascript
// ✅ Convert to cents
const amountInCents = Math.round(amount * 100);
const paymentIntent = await stripe.paymentIntents.create({
  amount: amountInCents, // 1000 for $10.00
  currency: 'usd',
});
```

### 6. Not Handling Webhook Idempotency

**Mistake:**
```javascript
// ❌ Processing same webhook multiple times
app.post('/webhook', async (req, res) => {
  if (event.type === 'payment_intent.succeeded') {
    await fulfillOrder(paymentIntent.id); // Could run twice!
  }
});
```

**Why it's problematic:**
- Stripe may send duplicate webhooks
- Could fulfill order twice
- Could send duplicate emails

**Correct approach:**
```javascript
// ✅ Check if already processed
const paymentId = event.data.object.id;
const existing = await db.getPayment(paymentId);

if (!existing || existing.status !== 'succeeded') {
  await fulfillOrder(paymentId);
  await db.updatePayment(paymentId, { status: 'succeeded' });
}
```

### 7. Not Using Environment Variables

**Mistake:**
```javascript
// ❌ Hardcoding keys in code
const stripe = new Stripe('sk_test_abc123...');
```

**Why it's bad:**
- Keys committed to Git
- Can't use different keys for dev/prod
- Security risk if repository is public

**Correct approach:**
```javascript
// ✅ Use environment variables
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
```

### 8. Forgetting to Use Raw Body Parser for Webhooks

**Mistake:**
```javascript
// ❌ JSON parser modifies request body
app.use(express.json());
app.post('/webhook', (req, res) => {
  // Signature verification will fail!
  stripe.webhooks.constructEvent(req.body, ...);
});
```

**Why it fails:**
- Webhook signature verification needs raw body
- JSON parser changes the body, breaking signature

**Correct approach:**
```javascript
// ✅ Use raw body for webhook endpoint only
app.use(express.json()); // For other routes

app.post('/webhook', 
  express.raw({ type: 'application/json' }), // Raw for webhooks
  (req, res) => {
    stripe.webhooks.constructEvent(req.body, ...);
  }
);
```

## 🟡 Common Issues

### 9. CORS Errors

**Problem:** Frontend can't call backend API

**Solution:**
```javascript
// Backend - enable CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
```

### 10. Webhook Not Receiving Events

**Problem:** Webhooks not reaching your endpoint

**Solutions:**
- Check webhook URL is correct
- Verify `stripe listen` is running (development)
- Check webhook secret matches
- Ensure endpoint is accessible (HTTPS in production)

### 11. Payment Succeeds but Order Not Fulfilled

**Problem:** Relying only on frontend confirmation

**Solution:**
- Always use webhooks to fulfill orders
- Frontend confirmation can fail if user closes browser
- Webhooks are the source of truth

### 12. Not Testing Error Scenarios

**Problem:** Only testing successful payments

**Solution:**
- Test with declined cards: `4000 0000 0000 0002`
- Test with insufficient funds: `4000 0000 0000 9995`
- Test 3D Secure: `4000 0027 6000 3184`
- Test network failures

## ✅ Best Practices Checklist

- [ ] Secret keys only on backend
- [ ] Webhook signatures always verified
- [ ] Using Payment Intents (not Charges API)
- [ ] Amounts in cents, not dollars
- [ ] Environment variables for all keys
- [ ] Raw body parser for webhook endpoint
- [ ] Webhook idempotency handled
- [ ] Error handling for all scenarios
- [ ] Testing with various test cards
- [ ] CORS configured correctly
- [ ] Logging for debugging
- [ ] Database updates via webhooks

## 🔗 Resources

- [Stripe Security Best Practices](https://stripe.com/docs/security/guide)
- [Stripe Webhook Security](https://stripe.com/docs/webhooks/signatures)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
