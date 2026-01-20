# Frontend Environment Variables Setup

Create a `.env.local` file in the `frontend/` directory with the following variables:

```env
# Stripe Publishable Key (safe to expose in frontend)
# Get from: https://dashboard.stripe.com/test/apikeys
# Starts with pk_test_ for test mode
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here

# Backend API URL
VITE_API_BASE_URL=http://localhost:3001
```

## How to Get These Values

### VITE_STRIPE_PUBLISHABLE_KEY
1. Go to https://dashboard.stripe.com/test/apikeys
2. Copy the "Publishable key" (starts with `pk_test_`)

### VITE_API_BASE_URL
- Use `http://localhost:3001` for local development
- Update to your backend URL when deploying

## Important Notes

- Vite automatically loads `.env.local` files
- Variables must start with `VITE_` to be exposed to the frontend
- Never commit `.env.local` to Git (it's in `.gitignore`)
