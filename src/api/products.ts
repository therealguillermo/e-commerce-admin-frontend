import { apiClient } from './client';
import type { Product } from '@/types/api';

export interface CreateProductRequest {
  siteId: string;
  slug: string;
  title: string;
  description?: string;
  status?: 'draft' | 'active' | 'archived';
  categoryId?: string;
  mainImageId?: string | null;
  priceAmountCents: number;
  currencyCode?: string;
  sku: string;
  initialQuantity?: number;
}

export interface UpdateProductRequest {
  slug?: string;
  title?: string;
  description?: string | null;
  status?: 'draft' | 'active' | 'archived';
  categoryId?: string;
  mainImageId?: string | null;
  priceAmountCents?: number;
  currencyCode?: string;
  sku?: string;
  quantity?: number | null; // null means unlimited
}

export interface GetProductsParams {
  tenantId: string;
  siteId?: string;
  categoryId?: string;
  limit?: number;
  offset?: number;
}

export const productsApi = {
  list: async (params: GetProductsParams): Promise<{ products: Product[] }> => {
    // Convert params to the format expected by apiClient
    const queryParams: Record<string, string | number | boolean | undefined> = {
      tenantId: params.tenantId,
      siteId: params.siteId,
      categoryId: params.categoryId,
      limit: params.limit,
      offset: params.offset,
    };
    return apiClient.get<{ products: Product[] }>('/api/products', {
      params: queryParams,
    });
  },

  get: async (id: string): Promise<{ product: Product }> => {
    return apiClient.get<{ product: Product }>(`/api/products/${id}`);
  },

  create: async (data: CreateProductRequest): Promise<{ product: Product }> => {
    return apiClient.post<{ product: Product }>('/api/products', data);
  },

  update: async (id: string, data: UpdateProductRequest): Promise<{ product: Product }> => {
    return apiClient.put<{ product: Product }>(`/api/products/${id}`, data);
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return apiClient.delete<{ message: string }>(`/api/products/${id}`);
  },
};

