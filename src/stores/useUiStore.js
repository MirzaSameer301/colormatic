import { create } from 'zustand';

/**
 * Transient UI state (navigation drawers, modals, overlays).
 * Persistent domain state (cart, auth) lives in dedicated stores added in Phases 5 & 6.
 */
export const useUiStore = create((set) => ({
  mobileMenuOpen: false,
  adminSidebarOpen: false,
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setAdminSidebarOpen: (open) => set({ adminSidebarOpen: open }),
  closeAllOverlays: () => set({ mobileMenuOpen: false, adminSidebarOpen: false }),
}));
