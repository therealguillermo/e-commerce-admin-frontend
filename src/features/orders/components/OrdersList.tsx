import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/api/orders';
import type { Order, OrderItem } from '@/types/api';
import { format } from 'date-fns';

interface OrdersListProps {
  siteId: string;
}

export default function OrdersList({ siteId }: OrdersListProps) {
  const queryClient = useQueryClient();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [limit] = useState(50);
  const [offset, setOffset] = useState(0);

  // Fetch orders
  const { data: ordersData, isLoading, error } = useQuery({
    queryKey: ['orders', siteId, statusFilter, limit, offset],
    queryFn: () =>
      ordersApi.list({
        siteId,
        status: statusFilter || undefined,
        limit,
        offset,
      }),
    enabled: !!siteId,
  });

  // Fetch order details if selected
  const { data: orderDetails, isLoading: isLoadingOrderDetails } = useQuery({
    queryKey: ['orders', selectedOrder?.id],
    queryFn: () => ordersApi.get(selectedOrder!.id),
    enabled: !!selectedOrder?.id,
  });

  // Update order status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: Order['status']; notes?: string }) =>
      ordersApi.updateStatus(id, { status, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (selectedOrder) {
        queryClient.invalidateQueries({ queryKey: ['orders', selectedOrder.id] });
        // Refresh selected order
        setSelectedOrder(null);
      }
    },
  });

  // Cancel order mutation
  const cancelOrderMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => 
      ordersApi.cancel(id, reason ? { reason } : undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (selectedOrder) {
        queryClient.invalidateQueries({ queryKey: ['orders', selectedOrder.id] });
        setSelectedOrder(null);
      }
    },
  });

  // Confirm payment mutation
  const confirmPaymentMutation = useMutation({
    mutationFn: ({ orderId, paymentIntentId }: { orderId: string; paymentIntentId: string }) =>
      ordersApi.confirmPayment(orderId, paymentIntentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (selectedOrder) {
        queryClient.invalidateQueries({ queryKey: ['orders', selectedOrder.id] });
        // Refresh the selected order to show updated payment status
        queryClient.invalidateQueries({ queryKey: ['orders', selectedOrder.id] });
      }
    },
  });

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'refunded':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusColor = (status: Order['paymentStatus']) => {
    switch (status) {
      case 'succeeded':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-orange-100 text-orange-800';
      case 'unpaid':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
        Loading orders...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center text-red-600">
        Error loading orders: {error instanceof Error ? error.message : 'Unknown error'}
      </div>
    );
  }

  const orders = ordersData?.orders || [];
  const total = ordersData?.total || 0;

  return (
    <div className="space-y-6">
      {/* Filters and Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Orders</h2>
          <div className="flex items-center gap-4">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setOffset(0);
              }}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
            <span className="text-sm text-gray-500">
              {total} total order{total !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Orders Table */}
        {orders.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No orders found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{order.orderNumber}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{order.customerName}</div>
                      <div className="text-sm text-gray-500">{order.customerEmail}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        ${(order.totalCents / 100).toFixed(2)} {order.currencyCode}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getPaymentStatusColor(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {format(new Date(order.createdAt * 1000), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {total > limit && (
          <div className="mt-4 flex justify-between items-center">
            <button
              onClick={() => setOffset(Math.max(0, offset - limit))}
              disabled={offset === 0}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-500">
              Showing {offset + 1} to {Math.min(offset + limit, total)} of {total}
            </span>
            <button
              onClick={() => setOffset(offset + limit)}
              disabled={offset + limit >= total}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900">
                    Order {selectedOrder.orderNumber}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Created: {format(new Date(selectedOrder.createdAt * 1000), 'PPpp')}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* Order Summary */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Status</p>
                  <p className="font-medium capitalize mt-1">{selectedOrder.status}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Payment Status</p>
                  <p className="font-medium capitalize mt-1">{selectedOrder.paymentStatus}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Total</p>
                  <p className="font-medium text-lg mt-1">
                    ${(selectedOrder.totalCents / 100).toFixed(2)} {selectedOrder.currencyCode}
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Customer</p>
                  <p className="font-medium mt-1">{selectedOrder.customerName}</p>
                  <p className="text-sm text-gray-500">{selectedOrder.customerEmail}</p>
                </div>
              </div>

              {/* Order Items */}
              {isLoadingOrderDetails ? (
                <div className="text-center py-8 text-gray-500">Loading order items...</div>
              ) : orderDetails?.items && orderDetails.items.length > 0 ? (
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Order Items</h3>
                  <div className="border border-gray-200 rounded-lg divide-y">
                    {orderDetails.items.map((item: OrderItem) => (
                      <div key={item.id} className="p-4 flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">{item.productTitle}</p>
                          <p className="text-sm text-gray-500">
                            ${(item.unitPriceCents / 100).toFixed(2)} × {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium text-gray-900">
                          ${(item.totalPriceCents / 100).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Order Totals */}
              <div className="mb-6">
                <div className="border-t border-gray-200 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Subtotal</span>
                    <span className="text-gray-900">
                      ${(selectedOrder.subtotalCents / 100).toFixed(2)}
                    </span>
                  </div>
                  {selectedOrder.taxCents > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Tax</span>
                      <span className="text-gray-900">
                        ${(selectedOrder.taxCents / 100).toFixed(2)}
                      </span>
                    </div>
                  )}
                  {selectedOrder.shippingCents > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Shipping</span>
                      <span className="text-gray-900">
                        ${(selectedOrder.shippingCents / 100).toFixed(2)}
                      </span>
                    </div>
                  )}
                  {selectedOrder.discountCents > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Discount</span>
                      <span className="text-gray-900">
                        -${(selectedOrder.discountCents / 100).toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold border-t border-gray-200 pt-2">
                    <span>Total</span>
                    <span>
                      ${(selectedOrder.totalCents / 100).toFixed(2)} {selectedOrder.currencyCode}
                    </span>
                  </div>
                </div>
              </div>

              {/* Addresses */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Shipping Address</h3>
                  <div className="text-sm text-gray-600">
                    <p>{selectedOrder.customerName}</p>
                    <p>{selectedOrder.shippingAddress.street}</p>
                    <p>
                      {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state}{' '}
                      {selectedOrder.shippingAddress.zip}
                    </p>
                    <p>{selectedOrder.shippingAddress.country}</p>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Billing Address</h3>
                  <div className="text-sm text-gray-600">
                    <p>{selectedOrder.customerName}</p>
                    <p>{selectedOrder.billingAddress.street}</p>
                    <p>
                      {selectedOrder.billingAddress.city}, {selectedOrder.billingAddress.state}{' '}
                      {selectedOrder.billingAddress.zip}
                    </p>
                    <p>{selectedOrder.billingAddress.country}</p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {selectedOrder.notes && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Notes</h3>
                  <p className="text-sm text-gray-600">{selectedOrder.notes}</p>
                </div>
              )}

              {/* Payment Actions */}
              {selectedOrder.stripePaymentIntentId && selectedOrder.paymentStatus !== 'succeeded' && (
                <div className="border-t pt-4 mb-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Payment Actions</h3>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `Confirm payment for order ${selectedOrder.orderNumber}?\n\n` +
                          `This will mark the payment as succeeded.`
                        )
                      ) {
                        confirmPaymentMutation.mutate({
                          orderId: selectedOrder.id,
                          paymentIntentId: selectedOrder.stripePaymentIntentId!,
                        });
                      }
                    }}
                    disabled={confirmPaymentMutation.isPending || selectedOrder.paymentStatus === 'succeeded'}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm font-medium"
                  >
                    {confirmPaymentMutation.isPending ? 'Confirming...' : 'Confirm Payment'}
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    Click this button after the payment has been successfully processed in Stripe to mark the payment as completed.
                  </p>
                </div>
              )}

              {/* Order Status Actions */}
              <div className="border-t pt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3">Order Status Actions</h3>
                <div className="flex gap-2 flex-wrap">
                  {(['pending', 'processing', 'shipped', 'delivered'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() =>
                        updateStatusMutation.mutate({ id: selectedOrder.id, status, notes: undefined })
                      }
                      disabled={updateStatusMutation.isPending || selectedOrder.status === status}
                      className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:bg-indigo-100 disabled:text-indigo-700 disabled:cursor-not-allowed capitalize"
                    >
                      Mark as {status}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      const reason = prompt(`Cancel order ${selectedOrder.orderNumber}?\n\nReason (optional):`);
                      if (reason !== null) { // User didn't cancel the prompt
                        cancelOrderMutation.mutate({ id: selectedOrder.id, reason: reason || undefined });
                      }
                    }}
                    disabled={
                      cancelOrderMutation.isPending || selectedOrder.status === 'cancelled'
                    }
                    className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                  >
                    Cancel Order
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

