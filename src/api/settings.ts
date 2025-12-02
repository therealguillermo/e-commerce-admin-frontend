import { apiClient } from '@/api/client';
import type {
  TaxSettingsResponse,
  PaymentSettingsResponse,
  UpdateTaxSettingsRequest,
  UpdatePaymentSettingsRequest,
} from '@/types/api';

export const settingsApi = {
  getTaxSettings: async (tenantId: string): Promise<TaxSettingsResponse> => {
    try {
      return await apiClient.get<TaxSettingsResponse>(`/api/tenants/${tenantId}/tax-settings`);
    } catch (error) {
      // Handle 404 - settings don't exist yet, create with backend defaults
      if (error instanceof Error && (error.message.includes('404') || error.message.includes('not found'))) {
        // Call PUT with empty body to create settings using backend defaults
        // This ensures we get the actual backend default, not a frontend guess
        return await apiClient.put<TaxSettingsResponse>(`/api/tenants/${tenantId}/tax-settings`, {});
      }
      throw error;
    }
  },

  updateTaxSettings: (tenantId: string, body: UpdateTaxSettingsRequest) =>
    apiClient.put<TaxSettingsResponse>(`/api/tenants/${tenantId}/tax-settings`, body),

  getPaymentSettings: async (tenantId: string): Promise<PaymentSettingsResponse> => {
    try {
      return await apiClient.get<PaymentSettingsResponse>(`/api/tenants/${tenantId}/payment-settings`);
    } catch (error) {
      // Handle 404 - settings don't exist yet, create with backend defaults
      if (error instanceof Error && (error.message.includes('404') || error.message.includes('not found'))) {
        // Call PUT with empty body to create settings using backend defaults
        // This ensures we get the actual backend default, not a frontend guess
        return await apiClient.put<PaymentSettingsResponse>(`/api/tenants/${tenantId}/payment-settings`, {});
      }
      throw error;
    }
  },

  updatePaymentSettings: (tenantId: string, body: UpdatePaymentSettingsRequest) =>
    apiClient.put<PaymentSettingsResponse>(`/api/tenants/${tenantId}/payment-settings`, body),
};

