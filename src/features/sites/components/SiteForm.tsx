import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sitesApi } from '@/api/sites'

interface SiteFormProps {
  mode: 'create' | 'edit'
}

export default function SiteForm({ mode }: SiteFormProps) {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')

  // Fetch site data if editing
  const { data: siteData, isLoading: isLoadingSite } = useQuery({
    queryKey: ['sites', id],
    queryFn: () => sitesApi.get(id!),
    enabled: mode === 'edit' && !!id,
  })

  // Load site data when editing
  useEffect(() => {
    if (siteData?.site) {
      setSlug(siteData.site.slug)
      setTitle(siteData.site.title || '')
      setUrl(siteData.site.url || '')
    }
  }, [siteData])

  const createMutation = useMutation({
    mutationFn: sitesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] })
      navigate('/dashboard', { replace: true })
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create site'
      setError(errorMessage)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { slug?: string; title?: string | null; url?: string | null } }) =>
      sitesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] })
      queryClient.invalidateQueries({ queryKey: ['sites', id] })
      navigate('/dashboard', { replace: true })
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update site'
      setError(errorMessage)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!slug.trim()) {
      setError('Slug is required')
      return
    }

    if (mode === 'create') {
      createMutation.mutate({
        slug: slug.trim(),
        title: title.trim() || undefined,
        url: url.trim() || undefined,
      })
    } else if (id) {
      updateMutation.mutate({
        id,
        data: {
          slug: slug.trim(),
          title: title.trim() || null,
          url: url.trim() || null,
        },
      })
    }
  }

  if (mode === 'edit' && isLoadingSite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg">Loading site...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">
              {mode === 'create' ? 'Create New Site' : 'Edit Site'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="slug" className="block text-sm font-medium text-gray-700">
                Slug <span className="text-red-500">*</span>
              </label>
              <input
                id="slug"
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="my-store"
              />
              <p className="mt-1 text-xs text-gray-500">
                URL-friendly identifier (e.g., "my-store"). Must be unique per tenant.
              </p>
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                Title
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="My Store"
              />
              <p className="mt-1 text-xs text-gray-500">Display name for the site (optional)</p>
            </div>

            <div>
              <label htmlFor="url" className="block text-sm font-medium text-gray-700">
                URL
              </label>
              <input
                id="url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="https://mystore.com"
              />
              <p className="mt-1 text-xs text-gray-500">Full URL to the site (optional)</p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving...'
                  : mode === 'create'
                  ? 'Create Site'
                  : 'Update Site'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

