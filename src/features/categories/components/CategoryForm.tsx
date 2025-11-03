import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { categoriesApi } from '@/api/categories'
import type { Category } from '@/types/api'

interface CategoryFormProps {
  siteId: string
  category?: Category
  parentId?: string
  onSuccess: () => void
  onCancel: () => void
}

export default function CategoryForm({ siteId, category, parentId, onSuccess, onCancel }: CategoryFormProps) {
  const queryClient = useQueryClient()
  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [selectedParentId, setSelectedParentId] = useState<string>('')
  const [error, setError] = useState('')

  // Fetch categories for parent selection
  const { data: categoriesData } = useQuery({
    queryKey: ['categories', siteId],
    queryFn: () => categoriesApi.list(siteId),
  })

  // Load category data if editing
  useEffect(() => {
    if (category) {
      setSlug(category.slug)
      setName(category.name)
      setSelectedParentId(category.parentId || '')
    } else if (parentId) {
      setSelectedParentId(parentId)
    }
  }, [category, parentId])

  const createMutation = useMutation({
    mutationFn: categoriesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories', siteId] })
      onSuccess()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create category'
      setError(errorMessage)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { slug?: string; name?: string; parentId?: string | null } }) =>
      categoriesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories', siteId] })
      onSuccess()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update category'
      setError(errorMessage)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!slug.trim() || !name.trim()) {
      setError('Slug and name are required')
      return
    }

    if (category) {
      // Update
      updateMutation.mutate({
        id: category.id,
        data: {
          slug: slug.trim(),
          name: name.trim(),
          parentId: selectedParentId || null,
        },
      })
    } else {
      // Create
      createMutation.mutate({
        siteId,
        slug: slug.trim(),
        name: name.trim(),
        parentId: selectedParentId || undefined,
      })
    }
  }

  // Filter out current category from parent options (to prevent circular references)
  const availableParents = categoriesData?.categories.filter((c) => c.id !== category?.id) || []

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {category ? 'Edit Category' : 'Create Category'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Category Name"
              />
            </div>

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
                placeholder="category-slug"
              />
              <p className="mt-1 text-xs text-gray-500">URL-friendly identifier (e.g., "electronics")</p>
            </div>

            <div>
              <label htmlFor="parent" className="block text-sm font-medium text-gray-700">
                Parent Category
              </label>
              <select
                id="parent"
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">None (Top Level)</option>
                {availableParents.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">Optional: Make this a subcategory</p>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onCancel}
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
                  : category
                  ? 'Update Category'
                  : 'Create Category'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

