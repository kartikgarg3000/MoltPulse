import { Agent } from '@/types';
import { CURRENT_BRIEF, type BriefNote, type WeeklyBriefMeta } from '@/data/weekly-brief';
import { getCategoryHubs, publicCategory } from '@/lib/categories';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type WeeklyBriefData = {
  meta: WeeklyBriefMeta;
  weekLabel: string;
  intro: string;
  notes: BriefNote[];
  weekStart: Date;
  newThisWeek: Agent[];
  rising: Agent[];
  active: Agent[];
  stats: {
    newCount: number;
    risingCount: number;
    listed: number;
    topCategory: string | null;
    topLanguage: string | null;
  };
};

function startOfWeek(d = new Date()): Date {
  const date = new Date(d);
  const day = date.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  date.setUTCDate(date.getUTCDate() - diff);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function formatWeekLabel(weekStart: Date): string {
  return `Week of ${weekStart.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })}`;
}

function isWithinDays(iso: string | undefined, days: number, now = Date.now()): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  return now - t <= days * 24 * 60 * 60 * 1000;
}

function agentHref(agent: Agent): string {
  const [owner, repoName] = agent.repo.split('/');
  return `/agents/${owner}/${repoName}`;
}

function modeKey(values: (string | null | undefined)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) {
    if (!v) continue;
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  let best: string | null = null;
  let bestN = 0;
  for (const [k, n] of counts) {
    if (n > bestN) {
      best = k;
      bestN = n;
    }
  }
  return best;
}

function buildAutoIntro(stats: {
  newCount: number;
  risingCount: number;
  listed: number;
  topCategory: string | null;
}): string {
  const parts: string[] = [];
  if (stats.newCount > 0) {
    parts.push(
      `${stats.newCount} new listing${stats.newCount === 1 ? '' : 's'} cleared the directory this week`
    );
  } else {
    parts.push('No new verified listings yet this week');
  }
  if (stats.risingCount > 0) {
    parts.push(`${stats.risingCount} rising by velocity`);
  }
  if (stats.topCategory) {
    parts.push(`${stats.topCategory} leading among movers`);
  }
  parts.push(`${stats.listed.toLocaleString()} products listed on MoltPulse`);
  return parts.join(' · ') + '.';
}

/** Derive 2–4 signals purely from live directory metrics. */
function generateAutoSignals(input: {
  newThisWeek: Agent[];
  rising: Agent[];
  visible: Agent[];
  topCategory: string | null;
  topLanguage: string | null;
}): BriefNote[] {
  const { newThisWeek, rising, visible, topCategory, topLanguage } = input;
  const notes: BriefNote[] = [];

  if (newThisWeek.length > 0) {
    const lead = newThisWeek[0];
    const others =
      newThisWeek.length > 1
        ? ` Also new: ${newThisWeek
            .slice(1, 3)
            .map((a) => a.name)
            .join(', ')}.`
        : '';
    notes.push({
      title: `${newThisWeek.length} new on MoltPulse`,
      body: `${lead.name} led this week’s arrivals.${others} Fresh listings with demos and clear positioning tend to pick up votes faster.`,
      href: agentHref(lead),
      label: `Open ${lead.name}`,
    });
  } else {
    notes.push({
      title: 'Quiet week for new listings',
      body: 'No new verified products cleared the gate yet. Rising agents below still move — a good window to submit before the next wave.',
      href: '/submit',
      label: 'Submit a product',
    });
  }

  if (rising[0]) {
    const top = rising[0];
    const vel = top.velocity != null ? Math.round(top.velocity) : null;
    const pulse = top.pulse_score != null ? Math.round(top.pulse_score) : null;
    const metrics = [
      vel != null ? `velocity ${vel}` : null,
      pulse != null ? `Pulse ${pulse}` : null,
      top.stars != null ? `${top.stars.toLocaleString()} stars` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    notes.push({
      title: `${top.name} is climbing`,
      body: `Highest velocity among recently updated agents${metrics ? ` (${metrics})` : ''}. Consistent shipping still beats one-off star spikes on MoltPulse.`,
      href: agentHref(top),
      label: 'View listing',
    });
  }

  const byVotes = [...visible]
    .filter((a) => (a.votes ?? 0) > 0)
    .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0))[0];
  if (byVotes && (byVotes.votes ?? 0) >= 3) {
    notes.push({
      title: `Community favorite: ${byVotes.name}`,
      body: `${byVotes.votes} upvote${byVotes.votes === 1 ? '' : 's'} — builders are signaling this one. Vote on listings you use to keep rankings honest.`,
      href: agentHref(byVotes),
      label: 'See votes',
    });
  }

  if (topCategory) {
    const inCat = visible.filter((a) => publicCategory(a.category) === topCategory).length;
    const hub = getCategoryHubs(visible).find((h) => h.name === topCategory);
    notes.push({
      title: `${topCategory} is the busiest category`,
      body: `${inCat} listed product${inCat === 1 ? '' : 's'} in ${topCategory}${
        topLanguage ? `, with ${topLanguage} common in the stack` : ''
      }. Browse the category to spot adjacent tools.`,
      href: hub ? `/categories/${hub.slug}` : '/agents',
      label: hub ? `Browse ${topCategory}` : 'Browse the directory',
    });
  } else if (topLanguage) {
    notes.push({
      title: `${topLanguage} leads the stack mix`,
      body: `Among listed agents, ${topLanguage} shows up most often. Language alone isn’t quality — Pulse Score still mixes growth, activity, and trust.`,
      href: '/rankings',
      label: 'Open rankings',
    });
  }

  return notes.slice(0, 4);
}

