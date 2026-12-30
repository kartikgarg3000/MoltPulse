import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/api/badge/'],
      disallow: [
        '/admin-portal-secret',
        '/admin-portal-secret/',
        '/login',
        '/profile',
        '/watchlist',
        '/auth/',
        '/api/',
      ],
    },
    sitemap: 'https://www.molt-pulse.com/sitemap.xml',
  };
}
