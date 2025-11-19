import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsApi } from '@/api/products'
import { inventoryApi } from '@/api/inventory'
import { useAuthStore } from '@/stores/auth'
import ImageDisplay from '@/components/ImageDisplay'
import type { Product } from '@/types/api'
import type { Inventory } from '@/api/inventory'

interface InventoryProps {
  siteId: string
}

interface ProductWithInventory extends Product {
  inventoryQuantity: number // -1 means unlimited
  isUnlimited: boolean
  inventoryId?: string // ID of inventory record if it exists
}

export default function Inventory({ siteId }: InventoryProps) {
  const { tenant } = useAuthStore()
  const queryClient = useQueryClient()
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [quantityValues, setQuantityValues] = useState<Record<string, string>>({})
  const [unlimitedFlags, setUnlimitedFlags] = useState<Record<string, boolean>>({})
  const [error, setError] = useState<string>('')

  // Fetch products
  const { data: productsData, isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products', siteId, tenant?.id],
    queryFn: () => productsApi.list({ tenantId: tenant!.id, siteId }),
    enabled: !!tenant && !!siteId,
  })

  // Fetch inventory data - API returns { inventories: [...] }
  const { data: inventoryData, error: inventoryError } = useQuery({
    queryKey: ['inventory', siteId],
    queryFn: () => inventoryApi.list({ siteId }),
    enabled: !!siteId,
    retry: false, // Don't retry if endpoint doesn't exist
    staleTime: 30000, // Cache for 30 seconds
  })
  
  // Track if inventory API is available
  const hasInventoryApi = !inventoryError

  // Combine products with inventory data
  // Products without inventory records are treated as unlimited (quantity: -1)
  const productsWithInventory: ProductWithInventory[] = (productsData?.products || []).map((product) => {
    const inventoryItem = inventoryData?.inventories?.find((inv) => inv.productId === product.id)
    const isUnlimited = inventoryItem ? inventoryItem.quantity === -1 : true // No record = unlimited
    return {
      ...product,
      inventoryQuantity: inventoryItem?.quantity ?? -1, // -1 = unlimited
      isUnlimited,
      inventoryId: inventoryItem?.id,
    }
  })

  // Update inventory mutation
  const updateInventoryMutation = useMutation({
    mutationFn: async ({ productId, quantity, isUnlimited, inventoryId }: { productId: string; quantity: number; isUnlimited: boolean; inventoryId?: string }) => {
      if (!hasInventoryApi) {
        throw new Error('Inventory API is not available. Please ensure the backend inventory endpoints are configured.')
      }
      
      const quantityValue = isUnlimited ? -1 : quantity
      
      // Get product info (needed for create if record doesn't exist)
      const product = productsData?.products.find(p => p.id === productId)
      if (!product) {
        throw new Error('Product not found')
      }
      
      // If we have an inventoryId, try to update first
      if (inventoryId) {
        try {
          return await inventoryApi.update(productId, { quantity: quantityValue })
        } catch (err: unknown) {
          // If update fails with 404, the record might have been deleted
          // Try to create a new one instead
          if (err instanceof Error && err.message.includes('404')) {
            return await inventoryApi.create({
              productId,
              siteId: product.siteId,
              quantity: quantityValue,
              safetyStock: 0,
            })
          }
          throw err
        }
      }
      
      // If no inventory record exists, create one
      try {
        return await inventoryApi.create({
          productId,
          siteId: product.siteId,
          quantity: quantityValue,
          safetyStock: 0,
        })
      } catch (err: unknown) {
        // If create fails because record already exists (400 error), try update instead
        // This can happen if inventory was created between our list call and the create call
        if (err instanceof Error) {
          const errorMsg = err.message.toLowerCase()
          if (errorMsg.includes('already exists') || errorMsg.includes('400')) {
            // Try to update instead - the record must exist now
            return await inventoryApi.update(productId, { quantity: quantityValue })
          }
        }
        throw err
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory', siteId] })
      queryClient.invalidateQueries({ queryKey: ['products', siteId] })
      setEditingProductId(null)
      setError('')
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update inventory'
      setError(errorMessage)
    },
  })

  const handleEdit = (product: ProductWithInventory) => {
    setEditingProductId(product.id)
    setQuantityValues({
      ...quantityValues,
      [product.id]: product.isUnlimited ? '' : (product.inventoryQuantity === -1 ? '' : product.inventoryQuantity.toString()),
    })
    setUnlimitedFlags({
      ...unlimitedFlags,
      [product.id]: product.isUnlimited,
    })
  }

  const handleSave = (product: ProductWithInventory) => {
    const isUnlimited = unlimitedFlags[product.id] || false
    const quantityStr = quantityValues[product.id] || '0'
    
    if (!isUnlimited) {
      const quantityNum = parseInt(quantityStr)
      if (isNaN(quantityNum) || quantityNum < 0) {
        setError('Quantity must be a non-negative number')
        return
      }
    }
    
    const quantity = isUnlimited ? -1 : (parseInt(quantityStr) || 0)

    updateInventoryMutation.mutate({ 
      productId: product.id, 
      quantity, 
      isUnlimited,
      inventoryId: product.inventoryId,
    })
  }

  const handleCancel = (productId: string) => {
    setEditingProductId(null)
    setQuantityValues({ ...quantityValues, [productId]: '' })
    setUnlimitedFlags({ ...unlimitedFlags, [productId]: false })
    setError('')
  }

  const handleUnlimitedToggle = (productId: string) => {
    setUnlimitedFlags({
      ...unlimitedFlags,
      [productId]: !unlimitedFlags[productId],
    })
  }

  if (isLoadingProducts) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
        Loading inventory...
      </div>
    )
  }

  if (!productsData?.products || productsData.products.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-500">No products found. Create products to manage inventory.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-medium text-gray-900">Inventory Management</h2>
          <p className="text-sm text-gray-500 mt-1">
            Manage inventory quantities for all products in this store
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  SKU
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Current Inventory
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {productsWithInventory.map((product) => {
                const isEditing = editingProductId === product.id
                const isUnlimited = unlimitedFlags[product.id] ?? product.isUnlimited
                const quantityValue = quantityValues[product.id] ?? (product.isUnlimited ? '' : (product.inventoryQuantity === -1 ? '' : product.inventoryQuantity.toString() || '0'))

                return (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <ImageDisplay
                          imageId={product.mainImageId}
                          alt={product.title}
                          size="thumbnail"
                          fallback={
                            <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">
                              No Image
                            </div>
                          }
                        />
                        <div>
                          <div className="text-sm font-medium text-gray-900">{product.title}</div>
                          <div className="text-sm text-gray-500">
                            ${(product.priceAmountCents / 100).toFixed(2)} {product.currencyCode}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-mono">{product.sku}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        product.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : product.status === 'draft'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {product.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isUnlimited}
                              onChange={() => handleUnlimitedToggle(product.id)}
                              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                            />
                            <label className="text-sm text-gray-700 flex items-center gap-1">
                              <span>Unlimited</span>
                              <span className="text-indigo-600 font-semibold">(∞)</span>
                            </label>
                          </div>
                          {!isUnlimited && (
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={quantityValue}
                              onChange={(e) =>
                                setQuantityValues({
                                  ...quantityValues,
                                  [product.id]: e.target.value,
                                })
                              }
                              className="block w-32 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                              placeholder="0"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-900">
                          {product.isUnlimited || product.inventoryQuantity === -1 ? (
                            <span className="font-semibold text-indigo-600 text-lg">∞</span>
                          ) : (
                            <span className="font-semibold">{product.inventoryQuantity}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {isEditing ? (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleSave(product)}
                            disabled={updateInventoryMutation.isPending}
                            className="px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {updateInventoryMutation.isPending ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            onClick={() => handleCancel(product.id)}
                            disabled={updateInventoryMutation.isPending}
                            className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEdit(product)}
                          className="px-3 py-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">Inventory Management Tips</h3>
            <div className="mt-2 text-sm text-blue-700">
              <ul className="list-disc list-inside space-y-1">
                <li>Set a product to "Unlimited" if you don't want to track inventory for it</li>
                <li>Manually update quantities as you receive stock or make sales</li>
                <li>Inventory is automatically updated when orders are created or cancelled</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

