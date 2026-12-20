import { useMemo } from 'react';
import { SITE_CONFIG } from '@/config/site';
import { SETTING_KEYS } from '@/config/settings';
import { resolveCatalogImageUrl } from '@/services/storageService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { buildWhatsAppUrl as buildNormalizedWaUrl, normalizePakistaniWhatsAppNumber } from '@/utils/whatsappMessage';

export function useStoreSettings() {
  const publicSettings = useSettingsStore((state) => state.publicSettings);
  const loaded = useSettingsStore((state) => state.loaded);
  const loading = useSettingsStore((state) => state.loading);

  return useMemo(() => {
    const storeInfo = publicSettings[SETTING_KEYS.STORE_INFO];
    const deliverySettings = publicSettings[SETTING_KEYS.DELIVERY];
    const paymentMethods = publicSettings[SETTING_KEYS.PAYMENT];
    const seoDefaults = publicSettings[SETTING_KEYS.SEO];

    const normalizedWhatsapp = normalizePakistaniWhatsAppNumber(storeInfo.whatsapp);
    const logoUrl = storeInfo.logo_path ? resolveCatalogImageUrl(storeInfo.logo_path) : null;
    const ogImageUrl = seoDefaults.og_image_path
      ? resolveCatalogImageUrl(seoDefaults.og_image_path)
      : `${SITE_CONFIG.siteUrl}/images/og-default.jpg`;

    const socialEntries = [
      { key: 'facebook', label: 'Facebook', url: storeInfo.social_links?.facebook?.trim() || '' },
      { key: 'instagram', label: 'Instagram', url: storeInfo.social_links?.instagram?.trim() || '' },
      { key: 'tiktok', label: 'TikTok', url: storeInfo.social_links?.tiktok?.trim() || '' },
      { key: 'youtube', label: 'YouTube', url: storeInfo.social_links?.youtube?.trim() || '' },
    ].filter((item) => /^https?:\/\//i.test(item.url));

    return {
      storeInfo,
      deliverySettings,
      paymentMethods,
      seoDefaults,
      normalizedWhatsapp,
      logoUrl,
      ogImageUrl,
      socialEntries,
      loaded,
      loading,
      buildWhatsAppLink: (message) =>
        normalizedWhatsapp ? buildNormalizedWaUrl(normalizedWhatsapp, message) : null,
    };
  }, [publicSettings, loaded, loading]);
}
