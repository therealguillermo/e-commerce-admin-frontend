import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { sitesApi } from '@/api/sites'
import { useAuthStore } from '@/stores/auth'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import DeleteSiteDialog from '@/features/sites/components/DeleteSiteDialog'
import FinancialOverview from '@/features/dashboard/components/FinancialOverview'

export default function Dashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, tenant, logout } = useAuthStore()
  const [deleteDialog, setDeleteDialog] = useState<{ siteId: string; siteName: string } | null>(null)

  const { data: sitesData, isLoading, error } = useQuery({
    queryKey: ['sites'],
    queryFn: () => sitesApi.list(),
  })

  const handleLogout = () => {
    // Clear all React Query cache
    queryClient.clear()
    // Logout and clear auth state
    logout()
    // Navigate to login
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
            <p className="text-sm text-gray-500">{tenant?.name}</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/builder"
              className="px-4 py-2 text-sm font-medium text-indigo-600 bg-white border border-indigo-600 rounded-md hover:bg-indigo-50"
            >
              Web Builder
            </Link>
            <Link
              to="/settings"
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Settings
            </Link>
            <span className="text-sm text-gray-700">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <FinancialOverview />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Sites</h3>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {isLoading ? '...' : sitesData?.sites.length || 0}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">Active Sites</h3>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {isLoading ? '...' : sitesData?.sites.length || 0}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">User Role</h3>
            <p className="mt-2 text-3xl font-bold text-gray-900 capitalize">
              {user?.role || '...'}
            </p>
          </div>
        </div>

        {/* Sites Section */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-medium text-gray-900">Sites</h2>
            <Link
              to="/sites/new"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
            >
              Create Site
            </Link>
          </div>

          {isLoading && (
            <div className="p-8 text-center text-gray-500">Loading sites...</div>
          )}

          {error && (
            <div className="p-8 text-center">
              <p className="text-red-600">Error loading sites</p>
              <p className="text-sm text-gray-500 mt-2">
                {error instanceof Error ? error.message : 'Unknown error'}
              </p>
            </div>
          )}

          {!isLoading && !error && sitesData && (
            <div className="divide-y divide-gray-200">
              {sitesData.sites.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <p className="mb-4">No sites yet. Create your first site to get started!</p>
                  <Link
                    to="/sites/new"
                    className="inline-block px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                  >
                    Create Site
                  </Link>
                </div>
              ) : (
                sitesData.sites.map((site) => (
                  <div
                    key={site.id}
                    className="p-6 hover:bg-gray-50 transition-colors border-l-4 border-transparent hover:border-indigo-500"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {site.title || site.slug}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          Slug: <span className="font-mono">{site.slug}</span>
                        </p>
                        {site.url && (
                          <p className="mt-1 text-sm text-gray-500">
                            URL: <a href={site.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">{site.url}</a>
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-400">
                          Created: {new Date(site.createdAt * 1000).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-3 ml-4 items-center">
                        <Link
                          to={`/sites/${site.id}`}
                          className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-sm transition-colors"
                        >
                          Manage Site
                        </Link>
                        <div className="flex gap-2">
                          <Link
                            to={`/sites/${site.id}/edit`}
                            className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-gray-900 border border-gray-300 rounded-md hover:bg-gray-50"
                          >
                            Edit
                          </Link>
                          {user?.role === 'owner' && (
                            <button
                              onClick={() => setDeleteDialog({ siteId: site.id, siteName: site.title || site.slug })}
                              className="px-3 py-1.5 text-sm font-medium text-red-600 hover:text-red-700 border border-red-300 rounded-md hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </main>

      {deleteDialog && (
        <DeleteSiteDialog
          siteId={deleteDialog.siteId}
          siteName={deleteDialog.siteName}
          onClose={() => setDeleteDialog(null)}
          onSuccess={() => setDeleteDialog(null)}
        />
      )}
    </div>
  )
}

