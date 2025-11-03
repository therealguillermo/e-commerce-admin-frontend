import { apiClient } from './client';
import type { Site } from '@/types/api';

export interface CreateSiteRequest {
  slug: string;
  title?: string;
  url?: string;
}

export interface UpdateSiteRequest {
  slug?: string;
  title?: string | null;
  url?: string | null;
}

export const sitesApi = {
  list: async (): Promise<{ sites: Site[] }> => {
    return apiClient.get<{ sites: Site[] }>('/api/sites');
  },

  get: async (id: string): Promise<{ site: Site }> => {
    return apiClient.get<{ site: Site }>(`/api/sites/${id}`);
  },

  create: async (data: CreateSiteRequest): Promise<{ site: Site }> => {
    return apiClient.post<{ site: Site }>('/api/sites', data);
  },

  update: async (id: string, data: UpdateSiteRequest): Promise<{ site: Site }> => {
    return apiClient.put<{ site: Site }>(`/api/sites/${id}`, data);
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return apiClient.delete<{ message: string }>(`/api/sites/${id}`);
  },
};

