import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/utils/supabase/public';
import { getStaticAgents, isStaticOnlyMode } from '@/lib/static-fallback';
import AgentCard from '@/components/AgentCard';
import { Trophy, ThumbsUp } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 3600; // Cache for 1 hour at CDN edge

export const metadata: Metadata = pageMetadata({
  title: 'AI Agent Leaderboard & Rankings 2026 | MoltPulse',
  description: 'Live leaderboard of open-source AI agents ranked by GitHub stars and community votes, with real-time Pulse Scores.',
  path: '/rankings',
});

async function getTopAgents() {
  if (isStaticOnlyMode()) {
    const staticAgents = getStaticAgents();
    const sortedByStars = [...staticAgents].sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 5);
    const sortedByVotes = [...staticAgents].sort((a, b) => (b.votes || 0) - (a.votes || 0)).slice(0, 5);
    return { topStars: sortedByStars, topVotes: sortedByVotes };
  }

  const supabase = createPublicClient();
  if (!supabase) {
    const staticAgents = getStaticAgents();
    const sortedByStars = [...staticAgents].sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 5);
    const sortedByVotes = [...staticAgents].sort((a, b) => (b.votes || 0) - (a.votes || 0)).slice(0, 5);
    return { topStars: sortedByStars, topVotes: sortedByVotes };
  }

  const AGENT_FIELDS = 'name,repo,description,stars,last_update,created_at,category,velocity,pulse_score,growth_score,votes,downvotes,is_verified,is_visible,quality_score,language,topics';

  try {
    const [{ data: topStars }, { data: topVotes }] = await Promise.all([
      supabase.from('agents').select(AGENT_FIELDS).order('stars', { ascending: false }).limit(5),
      supabase.from('agents').select(AGENT_FIELDS).order('votes', { ascending: false }).limit(5),
    ]);

    return {
      topStars: topStars && topStars.length > 0 ? topStars : getStaticAgents().slice(0, 5),
      topVotes: topVotes && topVotes.length > 0 ? topVotes : getStaticAgents().slice(0, 5),
    };
  } catch {
    const staticAgents = getStaticAgents();
    const sortedByStars = [...staticAgents].sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 5);
    const sortedByVotes = [...staticAgents].sort((a, b) => (b.votes || 0) - (a.votes || 0)).slice(0, 5);
    return { topStars: sortedByStars, topVotes: sortedByVotes };
  }
}

export default async function RankingsPage() {
    const { topStars, topVotes } = await getTopAgents();

    return (
      <div className="space-y-12 max-w-7xl mx-auto pb-20">
         <header className="space-y-2 border-b border-white/[0.08] pb-6">
            <h1 className="text-3xl font-semibold text-white tracking-tight">
                Rankings
            </h1>
            <p className="text-sm text-zinc-400 max-w-2xl">
                Top AI software and agents by GitHub stars and community votes.{' '}
                <Link href="/methodology/pulse-score" className="text-white underline underline-offset-4 hover:text-zinc-300">
                    Learn how Pulse Score is calculated
                </Link>.
            </p>
         </header>

         <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            
            <section className="space-y-6">
                <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
                    <Trophy className="text-zinc-400" size={20} />
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                        By stars
                        <span className="text-sm font-normal text-zinc-500">GitHub</span>
                    </h2>
                </div>
                
                <div className="space-y-4">
                    {topStars.map((agent: any, index) => (
                        <div key={agent.repo} className="flex items-center gap-4 group">
                            <span className="text-2xl font-semibold text-zinc-700 group-hover:text-zinc-400 transition-colors w-8 tabular-nums">
                                {index + 1}
                            </span>
                            <div className="flex-1">
                                <AgentCard agent={agent} />
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="space-y-6">
                <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
                    <ThumbsUp className="text-zinc-400" size={20} />
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                        By votes
                        <span className="text-sm font-normal text-zinc-500">Community</span>
                    </h2>
                </div>

                <div className="space-y-4">
                    {topVotes.map((agent: any, index) => (
                        <div key={agent.repo} className="flex items-center gap-4 group">
                            <span className="text-2xl font-semibold text-zinc-700 group-hover:text-zinc-400 transition-colors w-8 tabular-nums">
                                {index + 1}
                            </span>
                            <div className="flex-1">
                                <AgentCard agent={agent} />
                            </div>
                        </div>
                    ))}
                </div>
            </section>

         </div>
      </div>
    );
  }
