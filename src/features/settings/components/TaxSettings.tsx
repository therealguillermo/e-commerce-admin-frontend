import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { settingsApi } from '@/api/settings';
import { US_STATES } from '@/lib/constants';
import { useAuthStore } from '@/stores/auth';
import type { TaxCalculationMethod } from '@/types/api';

export function TaxSettings() {
  const { tenant, user } = useAuthStore();
  const queryClient = useQueryClient();
  const tenantId = tenant?.id;

  const [selectedStates, setSelectedStates] = useState<Set<string>>(new Set());
  const [taxCalculationMethod, setTaxCalculationMethod] = useState<TaxCalculationMethod | undefined>(undefined);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: settingsData, isLoading } = useQuery({
    queryKey: ['tax-settings', tenantId],
    queryFn: () => settingsApi.getTaxSettings(tenantId!),
    enabled: Boolean(tenantId) && (user?.role === 'owner' || user?.role === 'admin'),
  });

  useEffect(() => {
    if (settingsData?.settings) {
      const settings = settingsData.settings;
      setTaxCalculationMethod(settings.taxCalculationMethod);
      // If enabledStates is empty, it means all states are enabled (default)
      // For UI, we'll show all states selected
      const statesToShow = settings.enabledStates.length === 0 ? US_STATES.map((s) => s.code) : settings.enabledStates;
      setSelectedStates(new Set(statesToShow));
    }
  }, [settingsData]);

  const updateMutation = useMutation({
    mutationFn: (body: { enabledStates?: string[]; taxCalculationMethod?: TaxCalculationMethod }) =>
      settingsApi.updateTaxSettings(tenantId!, body),
    onSuccess: (data) => {
      queryClient.setQueryData(['tax-settings', tenantId], data);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Failed to save tax settings');
      setSuccess(false);
    },
  });

  function handleSave() {
    if (!tenantId) return;

    // If all states are selected, send empty array (means all enabled)
    const enabledStates = selectedStates.size === US_STATES.length ? [] : Array.from(selectedStates);

    updateMutation.mutate({
      enabledStates,
      taxCalculationMethod,
    });
  }

  function toggleState(stateCode: string) {
    const newSelected = new Set(selectedStates);
    if (newSelected.has(stateCode)) {
      newSelected.delete(stateCode);
    } else {
      newSelected.add(stateCode);
    }
    setSelectedStates(newSelected);
  }

  function selectAll() {
    setSelectedStates(new Set(US_STATES.map((s) => s.code)));
  }

  function deselectAll() {
    setSelectedStates(new Set());
  }

  if (!tenantId || (user?.role !== 'owner' && user?.role !== 'admin')) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm text-amber-800">Access denied. Owner or admin role required.</p>
      </div>
    );
  }

  if (isLoading) {
    return <div className="text-sm text-gray-500">Loading tax settings...</div>;
  }

  return (
    <div className="rounded-lg bg-white shadow">
      <div className="border-b border-gray-200 px-6 py-4">
        <h2 className="text-lg font-semibold text-gray-900">Tax Settings</h2>
        <p className="mt-1 text-sm text-gray-500">
          Select which US states should have sales tax applied to orders. If no states are selected, tax will be applied
          to all states (default behavior).
        </p>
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
              <p className="text-sm text-emerald-800">Tax settings saved successfully!</p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 pb-4">
          <button
            type="button"
            onClick={selectAll}
            className="rounded-md border border-indigo-600 px-4 py-2 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
          >
            Select All States
          </button>
          <button
            type="button"
            onClick={deselectAll}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Deselect All
          </button>
          <span className="text-sm text-gray-500">
            {selectedStates.size === US_STATES.length
              ? 'All states selected'
              : `${selectedStates.size} state(s) selected`}
          </span>
        </div>

        <div className="grid max-h-96 grid-cols-1 gap-2 overflow-y-auto rounded-md border border-gray-200 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {US_STATES.map((state) => (
            <label key={state.code} className="flex cursor-pointer items-center gap-2 rounded p-2 hover:bg-gray-50">
              <input
                type="checkbox"
                checked={selectedStates.has(state.code)}
                onChange={() => toggleState(state.code)}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">
                {state.name} ({state.code})
              </span>
            </label>
          ))}
        </div>

        <div className="rounded-lg border border-gray-200 p-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Tax Calculation Method:</span>
            <select
              value={taxCalculationMethod}
              onChange={(e) => setTaxCalculationMethod(e.target.value as TaxCalculationMethod)}
              className="mt-2 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="manual">Manual (Current)</option>
              <option value="stripe_tax">Stripe Tax API (Coming Soon)</option>
            </select>
          </label>
          <p className="mt-2 text-xs text-gray-500">
            Manual calculation uses simplified state tax rates. Stripe Tax API provides more accurate rates including
            county/city taxes.
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Tax Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}

