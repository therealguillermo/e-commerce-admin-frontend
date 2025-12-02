import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { settingsApi } from '@/api/settings';
import { useAuthStore } from '@/stores/auth';
import type { StripeFeeHandling } from '@/types/api';

export function PaymentSettings() {
  const { tenant, user } = useAuthStore();
  const queryClient = useQueryClient();
  const tenantId = tenant?.id;

  const [stripeFeeHandling, setStripeFeeHandling] = useState<StripeFeeHandling>('tenant_absorbs');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: settingsData, isLoading } = useQuery({
    queryKey: ['payment-settings', tenantId],
    queryFn: () => settingsApi.getPaymentSettings(tenantId!),
    enabled: Boolean(tenantId) && (user?.role === 'owner' || user?.role === 'admin'),
  });

  useEffect(() => {
    if (settingsData?.settings) {
      setStripeFeeHandling(settingsData.settings.stripeFeeHandling);
    }
  }, [settingsData]);

  const updateMutation = useMutation({
    mutationFn: (body: { stripeFeeHandling: StripeFeeHandling }) =>
      settingsApi.updatePaymentSettings(tenantId!, body),
    onSuccess: (data) => {
      queryClient.setQueryData(['payment-settings', tenantId], data);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Failed to save payment settings');
      setSuccess(false);
    },
  });

  function handleSave() {
    if (!tenantId) return;
    updateMutation.mutate({ stripeFeeHandling });
  }

  if (!tenantId || (user?.role !== 'owner' && user?.role !== 'admin')) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm text-amber-800">Access denied. Owner or admin role required.</p>
      </div>
    );
  }

  if (isLoading) {
    return <div className="text-sm text-gray-500">Loading payment settings...</div>;
  }

  return (
    <div className="rounded-lg bg-white shadow">
      <div className="border-b border-gray-200 px-6 py-4">
        <h2 className="text-lg font-semibold text-gray-900">Payment Settings</h2>
        <p className="mt-1 text-sm text-gray-500">Configure how Stripe processing fees are handled for your orders.</p>
      </div>

      <div className="space-y-6 p-6">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4" role="alert">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4" role="alert">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <p className="text-sm text-emerald-800">Payment settings saved successfully!</p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <label className="flex cursor-pointer gap-4 rounded-lg border-2 border-gray-200 p-4 transition-all hover:border-indigo-300 hover:bg-gray-50">
            <input
              type="radio"
              name="stripeFeeHandling"
              value="tenant_absorbs"
              checked={stripeFeeHandling === 'tenant_absorbs'}
              onChange={() => setStripeFeeHandling('tenant_absorbs')}
              className="mt-1 h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div className="flex-1">
              <strong className="block text-base text-gray-900">Tenant Absorbs Fees</strong>
              <p className="mt-1 text-sm text-gray-600">
                You pay the Stripe processing fees (2.9% + $0.30 per transaction). Customers see the product price
                only.
              </p>
            </div>
          </label>

          <label className="flex cursor-pointer gap-4 rounded-lg border-2 border-gray-200 p-4 transition-all hover:border-indigo-300 hover:bg-gray-50">
            <input
              type="radio"
              name="stripeFeeHandling"
              value="customer_pays"
              checked={stripeFeeHandling === 'customer_pays'}
              onChange={() => setStripeFeeHandling('customer_pays')}
              className="mt-1 h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div className="flex-1">
              <strong className="block text-base text-gray-900">Customer Pays Fees</strong>
              <p className="mt-1 text-sm text-gray-600">
                Customers pay the Stripe processing fees in addition to the product price. Fees will be shown as a
                separate line item at checkout.
              </p>
            </div>
          </label>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <h3 className="text-sm font-medium text-gray-900">Fee Calculation Example</h3>
          <p className="mt-2 text-sm text-gray-600">For an order totaling $100.00:</p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-gray-600">
            <li>Stripe Fee: $3.20 (2.9% + $0.30)</li>
            <li>
              {stripeFeeHandling === 'tenant_absorbs' ? (
                <>
                  <strong>Customer pays:</strong> $100.00<br />
                  <strong>You receive:</strong> $96.80
                </>
              ) : (
                <>
                  <strong>Customer pays:</strong> $103.20<br />
                  <strong>You receive:</strong> $100.00
                </>
              )}
            </li>
          </ul>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Payment Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}

