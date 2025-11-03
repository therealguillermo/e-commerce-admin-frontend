import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { imagesApi } from '@/api/images';
import ImageDisplay from './ImageDisplay';
import ImageSelector from './ImageSelector';

interface ImageUploadProps {
  tenantId: string;
  siteId: string;
  currentImageId?: string | null;
  onImageUploaded: (imageId: string) => void;
  onImageRemoved?: () => void;
  label?: string;
  accept?: string;
  maxSizeMB?: number;
}

export default function ImageUpload({
  tenantId,
  siteId,
  currentImageId,
  onImageUploaded,
  onImageRemoved,
  label = 'Image',
  accept = 'image/*',
  maxSizeMB = 5,
}: ImageUploadProps) {
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [showImageSelector, setShowImageSelector] = useState(false);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => imagesApi.upload(file, { tenantId, siteId }),
    onSuccess: (data) => {
      setPreview(null);
      setError('');
      onImageUploaded(data.image.id);
      queryClient.invalidateQueries({ queryKey: ['images'] });
    },
    onError: (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload image';
      setError(errorMessage);
      setPreview(null);
    },
  });

  const handleFile = (file: File) => {
    setError('');

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setError(`Image size must be less than ${maxSizeMB}MB`);
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload
    uploadMutation.mutate(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleRemove = () => {
    if (onImageRemoved) {
      setPreview(null);
      onImageRemoved();
    }
  };

  const handleSelectExisting = (imageId: string) => {
    setError('');
    setPreview(null);
    onImageUploaded(imageId);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">{label}</label>

      {/* Current Image Display */}
      {currentImageId && !preview && (
        <div className="relative inline-block">
          <ImageDisplay imageId={currentImageId} alt="Current" size="medium" />
          {onImageRemoved && (
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-0 right-0 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-700"
            >
              ×
            </button>
          )}
        </div>
      )}

      {/* Preview */}
      {preview && (
        <div className="relative inline-block">
          <img
            src={preview}
            alt="Preview"
            className="w-32 h-32 object-cover rounded"
          />
        </div>
      )}

      {/* Upload Area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors
          ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-gray-300 hover:border-gray-400'
          }
          ${uploadMutation.isPending ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input
          type="file"
          accept={accept}
          onChange={handleFileInput}
          disabled={uploadMutation.isPending}
          className="hidden"
          id="image-upload"
        />
        <label
          htmlFor="image-upload"
          className="cursor-pointer block"
        >
          {uploadMutation.isPending ? (
            <div className="text-sm text-gray-500">Uploading...</div>
          ) : (
            <>
              <div className="text-sm text-gray-600">
                {currentImageId ? 'Replace image' : 'Click to upload or drag and drop'}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                PNG, JPG, GIF up to {maxSizeMB}MB
              </div>
            </>
          )}
        </label>
      </div>

      {/* Error Message */}
      {error && (
        <div className="text-sm text-red-600">{error}</div>
      )}

      {/* Select from Library Option */}
      <div className="text-center">
        <button
          type="button"
          onClick={() => setShowImageSelector(true)}
          className="text-xs text-gray-500 hover:text-gray-700 underline"
        >
          or select from library
        </button>
      </div>

      {/* Image Selector Modal */}
      {showImageSelector && (
        <ImageSelector
          tenantId={tenantId}
          siteId={siteId}
          onSelect={handleSelectExisting}
          onClose={() => setShowImageSelector(false)}
        />
      )}
    </div>
  );
}
