import React from 'react';
import { Helmet } from 'react-helmet-async';

interface PageSeoProps {
  title: string;
  description: string;
  path?: string;
  image?: string;
  structuredData?: Record<string, unknown>;
}

export const PageSeo: React.FC<PageSeoProps> = ({
  title,
  description,
  path = '/',
  image,
  structuredData,
}) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const canonical = `${origin}${path}`;
  const ogImage = image || `${origin}/src/assets/images/banner_integrative_wellness_1796416707861.jpg`;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="HAYYE" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={ogImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {structuredData && (
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      )}
    </Helmet>
  );
};
