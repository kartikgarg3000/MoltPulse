import { createPublicClient } from '@/utils/supabase/public';
import { getStaticAgents, isStaticOnlyMode } from '@/lib/static-fallback';
import type { Agent } from '@/types';

export const DIRECTORY_PAGE_SIZE = 24;

const CORE_FIELDS =
  'name,repo,description,stars,last_update,created_at,category,velocity,pulse_score,growth_score,votes,downvotes,is_verified,is_visible,quality_score,language,topics';

/** Discovery columns that not every database has yet: no migration in data/ adds them. */
const DISCOVERY_FIELDS = 'app_type,demo_url,website_url,built_with,capabilities,tagline';

/** PostgreSQL error code for selecting a column that does not exist. */
const UNDEFINED_COLUMN = '42703';

/** Fetch visible agents with a deterministic Pulse Score / stars / repo order. */
export async function getVisibleAgents(): Promise<Agent[]> {
  if (!isStaticOnlyMode()) {
    const supabase = createPublicClient();
    if (supabase) {
      try {
        const query = (fields: string) =>
          supabase
            .from('agents')
            .select(fields)
            .or('is_visible.eq.true,is_visible.is.null')
            .order('pulse_score', { ascending: false, nullsFirst: false });

        let { data, error } = await query(`${CORE_FIELDS},${DISCOVERY_FIELDS}`);
        if (error?.code === UNDEFINED_COLUMN) {
          // Without this retry, one missing column would silently shrink the whole
          // directory to the small static snapshot.
          ({ data, error } = await query(CORE_FIELDS));
        }

        if (error) throw error;
        if (data && data.length > 0) {
          return sortAgents(data as unknown as Agent[]);
        }
      } catch (err) {
        console.warn('[Fallback] Supabase unavailable, serving from agents-static.json', err);
      }
    }
  }

  return sortAgents(getStaticAgents());
}

export function sortAgents(agents: Agent[]): Agent[] {
  return [...agents].sort(
    (a, b) =>
      (b.pulse_score ?? 0) - (a.pulse_score ?? 0) ||
      (b.stars ?? 0) - (a.stars ?? 0) ||
      a.repo.localeCompare(b.repo)
  );
}

export function directoryPageCount(agents: Agent[]): number {
  return Math.max(1, Math.ceil(agents.length / DIRECTORY_PAGE_SIZE));
}

export function countWithDemo(agents: Agent[]): number {
  return agents.filter((a) => a.demo_url || a.website_url).length;
}

export function countVerified(agents: Agent[]): number {
  return agents.filter((a) => a.is_verified).length;
}
