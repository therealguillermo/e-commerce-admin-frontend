// @ts-nocheck
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { ordersApi, type CreateOrderRequest } from '@/api/orders';
import { productsApi } from '@/api/products';
import { settingsApi } from '@/api/settings';
import { useAuthStore } from '@/stores/auth';
import { config } from '@/lib/config';
import StripePaymentForm from '@/components/StripePaymentForm';
import { OrderTotals } from '@/components/OrderTotals';
import type { Order, OrderItem, PaymentIntent } from '@/types/api';

interface OrderTestingSectionProps {
  siteId: string;
}

interface OrderItemInput {
  productId: string;
  quantity: number;
}

export default function OrderTestingSection({ siteId }: OrderTestingSectionProps) {
  const { tenant } = useAuthStore();
  const queryClient = useQueryClient();
  
  const [orderForm, setOrderForm] = useState({
    customerEmail: '',
    customerName: '',
    shippingAddress: {
      street: '',
      city: '',
      state: '',
      zip: '',
      country: 'US',
    },
    billingAddress: {
      street: '',
      city: '',
      state: '',
      zip: '',
      country: 'US',
    },
    items: [] as OrderItemInput[],
    taxCents: 0,
    shippingCents: 0,
    discountCents: 0,
    notes: '',
  });

  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemQuantity, setItemQuantity] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntent | null>(null);
  const [paymentTotalCents, setPaymentTotalCents] = useState<number>(0);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [error, setError] = useState<string>('');

  // Initialize Stripe
  const stripePromise = config.stripePublishableKey ? loadStripe(config.stripePublishableKey) : null;

  // Fetch products for the site
  const { data: productsData, isLoading: isLoadingProducts } = useQuery<{ products: Array<{ id: string; title: string; status: string }> }>({
    queryKey: ['products', siteId, tenant?.id],
    queryFn: () => productsApi.list({ tenantId: tenant!.id, siteId }),
    enabled: !!tenant && !!siteId,
  });

  // Fetch tax settings to determine tax calculation method
  const { data: taxSettingsData } = useQuery({
    queryKey: ['tax-settings', tenant?.id],
    queryFn: () => settingsApi.getTaxSettings(tenant!.id),
    enabled: !!tenant?.id,
  });

  // Use the value from backend, don't guess defaults
  const taxCalculationMethod = taxSettingsData?.settings?.taxCalculationMethod;

  // Fetch order details if selected
  const { data: orderDetails, isLoading: isLoadingOrderDetails } = useQuery({
    queryKey: ['orders', selectedOrder?.id],
    queryFn: () => ordersApi.get(selectedOrder!.id),
    enabled: !!selectedOrder?.id,
  });

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: (data) => {
      // Debug: Log order response to help diagnose tax calculation issues
      console.log('[OrderTestingSection] Order created:', {
        order: data.order,
        paymentTotalCents: data.paymentTotalCents,
        taxCents: data.order.taxCents,
        shippingState: data.order.shippingAddress?.state,
        subtotalCents: data.order.subtotalCents,
        stripeFeeCents: data.order.stripeFeeCents,
      });
      
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setSelectedOrder(data.order);
      setPaymentTotalCents(data.paymentTotalCents); // Store the final payment amount
      if (data.paymentIntent) {
        setPaymentIntent(data.paymentIntent);
        setShowPaymentForm(true); // Show payment form if PaymentIntent is available
      }
      // Reset form
      setOrderForm({
        customerEmail: '',
        customerName: '',
        shippingAddress: {
          street: '',
          city: '',
          state: '',
          zip: '',
          country: 'US',
        },
        billingAddress: {
          street: '',
          city: '',
          state: '',
          zip: '',
          country: 'US',
        },
        items: [],
        taxCents: 0,
        shippingCents: 0,
        discountCents: 0,
        notes: '',
      });
    },
    onError: (err: unknown) => {
      // Log the full error for debugging
      console.error('Order creation error:', err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to create order. Please check the console for details.');
      }
    },
  });

  // Update order status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: Order['status']; notes?: string }) =>
      ordersApi.updateStatus(id, { status, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (selectedOrder) {
        queryClient.invalidateQueries({ queryKey: ['orders', selectedOrder.id] });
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
      }
    },
  });

  const handleAddItem = () => {
    if (!selectedProductId || itemQuantity < 1) return;
    
    const existingItemIndex = orderForm.items.findIndex(
      (item) => item.productId === selectedProductId
    );
    
    if (existingItemIndex >= 0) {
      // Update quantity if item already exists
      const newItems = [...orderForm.items];
      newItems[existingItemIndex].quantity += itemQuantity;
      setOrderForm({ ...orderForm, items: newItems });
    } else {
      // Add new item
      setOrderForm({
        ...orderForm,
        items: [...orderForm.items, { productId: selectedProductId, quantity: itemQuantity }],
      });
    }
    
    setSelectedProductId('');
    setItemQuantity(1);
  };

  const handleRemoveItem = (productId: string) => {
    setOrderForm({
      ...orderForm,
      items: orderForm.items.filter((item) => item.productId !== productId),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); // Clear previous errors
    
    // Validation
    if (orderForm.items.length === 0) {
      setError('Please add at least one item to the order');
      return;
    }

    // Validate all items have quantity > 0
    const invalidItems = orderForm.items.filter(item => item.quantity <= 0);
    if (invalidItems.length > 0) {
      setError('All items must have a quantity greater than 0');
      return;
    }

    // Validate required address fields
    const shippingAddr = orderForm.shippingAddress;
    const billingAddr = orderForm.billingAddress;
    
    if (!shippingAddr.street.trim() || !shippingAddr.city.trim() || 
        !shippingAddr.state.trim() || !shippingAddr.zip.trim() || !shippingAddr.country.trim()) {
      setError('Please fill in all required shipping address fields');
      return;
    }
    
    if (!billingAddr.street.trim() || !billingAddr.city.trim() || 
        !billingAddr.state.trim() || !billingAddr.zip.trim() || !billingAddr.country.trim()) {
      setError('Please fill in all required billing address fields');
      return;
    }

    // Ensure numeric fields are integers and handle optional values
    const taxCents = Math.max(0, Math.round(orderForm.taxCents) || 0);
    const shippingCents = Math.max(0, Math.round(orderForm.shippingCents) || 0);
    const discountCents = Math.max(0, Math.round(orderForm.discountCents) || 0);

    // Prepare the order data matching API documentation exactly
    const orderData: CreateOrderRequest = {
      siteId,
      customerEmail: orderForm.customerEmail.trim(),
      customerName: orderForm.customerName.trim(),
      shippingAddress: {
        street: shippingAddr.street.trim(),
        city: shippingAddr.city.trim(),
        state: shippingAddr.state.trim(),
        zip: shippingAddr.zip.trim(),
        country: shippingAddr.country.trim().toUpperCase(),
      },
      billingAddress: {
        street: billingAddr.street.trim(),
        city: billingAddr.city.trim(),
        state: billingAddr.state.trim(),
        zip: billingAddr.zip.trim(),
        country: billingAddr.country.trim().toUpperCase(),
      },
      items: orderForm.items.map(item => ({
        productId: item.productId,
        quantity: Math.max(1, Math.round(item.quantity)), // Ensure quantity > 0
      })),
      taxCents,
      shippingCents,
      discountCents,
      currencyCode: 'USD',
    };

    // Only include notes if provided
    if (orderForm.notes?.trim()) {
      orderData.notes = orderForm.notes.trim();
    }

    createOrderMutation.mutate(orderData);
  };

  const getProductName = (productId: string): string => {
    return productsData?.products.find((p) => p.id === productId)?.title || 'Unknown Product';
  };

  const handlePaymentSuccess = () => {
    // Refresh order data to get updated payment status
    queryClient.invalidateQueries({ queryKey: ['orders', selectedOrder?.id] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    setShowPaymentForm(false);
    setError('');
    alert('Payment successful! The order has been updated.');
  };

  const handlePaymentError = (errorMessage: string) => {
    setError(errorMessage);
  };

  const handleConfirmPayment = () => {
    if (!selectedOrder?.stripePaymentIntentId) {
      alert('No payment intent available');
      return;
    }

    if (
      !confirm(
        `Confirm payment for order ${selectedOrder.orderNumber}?\n\n` +
        `This will mark the payment as succeeded.`
      )
    ) {
      return;
    }

    confirmPaymentMutation.mutate({
      orderId: selectedOrder.id,
      paymentIntentId: selectedOrder.stripePaymentIntentId,
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Create Test Order</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Customer Email *
              </label>
              <input
                type="email"
                required
                value={orderForm.customerEmail}
                onChange={(e) => setOrderForm({ ...orderForm, customerEmail: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="customer@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={orderForm.customerName}
                onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="John Doe"
              />
            </div>
          </div>

          {/* Shipping Address */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Shipping Address</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <input
                  type="text"
                  required
                  value={orderForm.shippingAddress.street}
                  onChange={(e) =>
                    setOrderForm({
                      ...orderForm,
                      shippingAddress: { ...orderForm.shippingAddress, street: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Street Address"
                />
              </div>
              <input
                type="text"
                required
                value={orderForm.shippingAddress.city}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    shippingAddress: { ...orderForm.shippingAddress, city: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="City"
              />
              <input
                type="text"
                required
                value={orderForm.shippingAddress.state}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    shippingAddress: { ...orderForm.shippingAddress, state: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="State"
              />
              <input
                type="text"
                required
                value={orderForm.shippingAddress.zip}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    shippingAddress: { ...orderForm.shippingAddress, zip: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="ZIP Code"
              />
              <input
                type="text"
                required
                value={orderForm.shippingAddress.country}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    shippingAddress: { ...orderForm.shippingAddress, country: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Country"
              />
            </div>
          </div>

          {/* Billing Address */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Billing Address</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <input
                  type="text"
                  required
                  value={orderForm.billingAddress.street}
                  onChange={(e) =>
                    setOrderForm({
                      ...orderForm,
                      billingAddress: { ...orderForm.billingAddress, street: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Street Address"
                />
              </div>
              <input
                type="text"
                required
                value={orderForm.billingAddress.city}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    billingAddress: { ...orderForm.billingAddress, city: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="City"
              />
              <input
                type="text"
                required
                value={orderForm.billingAddress.state}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    billingAddress: { ...orderForm.billingAddress, state: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="State"
              />
              <input
                type="text"
                required
                value={orderForm.billingAddress.zip}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    billingAddress: { ...orderForm.billingAddress, zip: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="ZIP Code"
              />
              <input
                type="text"
                required
                value={orderForm.billingAddress.country}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    billingAddress: { ...orderForm.billingAddress, country: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Country"
              />
            </div>
          </div>

          {/* Order Items */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Order Items</h3>
            {isLoadingProducts && (
              <p className="text-sm text-gray-500 mb-2">Loading products...</p>
            )}
            {!isLoadingProducts && productsData?.products && productsData.products.length === 0 && (
              <p className="text-sm text-yellow-600 mb-2">
                No products found. Please create products first in the Products tab.
              </p>
            )}
            {!isLoadingProducts && productsData?.products && productsData.products.length > 0 && (
              <div className="mb-2">
                <p className="text-sm text-gray-500 mb-2">
                  {String(productsData.products.length)} product{productsData.products.length !== 1 ? 's' : ''} available
                </p>
              </div>
            )}
            <div className="flex gap-2 mb-2">
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                disabled={isLoadingProducts || !productsData?.products || productsData.products.length === 0}
              >
                <option value="">Select a product...</option>
                {productsData?.products ? productsData.products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title}{product.status !== 'active' ? ` (${product.status})` : ''}
                  </option>
                )) : null}
              </select>
              <input
                type="number"
                min="1"
                value={itemQuantity}
                onChange={(e) => setItemQuantity(parseInt(e.target.value) || 1)}
                className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Qty"
              />
              <button
                type="button"
                onClick={handleAddItem}
                disabled={!selectedProductId}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Add
              </button>
            </div>
            {orderForm.items.length > 0 && (
              <div className="border border-gray-200 rounded-md p-3 space-y-2">
                {orderForm.items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded"
                  >
                    <span className="text-sm">
                      {getProductName(item.productId)} × {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.productId)}
                      className="text-red-600 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tax Method Indicator */}
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Tax Calculation Method:</span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    taxCalculationMethod === 'stripe_tax'
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {taxCalculationMethod === 'stripe_tax' ? 'Stripe Tax' : 'Manual Tax'}
                </span>
              </div>
              <span className="text-xs text-gray-500">
                {taxCalculationMethod === 'stripe_tax'
                  ? 'Tax calculated automatically by Stripe'
                  : 'Tax calculated by backend based on state'}
              </span>
            </div>
          </div>

          {/* Additional Fees */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tax (cents)
                {taxCalculationMethod === 'stripe_tax' && (
                  <span className="ml-2 text-xs text-gray-500">(ignored - Stripe calculates)</span>
                )}
              </label>
              <input
                type="number"
                min="0"
                value={orderForm.taxCents}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, taxCents: parseInt(e.target.value) || 0 })
                }
                disabled={taxCalculationMethod === 'stripe_tax'}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Shipping (cents)
              </label>
              <input
                type="number"
                min="0"
                value={orderForm.shippingCents}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, shippingCents: parseInt(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Discount (cents)
              </label>
              <input
                type="number"
                min="0"
                value={orderForm.discountCents}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, discountCents: parseInt(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={orderForm.notes}
              onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              rows={3}
              placeholder="Optional order notes..."
            />
          </div>

          <button
            type="submit"
            disabled={createOrderMutation.isPending}
            className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {createOrderMutation.isPending ? 'Creating Order...' : 'Create Order'}
          </button>

          {(error || createOrderMutation.error) && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm mt-2">
              {error || (createOrderMutation.error instanceof Error 
                ? createOrderMutation.error.message 
                : typeof createOrderMutation.error === 'string'
                ? createOrderMutation.error
                : 'Failed to create order')}
            </div>
          )}
        </form>
      </div>

      {/* Order Details */}
      {selectedOrder && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Order Details: {selectedOrder.orderNumber}
          </h2>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <p className="font-medium capitalize">{selectedOrder.status}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Payment Status</p>
                <p className="font-medium capitalize">{selectedOrder.paymentStatus}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total</p>
                <p className="font-medium">
                  ${(paymentTotalCents > 0 ? paymentTotalCents : selectedOrder.totalCents / 100).toFixed(2)} {selectedOrder.currencyCode}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Customer</p>
                <p className="font-medium">{selectedOrder.customerName}</p>
                <p className="text-sm text-gray-500">{selectedOrder.customerEmail}</p>
              </div>
            </div>

            {isLoadingOrderDetails ? (
              <p>Loading order items...</p>
            ) : orderDetails?.items && orderDetails.items.length > 0 ? (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Order Items</h3>
                <div className="border border-gray-200 rounded-md divide-y">
                  {orderDetails.items.map((item: OrderItem) => (
                    <div key={item.id} className="p-3 flex justify-between">
                      <div>
                        <p className="font-medium">{item.productTitle}</p>
                        <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-medium">
                        ${(item.totalPriceCents / 100).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Order Totals Breakdown */}
            {selectedOrder && (
              <OrderTotals
                order={selectedOrder}
                paymentTotalCents={paymentTotalCents > 0 ? paymentTotalCents : selectedOrder.totalCents}
                taxCalculationMethod={taxCalculationMethod}
              />
            )}

            {/* Payment Form */}
            {selectedOrder.stripePaymentIntentId && paymentIntent && stripePromise && showPaymentForm && selectedOrder.paymentStatus !== 'succeeded' && (
              <div className="border-t pt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-4">Complete Payment</h3>
                <Elements
                  stripe={stripePromise}
                  options={{
                    clientSecret: paymentIntent.clientSecret,
                    appearance: {
                      theme: 'stripe',
                    },
                  }}
                >
                  <StripePaymentForm
                    orderId={selectedOrder.id}
                    orderNumber={selectedOrder.orderNumber}
                    totalCents={paymentTotalCents > 0 ? paymentTotalCents : selectedOrder.totalCents}
                    currencyCode={selectedOrder.currencyCode}
                    customerName={selectedOrder.customerName}
                    customerEmail={selectedOrder.customerEmail}
                    paymentIntent={paymentIntent}
                    onPaymentSuccess={handlePaymentSuccess}
                    onPaymentError={handlePaymentError}
                  />
                </Elements>
                <button
                  onClick={() => setShowPaymentForm(false)}
                  className="mt-2 text-sm text-gray-600 hover:text-gray-800"
                >
                  Hide Payment Form
                </button>
              </div>
            )}

            {/* Payment Actions (Fallback) */}
            {selectedOrder.stripePaymentIntentId && (!stripePromise || !showPaymentForm || selectedOrder.paymentStatus === 'succeeded') && (
              <div className="border-t pt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Payment Actions</h3>
                {!stripePromise && (
                  <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded text-sm mb-2">
                    Stripe is not configured. Please set VITE_STRIPE_PUBLISHABLE_KEY in your environment variables.
                  </div>
                )}
                {stripePromise && !showPaymentForm && selectedOrder.paymentStatus !== 'succeeded' && (
                  <button
                    onClick={() => {
                      if (paymentIntent) {
                        setShowPaymentForm(true);
                      } else {
                        alert('Payment intent not available. Please create a new order.');
                      }
                    }}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 mb-2"
                  >
                    Show Payment Form
                  </button>
                )}
                <button
                  onClick={handleConfirmPayment}
                  disabled={confirmPaymentMutation.isPending || selectedOrder.paymentStatus === 'succeeded'}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {confirmPaymentMutation.isPending ? 'Confirming...' : 'Manually Confirm Payment'}
                </button>
                <p className="text-xs text-gray-500 mt-2">
                  Use this button if payment was completed outside this interface (e.g., via Stripe Dashboard or webhook).
                </p>
              </div>
            )}

            {/* Order Status Management */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Order Status</h3>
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
                    {status}
                  </button>
                ))}
                <button
                  onClick={() => {
                    const reason = prompt(`Cancel order ${selectedOrder.orderNumber}?\n\nReason (optional):`);
                    if (reason !== null) { // User didn't cancel the prompt
                      cancelOrderMutation.mutate(selectedOrder.id, reason ? { reason } : undefined);
                    }
                  }}
                  disabled={cancelOrderMutation.isPending || selectedOrder.status === 'cancelled'}
                  className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  Cancel Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

