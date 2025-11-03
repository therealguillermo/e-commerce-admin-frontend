import { useState, useEffect, useRef } from 'react';
import { imagesApi } from '@/api/images';
import { useAuthStore } from '@/stores/auth';

interface ImageDisplayProps {
  imageId: string | null | undefined;
  alt?: string;
  className?: string;
  size?: 'thumbnail' | 'small' | 'medium' | 'large' | 'full';
  fallback?: React.ReactNode;
}

const sizeClasses = {
  thumbnail: 'w-12 h-12',
  small: 'w-20 h-20',
  medium: 'w-32 h-32',
  large: 'w-48 h-48',
  full: 'w-full h-auto',
};

export default function ImageDisplay({
  imageId,
  alt = 'Image',
  className = '',
  size = 'medium',
  fallback,
}: ImageDisplayProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const { accessToken } = useAuthStore();
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!imageId) {
      // Cleanup existing blob URL
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setBlobUrl(null);
      setError(false);
      return;
    }

    // Cleanup previous blob URL before fetching new one
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    // Fetch image with authentication
    const fetchImage = async () => {
      try {
        const imageUrl = imagesApi.getImageUrl(imageId);
        const headers: HeadersInit = {};
        if (accessToken) {
          headers['Authorization'] = `Bearer ${accessToken}`;
        }

        console.log('Fetching image:', imageUrl, 'With token:', !!accessToken);
        const response = await fetch(imageUrl, { headers });
        
        if (!response.ok) {
          const errorText = await response.text().catch(() => 'Unknown error');
          console.error('Image fetch failed:', response.status, response.statusText, errorText);
          throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        setBlobUrl(url);
        setError(false);
      } catch (err) {
        console.error('Error loading image:', err);
        setError(true);
        setBlobUrl(null);
        blobUrlRef.current = null;
      }
    };

    fetchImage();

    // Cleanup blob URL on unmount or imageId change
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [imageId, accessToken]);

  if (!imageId) {
    return fallback ? <>{fallback}</> : null;
  }

  if (error || !blobUrl) {
    return fallback ? <>{fallback}</> : (
      <div className={`${sizeClasses[size]} bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs ${className}`}>
        Failed to load
      </div>
    );
  }

  const sizeClass = sizeClasses[size];

  return (
    <img
      src={blobUrl}
      alt={alt}
      className={`${sizeClass} object-cover rounded ${className}`}
      onError={(e) => {
        // Hide broken images
        const target = e.target as HTMLImageElement;
        target.style.display = 'none';
        setError(true);
      }}
    />
  );
}
