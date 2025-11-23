import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { productsApi } from '@/api/products'
import { categoriesApi } from '@/api/categories'
import { useAuthStore } from '@/stores/auth'
import ImageUpload from '@/components/ImageUpload'
import type { Product } from '@/types/api'

interface ProductFormProps {
  siteId: string
  product?: Product
  categoryId?: string
  onSuccess: () => void
  onCancel: () => void
}

export default function ProductForm({ siteId, product, categoryId, onSuccess, onCancel }: ProductFormProps) {
  const queryClient = useQueryClient()
  const { tenant } = useAuthStore()
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('')
  const [status, setStatus] = useState<'draft' | 'active' | 'archived'>('draft')
  const [mainImageId, setMainImageId] = useState<string | null>(null)
  const [price, setPrice] = useState('')
  const [currencyCode, setCurrencyCode] = useState('USD')
  const [sku, setSku] = useState('')
  const [initialQuantity, setInitialQuantity] = useState('0')
  const [isUnlimited, setIsUnlimited] = useState(false)
  const [error, setError] = useState('')

  // Fetch categories for dropdown
  const { data: categoriesData } = useQuery({
    queryKey: ['categories', siteId],
    queryFn: () => categoriesApi.list(siteId),
  })

  // Load product data if editing
  useEffect(() => {
    if (product) {
      setSlug(product.slug)
      setTitle(product.title)
      setDescription(product.description || '')
      setSelectedCategoryId(product.categoryId)
      setStatus(product.status)
      setMainImageId(product.mainImageId || null)
      setPrice((product.priceAmountCents / 100).toFixed(2))
      setCurrencyCode(product.currencyCode)
      setSku(product.sku)
    } else if (categoryId) {
      setSelectedCategoryId(categoryId)
    }
  }, [product, categoryId])

  const createMutation = useMutation({
    mutationFn: productsApi.create,
    onSuccess: async (data) => {
      // If mainImageId wasn't included in create (backend doesn't support it yet),
      // try to update the product with it as a fallback
      if (mainImageId && data.product && !data.product.mainImageId) {
        try {
          await productsApi.update(data.product.id, { mainImageId })
        } catch (err) {
          console.error('Failed to update product with image:', err)
          // Don't fail the whole operation if image update fails
        }
      }
      queryClient.invalidateQueries({ queryKey: ['products'] })
      onSuccess()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create product'
      setError(errorMessage)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { slug?: string; title?: string; description?: string | null; status?: 'draft' | 'active' | 'archived'; categoryId?: string; mainImageId?: string | null; priceAmountCents?: number; currencyCode?: string; sku?: string } }) =>
      productsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      onSuccess()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update product'
      setError(errorMessage)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!slug.trim() || !title.trim()) {
      setError('Slug and title are required')
      return
    }

    if (!selectedCategoryId) {
      setError('Category is required')
      return
    }

    if (!sku.trim()) {
      setError('SKU is required')
      return
    }

    const priceValue = parseFloat(price)
    if (isNaN(priceValue) || priceValue < 0) {
      setError('Price must be a valid number >= 0')
      return
    }

    const priceAmountCents = Math.round(priceValue * 100)

    if (product) {
      // Update
      updateMutation.mutate({
        id: product.id,
        data: {
          slug: slug.trim(),
          title: title.trim(),
          description: description.trim() || null,
          status,
          categoryId: selectedCategoryId,
          mainImageId: mainImageId || null,
          priceAmountCents,
          currencyCode: currencyCode || 'USD',
          sku: sku.trim(),
        },
      })
    } else {
      // Create
      const quantityValue = isUnlimited ? -1 : (parseInt(initialQuantity) || 0)
      if (!isUnlimited && (isNaN(quantityValue) || quantityValue < 0)) {
        setError('Quantity must be a non-negative number')
        return
      }
      createMutation.mutate({
        siteId,
        slug: slug.trim(),
        title: title.trim(),
        description: description.trim() || undefined,
        status,
        categoryId: selectedCategoryId,
        mainImageId: mainImageId || null,
        priceAmountCents,
        currencyCode: currencyCode || 'USD',
        sku: sku.trim(),
        initialQuantity: quantityValue,
      })
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {product ? 'Edit Product' : 'Create Product'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Product Title"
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
                placeholder="product-slug"
              />
              <p className="mt-1 text-xs text-gray-500">URL-friendly identifier (e.g., "product-name")</p>
            </div>

            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="category"
                required
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">Select a category</option>
                {categoriesData?.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Product description..."
              />
            </div>

            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                Status
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'active' | 'archived')}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                  Price <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex rounded-md shadow-sm">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                    {currencyCode}
                  </span>
                  <input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="flex-1 block w-full px-3 py-2 rounded-none rounded-r-md border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="0.00"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">Price in {currencyCode}</p>
              </div>
              <div>
                <label htmlFor="currencyCode" className="block text-sm font-medium text-gray-700">
                  Currency Code
                </label>
                <select
                  id="currencyCode"
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="CAD">CAD</option>
                  <option value="AUD">AUD</option>
                  <option value="JPY">JPY</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="sku" className="block text-sm font-medium text-gray-700">
                  SKU <span className="text-red-500">*</span>
                </label>
                <input
                  id="sku"
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="PROD-001"
                />
                <p className="mt-1 text-xs text-gray-500">Stock Keeping Unit (unique identifier)</p>
              </div>
              {!product && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Initial Inventory
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        id="isUnlimited"
                        type="checkbox"
                        checked={isUnlimited}
                        onChange={(e) => setIsUnlimited(e.target.checked)}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                      <label htmlFor="isUnlimited" className="text-sm text-gray-700 flex items-center gap-1 cursor-pointer">
                        <span>Unlimited</span>
                        <span className="text-indigo-600 font-semibold">(∞)</span>
                      </label>
                    </div>
                    {!isUnlimited && (
                      <>
                        <input
                          id="initialQuantity"
                          type="number"
                          min="0"
                          value={initialQuantity}
                          onChange={(e) => setInitialQuantity(e.target.value)}
                          className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                          placeholder="0"
                        />
                        <p className="text-xs text-gray-500">Initial inventory quantity (default: 0)</p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {tenant && (
              <div>
                <ImageUpload
                  tenantId={tenant.id}
                  siteId={siteId}
                  currentImageId={mainImageId}
                  onImageUploaded={(imageId) => {
                    setMainImageId(imageId)
                    // If editing, update the product immediately
                    if (product) {
                      updateMutation.mutate({
                        id: product.id,
                        data: { mainImageId: imageId },
                      })
                    }
                  }}
                  onImageRemoved={() => {
                    setMainImageId(null)
                    // If editing, update the product immediately
                    if (product) {
                      updateMutation.mutate({
                        id: product.id,
                        data: { mainImageId: null },
                      })
                    }
                  }}
                  label="Product Image (Optional)"
                />
              </div>
            )}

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
                  : product
                  ? 'Update Product'
                  : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

