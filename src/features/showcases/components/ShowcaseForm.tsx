import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { showcasesApi } from '@/api/showcases'
import { imagesApi } from '@/api/images'
import { useAuthStore } from '@/stores/auth'
import ImageDisplay from '@/components/ImageDisplay'
import ImageUpload from '@/components/ImageUpload'

interface ShowcaseFormProps {
  siteId: string
  onSuccess: () => void
  onCancel: () => void
}

export default function ShowcaseForm({ siteId, onSuccess, onCancel }: ShowcaseFormProps) {
  const queryClient = useQueryClient()
  const { tenant } = useAuthStore()
  const [error, setError] = useState('')
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  // Fetch existing showcase
  const { data: showcaseData, isLoading: isLoadingShowcase } = useQuery({
    queryKey: ['showcases', siteId],
    queryFn: () => showcasesApi.getBySiteId(siteId),
    retry: false, // Don't retry on 404
  })

  const showcase = showcaseData?.showcase

  // Fetch images for display
  const { data: imagesData } = useQuery({
    queryKey: ['images', siteId, tenant?.id],
    queryFn: () => imagesApi.list({ tenantId: tenant!.id, siteId }),
    enabled: !!tenant && !!siteId && !!showcase && showcase.imageIds.length > 0,
  })

  const createMutation = useMutation({
    mutationFn: showcasesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['showcases', siteId] })
      onSuccess()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create showcase'
      setError(errorMessage)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { imageIds: string[] } }) =>
      showcasesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['showcases', siteId] })
      onSuccess()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update showcase'
      setError(errorMessage)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: showcasesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['showcases', siteId] })
      onSuccess()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete showcase'
      setError(errorMessage)
    },
  })

  const handleImageUploaded = async (imageId: string) => {
    setError('')
    
    if (showcase) {
      // Update existing showcase
      const newImageIds = [...showcase.imageIds, imageId]
      updateMutation.mutate({
        id: showcase.id,
        data: { imageIds: newImageIds },
      })
    } else {
      // Create new showcase with first image
      createMutation.mutate({
        siteId,
        imageIds: [imageId],
      })
    }
  }

  const handleRemoveImage = (imageIdToRemove: string) => {
    if (!showcase) return
    
    setError('')
    const newImageIds = showcase.imageIds.filter(id => id !== imageIdToRemove)
    updateMutation.mutate({
      id: showcase.id,
      data: { imageIds: newImageIds },
    })
  }

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    
    if (draggedIndex === null || !showcase) return
    
    const newImageIds = [...showcase.imageIds]
    const [removed] = newImageIds.splice(draggedIndex, 1)
    newImageIds.splice(dropIndex, 0, removed)
    
    setDraggedIndex(null)
    updateMutation.mutate({
      id: showcase.id,
      data: { imageIds: newImageIds },
    })
  }

  const handleDeleteShowcase = () => {
    if (!showcase) return
    
    if (window.confirm('Are you sure you want to delete this showcase? This will remove all images from the showcase.')) {
      deleteMutation.mutate(showcase.id)
    }
  }

  // Get image objects from IDs
  const showcaseImages = showcase?.imageIds
    .map(id => imagesData?.images.find(img => img.id === id))
    .filter((img): img is NonNullable<typeof img> => img !== undefined) || []

  if (isLoadingShowcase) {
    return (
      <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-6">
          <div className="text-center">Loading showcase...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              {showcase ? 'Manage Showcase' : 'Create Showcase'}
            </h3>
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          {/* Upload New Images */}
          {tenant && (
            <div className="mb-6">
              <ImageUpload
                tenantId={tenant.id}
                siteId={siteId}
                onImageUploaded={handleImageUploaded}
                label="Add Images to Showcase"
              />
            </div>
          )}

          {/* Showcase Images Gallery */}
          {showcase && showcase.imageIds.length > 0 ? (
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">
                Showcase Images ({showcase.imageIds.length})
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {showcase.imageIds.map((imageId, index) => {
                  const image = showcaseImages.find(img => img.id === imageId)
                  return (
                    <div
                      key={imageId}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                      className="relative group cursor-move bg-gray-100 rounded-lg overflow-hidden aspect-square"
                    >
                      <ImageDisplay
                        imageId={imageId}
                        alt={image?.name || `Showcase image ${index + 1}`}
                        size="full"
                        className="w-full h-full"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity flex items-center justify-center">
                        <button
                          onClick={() => handleRemoveImage(imageId)}
                          className="opacity-0 group-hover:opacity-100 bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm hover:bg-red-700 transition-opacity"
                          title="Remove image"
                        >
                          ×
                        </button>
                      </div>
                      <div className="absolute top-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                        {index + 1}
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Drag images to reorder them
              </p>
            </div>
          ) : showcase ? (
            <div className="mb-6 p-8 text-center text-gray-500 bg-gray-50 rounded-lg">
              <p>No images in showcase yet. Upload images above to get started.</p>
            </div>
          ) : null}

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t border-gray-200">
            <div>
              {showcase && (
                <button
                  onClick={handleDeleteShowcase}
                  disabled={deleteMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-red-600 border border-red-300 rounded-md hover:bg-red-50 disabled:opacity-50"
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete Showcase'}
                </button>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

