import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { sitesApi } from '@/api/sites'
import { categoriesApi } from '@/api/categories'
import { productsApi } from '@/api/products'
import { imagesApi } from '@/api/images'
import { showcasesApi } from '@/api/showcases'
import { useAuthStore } from '@/stores/auth'
import CategoryForm from '@/features/categories/components/CategoryForm'
import DeleteCategoryDialog from '@/features/categories/components/DeleteCategoryDialog'
import ProductForm from '@/features/products/components/ProductForm'
import DeleteProductDialog from '@/features/products/components/DeleteProductDialog'
import ShowcaseForm from '@/features/showcases/components/ShowcaseForm'
import ImageUpload from '@/components/ImageUpload'
import ImageDisplay from '@/components/ImageDisplay'
import OrderTestingSection from '@/features/orders/components/OrderTestingSection'
import OrdersList from '@/features/orders/components/OrdersList'
import Inventory from '@/features/inventory/components/Inventory'
import type { Category, Product } from '@/types/api'

export default function SiteManagement() {
  const { id } = useParams<{ id: string }>()
  const { tenant } = useAuthStore()
  const [viewMode, setViewMode] = useState<'content' | 'categories' | 'products' | 'showcase' | 'images' | 'orders' | 'testing' | 'inventory'>('content')
  const [categoryForm, setCategoryForm] = useState<{ category?: Category; parentId?: string } | null>(null)
  const [deleteCategory, setDeleteCategory] = useState<{ id: string; name: string } | null>(null)
  const [productForm, setProductForm] = useState<{ product?: Product; categoryId?: string } | null>(null)
  const [deleteProduct, setDeleteProduct] = useState<{ id: string; name: string } | null>(null)
  const [showShowcaseForm, setShowShowcaseForm] = useState(false)
  const [showImageUpload, setShowImageUpload] = useState(false)

  const { data: siteData, isLoading: isLoadingSite, error: siteError } = useQuery({
    queryKey: ['sites', id],
    queryFn: () => sitesApi.get(id!),
    enabled: !!id,
  })

  const { data: categoriesData, isLoading: isLoadingCategories } = useQuery({
    queryKey: ['categories', id],
    queryFn: () => categoriesApi.list(id!),
    enabled: !!id && (viewMode === 'content' || viewMode === 'categories'),
  })

  const { data: productsData, isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products', id, tenant?.id],
    queryFn: () => productsApi.list({ tenantId: tenant!.id, siteId: id! }),
    enabled: !!id && !!tenant && (viewMode === 'content' || viewMode === 'products'),
  })

  const { data: imagesData, isLoading: isLoadingImages } = useQuery({
    queryKey: ['images', id, tenant?.id],
    queryFn: () => imagesApi.list({ tenantId: tenant!.id, siteId: id! }),
    enabled: !!id && !!tenant && viewMode === 'images',
  })

  const { data: showcaseData, isLoading: isLoadingShowcase } = useQuery({
    queryKey: ['showcases', id],
    queryFn: () => showcasesApi.getBySiteId(id!),
    enabled: !!id && (viewMode === 'content' || viewMode === 'showcase'),
    retry: false, // Don't retry on 404
  })

  const showcase = showcaseData?.showcase

  // Fetch showcase images
  const { data: showcaseImagesData } = useQuery({
    queryKey: ['images', id, tenant?.id, 'showcase'],
    queryFn: () => imagesApi.list({ tenantId: tenant!.id, siteId: id! }),
    enabled: !!id && !!tenant && !!showcase && showcase.imageIds.length > 0 && (viewMode === 'content' || viewMode === 'showcase'),
  })

  if (isLoadingSite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg">Loading site...</div>
      </div>
    )
  }

  if (siteError || !siteData?.site) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">Site not found</p>
          <Link to="/dashboard" className="text-indigo-600 hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  const site = siteData.site
  
  // Group products by category
  const productsByCategory = new Map<string, Product[]>()
  if (productsData?.products) {
    productsData.products.forEach((product) => {
      const categoryId = product.categoryId
      if (!productsByCategory.has(categoryId)) {
        productsByCategory.set(categoryId, [])
      }
      productsByCategory.get(categoryId)!.push(product)
    })
  }

  // Get category name by ID
  const getCategoryName = (categoryId: string): string => {
    const category = categoriesData?.categories.find((c) => c.id === categoryId)
    return category?.name || 'Unknown Category'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link
                to="/dashboard"
                className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-block"
              >
                ← Back to Dashboard
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">
                {site.title || site.slug}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {site.url || `Slug: ${site.slug}`}
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/sites/${site.id}/edit`}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Edit Site
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* View Mode Buttons */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-2 py-3">
            <button
              onClick={() => setViewMode('content')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'content'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Content
            </button>
            <button
              onClick={() => setViewMode('categories')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'categories'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Categories Only
            </button>
            <button
              onClick={() => setViewMode('products')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'products'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Products Only
            </button>
            <button
              onClick={() => setViewMode('showcase')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'showcase'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Showcase
            </button>
            <button
              onClick={() => setViewMode('images')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'images'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Images
            </button>
            <button
              onClick={() => setViewMode('orders')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'orders'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Orders
            </button>
            <button
              onClick={() => setViewMode('testing')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'testing'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Testing
            </button>
            <button
              onClick={() => setViewMode('inventory')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'inventory'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Inventory
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Content View: Categories with Products and Showcase */}
        {viewMode === 'content' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Site Content</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setCategoryForm({})}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  Create Category
                </button>
                <button
                  onClick={() => setProductForm({})}
                  className="px-4 py-2 text-sm font-medium text-indigo-600 border border-indigo-600 rounded-md hover:bg-indigo-50"
                >
                  Create Product
                </button>
                <button
                  onClick={() => setShowShowcaseForm(true)}
                  className="px-4 py-2 text-sm font-medium text-indigo-600 border border-indigo-600 rounded-md hover:bg-indigo-50"
                >
                  {showcase ? 'Manage Showcase' : 'Create Showcase'}
                </button>
              </div>
            </div>

            {/* Showcase Section */}
            {isLoadingShowcase ? (
              <div className="bg-white rounded-lg shadow p-4 text-center text-gray-500">
                Loading showcase...
              </div>
            ) : showcase ? (
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">Showcase</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {showcase.imageIds.length} image{showcase.imageIds.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowShowcaseForm(true)}
                    className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-gray-900"
                  >
                    Edit
                  </button>
                </div>
                {showcase.imageIds.length > 0 ? (
                  <div className="px-6 py-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      {showcase.imageIds.slice(0, 6).map((imageId) => (
                        <div
                          key={imageId}
                          className="aspect-square bg-gray-100 rounded-lg overflow-hidden"
                        >
                          <ImageDisplay
                            imageId={imageId}
                            alt="Showcase image"
                            size="full"
                            className="w-full h-full"
                          />
                        </div>
                      ))}
                    </div>
                    {showcase.imageIds.length > 6 && (
                      <p className="text-sm text-gray-500 mt-2">
                        + {showcase.imageIds.length - 6} more image{showcase.imageIds.length - 6 !== 1 ? 's' : ''}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="px-6 py-4 text-sm text-gray-500">
                    No images in showcase yet.
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">Showcase</h3>
                    <p className="text-sm text-gray-500 mt-1">No showcase created yet</p>
                  </div>
                  <button
                    onClick={() => setShowShowcaseForm(true)}
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                  >
                    Create Showcase
                  </button>
                </div>
              </div>
            )}

            {isLoadingCategories || isLoadingProducts ? (
              <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
                Loading categories and products...
              </div>
            ) : categoriesData?.categories && categoriesData.categories.length > 0 ? (
              <div className="space-y-4">
                {categoriesData.categories.map((category) => {
                  const categoryProducts = productsByCategory.get(category.id) || []
                  return (
                    <div key={category.id} className="bg-white rounded-lg shadow">
                      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                        <div>
                          <h3 className="text-lg font-medium text-gray-900">{category.name}</h3>
                          <p className="text-sm text-gray-500 mt-1">
                            Slug: <span className="font-mono">{category.slug}</span>
                            {categoryProducts.length > 0 && (
                              <span className="ml-4">
                                {categoryProducts.length} product{categoryProducts.length !== 1 ? 's' : ''}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setCategoryForm({ category })}
                            className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-gray-900"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteCategory({ id: category.id, name: category.name })}
                            className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      {categoryProducts.length > 0 && (
                        <div className="px-6 py-4">
                          <div className="space-y-2">
                            {categoryProducts.map((product) => (
                              <div
                                key={product.id}
                                className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded-md hover:bg-gray-100 gap-3"
                              >
                                <div className="flex items-center gap-3 flex-1">
                                  <ImageDisplay
                                    imageId={product.mainImageId}
                                    alt={product.title}
                                    size="thumbnail"
                                    fallback={
                                      <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">
                                        No Image
                                      </div>
                                    }
                                  />
                                  <div className="flex-1">
                                    <div className="font-medium text-gray-900">{product.title}</div>
                                    <div className="text-sm text-gray-500">
                                      <span className="font-semibold text-gray-700">
                                        ${(product.priceAmountCents / 100).toFixed(2)} {product.currencyCode}
                                      </span>
                                      <span className="ml-3">SKU: <span className="font-mono">{product.sku}</span></span>
                                      <span className="ml-3">Slug: <span className="font-mono">{product.slug}</span></span>
                                      <span className="ml-3">
                                        Status: <span className="capitalize">{product.status}</span>
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setProductForm({ product })}
                                    className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => setDeleteProduct({ id: product.id, name: product.title })}
                                    className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-700"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {categoryProducts.length === 0 && (
                        <div className="px-6 py-4 text-sm text-gray-500 flex justify-between items-center">
                          <span>No products in this category</span>
                          <button
                            onClick={() => setProductForm({ categoryId: category.id })}
                            className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            Add Product
                          </button>
                        </div>
                      )}
                      {categoryProducts.length > 0 && (
                        <div className="px-6 py-4 border-t border-gray-200">
                          <button
                            onClick={() => setProductForm({ categoryId: category.id })}
                            className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            + Add Product to {category.name}
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500 mb-4">No categories yet. Create your first category to get started!</p>
                <button
                  onClick={() => setCategoryForm({})}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  Create Category
                </button>
              </div>
            )}
          </div>
        )}

        {/* Categories Only View */}
        {viewMode === 'categories' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-900">Categories</h2>
              <button
                onClick={() => setCategoryForm({})}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
              >
                Create Category
              </button>
            </div>
            {isLoadingCategories ? (
              <p className="text-gray-500">Loading categories...</p>
            ) : categoriesData?.categories && categoriesData.categories.length > 0 ? (
              <div className="space-y-2">
                {categoriesData.categories.map((category) => (
                  <div key={category.id} className="flex justify-between items-center py-3 px-4 border border-gray-200 rounded-md">
                    <div>
                      <div className="font-medium text-gray-900">{category.name}</div>
                      <div className="text-sm text-gray-500">Slug: <span className="font-mono">{category.slug}</span></div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCategoryForm({ category })}
                        className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-gray-900"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteCategory({ id: category.id, name: category.name })}
                        className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No categories yet.</p>
            )}
          </div>
        )}

        {/* Products Only View */}
        {viewMode === 'products' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-900">Products</h2>
              <button
                onClick={() => setProductForm({})}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
              >
                Create Product
              </button>
            </div>
            {isLoadingProducts ? (
              <p className="text-gray-500">Loading products...</p>
            ) : productsData?.products && productsData.products.length > 0 ? (
              <div className="space-y-2">
                {productsData.products.map((product) => (
                  <div key={product.id} className="flex justify-between items-center py-3 px-4 border border-gray-200 rounded-md gap-3">
                    <div className="flex items-center gap-3 flex-1">
                      <ImageDisplay
                        imageId={product.mainImageId}
                        alt={product.title}
                        size="thumbnail"
                        fallback={
                          <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">
                            No Image
                          </div>
                        }
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{product.title}</div>
                        <div className="text-sm text-gray-500">
                          <span className="font-semibold text-gray-700">
                            ${(product.priceAmountCents / 100).toFixed(2)} {product.currencyCode}
                          </span>
                          <span className="ml-3">SKU: <span className="font-mono">{product.sku}</span></span>
                          <span className="ml-3">Slug: <span className="font-mono">{product.slug}</span></span>
                          <span className="ml-3">Category: {getCategoryName(product.categoryId)}</span>
                          <span className="ml-3">Status: <span className="capitalize">{product.status}</span></span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setProductForm({ product })}
                        className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteProduct({ id: product.id, name: product.title })}
                        className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No products yet.</p>
            )}
          </div>
        )}

        {/* Images View */}
        {viewMode === 'images' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Image Library</h2>
              {tenant && id && (
                <button
                  onClick={() => setShowImageUpload(true)}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  Upload Image
                </button>
              )}
            </div>

            {isLoadingImages ? (
              <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
                Loading images...
              </div>
            ) : imagesData?.images && imagesData.images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {imagesData.images.map((image) => (
                  <div
                    key={image.id}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <div className="aspect-square bg-gray-100">
                      <ImageDisplay
                        imageId={image.id}
                        alt={image.name}
                        size="full"
                        className="w-full h-full"
                      />
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-medium text-gray-900 truncate" title={image.name}>
                        {image.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {(image.sizeBytes / 1024).toFixed(1)} KB
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(image.createdAt * 1000).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500 mb-4">No images yet. Upload your first image to get started!</p>
                {tenant && id && (
                  <button
                    onClick={() => setShowImageUpload(true)}
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                  >
                    Upload Image
                  </button>
                )}
              </div>
            )}

            {/* Image Upload Modal */}
            {showImageUpload && tenant && id && (
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Upload Image</h3>
                  <ImageUpload
                    tenantId={tenant.id}
                    siteId={id}
                    onImageUploaded={() => {
                      setShowImageUpload(false)
                    }}
                    onImageRemoved={undefined}
                    label=""
                  />
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => setShowImageUpload(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders View */}
        {viewMode === 'orders' && id && (
          <OrdersList siteId={id} />
        )}

        {/* Testing View */}
        {viewMode === 'testing' && id && (
          <OrderTestingSection siteId={id} />
        )}

        {/* Inventory View */}
        {viewMode === 'inventory' && id && (
          <Inventory siteId={id} />
        )}

        {/* Showcase View */}
        {viewMode === 'showcase' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Showcase</h2>
              <button
                onClick={() => setShowShowcaseForm(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
              >
                {showcase ? 'Manage Showcase' : 'Create Showcase'}
              </button>
            </div>

            {isLoadingShowcase ? (
              <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
                Loading showcase...
              </div>
            ) : showcase ? (
              <div className="bg-white rounded-lg shadow p-6">
                {showcase.imageIds.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {showcase.imageIds.map((imageId) => {
                      const image = showcaseImagesData?.images.find(img => img.id === imageId)
                      return (
                        <div
                          key={imageId}
                          className="bg-gray-100 rounded-lg overflow-hidden aspect-square"
                        >
                          <ImageDisplay
                            imageId={imageId}
                            alt={image?.name || 'Showcase image'}
                            size="full"
                            className="w-full h-full"
                          />
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-8">
                    <p className="mb-4">No images in showcase yet.</p>
                    <button
                      onClick={() => setShowShowcaseForm(true)}
                      className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                    >
                      Add Images
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500 mb-4">No showcase created yet. Create your showcase to get started!</p>
                <button
                  onClick={() => setShowShowcaseForm(true)}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  Create Showcase
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Category Form Modal */}
      {categoryForm && id && (
        <CategoryForm
          siteId={id}
          category={categoryForm.category}
          parentId={categoryForm.parentId}
          onSuccess={() => setCategoryForm(null)}
          onCancel={() => setCategoryForm(null)}
        />
      )}

      {/* Delete Category Dialog */}
      {deleteCategory && id && (
        <DeleteCategoryDialog
          categoryId={deleteCategory.id}
          categoryName={deleteCategory.name}
          siteId={id}
          onClose={() => setDeleteCategory(null)}
          onSuccess={() => setDeleteCategory(null)}
        />
      )}

      {/* Product Form Modal */}
      {productForm && id && (
        <ProductForm
          siteId={id}
          product={productForm.product}
          categoryId={productForm.categoryId}
          onSuccess={() => setProductForm(null)}
          onCancel={() => setProductForm(null)}
        />
      )}

      {/* Delete Product Dialog */}
      {deleteProduct && (
        <DeleteProductDialog
          productId={deleteProduct.id}
          productName={deleteProduct.name}
          onClose={() => setDeleteProduct(null)}
          onSuccess={() => setDeleteProduct(null)}
        />
      )}

      {/* Showcase Form Modal */}
      {showShowcaseForm && id && (
        <ShowcaseForm
          siteId={id}
          onSuccess={() => setShowShowcaseForm(false)}
          onCancel={() => setShowShowcaseForm(false)}
        />
      )}
    </div>
  )
}
