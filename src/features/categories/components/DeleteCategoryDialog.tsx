import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { categoriesApi } from '@/api/categories'

interface DeleteCategoryDialogProps {
  categoryId: string
  categoryName: string
  siteId: string
  onClose: () => void
  onSuccess?: () => void
}

export default function DeleteCategoryDialog({
  categoryId,
  categoryName,
  siteId,
  onClose,
  onSuccess,
}: DeleteCategoryDialogProps) {
  const queryClient = useQueryClient()
  const [confirmText, setConfirmText] = useState('')

  const deleteMutation = useMutation({
    mutationFn: () => categoriesApi.delete(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories', siteId] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      onSuccess?.()
      onClose()
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete category'
      alert(errorMessage)
    },
  })

  const handleDelete = () => {
    if (confirmText === 'DELETE') {
      deleteMutation.mutate()
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Delete Category</h3>
          <p className="text-sm text-gray-500 mb-4">
            Are you sure you want to delete <strong>{categoryName}</strong>? This action cannot be undone.
          </p>
          <p className="text-sm text-gray-500 mb-4">
            <strong>Note:</strong> Categories with subcategories cannot be deleted. Please delete subcategories first.
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Type <strong>DELETE</strong> to confirm:
          </p>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="DELETE"
          />
          {deleteMutation.isError && (
            <p className="mt-2 text-sm text-red-600">
              {deleteMutation.error instanceof Error ? deleteMutation.error.message : 'Failed to delete category'}
            </p>
          )}
        </div>
        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={confirmText !== 'DELETE' || deleteMutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete Category'}
          </button>
        </div>
      </div>
    </div>
  )
}

