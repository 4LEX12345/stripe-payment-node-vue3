# Stripe CLI Setup Guide

The Stripe CLI allows you to receive webhooks locally during development. This is essential for testing payment flows that happen asynchronously.

## Installation

### macOS
```bash
brew install stripe/stripe-cli/stripe
```

### Windows
1. Download the latest release from: https://github.com/stripe/stripe-cli/releases
2. Extract the ZIP file
3. Add `stripe.exe` to your PATH or use it directly

### Linux
```bash
# Download and install
wget https://github.com/stripe/stripe-cli/releases/latest/download/stripe_X.X.X_linux_x86_64.tar.gz
tar -xvf stripe_X.X.X_linux_x86_64.tar.gz
sudo mv stripe /usr/local/bin/
```

## Usage

### Step 1: Login
```bash
stripe login
```
This will open your browser to authenticate with Stripe.

### Step 2: Forward Webhooks to Local Server
```bash
stripe listen --forward-to localhost:3001/stripe/webhook
```

This command will:
- Listen for webhook events from Stripe
- Forward them to your local backend endpoint
- Display a **webhook signing secret** like: `whsec_xxxxxxxxxxxxx`

### Step 3: Copy Webhook Secret
Copy the webhook signing secret and add it to your `backend/.env` file:
```
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
```

### Step 4: Restart Backend
After adding the webhook secret, restart your backend server.

## Testing Webhooks

1. Make a test payment using the frontend
2. Check the terminal running `stripe listen` - you should see webhook events
3. Check your backend console - you should see webhook processing logs

## Common Commands

```bash
# Listen for webhooks
stripe listen --forward-to localhost:3001/stripe/webhook

# Trigger a test webhook event
stripe trigger payment_intent.succeeded

# See webhook event history
stripe events list

# View logs
stripe logs tail
```

## Troubleshooting

**Issue**: "Command not found: stripe"
- Solution: Make sure Stripe CLI is installed and in your PATH

**Issue**: "Webhook signature verification failed"
- Solution: Ensure the `STRIPE_WEBHOOK_SECRET` in your `.env` matches the one from `stripe listen`

**Issue**: "No webhooks received"
- Solution: Make sure `stripe listen` is running and pointing to the correct endpoint
