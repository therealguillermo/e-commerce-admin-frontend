import { config } from '@/lib/config';
import { useAuthStore } from '@/stores/auth';
import type { ApiError } from '@/types/api';

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

class ApiClient {
  private baseURL: string;

  constructor() {
    this.baseURL = config.apiBaseUrl;
  }

  private async refreshToken(): Promise<boolean> {
    const { refreshToken, setTokens } = useAuthStore.getState();
    
    if (!refreshToken) {
      return false;
    }

    try {
      const response = await fetch(`${this.baseURL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      setTokens(data.accessToken, data.refreshToken);
      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }

  private buildURL(path: string, params?: Record<string, string | number | boolean | undefined>): string {
    const url = new URL(path, this.baseURL);
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }
    
    return url.toString();
  }

  private async request<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { accessToken, logout } = useAuthStore.getState();
    
    const { params, ...fetchOptions } = options;
    const url = this.buildURL(path, params);

    const headers: Record<string, string> = {
      ...(fetchOptions.headers as Record<string, string> || {}),
    };

    // Only set Content-Type if there's a body
    if (fetchOptions.body !== undefined && fetchOptions.body !== null) {
      headers['Content-Type'] = 'application/json';
    }

    // Add auth token if available
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    try {
      let response = await fetch(url, {
        ...fetchOptions,
        headers: headers as HeadersInit,
      });

      // Handle 401 - try to refresh token and retry
      if (response.status === 401 && accessToken) {
        const refreshed = await this.refreshToken();
        
        if (refreshed) {
          // Retry with new token
          const newToken = useAuthStore.getState().accessToken;
          headers['Authorization'] = `Bearer ${newToken}`;
          response = await fetch(url, {
            ...fetchOptions,
            headers: headers as HeadersInit,
          });
        } else {
          // Refresh failed, logout
          logout();
          throw new Error('Session expired. Please login again.');
        }
      }

      // Handle errors
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData: ApiError = await response.json();
          errorMessage = errorData.error || errorData.details || errorMessage;
        } catch {
          // If response is not JSON, use status text
        }
        throw new Error(errorMessage);
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      
      return {} as T;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Network error occurred');
    }
  }

  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  async post<T>(path: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(path: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }

  // Special method for file uploads (multipart/form-data)
  async upload<T>(
    path: string,
    file: File,
    params?: Record<string, string>
  ): Promise<T> {
    const { accessToken, logout } = useAuthStore.getState();
    
    const url = this.buildURL(path, params);
    
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {};
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    try {
      let response = await fetch(url, {
        method: 'POST',
        headers: headers as HeadersInit,
        body: formData,
      });

      // Handle 401 - try to refresh token and retry
      if (response.status === 401 && accessToken) {
        const refreshed = await this.refreshToken();
        
        if (refreshed) {
          const newToken = useAuthStore.getState().accessToken;
          headers['Authorization'] = `Bearer ${newToken}`;
          response = await fetch(url, {
            method: 'POST',
            headers: headers as HeadersInit,
            body: formData,
          });
        } else {
          logout();
          throw new Error('Session expired. Please login again.');
        }
      }

      if (!response.ok) {
        const errorData: ApiError = await response.json().catch(() => ({
          error: `HTTP ${response.status}: ${response.statusText}`,
        }));
        throw new Error(errorData.error || 'An error occurred');
      }

      return await response.json();
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Network error occurred');
    }
  }
}

export const apiClient = new ApiClient();

