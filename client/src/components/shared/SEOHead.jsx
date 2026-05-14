import { Helmet } from 'react-helmet-async';

export default function SEOHead({ title, description, path }) {
  const fullTitle = title ? `${title} | MitraX` : 'MitraX — Private Messaging';
  const desc = description || 'Privacy-first social messaging platform';
  const url  = `https://mitrax.app${path || ''}`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content="/og-image.jpg" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="theme-color" content="#00A884" />
    </Helmet>
  );
}
