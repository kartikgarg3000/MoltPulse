export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Categories written by the ingest scripts, plus curated ones. A hub in this list
 * always resolves, so a temporary database outage cannot turn it into a 404.
 */
export const KNOWN_CATEGORIES = [
  'Autonomous',
  'Coding & Dev',
  'Web Browsing',
  'Assistant',
  'Trading',
  'Framework',
  'MoltHub',
  'Web3',
  'Social',
] as const;

/** Stored values that mean the same thing as a public category. */
const CATEGORY_ALIASES: Record<string, string> = {
  Coding: 'Coding & Dev',
  Code: 'Coding & Dev',
};

/** Catch-all values from the scrapers. They describe nothing, so they get no hub. */
const NON_HUB_CATEGORIES = new Set(['General', 'Uncategorized']);

/** Hubs with fewer listings are too thin to link, index or put in the sitemap. */
export const MIN_HUB_LISTINGS = 5;

export interface CategoryHub {
  name: string;
  slug: string;
  count: number;
}

type HasCategory = { category?: string | null };

/** Public category for a stored value, or null when the listing has no real category. */
export function publicCategory(raw?: string | null): string | null {
  const name = raw?.trim();
  if (!name || NON_HUB_CATEGORIES.has(name)) return null;
  return CATEGORY_ALIASES[name] ?? name;
}

/** Categories with enough listings to deserve a page, largest first. */
export function getCategoryHubs(agents: HasCategory[]): CategoryHub[] {
  const counts = new Map<string, number>();
  for (const agent of agents) {
    const name = publicCategory(agent.category);
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return Array.from(counts, ([name, count]) => ({ name, slug: categorySlug(name), count }))
    .filter((hub) => hub.slug && hub.count >= MIN_HUB_LISTINGS)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Resolve a URL slug from the known list first, then from live listings. */
export function categoryFromSlug(slug: string, agents: HasCategory[] = []): string | null {
  const known = KNOWN_CATEGORIES.find((c) => categorySlug(c) === slug);
  if (known) return known;
  for (const agent of agents) {
    const name = publicCategory(agent.category);
    if (name && categorySlug(name) === slug) return name;
  }
  return null;
}

/** Short editorial intro for static category hub pages. */
export function categoryDescription(category: string): string {
  return `Browse ${category} AI agents and AI-built software on MoltPulse. Compare public GitHub activity, Pulse Scores, demos, and community votes.`;
}
