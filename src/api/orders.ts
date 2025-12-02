import { apiClient } from './client';
import type { Order, OrderItem, Address, PaymentIntent } from '@/types/api';

export interface CreateOrderRequest {
  siteId: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: Address;
  billingAddress: Address;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  taxCents?: number;
  shippingCents?: number;
  discountCents?: number;
  currencyCode?: string;
  notes?: string;
}

export interface CreateOrderResponse {
  order: Order;
  paymentTotalCents: number; // Final payment amount (totalCents + stripeFeeCents if customer pays)
  paymentIntent?: PaymentIntent;
}

export interface GetOrderResponse {
  order: Order;
  items: OrderItem[];
}

export interface ListOrdersParams {
  siteId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export interface ListOrdersResponse {
  orders: Order[];
  total?: number;
  limit?: number;
  offset?: number;
}

export interface UpdateOrderStatusRequest {
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  notes?: string; // Optional: Status update notes
}

export interface CancelOrderRequest {
  reason?: string; // Optional: Cancellation reason
}

export interface ConfirmPaymentRequest {
  paymentIntentId: string;
}

export const ordersApi = {
  create: async (data: CreateOrderRequest): Promise<CreateOrderResponse> => {
    return apiClient.post<CreateOrderResponse>('/api/orders', data);
  },

  get: async (id: string): Promise<GetOrderResponse> => {
    return apiClient.get<GetOrderResponse>(`/api/orders/${id}`);
  },

  list: async (params?: ListOrdersParams): Promise<ListOrdersResponse> => {
    return apiClient.get<ListOrdersResponse>('/api/orders', {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  updateStatus: async (
    id: string,
    data: UpdateOrderStatusRequest
  ): Promise<{ order: Order }> => {
    return apiClient.put<{ order: Order }>(`/api/orders/${id}/status`, data);
  },

  cancel: async (id: string, data?: CancelOrderRequest): Promise<{ order: Order; message?: string }> => {
    return apiClient.post<{ order: Order; message?: string }>(`/api/orders/${id}/cancel`, data);
  },

  confirmPayment: async (
    id: string,
    paymentIntentId: string
  ): Promise<{ order: Order; message: string }> => {
    return apiClient.post<{ order: Order; message: string }>(
      `/api/orders/${id}/payments/confirm`,
      { paymentIntentId }
    );
  },
};

