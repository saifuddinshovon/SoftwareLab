// Frontend Stripe config (publishable key only).
// Never place your Stripe secret key in frontend code.
export const STRIPE_PUBLISHABLE_KEY = "pk_test_51SuG1QDh0uKTGDpvKSBo7AVOnHG17FTyREz7RgP5DIgRikC10IoRrJpDsVBisnxSkQAl7ZK3kXYY1uWRvpM6GGLC00TLAW6RgW";

// Backend endpoint that creates a Checkout Session and returns { sessionId }.
// Example: https://us-central1-your-project.cloudfunctions.net/createCheckoutSession
export const STRIPE_CHECKOUT_ENDPOINT = "http://localhost:4242/checkout";
