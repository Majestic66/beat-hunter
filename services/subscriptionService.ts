// Mocked subscription service scaffolding — ready to plug Stripe later.
// Do NOT install Stripe here. These functions return mocked responses
// that the UI can use; later replace implementations with real Stripe calls.

export async function createCheckoutSession(tier: 'premium' | string, priceCents: number) {
  // Placeholder: in production this would call your backend which creates a Stripe Checkout Session
  return {
    sessionId: `mock_session_${Date.now()}`,
    url: `https://checkout.mock/${tier}/${Date.now()}`
  };
}

export async function verifySession(sessionId: string) {
  // Placeholder verification (would call backend to verify Stripe session/webhook)
  return {
    valid: true,
    sessionId,
    customerId: `mock_cust_${Date.now()}`
  };
}

export default {
  createCheckoutSession,
  verifySession
};
