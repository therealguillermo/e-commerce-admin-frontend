import { apiClient } from './client';
import { config } from '@/lib/config';

// SiteConfig types based on the implementation guide
export interface SiteConfig {
  version: number;
  theme?: 'light' | 'dark' | 'minimal' | 'bold';
  colors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    background?: string;
    foreground?: string;
  };
  typography?: {
    headingFont?: string;
    bodyFont?: string;
    baseFontSize?: 'sm' | 'md' | 'lg';
  };
  header?: any;
  footer?: any;
  pages?: any[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: number;
}

export interface ChatRequest {
  prompt: string;
  conversationHistory?: ChatMessage[];
}

export interface ChatResponse {
  config: SiteConfig;
  message: string;
  reasoning?: string;
}

export interface ConfigResponse {
  config: SiteConfig;
}

export const builderApi = {
  /**
   * Get site configuration
   */
  getConfig: async (siteId: string): Promise<ConfigResponse> => {
    return apiClient.get<ConfigResponse>(`/api/sites/${siteId}/config`);
  },

  /**
   * Update site configuration
   */
  updateConfig: async (siteId: string, config: SiteConfig): Promise<ConfigResponse> => {
    return apiClient.put<ConfigResponse>(`/api/sites/${siteId}/config`, config);
  },

  /**
   * Send chat message to AI builder
   */
  chat: async (siteId: string, request: ChatRequest): Promise<ChatResponse> => {
    return apiClient.post<ChatResponse>(`/api/sites/${siteId}/builder/chat`, request);
  },

  /**
   * Get SSE URL for live preview
   */
  getPreviewUrl: (siteId: string, token: string): string => {
    const baseUrl = config.apiBaseUrl.replace(/\/$/, '');
    return `${baseUrl}/api/sites/${siteId}/builder/preview?token=${token}`;
  },
};