/** Build weekly brief slices from the live directory. */
export function buildWeeklyBrief(agents: Agent[]): WeeklyBriefData {
  const weekStart = startOfWeek();
  const now = Date.now();
  const weekLabel = CURRENT_BRIEF.weekLabel || formatWeekLabel(weekStart);

  const visible = agents.filter(
    (a) => a.is_visible === true || a.is_visible == null
  );

  const newThisWeek = [...visible]
    .filter((a) => {
      const created = new Date(a.created_at).getTime();
      return !Number.isNaN(created) && created >= weekStart.getTime() && created <= now;
    })
    .filter((a) => a.is_verified === true || (a.quality_score ?? 0) >= 50)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8);

  const rising = [...visible]
    .filter((a) => (a.velocity ?? 0) > 0 || (a.growth_score ?? 0) > 0)
    .filter((a) => isWithinDays(a.last_update, 21, now))
    .sort(
      (a, b) =>
        (b.velocity ?? 0) - (a.velocity ?? 0) ||
        (b.growth_score ?? 0) - (a.growth_score ?? 0)
    )
    .slice(0, 6);

  const active = [...visible]
    .filter((a) => isWithinDays(a.last_update, 14, now))
    .sort((a, b) => (b.pulse_score ?? 0) - (a.pulse_score ?? 0))
    .slice(0, 6);

  const focusPool = [...newThisWeek, ...rising, ...active];
  const topCategory =
    modeKey(focusPool.map((a) => publicCategory(a.category))) ||
    modeKey(visible.map((a) => publicCategory(a.category)));
  const topLanguage =
    modeKey(focusPool.map((a) => a.language)) ||
    modeKey(visible.map((a) => a.language));

  const stats = {
    newCount: newThisWeek.length,
    risingCount: rising.length,
    listed: visible.length,
    topCategory,
    topLanguage,
  };

  const autoNotes = generateAutoSignals({
    newThisWeek,
    rising,
    visible,
    topCategory,
    topLanguage,
  });

  const curated = CURRENT_BRIEF.notes ?? [];
  const notes = CURRENT_BRIEF.replaceAutoNotes
    ? curated
    : [...curated, ...autoNotes];

  const intro =
    CURRENT_BRIEF.intro ||
    buildAutoIntro({
      newCount: stats.newCount,
      risingCount: stats.risingCount,
      listed: stats.listed,
      topCategory: stats.topCategory,
    });

  return {
    meta: CURRENT_BRIEF,
    weekLabel,
    intro,
    notes,
    weekStart,
    newThisWeek,
    rising,
    active,
    stats,
  };
}

/** Compact teaser for homepage (top signal + highlights). */
export function briefTeaserSlice(brief: WeeklyBriefData) {
  return {
    weekLabel: brief.weekLabel,
    intro: brief.intro,
    note: brief.notes[0] ?? null,
    highlights: brief.newThisWeek.slice(0, 3).length
      ? brief.newThisWeek.slice(0, 3)
      : brief.rising.slice(0, 3),
    stats: brief.stats,
  };
}

export { WEEK_MS };
