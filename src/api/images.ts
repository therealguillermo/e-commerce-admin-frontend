import { apiClient } from './client';
import { config } from '@/lib/config';
import type { Image } from '@/types/api';

export interface UploadImageParams {
  tenantId: string;
  siteId: string;
  name?: string;
}

export interface ListImagesParams {
  tenantId: string;
  siteId?: string;
  limit?: number;
  offset?: number;
}

export const imagesApi = {
  /**
   * Upload an image file
   * @param file - The image file to upload
   * @param params - Upload parameters (tenantId, siteId, optional name)
   */
  upload: async (file: File, params: UploadImageParams): Promise<{ image: Image }> => {
    // Convert params to Record<string, string> for the upload method
    const queryParams: Record<string, string> = {
      tenantId: params.tenantId,
      siteId: params.siteId,
    };
    if (params.name) {
      queryParams.name = params.name;
    }
    return apiClient.upload<{ image: Image }>('/api/images', file, queryParams);
  },

  /**
   * List images for a tenant/site
   */
  list: async (params: ListImagesParams): Promise<{ images: Image[] }> => {
    const queryParams: Record<string, string | number | boolean | undefined> = {
      tenantId: params.tenantId,
      siteId: params.siteId,
      limit: params.limit,
      offset: params.offset,
    };
    return apiClient.get<{ images: Image[] }>('/api/images', {
      params: queryParams,
    });
  },

  /**
   * Get the URL for displaying a raw image
   * This returns the API endpoint URL that serves the image bytes
   */
  getImageUrl: (imageId: string): string => {
    const baseUrl = config.apiBaseUrl;
    // Remove trailing slash if present
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    return `${cleanBaseUrl}/api/images/raw/${imageId}`;
  },
};
