const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

export const config = {
  apiBaseUrl: API_BASE_URL,
  isDevelopment: import.meta.env.DEV,
} as const;

