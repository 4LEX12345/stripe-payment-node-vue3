<template>
  <div class="payment-form-container">
    <div class="payment-card">
      <h1>💳 Stripe Payment</h1>
      <p class="subtitle">Complete payment using Stripe Payment Intents</p>

      <!-- Success Message -->
      <div v-if="paymentStatus === 'succeeded'" class="alert alert-success">
        <h3>✅ Payment Successful!</h3>
        <p>Payment Intent ID: {{ paymentIntentId }}</p>
        <button @click="resetForm" class="btn btn-secondary">Make Another Payment</button>
      </div>

      <!-- Error Message -->
      <div v-if="paymentError" class="alert alert-error">
        <h3>❌ Payment Failed</h3>
        <p>{{ paymentError }}</p>
        <button @click="clearError" class="btn btn-secondary">Try Again</button>
      </div>

      <!-- Payment Form (shown when not succeeded) -->
      <form v-if="paymentStatus !== 'succeeded'" @submit.prevent="handleSubmit" class="payment-form">
        <!-- Amount Input -->
        <div class="form-group">
          <label for="amount">Amount (USD)</label>
          <input
            id="amount"
            v-model.number="amount"
            type="number"
            step="0.01"
            min="0.50"
            max="999999.99"
            placeholder="10.00"
            required
            :disabled="isProcessing"
          />
          <small>Minimum: $0.50</small>
        </div>

        <!-- Stripe Card Element -->
        <!-- WHY: Stripe Elements provides secure, PCI-compliant card input -->
        <!--      We never handle raw card data - Stripe does it securely -->
        <div class="form-group">
          <label>Card Details</label>
          <div id="card-element" class="stripe-card-element">
            <!-- Stripe Card Element will be mounted here -->
          </div>
          <!-- Card Element Errors -->
          <div v-if="cardError" class="error-message">
            {{ cardError }}
          </div>
        </div>

        <!-- Submit Button -->
        <button
          type="submit"
          class="btn btn-primary"
          :disabled="isProcessing || !isCardComplete"
        >
          <span v-if="isProcessing">Processing...</span>
          <span v-else>Pay ${{ amount.toFixed(2) }}</span>
        </button>

        <!-- Test Card Info -->
        <div class="test-info">
          <p><strong>Test Mode:</strong> Use these test cards:</p>
          <ul>
            <li><strong>Success:</strong> 4242 4242 4242 4242</li>
            <li><strong>Decline:</strong> 4000 0000 0000 0002</li>
            <li><strong>Insufficient Funds:</strong> 4000 0000 0000 9995</li>
          </ul>
          <p><small>Use any future expiry date, any CVC, any ZIP</small></p>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { loadStripe } from '@stripe/stripe-js';
import axios from 'axios';

// WHY: Public key is safe to expose in frontend code
//      Only used for client-side operations, not sensitive operations
const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

// Stripe instance and elements
let stripe = null;
let elements = null;
let cardElement = null;

// Form state
const amount = ref(10.00);
const isProcessing = ref(false);
const isCardComplete = ref(false);
const cardError = ref('');
const paymentError = ref('');
const paymentStatus = ref('');
const paymentIntentId = ref('');

/**
 * Initialize Stripe Elements
 * 
 * WHY: Must load Stripe.js first, then create Elements instance,
 *      then mount Card Element to DOM
 */
onMounted(async () => {
  try {
    // WHY: Load Stripe.js library and get Stripe instance
    stripe = await loadStripe(STRIPE_PUBLISHABLE_KEY);

    if (!stripe) {
      throw new Error('Failed to load Stripe.js');
    }

    // WHY: Create Elements instance - this is required before creating any Element
    elements = stripe.elements();

    // WHY: Create Card Element - handles card input UI and validation
    //      Provides real-time validation and formatting
    cardElement = elements.create('card', {
      style: {
        base: {
          fontSize: '16px',
          color: '#32325d',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          '::placeholder': {
            color: '#aab7c4',
          },
        },
        invalid: {
          color: '#fa755a',
          iconColor: '#fa755a',
        },
      },
    });

    // WHY: Mount Card Element to DOM
    cardElement.mount('#card-element');

    // WHY: Listen for changes to handle validation errors
    cardElement.on('change', (event) => {
      cardError.value = event.error ? event.error.message : '';
      isCardComplete.value = event.complete;
    });

  } catch (error) {
    console.error('Error initializing Stripe:', error);
    paymentError.value = 'Failed to initialize payment form. Please refresh the page.';
  }
});

// WHY: Clean up Stripe Elements when component unmounts
onUnmounted(() => {
  if (cardElement) {
    cardElement.unmount();
  }
});

/**
 * Handle form submission
 * 
 * Flow:
 * 1. Create Payment Intent on backend (get client_secret)
 * 2. Confirm payment on frontend using stripe.confirmCardPayment
 * 3. Handle result (success or error)
 * 
 * WHY this flow:
 * - Backend creates Payment Intent (has secret key access)
 * - Frontend only confirms payment (only has public key)
 * - Secret key never exposed to client
 */
