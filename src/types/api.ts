// API Types matching backend schemas
// These should match the types from backend src/lib/validation/schemas.ts

export interface User {
  id: string;
  tenantId: string;
  email: string;
  role: 'owner' | 'admin' | 'staff';
  createdAt: number;
}

export interface Tenant {
  id: string;
  name: string;
  createdAt: number;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  tenant: Tenant;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  tenantName: string;
  email: string;
  password: string;
}

export interface Site {
  id: string;
  tenantId: string;
  slug: string;
  title?: string | null;
  url?: string | null;
  createdAt: number;
}

export interface Category {
  id: string;
  tenantId: string;
  siteId: string;
  slug: string;
  name: string;
  parentId?: string | null;
}

export interface Product {
  id: string;
  tenantId: string;
  siteId: string;
  categoryId: string;
  slug: string;
  title: string;
  description?: string | null;
  status: 'draft' | 'active' | 'archived';
  mainImageId?: string | null;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface Image {
  id: string;
  tenantId: string;
  siteId: string;
  r2Key: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  createdAt: number;
}

export interface ApiError {
  error: string;
  details?: string;
}

