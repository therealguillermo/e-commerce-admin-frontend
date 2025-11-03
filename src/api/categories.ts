import { apiClient } from './client';
import type { Category } from '@/types/api';

export interface CreateCategoryRequest {
  siteId: string;
  slug: string;
  name: string;
  parentId?: string;
}

export interface UpdateCategoryRequest {
  slug?: string;
  name?: string;
  parentId?: string | null;
}

export const categoriesApi = {
  list: async (siteId: string): Promise<{ categories: Category[] }> => {
    return apiClient.get<{ categories: Category[] }>('/api/categories', {
      params: { siteId },
    });
  },

  get: async (id: string): Promise<{ category: Category }> => {
    return apiClient.get<{ category: Category }>(`/api/categories/${id}`);
  },

  getHierarchy: async (siteId: string): Promise<{ categories: Category[] }> => {
    return apiClient.get<{ categories: Category[] }>(`/api/categories/hierarchy/${siteId}`);
  },

  create: async (data: CreateCategoryRequest): Promise<{ category: Category }> => {
    return apiClient.post<{ category: Category }>('/api/categories', data);
  },

  update: async (id: string, data: UpdateCategoryRequest): Promise<{ category: Category }> => {
    return apiClient.put<{ category: Category }>(`/api/categories/${id}`, data);
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return apiClient.delete<{ message: string }>(`/api/categories/${id}`);
  },
};

