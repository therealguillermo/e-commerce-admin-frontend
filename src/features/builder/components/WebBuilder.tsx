import { useState } from 'react'
import { useAuthStore } from '@/stores/auth'
import { Link } from 'react-router-dom'
import SiteSelection from './SiteSelection'
import ChatInterface from './ChatInterface'
import LivePreview from './LivePreview'
import type { Site } from '@/types/api'

export default function WebBuilder() {
  const { tenant } = useAuthStore()
  const [selectedSite, setSelectedSite] = useState<Site | null>(null)

  // If no site selected, show site selection
  if (!selectedSite) {
    return <SiteSelection onSelectSite={setSelectedSite} />
  }

  if (!tenant) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-2">Error: Tenant information not available</p>
          <Link to="/dashboard" className="text-indigo-600 hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← Back to Dashboard
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Web Builder: {selectedSite.title || selectedSite.slug}
            </h1>
            <p className="text-xs text-gray-500">Site ID: {selectedSite.id}</p>
          </div>
        </div>
        <button
          onClick={() => setSelectedSite(null)}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          Change Site
        </button>
      </header>

      {/* Main Content: Split View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: Chat */}
        <div className="w-96 flex-shrink-0">
          <ChatInterface siteId={selectedSite.id} />
        </div>

        {/* Right Side: Preview */}
        <div className="flex-1 overflow-hidden">
          <LivePreview siteId={selectedSite.id} tenantId={tenant.id} />
        </div>
      </div>
    </div>
  )
}

