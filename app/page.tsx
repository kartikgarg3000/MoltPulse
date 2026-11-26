import Link from 'next/link';
import { createPublicClient } from '@/utils/supabase/public';
import AgentCard from '@/components/AgentCard';
import AgentFeedItem from '@/components/AgentFeedItem';
import WeeklyBriefTeaser from '@/components/WeeklyBriefTeaser';
import { TrendingUp, Clock, Layers } from 'lucide-react';
import { getStaticAgents, isStaticOnlyMode } from '@/lib/static-fallback';
import { buildWeeklyBrief, briefTeaserSlice } from '@/lib/weekly-brief';

// ISR Cache for 1 hour. Because we use createPublicClient (no cookies),
// Next.js & Netlify CDN can statically cache this page at the edge.
export const revalidate = 3600;

import { Agent } from '@/types';

async function getAgents(): Promise<Agent[]> {
  // Short-circuit: skip Supabase init entirely when quota is exceeded
  if (isStaticOnlyMode()) return getStaticAgents();

  const supabase = createPublicClient();
  if (!supabase) return getStaticAgents();

  const AGENT_FIELDS = 'name,repo,description,stars,last_update,created_at,category,velocity,pulse_score,growth_score,votes,downvotes,is_verified,is_visible,quality_score,language,topics';

  try {
    // Try with quality gate filter first
    const { data, error } = await supabase
      .from('agents')
      .select(AGENT_FIELDS)
      .or('is_visible.eq.true,is_visible.is.null')
      .order('velocity', { ascending: false });

    if (error) throw error;
    if (data && data.length > 0) return data as unknown as Agent[];
  } catch {
    // Supabase is restricted or unavailable — serve from static JSON fallback
    console.warn('[Fallback] Supabase unavailable, serving from agents-static.json');
  }

  return getStaticAgents();
}

export default async function Home() {
  const agents = await getAgents();

  // Derived Lists
  const trendingAgents = agents.slice(0, 5); // Top 5 by Velocity

  // "Fresh on Market" — only show verified agents or those with a high quality score (≥60).
  // This prevents non-agent repos (blog templates, admin panels, etc.) from appearing
  // in the most prominent new-arrival slot on the homepage.
  const newArrivals = [...agents]
    .filter(a => a.is_verified === true || (a.quality_score !== undefined && a.quality_score >= 60))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);
  const ecosystems = [...new Set(agents.map(a => a.category).filter((c): c is string => !!c))];
  const teaser = briefTeaserSlice(buildWeeklyBrief(agents));

  return (
    <div className="text-zinc-300 font-sans selection:bg-zinc-500/30">
      
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/[0.08] pb-8">
        <div className="space-y-3">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
            Discovery platform
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
            MoltPulse
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl leading-relaxed">
            Discover and track AI-built software, autonomous agents, and task bots — ranked by Pulse Score and community activity.
          </p>
        </div>
        
        <div className="flex gap-3">
           <div className="px-4 py-3 rounded-lg bg-[#111113] border border-white/[0.08] text-center min-w-[96px]">
              <span className="block text-[10px] uppercase tracking-wider text-zinc-500 font-medium mb-1">Total stars</span>
              <span className="text-lg font-semibold text-white font-mono tabular-nums">
                 {new Intl.NumberFormat('en-US', { notation: "compact", compactDisplay: "short" }).format(
                    agents.reduce((sum, agent) => sum + (agent.stars || 0) + (agent.votes || 0), 0)
                 )}
              </span>
           </div>
           <div className="px-4 py-3 rounded-lg bg-[#111113] border border-white/[0.08] text-center min-w-[96px]">
              <span className="block text-[10px] uppercase tracking-wider text-zinc-500 font-medium mb-1">Listed</span>
              <span className="text-lg font-semibold text-white font-mono tabular-nums">{agents.length}</span>
           </div>
           <div className="px-4 py-3 rounded-lg bg-[#111113] border border-white/[0.08] text-center min-w-[96px] hidden sm:block">
              <span className="block text-[10px] uppercase tracking-wider text-zinc-500 font-medium mb-1">Builders</span>
              <span className="text-lg font-semibold text-white font-mono tabular-nums">10k+</span>
           </div>
        </div>
      </header>

      <div className="mb-10">
        <WeeklyBriefTeaser
          weekLabel={teaser.weekLabel}
          note={teaser.note}
          highlights={teaser.highlights}
          newCount={teaser.stats.newCount}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        <div className="lg:col-span-7 space-y-8">
           <section>
              <div className="flex items-center gap-2 mb-4 text-zinc-400">
                 <TrendingUp size={16} />
                 <h2 className="text-sm font-semibold tracking-wide">Trending</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {trendingAgents.map((agent, i) => (
                    <div key={agent.repo} className={i === 0 ? "md:col-span-2" : ""}>
                       <AgentCard agent={agent} />
                    </div>
                 ))}
              </div>
           </section>
        </div>

        <div className="lg:col-span-5 space-y-6 sticky top-8">
           
           <section className="bg-[#111113] rounded-xl border border-white/[0.08] overflow-hidden flex flex-col max-h-[600px]">
              <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
                 <div className="flex items-center gap-2 text-zinc-300">
                    <Clock size={15} />
                    <h3 className="text-sm font-semibold">New arrivals</h3>
                 </div>
                 <span className="text-[11px] font-mono text-zinc-500">
                    {newArrivals.length} listed
                 </span>
              </div>
              
              <div className="overflow-y-auto custom-scrollbar">
                 {newArrivals.map((agent) => (
                    <AgentFeedItem key={agent.repo} agent={agent} />
                 ))}
                 {newArrivals.length === 0 && (
                     <div className="p-8 text-center text-zinc-600 text-xs space-y-1">
                        <div className="text-zinc-500 font-medium">No verified agents yet</div>
                        <div>New agents appear here once they clear classification.</div>
                     </div>
                 )}
              </div>
           </section>

           <section className="bg-[#111113] rounded-xl border border-white/[0.08] p-5">
              <div className="flex items-center gap-2 mb-4 text-zinc-400">
                 <Layers size={15} />
                 <h3 className="text-sm font-semibold">Categories</h3>
              </div>
              
              <div className="flex flex-wrap gap-2">
                 {ecosystems.map((cat) => (
                    <Link 
                       href={`/agents?category=${encodeURIComponent(cat)}`} 
                       key={cat} 
                       className="px-3 py-1.5 rounded-md bg-zinc-900 border border-white/[0.06] hover:border-white/15 hover:bg-zinc-800 transition-colors text-xs text-zinc-400 hover:text-white"
                    >
                       {cat}
                    </Link>
                 ))}
                 <Link 
                    href="/agents" 
                    className="px-3 py-1.5 rounded-md border border-dashed border-white/10 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
                 >
                    All categories
                 </Link>
              </div>
           </section>

        </div>

      </div>
    </div>
  );
}
