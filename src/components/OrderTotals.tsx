import type { Order, TaxCalculationMethod } from '@/types/api';
import { Info } from 'lucide-react';

interface OrderTotalsProps {
  order: Order;
  paymentTotalCents: number; // Final payment amount including Stripe fee if customer pays
  taxCalculationMethod?: TaxCalculationMethod; // Optional: to show appropriate tax messaging
  showLabels?: boolean;
  className?: string;
}

export function OrderTotals({
  order,
  paymentTotalCents,
  taxCalculationMethod,
  showLabels = true,
  className = '',
}: OrderTotalsProps) {
  const formatCents = (cents: number) => {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: order.currencyCode.toUpperCase(),
    }).format(cents / 100);
  };

  const useStripeTax = taxCalculationMethod === 'stripe_tax';

  // Debug: Log order data to help diagnose tax calculation issues
  if (import.meta.env.DEV) {
    console.log('[OrderTotals] Order data:', {
      subtotalCents: order.subtotalCents,
      taxCents: order.taxCents,
      shippingCents: order.shippingCents,
      discountCents: order.discountCents,
      totalCents: order.totalCents,
      stripeFeeCents: order.stripeFeeCents,
      paymentTotalCents,
      shippingState: order.shippingAddress?.state,
      taxCalculationMethod,
      useStripeTax,
    });
  }

  return (
    <div className={`rounded-lg border border-gray-200 bg-gray-50 p-4 ${className}`}>
      {showLabels && (
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">Order Summary</h3>
          {taxCalculationMethod && (
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                  useStripeTax
                    ? 'bg-indigo-100 text-indigo-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {useStripeTax ? 'Stripe Tax' : 'Manual Tax'}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Subtotal:</span>
          <span className="text-gray-900 font-medium">{formatCents(order.subtotalCents)}</span>
        </div>

        {/* Tax display with Stripe Tax detection */}
        {useStripeTax && order.taxCents === 0 ? (
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Tax:</span>
            <span className="flex items-center gap-1 font-medium text-indigo-600">
              <Info className="h-3 w-3" />
              <span>Calculated at checkout</span>
            </span>
          </div>
        ) : order.taxCents > 0 ? (
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Tax:</span>
            <span className="font-medium text-gray-900">{formatCents(order.taxCents)}</span>
          </div>
        ) : (
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Tax:</span>
            <span className="flex items-center gap-1 font-medium text-amber-600">
              <span>{formatCents(order.taxCents)}</span>
              <span className="text-xs">(not calculated)</span>
            </span>
          </div>
        )}

        {order.shippingCents > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Shipping:</span>
            <span className="text-gray-900 font-medium">{formatCents(order.shippingCents)}</span>
          </div>
        )}

        {order.discountCents > 0 && (
          <div className="flex justify-between text-sm text-emerald-600">
            <span>Discount:</span>
            <span className="font-medium">-{formatCents(order.discountCents)}</span>
          </div>
        )}

        {/* Show Stripe fee only if customer pays */}
        {order.stripeFeeCents !== null && order.stripeFeeCents > 0 && (
          <div className="flex justify-between text-sm text-gray-600">
            <span>Processing Fee:</span>
            <span className="font-medium">{formatCents(order.stripeFeeCents)}</span>
          </div>
        )}

        <div className="border-t border-gray-300 pt-2 mt-2">
          <div className="flex justify-between">
            <span className="text-base font-semibold text-gray-900">Total:</span>
            <span className="text-base font-bold text-gray-900">{formatCents(paymentTotalCents)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

