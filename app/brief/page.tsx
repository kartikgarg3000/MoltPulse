import Link from 'next/link';
import { createPublicClient } from '@/utils/supabase/public';
import { getStaticAgents, isStaticOnlyMode } from '@/lib/static-fallback';
import { buildWeeklyBrief } from '@/lib/weekly-brief';
import AgentFeedItem from '@/components/AgentFeedItem';
import { Agent } from '@/types';
import { ArrowRight, Newspaper, Sparkles, TrendingUp, Activity } from 'lucide-react';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: 'AI Agent Weekly Brief: New & Rising Agents | MoltPulse',
  description:
    'Weekly signals from the open-source AI agent ecosystem: new listings, rising repositories, and category movers. Updated every Monday.',
  path: '/brief',
});

const AGENT_FIELDS =
  'name,repo,description,stars,last_update,created_at,category,velocity,pulse_score,growth_score,votes,downvotes,is_verified,is_visible,quality_score,language,topics';

async function getAgents(): Promise<Agent[]> {
  if (isStaticOnlyMode()) return getStaticAgents();

  const supabase = createPublicClient();
  if (!supabase) return getStaticAgents();

  try {
    const { data, error } = await supabase
      .from('agents')
      .select(AGENT_FIELDS)
      .or('is_visible.eq.true,is_visible.is.null')
      .order('velocity', { ascending: false });

    if (error) throw error;
    if (data && data.length > 0) return data as unknown as Agent[];
  } catch {
    console.warn('[Brief] Supabase unavailable, using static fallback');
  }

  return getStaticAgents();
}

export default async function BriefPage() {
  const agents = await getAgents();
  const brief = buildWeeklyBrief(agents);

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <header className="border-b border-white/[0.08] pb-8 space-y-4">
        <div className="flex items-center gap-2 text-zinc-500">
          <Newspaper size={14} />
          <span className="text-[11px] uppercase tracking-wider font-medium">{brief.weekLabel}</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
          Weekly Brief
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">{brief.intro}</p>

        <div className="flex flex-wrap gap-3 pt-2">
          <div className="px-3 py-2 rounded-lg bg-[#111113] border border-white/[0.08] min-w-[88px]">
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-0.5">New</span>
            <span className="text-base font-semibold text-white font-mono tabular-nums">
              {brief.stats.newCount}
            </span>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[#111113] border border-white/[0.08] min-w-[88px]">
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-0.5">Rising</span>
            <span className="text-base font-semibold text-white font-mono tabular-nums">
              {brief.stats.risingCount}
            </span>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[#111113] border border-white/[0.08] min-w-[88px]">
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-0.5">Listed</span>
            <span className="text-base font-semibold text-white font-mono tabular-nums">
              {brief.stats.listed}
            </span>
          </div>
        </div>
      </header>

      {/* Curated notes */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-zinc-400">
          <Sparkles size={15} />
          <h2 className="text-sm font-semibold tracking-wide">Signals</h2>
        </div>
        <div className="space-y-3">
          {brief.notes.map((note, i) => (
            <article
              key={`${note.title}-${i}`}
              className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 md:p-6"
            >
              <h3 className="text-base font-semibold text-white mb-2">{note.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-3">{note.body}</p>
              {note.href && (
                <Link
                  href={note.href}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                >
                  {note.label || 'Open'}
                  <ArrowRight size={12} />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* New this week */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-zinc-400">
            <Activity size={15} />
            <h2 className="text-sm font-semibold tracking-wide">New on MoltPulse</h2>
          </div>
          <Link href="/agents" className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            Full directory
          </Link>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
          {brief.newThisWeek.length === 0 ? (
            <div className="p-8 text-center text-zinc-600 text-xs space-y-1">
              <p className="text-zinc-500 font-medium">No new verified listings this week yet</p>
              <p>Rising agents below stay current between listing spikes.</p>
            </div>
          ) : (
            brief.newThisWeek.map((agent) => (
              <AgentFeedItem key={agent.repo} agent={agent} />
            ))
          )}
        </div>
      </section>

      {/* Rising */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-zinc-400">
            <TrendingUp size={15} />
            <h2 className="text-sm font-semibold tracking-wide">Rising</h2>
          </div>
          <Link href="/rankings" className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            Rankings
          </Link>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
          {brief.rising.length === 0 ? (
            <div className="p-8 text-center text-zinc-600 text-xs">
              Velocity data will populate as agents update.
            </div>
          ) : (
            brief.rising.map((agent) => (
              <AgentFeedItem key={agent.repo} agent={agent} />
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-dashed border-white/10 p-6 md:p-8 text-center space-y-3">
        <h2 className="text-base font-semibold text-white">Ship something worth listing</h2>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">
          Featured and Priority placements put your product in front of builders scanning this brief every week.
        </p>
        <Link
          href="/submit"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-200 transition-colors"
        >
          Submit to MoltPulse
          <ArrowRight size={14} />
        </Link>
      </section>
    </div>
  );
}
