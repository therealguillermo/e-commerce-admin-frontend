import { apiClient } from './client';

// Inventory type matching API documentation
export interface Inventory {
  id: string;
  tenantId: string;
  siteId: string;
  productId: string;
  quantity: number; // -1 = unlimited
  safetyStock: number;
}

export interface CreateInventoryRequest {
  productId: string;
  siteId: string;
  quantity: number; // >= -1, where -1 = unlimited
  safetyStock?: number; // Optional, defaults to 0
}

export interface UpdateInventoryRequest {
  quantity?: number; // >= -1, where -1 = unlimited
  safetyStock?: number; // >= 0
}

export interface InventoryResponse {
  inventory: Inventory;
}

export interface InventoriesResponse {
  inventories: Inventory[];
  total?: number;
}

export interface GetInventoryParams {
  siteId?: string;
  productId?: string;
  limit?: number;
  offset?: number;
}

export const inventoryApi = {
  // Get all inventory records (optionally filtered by siteId, productId)
  list: async (params?: GetInventoryParams): Promise<InventoriesResponse> => {
    const queryParams: Record<string, string | number | boolean | undefined> = {};
    if (params?.siteId) queryParams.siteId = params.siteId;
    if (params?.productId) queryParams.productId = params.productId;
    if (params?.limit) queryParams.limit = params.limit;
    if (params?.offset) queryParams.offset = params.offset;
    
    return apiClient.get<InventoriesResponse>('/api/inventory', {
      params: queryParams,
    });
  },

  // Get inventory for a specific product
  get: async (productId: string): Promise<InventoryResponse> => {
    return apiClient.get<InventoryResponse>(`/api/inventory/${productId}`);
  },

  // Create a new inventory record
  create: async (data: CreateInventoryRequest): Promise<InventoryResponse> => {
    return apiClient.post<InventoryResponse>('/api/inventory', data);
  },

  // Update inventory for a product
  update: async (productId: string, data: UpdateInventoryRequest): Promise<InventoryResponse> => {
    return apiClient.put<InventoryResponse>(`/api/inventory/${productId}`, data);
  },
};

