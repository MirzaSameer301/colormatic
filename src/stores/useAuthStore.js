import { create } from 'zustand';
import {
  getAdminSession,
  signInAdmin,
  signOutAdmin,
  subscribeToAuth,
} from '@/services/authService';

export const useAuthStore = create((set, get) => ({
  session: null,
  profile: null,
  initialized: false,
  initializing: false,
  authSubscription: null,

  initialize: async () => {
    if (get().initializing || get().initialized) return;
    set({ initializing: true });

    try {
      const result = await getAdminSession();
      set({
        session: result.session,
        profile: result.profile,
        initialized: true,
        initializing: false,
      });

      if (!get().authSubscription) {
        const subscription = subscribeToAuth(async (_event, session) => {
          if (!session) {
            set({ session: null, profile: null });
            return;
          }

          try {
            const result = await getAdminSession();
            set({ session: result.session, profile: result.profile });
          } catch {
            set({ session: null, profile: null });
          }
        });
        set({ authSubscription: subscription });
      }
    } catch {
      set({
        session: null,
        profile: null,
        initialized: true,
        initializing: false,
      });
    }
  },

  signIn: async (email, password) => {
    const result = await signInAdmin(email, password);
    if (result.unauthorized) {
      set({ session: null, profile: null });
      return result;
    }
    set({ session: result.session, profile: result.profile, initialized: true });
    return result;
  },

  signOut: async () => {
    await signOutAdmin();
    set({ session: null, profile: null });
  },

  isAdmin: () => {
    const state = get();
    return Boolean(state.session && state.profile?.role === 'admin' && state.profile?.is_active);
  },
}));
