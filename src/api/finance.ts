import { apiClient } from '@/api/client';
import type {
  CreateAccountRequest,
  CreateOnboardingLinkRequest,
  CreatePayoutRequest,
  CreatePayoutResponse,
  FinanceSnapshotResponse,
  StripeAccountResponse,
  StripeOnboardingLinkResponse,
} from '@/types/api';

export const financeApi = {
  ensureAccount: (tenantId: string, body?: CreateAccountRequest) =>
    apiClient.post<StripeAccountResponse>(`/api/finance/tenants/${tenantId}/account`, body),

  getAccount: (tenantId: string, refresh?: boolean) =>
    apiClient.get<StripeAccountResponse>(`/api/finance/tenants/${tenantId}/account`, {
      params: { refresh },
    }),

  getFinancials: (tenantId: string, forceRefresh?: boolean) =>
    apiClient.get<FinanceSnapshotResponse>(`/api/finance/tenants/${tenantId}/financials`, {
      params: { forceRefresh },
    }),

  createOnboardingLink: (tenantId: string, body?: CreateOnboardingLinkRequest) =>
    apiClient.post<StripeOnboardingLinkResponse>(
      `/api/finance/tenants/${tenantId}/account/onboarding-link`,
      body
    ),

  createPayout: (tenantId: string, payload: CreatePayoutRequest) =>
    apiClient.post<CreatePayoutResponse>(`/api/finance/tenants/${tenantId}/payouts`, payload),
};


