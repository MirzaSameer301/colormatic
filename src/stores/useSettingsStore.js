import { create } from 'zustand';
import { getPublicSiteSettings } from '@/services/settingsService';
import {
  DEFAULT_DELIVERY_SETTINGS,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SEO_DEFAULTS,
  DEFAULT_STORE_INFO,
  SETTING_KEYS,
} from '@/config/settings';

function normalizePublicMap(raw = {}) {
  const storeRaw = raw[SETTING_KEYS.STORE_INFO] || {};
  const deliveryRaw = raw[SETTING_KEYS.DELIVERY] || {};
  const paymentRaw = raw[SETTING_KEYS.PAYMENT] || {};
  const seoRaw = raw[SETTING_KEYS.SEO] || {};

  return {
    [SETTING_KEYS.STORE_INFO]: {
      ...DEFAULT_STORE_INFO,
      ...storeRaw,
      social_links: {
        ...DEFAULT_STORE_INFO.social_links,
        ...(storeRaw.social_links || {}),
      },
    },
    [SETTING_KEYS.DELIVERY]: {
      ...DEFAULT_DELIVERY_SETTINGS,
      ...deliveryRaw,
    },
    [SETTING_KEYS.PAYMENT]: {
      cod: {
        ...DEFAULT_PAYMENT_METHODS.cod,
        ...(paymentRaw.cod || {}),
      },
      bank_transfer: {
        ...DEFAULT_PAYMENT_METHODS.bank_transfer,
        ...(paymentRaw.bank_transfer || {}),
      },
    },
    [SETTING_KEYS.SEO]: {
      ...DEFAULT_SEO_DEFAULTS,
      ...seoRaw,
    },
  };
}

export const useSettingsStore = create((set, get) => ({
  publicSettings: normalizePublicMap(),
  loaded: false,
  loading: false,
  error: null,

  loadPublicSettings: async ({ force = false } = {}) => {
    if (get().loading || (get().loaded && !force)) return get().publicSettings;
    set({ loading: true, error: null });
    const res = await getPublicSiteSettings();
    const merged = normalizePublicMap(res.data);
    set({
      publicSettings: merged,
      loaded: true,
      loading: false,
      error: res.error || null,
    });
    return merged;
  },

  applyPublicSetting: (key, value) => {
    set((state) => ({
      publicSettings: normalizePublicMap({
        ...state.publicSettings,
        [key]: value,
      }),
    }));
  },
}));
