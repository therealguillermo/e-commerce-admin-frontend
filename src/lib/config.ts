const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';
const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

export const config = {
  apiBaseUrl: API_BASE_URL,
  isDevelopment: import.meta.env.DEV,
  stripePublishableKey: STRIPE_PUBLISHABLE_KEY,
} as const;

