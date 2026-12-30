import type { MetadataRoute } from 'next';
import { createPublicClient } from '@/utils/supabase/public';
import { getVisibleAgents } from '@/lib/agents-data';
import { getCategoryHubs } from '@/lib/categories';
import { STATIC_PLAYBOOKS } from '@/data/playbooks';
import { SITE_URL } from '@/lib/seo';

export const revalidate = 3600;

const STATIC_ROUTES = [
  '/',
  '/agents',
  '/rankings',
  '/brief',
  '/playbooks',
  '/submit',
  '/methodology/pulse-score',
  '/privacy',
  '/terms',
];

const REPO_PATH = /^[^/\s]+\/[^/\s]+$/;

function safeDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

async function getDynamicEntries(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const agents = await getVisibleAgents();

  for (const agent of agents) {
    const repo = agent.repo?.trim() ?? '';
    if (!REPO_PATH.test(repo)) continue;
    const lastModified = safeDate(agent.last_update) ?? safeDate(agent.created_at);
    entries.push({
      url: `${SITE_URL}/agents/${repo}`,
      ...(lastModified ? { lastModified } : {}),
    });
  }

  for (const hub of getCategoryHubs(agents)) {
    entries.push({ url: `${SITE_URL}/categories/${hub.slug}` });
  }

  const playbookSlugs = new Set<string>(STATIC_PLAYBOOKS.map((p) => p.slug));
  const playbookDates = new Map<string, Date | undefined>(
    STATIC_PLAYBOOKS.map((p) => [p.slug, safeDate(p.created_at)])
  );

  const supabase = createPublicClient();
  if (supabase) {
    try {
      const { data: playbooks } = await supabase
        .from('playbooks')
        .select('slug,created_at,updated_at');
      for (const playbook of playbooks ?? []) {
        if (typeof playbook.slug === 'string' && playbook.slug) {
          playbookSlugs.add(playbook.slug);
          const lastModified = safeDate(playbook.updated_at) ?? safeDate(playbook.created_at);
          if (lastModified) playbookDates.set(playbook.slug, lastModified);
        }
      }
    } catch {
      // Editorial playbooks still ship in the sitemap.
    }
  }

  for (const slug of playbookSlugs) {
    const lastModified = playbookDates.get(slug);
    entries.push({
      url: `${SITE_URL}/playbooks/${encodeURIComponent(slug)}`,
      ...(lastModified ? { lastModified } : {}),
    });
  }

  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
  }));

  const dynamicEntries = await getDynamicEntries();
  const seen = new Set<string>();
  return [...staticEntries, ...dynamicEntries].filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
