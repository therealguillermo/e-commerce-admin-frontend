import { apiClient } from './client';
import type { AuthResponse, LoginRequest, RegisterRequest, User, Tenant } from '@/types/api';

export const authApi = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    return apiClient.post<AuthResponse>('/api/auth/login', data);
  },

  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    return apiClient.post<AuthResponse>('/api/tenants/register', data);
  },

  refresh: async (refreshToken: string): Promise<AuthResponse> => {
    return apiClient.post<AuthResponse>('/api/auth/refresh', { refreshToken });
  },

  getMe: async (): Promise<{ user: User; tenant: Tenant }> => {
    return apiClient.get<{ user: User; tenant: Tenant }>('/api/auth/me');
  },

  logout: async (): Promise<{ message: string }> => {
    return apiClient.post<{ message: string }>('/api/auth/logout');
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }): Promise<{ message: string }> => {
    return apiClient.post<{ message: string }>('/api/auth/change-password', data);
  },
};

