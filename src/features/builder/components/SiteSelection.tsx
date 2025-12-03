import { useQuery } from '@tanstack/react-query'
import { sitesApi } from '@/api/sites'
import type { Site } from '@/types/api'

interface SiteSelectionProps {
  onSelectSite: (site: Site) => void
}

export default function SiteSelection({ onSelectSite }: SiteSelectionProps) {
  const { data: sitesData, isLoading, error } = useQuery({
    queryKey: ['sites'],
    queryFn: () => sitesApi.list(),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-lg text-gray-500">Loading sites...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-2">Error loading sites</p>
          <p className="text-sm text-gray-500">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    )
  }

  if (!sitesData || sitesData.sites.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">No Sites Available</h2>
          <p className="text-gray-600 mb-6">
            You need to create a site before you can use the web builder.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Web Builder</h1>
          <p className="text-gray-600">Select a site to start building</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sitesData.sites.map((site) => (
            <button
              key={site.id}
              onClick={() => onSelectSite(site)}
              className="bg-white rounded-lg shadow-md p-6 text-left hover:shadow-lg transition-shadow border-2 border-transparent hover:border-indigo-500"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {site.title || site.slug}
              </h3>
              <p className="text-sm text-gray-500 mb-1">
                Slug: <span className="font-mono">{site.slug}</span>
              </p>
              {site.url && (
                <p className="text-sm text-gray-500">
                  URL: <span className="text-indigo-600">{site.url}</span>
                </p>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

