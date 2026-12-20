import { supabase } from '@/lib/supabase';

const CATALOG_BUCKET = 'catalog-media';

/**
 * Resolves either a local "/images/..." preview asset or a Supabase catalog-media path.
 */
export function resolveCatalogImageUrl(storagePath) {
  if (!storagePath) return '/images/cat-stationery.jpg';
  if (
    storagePath.startsWith('http://') ||
    storagePath.startsWith('https://') ||
    storagePath.startsWith('/')
  ) {
    return storagePath;
  }

  if (!supabase) return '/images/cat-stationery.jpg';

  const { data } = supabase.storage.from(CATALOG_BUCKET).getPublicUrl(storagePath);
  return data?.publicUrl || '/images/cat-stationery.jpg';
}

export const ALLOWED_ARTWORK_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'application/postscript',
  'application/eps',
  'application/illustrator',
  'application/vnd.adobe.illustrator',
  'application/zip',
  'application/x-zip-compressed',
];

export const ALLOWED_ARTWORK_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.ai',
  '.eps',
  '.zip',
];

export const MAX_ARTWORK_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateArtworkFile(file) {
  if (!file) return { valid: false, error: 'Please select a file.' };
  if (file.size > MAX_ARTWORK_BYTES) {
    return { valid: false, error: 'File must be 25 MB or smaller.' };
  }
  const lowerName = file.name.toLowerCase();
  const extAllowed = ALLOWED_ARTWORK_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const mimeAllowed = !file.type || ALLOWED_ARTWORK_TYPES.includes(file.type);
  if (!extAllowed && !mimeAllowed) {
    return {
      valid: false,
      error: 'Accepted formats: PDF, AI, EPS, PNG, JPG, WebP, SVG, or ZIP.',
    };
  }
  return { valid: true, error: null };
}

/**
 * Requests a short-lived signed upload URL from the server-side Edge Function
 * and uploads customer artwork directly to the PRIVATE customer-artwork bucket.
 * Never exposes service-role keys or public read URLs.
 */
export async function uploadAdminCatalogImage(file, folder = 'products') {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) {
    throw new Error('Catalog images must be PNG, JPG, WebP, or SVG.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Catalog images must be 5 MB or smaller.');
  }

  const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : 'jpg';
  const safeFolder = folder === 'categories' ? 'categories' : 'products';
  const path = `${safeFolder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(CATALOG_BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
  if (error) throw error;
  return path;
}

export async function uploadCustomerArtwork(file, { scope = 'order' } = {}) {
  const validation = validateArtworkFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Configure environment variables and deploy the artwork upload Edge Function to accept real files.'
    );
  }

  const { data: ticket, error: ticketError } = await supabase.functions.invoke(
    'create-artwork-upload-url',
    {
      body: {
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        fileSize: file.size,
        scope,
      },
    }
  );

  if (ticketError || !ticket?.path || !ticket?.token) {
    let serverMessage = '';
    try {
      if (ticketError?.context && typeof ticketError.context.json === 'function') {
        const body = await ticketError.context.json();
        if (typeof body?.error === 'string') serverMessage = body.error;
      }
    } catch {
      // Ignore non-JSON error responses
    }
    throw new Error(
      serverMessage ||
        'Artwork upload service is unavailable (the create-artwork-upload-url Edge Function may not be deployed yet). Please try again shortly or share your file via WhatsApp.'
    );
  }

  const { error: uploadError } = await supabase.storage
    .from('customer-artwork')
    .uploadToSignedUrl(ticket.path, ticket.token, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Failed to upload artwork file.');
  }

  return {
    path: ticket.path,
    fileName: file.name,
    size: file.size,
    contentType: file.type || 'application/octet-stream',
  };
}
