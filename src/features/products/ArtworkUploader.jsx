import { useRef, useState } from 'react';
import { FileCheck2, Loader2, Trash2, UploadCloud } from 'lucide-react';
import {
  ALLOWED_ARTWORK_EXTENSIONS,
  uploadCustomerArtwork,
  validateArtworkFile,
} from '@/services/storageService';

/**
 * Private artwork uploader.
 * - Validates file type/size (max 25 MB) client-side.
 * - Uploads to the PRIVATE Supabase `customer-artwork` bucket strictly via
 *   a server-issued signed URL from `create-artwork-upload-url`.
 * - Never fakes an upload if the backend Edge Function is unavailable.
 */
export function ArtworkUploader({
  label = 'Upload Artwork (Optional)',
  required = false,
  scope = 'order',
  value = null, // { path, fileName, size, status: 'uploaded' | 'local_pending' }
  onChange,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setNotice('');

    const validation = validateArtworkFile(file);
    if (!validation.valid) {
      setError(validation.error);
      event.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadCustomerArtwork(file, { scope });
      onChange?.({
        ...uploaded,
        status: 'uploaded',
      });
      setNotice('Uploaded privately to secure print storage.');
    } catch (err) {
      setError(err?.message || 'Artwork upload failed.');
      onChange?.(null);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </span>
        <span className="text-[11px] text-muted">Private · Max 25 MB</span>
      </div>

      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-control border border-success/30 bg-success-soft px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileCheck2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{value.fileName}</p>
              <p className="text-[11px] text-muted">
                {(value.size / 1024 / 1024).toFixed(2)} MB · Stored privately
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange?.(null);
              setNotice('');
              setError('');
            }}
            aria-label="Remove uploaded artwork"
            className="rounded-control p-1.5 text-muted hover:bg-surface hover:text-danger"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full flex-col items-center justify-center rounded-control border border-dashed border-border-strong bg-canvas px-4 py-6 text-center transition-colors hover:border-accent-hover hover:bg-accent-soft/30 disabled:cursor-wait"
        >
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-5 w-5 text-accent-hover" aria-hidden="true" />
          )}
          <span className="mt-2 text-sm font-medium text-ink">
            {uploading ? 'Uploading securely…' : 'Click to attach print artwork'}
          </span>
          <span className="mt-1 text-xs text-muted">
            PDF, AI, EPS, PNG, JPG, WebP, SVG, or ZIP
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_ARTWORK_EXTENSIONS.join(',')}
        onChange={handleFileChange}
        className="sr-only"
      />

      {notice && <p className="text-xs font-medium text-success">{notice}</p>}
      {error && (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
