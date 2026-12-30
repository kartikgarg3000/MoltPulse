import { SITE_NAME, SITE_URL } from '@/lib/seo';

/** Sitewide entity schema: Organization + WebSite. Rendered once in the root layout. */
export default function SiteSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        description: 'Open-source discovery platform for AI-built software and autonomous agents, ranked by Pulse Score.',
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/icon.svg`,
        },
        sameAs: [
          'https://github.com/kartikgarg3000/MoltPulse',
          'https://github.com/kartikgarg3000',
          'https://www.linkedin.com/in/kartik-garg-a01027231',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: 'Discover, track, and rank AI-built software and autonomous agents with real-time Pulse Scores.',
        publisher: { '@id': `${SITE_URL}/#organization` },
        inLanguage: 'en',
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
