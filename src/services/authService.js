import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export async function getAdminSession() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;

  const session = data?.session || null;
  if (!session?.user) return { session: null, profile: null };

  const { data: adminProfiles, error: profileError } = await supabase.rpc(
    'get_my_admin_profile'
  );

  if (profileError) throw profileError;
  const profile = Array.isArray(adminProfiles) ? adminProfiles[0] || null : null;
  return { session, profile };
}

export async function signInAdmin(email, password) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    if (error.status === 400 || error.message?.toLowerCase().includes('invalid')) {
      throw new Error('The email or password you entered is incorrect.');
    }
    throw error;
  }

  const { data: adminProfiles, error: profileError } = await supabase.rpc(
    'get_my_admin_profile'
  );

  if (profileError) throw profileError;
  const profile = Array.isArray(adminProfiles) ? adminProfiles[0] || null : null;
  if (!profile) {
    await supabase.auth.signOut();
    return { unauthorized: true };
  }

  return { session: data.session, profile, unauthorized: false };
}

export async function signOutAdmin() {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function subscribeToAuth(callback) {
  if (!isSupabaseConfigured || !supabase) return null;
  return supabase.auth.onAuthStateChange(callback);
}
