import { apiClient } from './client';
import type { Showcase } from '@/types/api';

export interface CreateShowcaseRequest {
  siteId: string;
  imageIds?: string[];
}

export interface UpdateShowcaseRequest {
  imageIds?: string[];
}

export const showcasesApi = {
  /**
   * Get showcase by site ID
   */
  getBySiteId: async (siteId: string): Promise<{ showcase: Showcase }> => {
    return apiClient.get<{ showcase: Showcase }>('/api/showcases', {
      params: { siteId },
    });
  },

  /**
   * Get showcase by ID
   */
  get: async (id: string): Promise<{ showcase: Showcase }> => {
    return apiClient.get<{ showcase: Showcase }>(`/api/showcases/${id}`);
  },

  /**
   * Create a new showcase
   */
  create: async (data: CreateShowcaseRequest): Promise<{ showcase: Showcase }> => {
    return apiClient.post<{ showcase: Showcase }>('/api/showcases', data);
  },

  /**
   * Update an existing showcase
   */
  update: async (id: string, data: UpdateShowcaseRequest): Promise<{ showcase: Showcase }> => {
    return apiClient.put<{ showcase: Showcase }>(`/api/showcases/${id}`, data);
  },

  /**
   * Delete a showcase
   */
  delete: async (id: string): Promise<{ message: string }> => {
    return apiClient.delete<{ message: string }>(`/api/showcases/${id}`);
  },
};

