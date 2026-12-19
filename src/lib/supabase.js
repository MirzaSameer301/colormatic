import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * Centralized Supabase browser client.
 * Returns null until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured
 * (planned for Phase 2), allowing UI and design-system work to run safely.
 *
 * UI components must never import this directly — use src/services/* modules.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
