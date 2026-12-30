import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/utils/supabase/public';
import AgentCard from '@/components/AgentCard';
import AgentFeedItem from '@/components/AgentFeedItem';
import WeeklyBriefTeaser from '@/components/WeeklyBriefTeaser';
import { TrendingUp, Clock, Layers } from 'lucide-react';
import { getStaticAgents, isStaticOnlyMode } from '@/lib/static-fallback';
import { buildWeeklyBrief, briefTeaserSlice } from '@/lib/weekly-brief';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import { getCategoryHubs } from '@/lib/categories';

// ISR Cache for 1 hour. Because we use createPublicClient (no cookies),
// Next.js & Netlify CDN can statically cache this page at the edge.
export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: 'AI Agent Directory & Open-Source Agent Rankings | MoltPulse',
  description: 'Discover 1,000+ AI-built software projects and autonomous agents ranked by Pulse Score, GitHub activity, and community votes.',
  path: '/',
});

const HOME_FAQS = [
  {
    question: 'What is MoltPulse?',
    answer: 'MoltPulse is an open-source discovery platform for AI-built software and autonomous agents. It tracks public GitHub repositories, calculates a Pulse Score, and ranks listings with community votes.',
  },
  {
    question: 'What is a Pulse Score?',
    answer: 'Pulse Score is a 0–100 metric built from four pillars: Growth (30%), Activity (25%), Popularity (25%), and community Trust (20%), using public GitHub telemetry and on-platform voting.',
  },
  {
    question: 'How are AI agents ranked on MoltPulse?',
    answer: 'Listings can be browsed by Pulse Score, GitHub stars, recent activity, newest additions, and quality score, or filtered by category and product type in the directory.',
  },
  {
    question: 'How do I list my AI agent on MoltPulse?',
    answer: 'Submit your GitHub repository or demo URL through the free Standard queue (7–14 day review), or choose Priority (24-hour review) or Featured placement to launch faster.',
  },
];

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
  const categoryHubs = getCategoryHubs(agents);
  const teaser = briefTeaserSlice(buildWeeklyBrief(agents));

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: 'Trending AI agents on MoltPulse',
        url: SITE_URL,
        itemListElement: trendingAgents.map((agent, index) => {
          const [owner, repoName] = agent.repo.split('/');
          return {
            '@type': 'ListItem',
            position: index + 1,
            name: agent.name,
            url: `${SITE_URL}/agents/${owner}/${repoName}`,
          };
        }),
      },
      {
        '@type': 'FAQPage',
        mainEntity: HOME_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
    ],
  };

  return (
    <div className="text-zinc-300 font-sans selection:bg-zinc-500/30">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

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
                 {categoryHubs.map((hub) => (
                    <Link 
                       href={`/categories/${hub.slug}`} 
                       key={hub.slug} 
                       className="px-3 py-1.5 rounded-md bg-zinc-900 border border-white/[0.06] hover:border-white/15 hover:bg-zinc-800 transition-colors text-xs text-zinc-400 hover:text-white"
                    >
                       {hub.name}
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

      <section className="mt-12 border-t border-white/[0.08] pt-10 space-y-6" aria-labelledby="home-faq-heading">
        <h2 id="home-faq-heading" className="text-lg font-semibold text-white">
          About MoltPulse
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HOME_FAQS.map((faq) => (
            <div key={faq.question} className="bg-[#111113] border border-white/[0.08] rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-semibold text-white">{faq.question}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
