import { TaxSettings } from './TaxSettings';
import { PaymentSettings } from './PaymentSettings';

export function SettingsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Tenant Settings</h1>
          <p className="text-sm text-gray-500">Configure tax and payment settings for your tenant</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <TaxSettings />
        <PaymentSettings />
      </main>
    </div>
  );
}

