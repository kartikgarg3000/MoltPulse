import { STATIC_PLAYBOOKS, type StaticPlaybook } from '@/data/playbooks';
import { createPublicClient } from '@/utils/supabase/public';

export type PlaybookFaq = { question: string; answer: string };

export type PlaybookRecord = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: string;
  created_at: string;
  content?: string | null;
  reading_minutes?: number;
  faqs?: PlaybookFaq[];
};

export const PLAYBOOK_CATEGORIES = ['Development', 'Business', 'Security'] as const;

const STATIC_BY_SLUG = new Map<string, StaticPlaybook>(
  STATIC_PLAYBOOKS.map((p) => [p.slug, p])
);

function estimateReadingMinutes(content?: string | null): number {
  if (!content) return 1;
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

function normalize(row: PlaybookRecord): PlaybookRecord {
  const editorial = STATIC_BY_SLUG.get(row.slug);
  return {
    ...row,
    category: row.category || editorial?.category || 'Development',
    difficulty: row.difficulty || editorial?.difficulty || 'Beginner',
    description: row.description || editorial?.description || '',
    content: row.content || editorial?.content || '',
    reading_minutes: row.reading_minutes ?? editorial?.reading_minutes ?? estimateReadingMinutes(row.content),
    faqs: row.faqs ?? editorial?.faqs,
  };
}

async function fetchDatabasePlaybooks(): Promise<PlaybookRecord[]> {
  try {
    const supabase = createPublicClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('playbooks')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !Array.isArray(data)) return [];
    return data.filter((row): row is PlaybookRecord => typeof row?.slug === 'string');
  } catch {
    // Supabase quota/auth restrictions must never empty the editorial library.
    return [];
  }
}

/** Database playbooks override editorial guides with the same slug. */
export async function getPlaybooks(): Promise<PlaybookRecord[]> {
  const merged = new Map<string, PlaybookRecord>();
  for (const guide of STATIC_PLAYBOOKS) {
    merged.set(guide.slug, normalize(guide as PlaybookRecord));
  }
  for (const row of await fetchDatabasePlaybooks()) {
    merged.set(row.slug, normalize(row));
  }
  return Array.from(merged.values()).sort(
    (a, b) =>
      new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime() ||
      a.title.localeCompare(b.title)
  );
}

export async function getPlaybookBySlug(slug: string): Promise<PlaybookRecord | null> {
  const rows = await fetchDatabasePlaybooks();
  const dbMatch = rows.find((row) => row.slug === slug);
  const editorial = STATIC_BY_SLUG.get(slug);
  if (dbMatch) return normalize(dbMatch);
  if (editorial) return normalize(editorial as PlaybookRecord);
  return null;
}

export function staticPlaybookSlugs(): string[] {
  return STATIC_PLAYBOOKS.map((p) => p.slug);
}

export function editorialPlaybookFaqs(slug: string): PlaybookFaq[] {
  return STATIC_BY_SLUG.get(slug)?.faqs ?? [];
}
