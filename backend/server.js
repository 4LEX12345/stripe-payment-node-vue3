/**
 * Stripe Payment Backend Server
 * 
 * This server handles:
 * 1. Creating Payment Intents (returns client_secret to frontend)
 * 2. Receiving and verifying Stripe webhooks
 * 
 * WHY: Separation of concerns - sensitive operations (secret keys) 
 *      stay on backend, frontend only handles client-side payment confirmation
 */

import express from 'express';
import Stripe from 'stripe';
import dotenv from 'dotenv';
import cors from 'cors';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Stripe with secret key from environment
// WHY: Secret keys must NEVER be exposed to frontend/client-side code
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-11-20.acacia', // Use latest API version
});

// Middleware
// WHY: Allow frontend (running on different port) to make requests
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// WHY: Parse JSON request bodies
app.use(express.json());

// In-memory store for demo purposes (use real DB in production)
// WHY: Store payment_intent_id to track payments and verify webhooks
const payments = new Map();

/**
 * POST /create-payment-intent
 * 
 * Creates a Stripe Payment Intent and returns client_secret to frontend.
 * 
 * WHY Payment Intents:
 * - Modern Stripe API (charges API is legacy)
 * - Supports 3D Secure, saved payment methods, partial captures
 * - Better error handling and payment confirmation flow
 * 
 * Request body: { amount: number, currency: string }
 * Response: { clientSecret: string, paymentIntentId: string }
 */
app.post('/create-payment-intent', async (req, res) => {
  try {
    const { amount, currency = 'usd' } = req.body;

    // Validation
    if (!amount || amount <= 0) {
      return res.status(400).json({
        error: 'Invalid amount. Must be a positive number.'
      });
    }

    // WHY: Convert to cents (Stripe expects amounts in smallest currency unit)
    // $10.00 = 1000 cents
    const amountInCents = Math.round(amount * 100);

    // Create Payment Intent
    // WHY: Payment Intent holds the payment information and state
    //      client_secret is used by frontend to confirm payment securely
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: currency.toLowerCase(),
      // WHY: automatic_payment_methods enables cards, wallets, etc. automatically
      automatic_payment_methods: {
        enabled: true,
      },
      // Optional: Add metadata for tracking
      metadata: {
        integration_check: 'accept_a_payment',
      },
    });

    // Store payment intent in memory (use database in production)
    payments.set(paymentIntent.id, {
      id: paymentIntent.id,
      amount: amountInCents,
      currency,
      status: paymentIntent.status, // 'requires_payment_method', 'requires_confirmation', etc.
      created: new Date(),
    });

    // WHY: Return client_secret to frontend
    //      Frontend uses this to confirm payment WITHOUT needing secret key
    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });

  } catch (error) {
    console.error('Error creating payment intent:', error);
    
    // WHY: Return user-friendly error messages
    res.status(500).json({
      error: 'Failed to create payment intent',
      message: error.message,
    });
  }
});

/**
 * GET /payment-status/:paymentIntentId
 * 
 * Check payment status (optional endpoint for frontend to poll)
 * 
 * WHY: Allows frontend to check payment status if webhook fails
 */
app.get('/payment-status/:paymentIntentId', async (req, res) => {
  try {
    const { paymentIntentId } = req.params;

    // Fetch latest status from Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    res.json({
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to retrieve payment status',
      message: error.message,
    });
  }
});

/**
 * POST /stripe/webhook
 * 
 * Stripe Webhook endpoint to handle payment events.
 * 
 * WHY Webhooks:
 * - Payments may complete asynchronously (3D Secure, bank transfers)
 * - Frontend may close before payment completes
 * - Reliable way to update your database/fulfill orders
 * 
 * MUST verify webhook signature to ensure requests are from Stripe.
 * WHY: Without verification, anyone could POST fake events to your endpoint.
 */
app.post('/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  // WHY: Get webhook secret from environment (different from API keys)
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET is not set');
    return res.status(500).send('Webhook secret not configured');
  }

  // Get the signature from headers
  // WHY: Stripe signs webhook events so you can verify authenticity
  const sig = req.headers['stripe-signature'];

  let event;

  try {
    // WHY: Verify webhook signature
    //      This ensures the event is actually from Stripe, not a malicious actor
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    // WHY: Return 400 if signature is invalid
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  // WHY: Different events require different handling logic
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntentSucceeded = event.data.object;
      
      // WHY: Update your database/fulfill order when payment succeeds
      if (payments.has(paymentIntentSucceeded.id)) {
        const payment = payments.get(paymentIntentSucceeded.id);
        payment.status = 'succeeded';
        payment.updated = new Date();
        payments.set(paymentIntentSucceeded.id, payment);
        
        // TODO: Fulfill order, send confirmation email, update database, etc.
        console.log('✅ Payment succeeded:', paymentIntentSucceeded.id);
        console.log('   Amount:', paymentIntentSucceeded.amount / 100, paymentIntentSucceeded.currency.toUpperCase());
      }
      
      break;

    case 'payment_intent.payment_failed':
      const paymentIntentFailed = event.data.object;
      
      // WHY: Log failed payments, notify customer, handle retries
      if (payments.has(paymentIntentFailed.id)) {
        const payment = payments.get(paymentIntentFailed.id);
        payment.status = 'failed';
        payment.failure_reason = paymentIntentFailed.last_payment_error?.message;
        payment.updated = new Date();
        payments.set(paymentIntentFailed.id, payment);
        
        // TODO: Notify customer, log for analysis, etc.
        console.log('❌ Payment failed:', paymentIntentFailed.id);
        console.log('   Reason:', paymentIntentFailed.last_payment_error?.message);
      }
      
      break;

    // WHY: Handle other events as needed
    case 'payment_intent.canceled':
      console.log('Payment canceled:', event.data.object.id);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  // WHY: Return 200 quickly to acknowledge receipt
  //      Stripe will retry if you don't respond within 20 seconds
  res.json({ received: true });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/stripe/webhook`);
  console.log(`⚠️  Make sure STRIPE_SECRET_KEY is set in .env file`);
});
