import { useEffect, useState } from 'react';
import { resolveCatalogImageUrl } from '@/services/storageService';
import { cn } from '@/utils/cn';

export function ProductGallery({ images = [], productName = '' }) {
  const ordered = [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });

  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [productName]);

  const activeImage = ordered[selectedIndex] || ordered[0];
  const activeUrl = resolveCatalogImageUrl(activeImage?.storage_path);

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-card border border-border bg-surface-muted">
        <img
          src={activeUrl}
          alt={activeImage?.alt_text || productName}
          className="aspect-[4/3] w-full object-cover transition-opacity duration-200"
        />
      </div>

      {ordered.length > 1 && (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {ordered.map((image, idx) => {
            const thumbUrl = resolveCatalogImageUrl(image.storage_path);
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={image.id || `${image.storage_path}-${idx}`}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-label={`View image ${idx + 1} of ${productName}`}
                aria-current={isSelected ? 'true' : undefined}
                className={cn(
                  'overflow-hidden rounded-control border-2 bg-surface-muted transition-all',
                  isSelected
                    ? 'border-accent-hover ring-1 ring-accent-hover/30'
                    : 'border-border hover:border-border-strong'
                )}
              >
                <img
                  src={thumbUrl}
                  alt={image.alt_text || `${productName} thumbnail ${idx + 1}`}
                  className="aspect-[4/3] w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
