import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { imagesApi } from '@/api/images';
import ImageDisplay from './ImageDisplay';

interface ImageSelectorProps {
  tenantId: string;
  siteId: string;
  onSelect: (imageId: string) => void;
  onClose: () => void;
}

export default function ImageSelector({ tenantId, siteId, onSelect, onClose }: ImageSelectorProps) {
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);

  const { data: imagesData, isLoading } = useQuery({
    queryKey: ['images', siteId, tenantId],
    queryFn: () => imagesApi.list({ tenantId, siteId }),
  });

  const handleSelect = () => {
    if (selectedImageId) {
      onSelect(selectedImageId);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">Select Image from Library</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            <span className="sr-only">Close</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="text-center text-gray-500 py-8">Loading images...</div>
          ) : imagesData?.images && imagesData.images.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {imagesData.images.map((image) => (
                <div
                  key={image.id}
                  onClick={() => setSelectedImageId(image.id)}
                  className={`
                    cursor-pointer rounded-lg border-2 overflow-hidden transition-all
                    ${
                      selectedImageId === image.id
                        ? 'border-indigo-500 ring-2 ring-indigo-200'
                        : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="aspect-square bg-gray-100">
                    <ImageDisplay
                      imageId={image.id}
                      alt={image.name}
                      size="full"
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-gray-900 truncate" title={image.name}>
                      {image.name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <p>No images in your library yet.</p>
              <p className="text-sm mt-2">Upload an image first to use it here.</p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSelect}
            disabled={!selectedImageId}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Select Image
          </button>
        </div>
      </div>
    </div>
  );
}

