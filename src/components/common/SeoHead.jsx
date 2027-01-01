import { Helmet } from 'react-helmet-async';
import { resolveAbsoluteUrl, SITE_CONFIG } from '@/config/site';
import { useStoreSettings } from '@/hooks/useStoreSettings';

export function SeoHead({
  title,
  description,
  canonicalPath,
  noindex = false,
  ogImage,
  jsonLd,
}) {
  const { storeInfo, seoDefaults, ogImageUrl } = useStoreSettings();
  const siteName = seoDefaults.title_suffix || storeInfo.name || SITE_CONFIG.name;
  const resolvedDescription =
    description || seoDefaults.default_description || SITE_CONFIG.description;
  const fullTitle = title
    ? `${title} | ${siteName}`
    : `${siteName}${storeInfo.tagline ? ` — ${storeInfo.tagline}` : ''}`;
  const origin = SITE_CONFIG.siteUrl;
  const canonicalUrl = origin && canonicalPath ? `${origin}${canonicalPath}` : undefined;
  const resolvedOgImage = resolveAbsoluteUrl(ogImage || ogImageUrl || '/images/og-default.jpg');

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={resolvedDescription} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:site_name" content={siteName} />
      <meta property="og:locale" content="en_PK" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={resolvedDescription} />
      <meta property="og:type" content="website" />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {resolvedOgImage && <meta property="og:image" content={resolvedOgImage} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={resolvedDescription} />
      {resolvedOgImage && <meta name="twitter:image" content={resolvedOgImage} />}
      {resolvedOgImage && <meta name="twitter:image:alt" content={fullTitle} />}

      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
}
