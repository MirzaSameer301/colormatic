import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getChangedFieldNames } from '@/config/settings';

const CATALOG_BUCKET = 'catalog-media';
const MAX_LOGO_BYTES = 1 * 1024 * 1024; // 1 MB
const MAX_OG_BYTES = 2 * 1024 * 1024; // 2 MB
const LOGO_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const OG_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/**
 * Fetches public (is_public = true) site_settings rows and returns them as a keyed map.
 */
export async function getPublicSiteSettings() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: {}, source: 'supabase', error: 'Supabase is not configured.' };
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('key, value')
      .eq('is_public', true);

    if (error) {
      console.error('Unable to load public site settings:', error);
      return { data: {}, source: 'supabase', error: error.message };
    }

    const merged = {};
    for (const row of data || []) {
      if (row.key && row.value) {
        merged[row.key] = { ...(merged[row.key] || {}), ...row.value };
      }
    }

    return { data: merged, source: 'supabase', error: null };
  } catch (err) {
    console.error('Unable to load public site settings:', err);
    return { data: {}, source: 'supabase', error: err?.message || 'Unable to load settings.' };
  }
}

/**
 * Fetches all site_settings rows (including private admin-only keys like message_templates).
 * Enforced server-side by RLS + public.is_admin().
 */
export async function getAdminSiteSettings() {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('site_settings')
    .select('id, key, value, is_public, updated_at');

  if (error) throw error;

  const map = {};
  for (const row of data || []) {
    if (row.key && row.value) {
      map[row.key] = row.value;
    }
  }
  return map;
}

/**
 * Saves a single site_settings key and records ONLY the names of changed fields
 * in admin_activity_logs (never logs values such as bank account or IBAN numbers).
 */
export async function saveSiteSetting(key, value, { isPublic = true, previousValue = {} } = {}) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: auth } = await supabase.auth.getUser();
  const actorId = auth?.user?.id || null;

  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        key,
        value,
        is_public: Boolean(isPublic),
        updated_by: actorId,
      },
      { onConflict: 'key' }
    )
    .select('key, value, is_public, updated_at')
    .single();

  if (error) throw error;

  if (actorId) {
    const changedFields = getChangedFieldNames(previousValue, value);
    await supabase.from('admin_activity_logs').insert({
      actor_id: actorId,
      action: 'site_settings_updated',
      entity_type: 'site_setting',
      entity_id: null,
      metadata: {
        setting_key: key,
        changed_fields: changedFields,
      },
    });
  }

  return data;
}

/**
 * Uploads a branding asset (logo or OG share image) to the public catalog-media bucket
 * under the `branding/` prefix.
 */
export async function uploadSiteAsset(file, kind = 'logo') {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!file) throw new Error('Please select an image file.');

  const isLogo = kind === 'logo';
  const allowed = isLogo ? LOGO_MIME_TYPES : OG_MIME_TYPES;
  const maxBytes = isLogo ? MAX_LOGO_BYTES : MAX_OG_BYTES;

  if (!allowed.includes(file.type)) {
    throw new Error(
      isLogo
        ? 'Logo must be a PNG, JPG, WebP, or SVG image.'
        : 'Social share image must be a PNG, JPG, or WebP image.'
    );
  }

  if (file.size > maxBytes) {
    throw new Error(
      isLogo ? 'Logo must be 1 MB or smaller.' : 'Social share image must be 2 MB or smaller.'
    );
  }

  const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') : 'png';
  const safeKind = isLogo ? 'logo' : 'og';
  const path = `branding/${safeKind}-${crypto.randomUUID()}.${ext || 'png'}`;

  const { error } = await supabase.storage
    .from(CATALOG_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (error) throw error;
  return path;
}

/**
 * Deletes an old branding asset from catalog-media (scoped strictly to `branding/`).
 */
export async function deleteSiteAsset(path) {
  if (!supabase || !path || typeof path !== 'string') return;
  if (!path.startsWith('branding/')) return;
  const { error } = await supabase.storage.from(CATALOG_BUCKET).remove([path]);
  if (error) {
    console.warn('Could not remove old branding asset:', error.message);
  }
}
