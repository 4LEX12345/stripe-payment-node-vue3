# Stripe Test Cards

Use these test card numbers when testing payments in test mode.

## ✅ Successful Payments

### Standard Visa
- **Card Number**: `4242 4242 4242 4242`
- **Result**: Payment succeeds immediately

### Visa (Debit)
- **Card Number**: `4000 0566 5566 5556`
- **Result**: Payment succeeds immediately

### Mastercard
- **Card Number**: `5555 5555 5555 4444`
- **Result**: Payment succeeds immediately

## ❌ Declined Payments

### Card Declined (Generic)
- **Card Number**: `4000 0000 0000 0002`
- **Result**: Generic decline - "Your card was declined."

### Insufficient Funds
- **Card Number**: `4000 0000 0000 9995`
- **Result**: "Your card has insufficient funds."

### Lost Card
- **Card Number**: `4000 0000 0000 9987`
- **Result**: "Your card was declined."

### Stolen Card
- **Card Number**: `4000 0000 0000 9979`
- **Result**: "Your card was declined."

### Expired Card
- **Card Number**: `4000 0000 0000 0069`
- **Result**: "Your card has expired."

### Incorrect CVC
- **Card Number**: `4000 0000 0000 0127`
- **Result**: "Your card's security code is incorrect."

### Processing Error
- **Card Number**: `4000 0000 0000 0119`
- **Result**: "An error occurred while processing your card. Try again in a little bit."

## ⚠️ 3D Secure (Authentication Required)

### 3D Secure Required (Success after authentication)
- **Card Number**: `4000 0027 6000 3184`
- **Result**: Opens 3D Secure authentication modal
- **Authentication**: Use any authentication code

### 3D Secure Required (Declined after authentication)
- **Card Number**: `4000 0082 6000 3178`
- **Result**: Opens 3D Secure authentication modal, then declines

## 🔄 Special Scenarios

### Always Succeeds (No matter what)
- **Card Number**: `4242 4242 4242 4242`
- **Result**: Always succeeds (best for testing success flows)

### Always Declines (No matter what)
- **Card Number**: `4000 0000 0000 0002`
- **Result**: Always declines (best for testing error handling)

## 📝 Card Details (Use for all test cards)

- **Expiry Date**: Any future date (e.g., `12/34`)
- **CVC**: Any 3 digits (e.g., `123`)
- **ZIP/Postal Code**: Any valid code (e.g., `12345`)

## 💡 Testing Tips

1. **Test Success Flow**: Use `4242 4242 4242 4242`
2. **Test Error Handling**: Use `4000 0000 0000 0002` (declined) or `4000 0000 0000 9995` (insufficient funds)
3. **Test 3D Secure**: Use `4000 0027 6000 3184` to see authentication flow
4. **Test Form Validation**: Try submitting with invalid card numbers, expired dates, etc.

## 🔗 More Test Cards

For a complete list, see: https://stripe.com/docs/testing#cards
