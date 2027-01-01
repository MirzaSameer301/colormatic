import { useRef, useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import {
  MAX_REVIEW_IMAGES,
  validateReviewImageFile,
} from '@/lib/reviewValidation';
import { uploadReviewPhoto } from '@/services/reviewService';
import { cn } from '@/utils/cn';

export function ReviewImageUploader({ value = [], onChange, disabled = false }) {
  const inputRef = useRef(null);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [error, setError] = useState('');

  const remainingSlots = Math.max(0, MAX_REVIEW_IMAGES - value.length);

  const handleFiles = async (fileList) => {
    setError('');
    const selected = Array.from(fileList || []);
    if (selected.length === 0) return;

    if (selected.length > remainingSlots) {
      setError(`You can upload up to ${MAX_REVIEW_IMAGES} photos total.`);
    }

    const toUpload = selected.slice(0, remainingSlots);
    const validFiles = [];

    for (const file of toUpload) {
      const check = validateReviewImageFile(file);
      if (!check.valid) {
        setError(check.error);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploadingCount((c) => c + validFiles.length);
    const nextImages = [...value];

    for (const file of validFiles) {
      try {
        const uploaded = await uploadReviewPhoto(file);
        nextImages.push(uploaded);
        onChange?.([...nextImages]);
      } catch (err) {
        setError(err?.message || 'Could not upload photo.');
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleRemove = (index) => {
    const next = value.filter((_, i) => i !== index);
    onChange?.(next);
    setError('');
  };

  const isUploading = uploadingCount > 0;

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-ink">
          Add photos of what you received
        </span>
        <span className="text-xs text-muted tabular-nums">
          {value.length}/{MAX_REVIEW_IMAGES} optional
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {value.map((img, index) => (
          <div
            key={img.storage_path || index}
            className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-muted"
          >
            <img
              src={img.previewUrl}
              alt={img.fileName || `Uploaded review photo ${index + 1}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => handleRemove(index)}
              disabled={disabled || isUploading}
              aria-label={`Remove photo ${index + 1}`}
              className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink/80 text-white transition-colors hover:bg-danger disabled:opacity-40"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}

        {remainingSlots > 0 && (
          <button
            type="button"
            disabled={disabled || isUploading}
            onClick={() => inputRef.current?.click()}
            className={cn(
              'flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-strong bg-white/60 text-xs font-medium text-ink/80 transition-colors hover:border-accent-hover hover:bg-white/90 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50'
            )}
          >
            {isUploading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
                <span className="text-[11px] text-muted">Uploading</span>
              </>
            ) : (
              <>
                <Camera className="h-5 w-5 text-ink/70" aria-hidden="true" />
                <span className="text-[11px]">Add photo</span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={disabled || isUploading}
        onChange={(e) => handleFiles(e.target.files)}
        className="sr-only"
        aria-label="Upload photos of what you received"
      />

      <p className="text-xs text-muted">
        JPG, PNG, or WebP · Max 5 MB per photo · Shows other shoppers how the print turned out.
      </p>

      {error && (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
