// API Types matching backend schemas
// These should match the types from backend src/lib/validation/schemas.ts

export interface User {
  id: string;
  tenantId: string;
  email: string;
  role: 'owner' | 'admin' | 'staff';
  createdAt: number;
}

export interface Tenant {
  id: string;
  name: string;
  createdAt: number;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  tenant: Tenant;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  tenantName: string;
  email: string;
  password: string;
}

export interface Site {
  id: string;
  tenantId: string;
  slug: string;
  title?: string | null;
  url?: string | null;
  createdAt: number;
}

export interface Category {
  id: string;
  tenantId: string;
  siteId: string;
  slug: string;
  name: string;
  parentId?: string | null;
}

export interface Product {
  id: string;
  tenantId: string;
  siteId: string;
  categoryId: string;
  slug: string;
  title: string;
  description?: string | null;
  status: 'draft' | 'active' | 'archived';
  mainImageId?: string | null;
  priceAmountCents: number;
  currencyCode: string;
  sku: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface Image {
  id: string;
  tenantId: string;
  siteId: string;
  r2Key: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  createdAt: number;
}

export interface ApiError {
  error: string;
  details?: string;
}

export interface Address {
  street: string;
  street2?: string; // Optional: Apartment, suite, etc.
  city: string;
  state: string;
  zip: string;
  country: string; // 2-3 character ISO code
}

export interface Order {
  id: string;
  tenantId: string;
  siteId: string;
  userId: string | null;
  orderNumber: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  paymentStatus: 'pending' | 'succeeded' | 'failed' | 'refunded' | 'unpaid' | null;
  currencyCode: string;
  subtotalCents: number;
  taxCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  customerEmail: string;
  customerName: string;
  shippingAddress: Address;
  billingAddress: Address;
  notes: string | null;
  stripePaymentIntentId: string | null;
  createdAt: number;
  updatedAt: number;
  cancelledAt: number | null;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productTitle: string;
  quantity: number;
  unitPriceCents: number;
  totalPriceCents: number;
}

export interface PaymentIntent {
  id: string;
  clientSecret: string;
}

// Finance / Stripe Connect types

export interface StripeRequirementStatus {
  currentlyDue: string[];
  eventuallyDue: string[];
  pastDue: string[];
  pendingVerification: string[];
}

export interface FinanceBalanceEntry {
  currency: string;
  amount: number;
}

export interface FinanceBalances {
  available: FinanceBalanceEntry[];
  pending: FinanceBalanceEntry[];
  instant?: FinanceBalanceEntry[];
}

export interface BalanceTransaction {
  id: string;
  amount: number;
  currency: string;
  type: string;
  created: number;
  description?: string | null;
  net: number;
  reportingCategory?: string | null;
  source?: string | null;
}

export interface PayoutSummary {
  id: string;
  amount: number;
  currency: string;
  arrivalDate: number;
  status: string;
  method: string;
  description?: string | null;
  statementDescriptor?: string | null;
}

export interface FinanceSnapshot {
  balances: FinanceBalances;
  payouts: PayoutSummary[];
  balanceTransactions: BalanceTransaction[];
  retrievedAt: number;
}

export interface StripeAccount {
  id: string;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  requirements: StripeRequirementStatus;
  lastOnboarding?: number | null;
  financeSnapshot?: FinanceSnapshot | null;
}

export interface StripeAccountResponse {
  account: StripeAccount;
}

export interface FinanceSnapshotResponse {
  snapshot: FinanceSnapshot;
}

export interface StripeOnboardingLinkResponse {
  url: string;
  state: string;
  expiresAt: number;
  returnUrl: string;
  refreshUrl: string;
}

export interface CreatePayoutRequest {
  amount: number;
  currency: string;
  method?: string;
  statementDescriptor?: string;
  description?: string;
  metadata?: Record<string, string>;
}

export interface CreatePayoutResponse {
  payout: PayoutSummary;
  snapshot: FinanceSnapshot;
}