const handleSubmit = async () => {
  // Reset errors
  paymentError.value = '';
  cardError.value = '';
  isProcessing.value = true;

  try {
    // Step 1: Create Payment Intent on backend
    // WHY: Backend must create Payment Intent because it requires secret key
    const { data } = await axios.post(`${API_BASE_URL}/create-payment-intent`, {
      amount: amount.value,
      currency: 'usd',
    });

    const { clientSecret, paymentIntentId: intentId } = data;
    paymentIntentId.value = intentId;

    if (!clientSecret) {
      throw new Error('No client secret returned from server');
    }

    // Step 2: Confirm payment with Stripe
    // WHY: confirmCardPayment handles 3D Secure, card validation, etc.
    //      Returns a PaymentIntent result object
    const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(
      clientSecret,
      {
        payment_method: {
          card: cardElement,
          // Optional: Add billing details
          billing_details: {
            // You can collect these from a form
            // name: 'Customer Name',
            // email: 'customer@example.com',
          },
        },
      }
    );

    // Step 3: Handle result
    if (confirmError) {
      // WHY: Handle various error types
      //      Some are card errors (declined, insufficient funds)
      //      Some are network/API errors
      paymentError.value = confirmError.message || 'Payment failed. Please try again.';
      paymentStatus.value = 'failed';
    } else if (paymentIntent.status === 'succeeded') {
      // WHY: Payment succeeded immediately (most card payments)
      paymentStatus.value = 'succeeded';
      console.log('Payment succeeded:', paymentIntent);
    } else {
      // WHY: Payment may require additional action (3D Secure)
      //      In this case, status might be 'requires_action'
      //      Stripe Elements handles this automatically, but you can add custom handling
      paymentStatus.value = paymentIntent.status;
      console.log('Payment status:', paymentIntent.status);
    }

  } catch (error) {
    console.error('Payment error:', error);
    
    // WHY: Provide user-friendly error messages
    if (error.response) {
      // Backend error
      paymentError.value = error.response.data?.error || 'Failed to process payment. Please try again.';
    } else if (error.message) {
      // Network or other error
      paymentError.value = error.message;
    } else {
      paymentError.value = 'An unexpected error occurred. Please try again.';
    }
    
    paymentStatus.value = 'failed';
  } finally {
    isProcessing.value = false;
  }
};

const resetForm = () => {
  paymentStatus.value = '';
  paymentIntentId.value = '';
  paymentError.value = '';
  cardError.value = '';
  amount.value = 10.00;
  
  // Reset card element if needed
  if (cardElement) {
    cardElement.clear();
  }
};

const clearError = () => {
  paymentError.value = '';
  cardError.value = '';
};

</script>

<style scoped>
.payment-form-container {
  width: 100%;
}

.payment-card {
  background: white;
  border-radius: 12px;
  padding: 32px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

h1 {
  font-size: 28px;
  margin-bottom: 8px;
  color: #1a1a1a;
}

.subtitle {
  color: #666;
  margin-bottom: 24px;
  font-size: 14px;
}

.payment-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

label {
  font-weight: 600;
  color: #32325d;
  font-size: 14px;
}

input[type="number"] {
  padding: 12px;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  font-size: 16px;
  transition: border-color 0.2s;
}

input[type="number"]:focus {
  outline: none;
  border-color: #667eea;
}

input[type="number"]:disabled {
  background: #f7fafc;
  cursor: not-allowed;
}

small {
  color: #666;
  font-size: 12px;
}

/* Stripe Card Element Styling */
#card-element {
  padding: 12px;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  background: white;
  transition: border-color 0.2s;
}

#card-element:focus-within {
  border-color: #667eea;
}

.stripe-card-element {
  width: 100%;
}

/* Error Messages */
.error-message {
  color: #fa755a;
  font-size: 13px;
  margin-top: 4px;
}

/* Buttons */
.btn {
  padding: 14px 24px;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f7fafc;
  color: #32325d;
  margin-top: 12px;
}

.btn-secondary:hover {
  background: #edf2f7;
}

/* Alert Messages */
.alert {
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 24px;
}

.alert-success {
  background: #d4edda;
  border: 1px solid #c3e6cb;
  color: #155724;
}

.alert-error {
  background: #f8d7da;
  border: 1px solid #f5c6cb;
  color: #721c24;
}

.alert h3 {
  margin-bottom: 8px;
  font-size: 18px;
}

.alert p {
  margin-bottom: 12px;
  font-size: 14px;
  word-break: break-all;
}

/* Test Card Info */
.test-info {
  margin-top: 24px;
  padding: 16px;
  background: #f7fafc;
  border-radius: 6px;
  border-left: 4px solid #667eea;
}

.test-info p {
  margin-bottom: 8px;
  font-size: 13px;
  color: #4a5568;
}

.test-info ul {
  margin-left: 20px;
  margin-bottom: 8px;
  font-size: 13px;
  color: #4a5568;
}

.test-info li {
  margin-bottom: 4px;
}

.test-info small {
  color: #718096;
  font-size: 12px;
}
</style>
