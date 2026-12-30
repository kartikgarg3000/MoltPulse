import type { Metadata } from 'next';

export const SITE_URL = 'https://www.molt-pulse.com';
export const SITE_NAME = 'MoltPulse';

const TRAILING_SLASH = /\/$/;

/** Build a canonical absolute URL for a site path (always www, no trailing slash). */
export function canonicalUrl(path = '/'): string {
  if (!path || path === '/') return SITE_URL;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`.replace(TRAILING_SLASH, '');
}

/** Build a canonical path string to pass to Next.js metadata alternates.canonical. */
export function canonicalPath(path = '/'): string {
  if (!path || path === '/') return '/';
  return (path.startsWith('/') ? path : `/${path}`).replace(TRAILING_SLASH, '');
}

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
}

/** Consistent per-route metadata with self-referencing canonical and OG tags. */
export function pageMetadata({ title, description, path, type = 'website' }: PageMetadataInput): Metadata {
  const canonical = canonicalPath(path);
  const url = canonicalUrl(canonical);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type,
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/twitter-image'],
    },
  };
}

/** Deterministic UTC date string for SSR/client consistency (prevents React #418). */
export function formatUtcDate(iso?: string | null): string {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Deterministic, non-random sparkline series derived from real score fields. */
export function deterministicSeries(seed: string, base: number, points = 10, spread = 8) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Array.from({ length: points }, (_, i) => {
    const jitter = (((hash >>> (i % 24)) + i * 2654435761) >>> 0) % (spread * 2 + 1);
    const trend = (base / points) * i * 0.25;
    return {
      date: String(i),
      value: Math.max(0, Math.round(base * 0.6 + trend + jitter - spread)),
    };
  });
}
