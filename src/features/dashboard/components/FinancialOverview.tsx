import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowDownCircle, CheckCircle2, RefreshCw, Wallet } from 'lucide-react';
import { financeApi } from '@/api/finance';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/lib/utils';
import type { CreatePayoutRequest, FinanceBalanceEntry, FinanceSnapshot, PayoutSummary } from '@/types/api';

const currencyFormatter = (amountCents: number, currency = 'usd') =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amountCents / 100);

const formatDateTime = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp * 1000));

const sumByCurrency = (entries: FinanceBalanceEntry[], currency: string) =>
  entries.filter((entry) => entry.currency === currency).reduce((total, entry) => total + entry.amount, 0);

const groupByCurrency = (entries: FinanceBalanceEntry[]) =>
  entries.reduce<Record<string, number>>((acc, entry) => {
    acc[entry.currency] = (acc[entry.currency] ?? 0) + entry.amount;
    return acc;
  }, {});

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

const ActionButton = ({ loading, children, disabled, className, ...props }: ActionButtonProps) => (
  <button
    className={cn(
      'inline-flex items-center gap-2 rounded-md border border-indigo-600 px-4 py-2 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400',
      className
    )}
    disabled={disabled || loading}
    {...props}
  >
    {loading && <RefreshCw className="h-4 w-4 animate-spin" />}
    {children}
  </button>
);

interface StatusPillProps {
  label: string;
  success: boolean;
  positiveText?: string;
  negativeText?: string;
}

const StatusPill = ({ label, success, positiveText = 'Enabled', negativeText = 'Disabled' }: StatusPillProps) => (
  <div className="rounded-lg border p-4">
    <div className="flex items-center justify-between text-sm font-medium text-gray-500">
      {label}
      {success ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <AlertCircle className="h-4 w-4 text-amber-500" />}
    </div>
    <p className={`mt-2 text-lg font-semibold ${success ? 'text-gray-900' : 'text-amber-700'}`}>
      {success ? positiveText : negativeText}
    </p>
  </div>
);

const EmptyState = ({ title, description }: { title: string; description: string }) => (
  <div className="rounded-lg border-2 border-dashed border-gray-200 p-6 text-center">
    <p className="text-base font-medium text-gray-900">{title}</p>
    <p className="mt-2 text-sm text-gray-500">{description}</p>
  </div>
);

