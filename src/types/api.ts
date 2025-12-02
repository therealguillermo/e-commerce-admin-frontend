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

export interface Showcase {
  id: string;
  tenantId: string;
  siteId: string;
  imageIds: string[];
  createdAt: number;
  updatedAt: number;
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
  totalCents: number; // Order total BEFORE Stripe fee (subtotal + tax + shipping - discount)
  stripeFeeCents: number | null; // Stripe fee if customer pays, null if tenant absorbs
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
  disabledReason: string | null;
  dueBy: number | null;
}

export interface FinanceBalanceEntry {
  currency: string;
  amount: number;
}

export interface FinanceBalances {
  pending: FinanceBalanceEntry[];
  available: FinanceBalanceEntry[];
  instantAvailable: FinanceBalanceEntry[];
}

export interface BalanceTransaction {
  id: string;
  amount: number;
  currency: string;
  type: string;
  created: number;
  description: string | null;
  fee: number | null;
  net: number | null;
}

export interface PayoutSummary {
  id: string;
  amount: number;
  currency: string;
  status: string;
  arrivalDate: number;
  created: number;
  method: 'standard' | 'instant' | null;
  description: string | null;
  statementDescriptor: string | null;
}

export interface FinanceSnapshot {
  fetchedAt: number;
  balances: FinanceBalances;
  payouts: PayoutSummary[];
  transactions: BalanceTransaction[];
}

export interface StripeAccountLastOnboarding {
  url: string;
  createdAt: number;
}

export interface StripeAccount {
  id: string;
  tenantId: string;
  stripeAccountId: string;
  status: 'pending' | 'active' | 'limited' | 'restricted' | 'review';
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  capabilities: Record<string, string>;
  requirements: StripeRequirementStatus;
  lastOnboarding: StripeAccountLastOnboarding | null;
  snapshotUpdatedAt: number | null;
  financeSnapshot: FinanceSnapshot | null;
  createdAt: number;
  updatedAt: number;
}

export interface StripeAccountResponse {
  account: StripeAccount;
}

export interface FinanceSnapshotResponse {
  snapshot: FinanceSnapshot;
  stale: boolean;
}

export interface StripeOnboardingLinkResponse {
  url: string;
  expiresAt: number;
  state: string;
  returnUrl: string;
  refreshUrl: string;
}

export interface CreateAccountRequest {
  email?: string;
  country?: string;
  businessType?: 'individual' | 'company';
  defaultCurrency?: string;
  metadata?: Record<string, string>;
  tosAcceptanceIp?: string;
}

export interface CreateOnboardingLinkRequest {
  returnUrl?: string;
  refreshUrl?: string;
  collect?: 'eventually_due' | 'currently_due';
}

export interface CreatePayoutRequest {
  amount: number;
  currency: string;
  method?: 'standard' | 'instant';
  statementDescriptor?: string;
  description?: string;
  metadata?: Record<string, string>;
}

export interface CreatePayoutResponse {
  payout: PayoutSummary;
  snapshot: FinanceSnapshot;
}

// Tax & Payment Settings types

export type TaxCalculationMethod = 'manual' | 'stripe_tax';
export type StripeFeeHandling = 'tenant_absorbs' | 'customer_pays';

export interface TenantTaxSettings {
  id: string;
  tenantId: string;
  enabledStates: string[]; // Array of 2-letter state codes
  taxCalculationMethod: TaxCalculationMethod;
  createdAt: number;
  updatedAt: number;
}

export interface TenantPaymentSettings {
  id: string;
  tenantId: string;
  stripeFeeHandling: StripeFeeHandling;
  createdAt: number;
  updatedAt: number;
}

export interface TaxSettingsResponse {
  settings: TenantTaxSettings;
}

export interface PaymentSettingsResponse {
  settings: TenantPaymentSettings;
}

export interface UpdateTaxSettingsRequest {
  enabledStates?: string[];
  taxCalculationMethod?: TaxCalculationMethod;
}

export interface UpdatePaymentSettingsRequest {
  stripeFeeHandling: StripeFeeHandling;
}