export function FinancialOverview() {
  const { tenant } = useAuthStore();
  const queryClient = useQueryClient();
  const tenantId = tenant?.id;

  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutDescription, setPayoutDescription] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<'standard' | 'instant'>('standard');
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [onboardingSuccess, setOnboardingSuccess] = useState<string | null>(null);

  const accountQuery = useQuery({
    queryKey: ['finance', 'account', tenantId],
    queryFn: () => financeApi.getAccount(tenantId!, false),
    enabled: Boolean(tenantId),
    retry: false,
  });

  const snapshotQuery = useQuery({
    queryKey: ['finance', 'snapshot', tenantId],
    queryFn: () => financeApi.getFinancials(tenantId!, false),
    enabled: Boolean(tenantId),
    staleTime: 60_000,
  });

  const ensureAccountMutation = useMutation({
    mutationFn: () => financeApi.ensureAccount(tenantId!, {}),
    onSuccess: (data) => {
      queryClient.setQueryData(['finance', 'account', tenantId], data);
    },
  });

  const onboardingLinkMutation = useMutation({
    mutationFn: (body?: { returnUrl?: string; refreshUrl?: string; collect?: 'eventually_due' | 'currently_due' }) =>
      financeApi.createOnboardingLink(tenantId!, body),
  });

  const payoutMutation = useMutation({
    mutationFn: (payload: CreatePayoutRequest) => financeApi.createPayout(tenantId!, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(['finance', 'snapshot', tenantId], { snapshot: data.snapshot, stale: false });
      setPayoutAmount('');
      setPayoutDescription('');
      setPayoutMethod('standard');
    },
  });

  const handleForceRefresh = async () => {
    if (!tenantId) return;
    const data = await financeApi.getFinancials(tenantId, true);
    queryClient.setQueryData(['finance', 'snapshot', tenantId], data);
    await queryClient.invalidateQueries({ queryKey: ['finance', 'account', tenantId] });
  };

  const ensureAccount = async () => {
    if (!tenantId || ensureAccountMutation.isPending) return;
    await ensureAccountMutation.mutateAsync();
  };

  const handleOnboarding = async () => {
    if (!tenantId || onboardingLinkMutation.isPending) {
      return;
    }

    setOnboardingError(null);

    try {
      if (!accountQuery.data?.account) {
        await ensureAccount();
      }

      const link = await onboardingLinkMutation.mutateAsync({
        returnUrl: `${window.location.origin}/finance/onboarding/success`,
        refreshUrl: `${window.location.origin}/finance/onboarding/retry`,
      });
      const popup = window.open(
        link.url,
        'stripe-onboarding',
        'width=720,height=900,menubar=no,toolbar=no,location=no,status=no,top=100,left=100'
      );

      if (!popup) {
        throw new Error('Popup blocked. Please enable popups and try again.');
      }

      await new Promise<void>((resolve) => {
        const state = link.state;
        let messageReceived = false;
        
        // Poll for account status as fallback (in case postMessage doesn't work)
        const pollInterval = window.setInterval(async () => {
          if (messageReceived) {
            window.clearInterval(pollInterval);
            return;
          }
          
          try {
            const accountData = await financeApi.getAccount(tenantId!, true);
            const account = accountData.account;
            
            // Check if onboarding completed
            const isComplete =
              account.detailsSubmitted === true &&
              account.requirements.currentlyDue.length === 0 &&
              (account.status === 'active' || account.status === 'limited');
            
            if (isComplete && account.status !== 'pending') {
              // Onboarding appears complete
              window.clearInterval(pollInterval);
              window.clearInterval(timer);
              window.removeEventListener('message', onMessage);
              popup?.close();
              
              queryClient.setQueryData(['finance', 'account', tenantId], accountData);
              const refreshedFinancials = await financeApi.getFinancials(tenantId!, true);
              queryClient.setQueryData(['finance', 'snapshot', tenantId], refreshedFinancials);
              
              setOnboardingSuccess('Stripe account successfully connected!');
              setOnboardingError(null);
              resolve();
            }
          } catch (error) {
            // Ignore polling errors, continue polling
          }
        }, 3000); // Poll every 3 seconds
        
        const timer = window.setInterval(() => {
          if (popup.closed && !messageReceived) {
            window.clearInterval(timer);
            window.clearInterval(pollInterval);
            window.removeEventListener('message', onMessage);
            // Don't reject - let polling handle it, or show a message
            setOnboardingError('Popup closed. Checking account status...');
            // Continue polling for a bit to see if status updates
            setTimeout(() => {
              window.clearInterval(pollInterval);
            }, 30000); // Stop polling after 30 seconds
            resolve(); // Resolve anyway so UI doesn't hang
          }
        }, 500);

        const onMessage = async (event: MessageEvent) => {
          if (event.data?.type !== 'stripe-onboarding-complete') return;
          if (event.data.state !== state) return;

          messageReceived = true;
          window.clearInterval(timer);
          window.clearInterval(pollInterval);
          window.removeEventListener('message', onMessage);
          popup.close();

          // ⚠️ CRITICAL: Must use refresh=true to get latest status from Stripe
          // Explicitly refetch with refresh=true to get the latest status from Stripe
          const refreshedAccount = await financeApi.getAccount(tenantId!, true);
          queryClient.setQueryData(['finance', 'account', tenantId], refreshedAccount);

          // Check if onboarding is complete
          const account = refreshedAccount.account;
          const isComplete =
            account.detailsSubmitted === true &&
            account.requirements.currentlyDue.length === 0 &&
            (account.status === 'active' || account.status === 'limited');

          if (isComplete) {
            // Onboarding complete - also refresh financials
            const refreshedFinancials = await financeApi.getFinancials(tenantId!, true);
            queryClient.setQueryData(['finance', 'snapshot', tenantId], refreshedFinancials);
            setOnboardingSuccess('Stripe account successfully connected!');
            setOnboardingError(null);
          } else {
            // Still pending - show warning
            setOnboardingError(
              'Onboarding may require additional information. Please check your Stripe account status.'
            );
            setOnboardingSuccess(null);
          }

          resolve();
        };

        window.addEventListener('message', onMessage);
      });
    } catch (error) {
      if (error instanceof Error) {
        setOnboardingError(error.message);
      } else {
        setOnboardingError('An unexpected error occurred while launching Stripe onboarding.');
      }
    }
  };

  const handlePayout = async () => {
    if (!tenantId || payoutMutation.isPending) return;
    const snapshot = snapshotQuery.data?.snapshot || accountQuery.data?.account?.financeSnapshot;
    const currency = snapshot?.balances?.available?.[0]?.currency;
    const amountFloat = Number(payoutAmount);
    if (!currency || !Number.isFinite(amountFloat) || amountFloat <= 0) return;

    const amountInCents = Math.round(amountFloat * 100);
    await payoutMutation.mutateAsync({
      amount: amountInCents,
      currency,
      method: payoutMethod,
      description: payoutDescription || undefined,
    });
  };

  const account = accountQuery.data?.account;
  const latestSnapshot: FinanceSnapshot | undefined =
    snapshotQuery.data?.snapshot ?? account?.financeSnapshot ?? undefined;

  const primaryCurrency =
    latestSnapshot?.balances?.available?.[0]?.currency ||
    latestSnapshot?.balances?.pending?.[0]?.currency ||
    latestSnapshot?.balances?.instantAvailable?.[0]?.currency ||
    'usd';

  const availableInPrimary = latestSnapshot ? sumByCurrency(latestSnapshot.balances.available, primaryCurrency) : 0;
  const pendingInPrimary = latestSnapshot ? sumByCurrency(latestSnapshot.balances.pending, primaryCurrency) : 0;
  const instantInPrimary = latestSnapshot ? sumByCurrency(latestSnapshot.balances.instantAvailable ?? [], primaryCurrency) : 0;

  const totalForChart = availableInPrimary + pendingInPrimary + instantInPrimary || 1;

  const availablePercentage = Math.round((availableInPrimary / totalForChart) * 100);
  const pendingPercentage = Math.round((pendingInPrimary / totalForChart) * 100);
  const instantPercentage = Math.round((instantInPrimary / totalForChart) * 100);

  const groupedAvailable = useMemo(
    () => (latestSnapshot ? groupByCurrency(latestSnapshot.balances.available) : {}),
    [latestSnapshot]
  );

  const groupedPending = useMemo(
    () => (latestSnapshot ? groupByCurrency(latestSnapshot.balances.pending) : {}),
    [latestSnapshot]
  );

  const withdrawalDisabled = !account?.payoutsEnabled || availableInPrimary <= 0;

  const renderPayoutRow = useCallback(
    (payout: PayoutSummary) => (
      <tr key={payout.id}>
        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-900">{formatDateTime(payout.arrivalDate)}</td>
        <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-gray-900">
          {currencyFormatter(payout.amount, payout.currency)}
        </td>
        <td className="px-4 py-3 text-sm capitalize text-gray-600">{payout.status}</td>
        <td className="px-4 py-3 text-sm text-gray-500">{payout.method}</td>
      </tr>
    ),
    []
  );

  const renderTransactionRow = useCallback(
    (transaction: FinanceSnapshot['transactions'][number]) => (
      <tr key={transaction.id}>
        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-900">{formatDateTime(transaction.created)}</td>
        <td className="px-4 py-3 text-sm text-gray-600 capitalize">{transaction.type}</td>
        <td className="px-4 py-3 text-sm font-medium text-gray-900">
          {currencyFormatter(transaction.amount, transaction.currency)}
        </td>
        <td className="px-4 py-3 text-xs text-gray-500">{transaction.description || '—'}</td>
      </tr>
    ),
    []
  );

  return (
    <section className="mb-8 rounded-lg bg-white shadow">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Financial Overview</h2>
          <p className="text-sm text-gray-500">
            Monitor your Stripe Connect account health, balances, and payouts without leaving the dashboard.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ActionButton onClick={handleForceRefresh} loading={snapshotQuery.isFetching}>
            Refresh data
          </ActionButton>
          <ActionButton onClick={handleOnboarding} loading={onboardingLinkMutation.isPending}>
            Manage onboarding
          </ActionButton>
        </div>
      </div>

      <div className="space-y-6 p-6">
        {!tenantId && <EmptyState title="No tenant selected" description="Log in again to continue." />}

        {accountQuery.isLoading && <p className="text-sm text-gray-500">Loading Stripe account…</p>}

        {accountQuery.isError && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-sm font-medium text-amber-800">Stripe account not ready</p>
                <p className="mt-1 text-sm text-amber-700">
                  {accountQuery.error instanceof Error ? accountQuery.error.message : 'An unexpected error occurred.'}
                </p>
                <ActionButton className="mt-4" onClick={ensureAccount} loading={ensureAccountMutation.isPending}>
                  Create Stripe account
                </ActionButton>
              </div>
            </div>
          </div>
        )}

        {account && (
          <>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-gray-500">Account Status</p>
                <p className={`mt-2 text-lg font-semibold capitalize ${
                  account.status === 'active' ? 'text-emerald-600' :
                  account.status === 'pending' ? 'text-amber-600' :
                  account.status === 'restricted' ? 'text-red-600' :
                  'text-gray-600'
                }`}>
                  {account.status}
                </p>
              </div>
              <StatusPill label="Charges" success={account.chargesEnabled} />
              <StatusPill label="Payouts" success={account.payoutsEnabled} />
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-gray-500">Requirements</p>
                {account.requirements.currentlyDue.length > 0 ? (
                  <p className="mt-2 text-sm text-amber-600">
                    {account.requirements.currentlyDue.length} requirement(s) due
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-emerald-600">No outstanding requirements</p>
                )}
                {account.requirements.disabledReason && (
                  <p className="mt-2 text-xs text-red-600">{account.requirements.disabledReason}</p>
                )}
                {account.lastOnboarding && (
                  <p className="mt-2 text-xs text-gray-500">
                    Last onboarding: {formatDateTime(account.lastOnboarding.createdAt)}
                  </p>
                )}
              </div>
            </div>

            {latestSnapshot ? (
              <>
                <div className="rounded-lg border border-gray-200 p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Balances ({primaryCurrency.toUpperCase()})</p>
                      <p className="mt-1 text-2xl font-semibold text-gray-900">
                        {currencyFormatter(availableInPrimary + pendingInPrimary + instantInPrimary, primaryCurrency)}
                      </p>
                      <p className="text-xs text-gray-500">
                        Last updated {formatDateTime(latestSnapshot.fetchedAt)}
                        {snapshotQuery.data?.stale && (
                          <span className="ml-2 text-amber-600">(stale data)</span>
                        )}
                      </p>
                    </div>
                    <Wallet className="h-10 w-10 text-indigo-500" />
                  </div>
                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-md bg-indigo-50 p-4">
                      <p className="text-xs font-medium uppercase text-indigo-600">Available</p>
                      <p className="mt-1 text-lg font-semibold text-indigo-900">
                        {currencyFormatter(availableInPrimary, primaryCurrency)}
                      </p>
                      <p className="text-xs text-indigo-600">{availablePercentage}% of total</p>
                    </div>
                    <div className="rounded-md bg-amber-50 p-4">
                      <p className="text-xs font-medium uppercase text-amber-600">Pending</p>
                      <p className="mt-1 text-lg font-semibold text-amber-900">
                        {currencyFormatter(pendingInPrimary, primaryCurrency)}
                      </p>
                      <p className="text-xs text-amber-600">{pendingPercentage}% of total</p>
                    </div>
                    <div className="rounded-md bg-emerald-50 p-4">
                      <p className="text-xs font-medium uppercase text-emerald-600">Instant</p>
                      <p className="mt-1 text-lg font-semibold text-emerald-900">
                        {currencyFormatter(instantInPrimary, primaryCurrency)}
                      </p>
                      <p className="text-xs text-emerald-600">{instantPercentage || 0}% of total</p>
                    </div>
                  </div>
                  {(Object.keys(groupedAvailable).length > 1 || Object.keys(groupedPending).length > 1) && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium text-gray-500">Available by currency</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {Object.entries(groupedAvailable).map(([currency, amount]) => (
                            <span
                              key={currency}
                              className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                            >
                              {currency.toUpperCase()}: {currencyFormatter(amount, currency)}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-500">Pending by currency</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {Object.entries(groupedPending).map(([currency, amount]) => (
                            <span
                              key={currency}
                              className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700"
                            >
                              {currency.toUpperCase()}: {currencyFormatter(amount, currency)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-lg border border-gray-200 p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Upcoming payouts</p>
                        <p className="text-xs text-gray-500">
                          Automatic and manual payouts scheduled with Stripe
                        </p>
                      </div>
                      <ArrowDownCircle className="h-5 w-5 text-gray-400" />
                    </div>
                    {latestSnapshot.payouts.length === 0 ? (
                      <EmptyState title="No payouts yet" description="New payouts will appear here automatically." />
                    ) : (
                      <div className="mt-4 rounded-md border border-gray-100">
                        <div className="max-h-64 overflow-y-auto">
                          <table className="min-w-full divide-y divide-gray-100">
                            <tbody className="divide-y divide-gray-100">
                              {latestSnapshot.payouts.map((payout) => renderPayoutRow(payout))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-gray-200 p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Recent balance transactions</p>
                        <p className="text-xs text-gray-500">Transfers, fees, refunds, and adjustments</p>
                      </div>
                      <RefreshCw className="h-5 w-5 text-gray-400" />
                    </div>
                    {latestSnapshot.transactions.length === 0 ? (
                      <EmptyState title="No transactions yet" description="Activity will populate as orders settle." />
                    ) : (
                      <div className="mt-4 rounded-md border border-gray-100">
                        <div className="max-h-64 overflow-y-auto">
                          <table className="min-w-full divide-y divide-gray-100">
                            <tbody className="divide-y divide-gray-100">
                              {latestSnapshot.transactions.map((transaction) =>
                                renderTransactionRow(transaction)
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Withdraw funds now</p>
                      <p className="text-xs text-gray-500">
                        Trigger a manual payout when Stripe marks funds as available.
                      </p>
                    </div>
                    <button
                      onClick={handlePayout}
                      disabled={withdrawalDisabled || payoutMutation.isPending}
                      className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
                    >
                      {payoutMutation.isPending ? 'Submitting...' : 'Withdraw funds now'}
                    </button>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <div>
                      <label htmlFor="payout-amount" className="text-xs font-medium text-gray-600">
                        Amount to withdraw ({primaryCurrency.toUpperCase()})
                      </label>
                      <input
                        id="payout-amount"
                        type="number"
                        min="0"
                        step="0.01"
                        value={payoutAmount}
                        onChange={(event) => setPayoutAmount(event.target.value)}
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="0.00"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Available: {currencyFormatter(availableInPrimary, primaryCurrency)}
                      </p>
                    </div>
                    <div>
                      <label htmlFor="payout-method" className="text-xs font-medium text-gray-600">
                        Payout method
                      </label>
                      <select
                        id="payout-method"
                        value={payoutMethod}
                        onChange={(event) => setPayoutMethod(event.target.value as 'standard' | 'instant')}
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="standard">Standard (2-7 business days)</option>
                        <option value="instant">Instant (same day, higher fee)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="payout-description" className="text-xs font-medium text-gray-600">
                        Statement descriptor / memo
                      </label>
                      <input
                        id="payout-description"
                        type="text"
                        value={payoutDescription}
                        onChange={(event) => setPayoutDescription(event.target.value)}
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        maxLength={22}
                        placeholder="e.g. Weekend transfer"
                      />
                    </div>
                  </div>
                  {withdrawalDisabled && (
                    <p className="mt-3 text-xs text-amber-600">
                      Manual payouts are disabled until Stripe enables payouts for this account or funds become available.
                    </p>
                  )}
                </div>
              </>
            ) : (
              <EmptyState
                title="No financial data yet"
                description="Once Stripe returns balances for this tenant, charts and history will show up here."
              />
            )}
          </>
        )}

        {onboardingSuccess && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="text-sm font-medium text-emerald-800">{onboardingSuccess}</p>
                <p className="mt-1 text-xs text-emerald-700">
                  Your Stripe account is now connected and ready to accept payments.
                </p>
              </div>
            </div>
          </div>
        )}
        {onboardingError && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-sm font-medium text-amber-800">Onboarding Status</p>
                <p className="mt-1 text-sm text-amber-700">{onboardingError}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default FinancialOverview;


