import React from 'react';
import { createPublicClient } from '@/utils/supabase/public';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import VoteButton from '@/components/VoteButton';
import WatchlistButton from '@/components/WatchlistButton';
import Link from 'next/link';
import { ArrowLeft, Star, GitBranch, FileText, ExternalLink, Activity, Code } from 'lucide-react';
import PulseChart from '@/components/PulseChart';
import StatusBadge from '@/components/StatusBadge';
import CopyBadgeSnippet from '@/components/CopyBadgeSnippet';
import { deterministicSeries, SITE_URL } from '@/lib/seo';

export const revalidate = 3600; // Cache for 1 hour — detail pages rarely change

interface PageProps {
    params: Promise<{
        owner: string;
        repo: string;
    }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { owner, repo } = await params;
  const agent = await getAgent(owner, repo);

  if (!agent) {
    return { title: 'Agent Not Found | MoltPulse' };
  }

  const title = `${agent.name} (${owner}/${repo}) | MoltPulse`;
  const description = agent.description 
    ? `${agent.description} - View pulse score, activity, and community trust.`
    : `View pulse score and analytics for ${agent.name} on MoltPulse.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/agents/${owner}/${repo}`,
    },
    openGraph: {
      title,
      description,
      type: 'article',
      siteName: 'MoltPulse',
      url: `${SITE_URL}/agents/${owner}/${repo}`,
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

import { getStaticAgents, isStaticOnlyMode } from '@/lib/static-fallback';

async function getAgent(owner: string, repo: string) {
  const fullRepoName = `${owner}/${repo}`.toLowerCase();

  if (isStaticOnlyMode()) {
    const staticAgents = getStaticAgents();
    return staticAgents.find(a => a.repo.toLowerCase() === fullRepoName) || null;
  }

  try {
    const supabase = createPublicClient();
    if (supabase) {
      const { data } = await supabase
        .from('agents')
        .select('*')
        .ilike('repo', `${owner}/${repo}`)
        .single();
      if (data) return data;
    }
  } catch (err) {
    // Continue to static fallback
  }

  const staticAgents = getStaticAgents();
  return staticAgents.find(a => a.repo.toLowerCase() === fullRepoName) || null;
}

async function getReadme(owner: string, repo: string): Promise<string | null> {
    // Prefer raw.githubusercontent.com: it is CDN-cached and does not consume the
    // 60 req/hr unauthenticated GitHub API quota that previously blanked ~1,000 pages.
    for (const branch of ['main', 'master']) {
        try {
            const raw = await fetch(
                `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`,
                { next: { revalidate: 3600 } }
            );
            if (raw.ok) {
                const text = await raw.text();
                if (text.trim()) return text;
            }
        } catch {
            // Try next branch or API fallback.
        }
    }

    try {
        const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
            headers: {
                'Accept': 'application/vnd.github.v3.raw',
                'User-Agent': 'MoltPulse',
                ...(process.env.GITHUB_TOKEN ? { 'Authorization': `token ${process.env.GITHUB_TOKEN}` } : {})
            },
            next: { revalidate: 3600 }
        });
        if (res.ok) {
            const text = await res.text();
            if (text.trim()) return text;
        }
    } catch {
        // Fall through to empty README state.
    }

    return null;
}

export default async function AgentPage({ params }: PageProps) {
    const { owner, repo } = await params;
    
    const agentData = await getAgent(owner, repo);
    const readmeContent = await getReadme(owner, repo);

    if (!agentData) {
        return notFound();
    }

    const pageUrl = `${SITE_URL}/agents/${owner}/${repo}`;
    const pulseSeries = deterministicSeries(agentData.repo, agentData.pulse_score ?? 50, 20, 10);
    const structuredData = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
                    { '@type': 'ListItem', position: 2, name: 'Directory', item: `${SITE_URL}/agents` },
                    { '@type': 'ListItem', position: 3, name: agentData.name, item: pageUrl },
                ],
            },
            {
                '@type': 'SoftwareApplication',
                '@id': `${pageUrl}#software`,
                name: agentData.name,
                description: agentData.description || agentData.tagline || undefined,
                url: pageUrl,
                sameAs: `https://github.com/${agentData.repo}`,
                applicationCategory: 'DeveloperApplication',
                operatingSystem: 'Cross-platform',
                author: {
                    '@type': 'Person',
                    name: owner,
                    url: `https://github.com/${owner}`,
                },
                publisher: { '@id': `${SITE_URL}/#organization` },
            },
        ],
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8 pb-20">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />
            <div className="flex flex-col gap-6">
                <Link href="/agents" className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors w-fit text-sm">
                    <ArrowLeft size={16} />
                    Back to Directory
                </Link>

                <div className="bg-[#111113] border border-white/[0.08] p-6 md:p-8 rounded-xl flex flex-col md:flex-row gap-8 items-start justify-between">
                    <div className="flex-1 space-y-4">
                        <div className="flex items-center gap-3 flex-wrap">
                            <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
                                {agentData.name}
                            </h1>
                            {agentData.app_type === 'ai_software' && <StatusBadge type="ai-built" />}
                            {agentData.app_type === 'autonomous_agent' && <StatusBadge type="autonomous" />}
                            {agentData.app_type === 'task_bot' && <StatusBadge type="task-bot" />}
                        </div>
                        
                        {agentData.ai_summary && (
                            <div className="p-4 rounded-lg bg-zinc-900 border border-white/[0.06]">
                                <h3 className="text-zinc-500 font-medium uppercase tracking-wider text-[10px] mb-2">
                                    Summary
                                </h3>
                                <p className="text-sm text-zinc-300 leading-relaxed">
                                    {agentData.ai_summary}
                                </p>
                            </div>
                        )}

                        <p className="text-base text-zinc-400 leading-relaxed">
                            {agentData.tagline || agentData.description}
                        </p>

                        {agentData.built_with && agentData.built_with.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap pt-1">
                            <span className="text-xs text-zinc-500">Built with</span>
                            {agentData.built_with.map((tool: string, i: number) => (
                              <span key={i} className="px-2 py-0.5 rounded bg-zinc-900 border border-white/[0.06] text-xs text-zinc-400 font-mono">
                                {tool}
                              </span>
                            ))}
                          </div>
                        )}

                        {agentData.capabilities && agentData.capabilities.length > 0 && (
                          <div className="p-4 rounded-lg bg-zinc-900 border border-white/[0.06] space-y-2 mt-2">
                            <h4 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Capabilities</h4>
                            <div className="flex flex-wrap gap-2">
                              {agentData.capabilities.map((cap: string, i: number) => (
                                <span key={i} className="px-2.5 py-1 rounded-md bg-[#09090b] border border-white/[0.06] text-xs text-zinc-300">
                                  {cap}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-4">
                            {agentData.demo_url && (
                              <a 
                                href={agentData.demo_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 px-4 py-2 rounded-md bg-white text-black hover:bg-zinc-200 font-medium text-sm transition-colors"
                              >
                                <ExternalLink size={14} />
                                Open demo
                              </a>
                            )}

                            <a 
                                href={`https://github.com/${agentData.repo}`} 
                                target="_blank" 
                                className="flex items-center gap-2 px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-white/10 transition-colors font-mono text-sm text-zinc-200"
                            >
                                <GitBranch size={14} />
                                {agentData.repo}
                            </a>
                            
                            <WatchlistButton repo={agentData.repo} variant="large" />
                            
                             {(agentData.velocity && agentData.velocity > 0.5 && agentData.stars > 1000) && <StatusBadge type="blue-chip" />}
                             {(agentData.velocity && agentData.velocity > 0.8 && agentData.stars < 500) && <StatusBadge type="gem" />}
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 items-center w-full md:w-auto md:min-w-[280px]">
                        
                        <div className="w-full bg-zinc-900 border border-white/[0.06] p-5 rounded-xl">
                             <div className="flex items-center justify-between mb-5">
                                <div className="relative group/pulse cursor-help">
                                  <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400 flex items-center gap-2 border-b border-dashed border-zinc-600 pb-0.5">
                                      <Activity size={14} /> Pulse Score
                                  </h3>
                                  <div className="absolute left-0 top-full mt-2 w-48 p-2.5 bg-[#18181b] border border-white/10 rounded-md text-xs text-zinc-400 opacity-0 invisible group-hover/pulse:opacity-100 group-hover/pulse:visible transition-all duration-150 z-50 pointer-events-none normal-case tracking-normal font-normal">
                                    Based on repository activity, growth velocity, and community engagement.
                                  </div>
                                </div>
                                {agentData.pulse_score != null && (
                                    <div className="text-2xl font-semibold text-white font-mono tabular-nums">
                                        {Math.round(agentData.pulse_score)}
                                    </div>
                                )}
                             </div>
                             
                             {agentData.pulse_score != null ? (
                             <>
                             <div className="space-y-3 mb-5">
                                {[
                                    { label: 'Growth', value: agentData.growth_score, max: 30 },
                                    { label: 'Activity', value: agentData.activity_score, max: 25 },
                                    { label: 'Popularity', value: agentData.popularity_score, max: 25 },
                                    { label: 'Trust', value: agentData.trust_score, max: 20 }
                                ].map((stat) => (
                                    <div key={stat.label}>
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="text-zinc-500">{stat.label}</span>
                                            <span className="text-zinc-300 font-mono tabular-nums">{stat.value ? Math.round(stat.value) : 0}/{stat.max}</span>
                                        </div>
                                        <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-zinc-400 rounded-full" 
                                                style={{ width: `${((stat.value || 0) / stat.max) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                             </div>

                             <div className="h-20 w-full mb-4 opacity-40">
                                 <PulseChart 
                                    data={Array.from({ length: 20 }, (_, i) => ({
                                        date: i.toString(),
                                        value: pulseSeries[i].value
                                    }))} 
                                    height={80} 
                                    showAxis={false}
                                    color="#71717a" 
                                 />
                             </div>
                             </>
                             ) : (
                             <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                                 Not scored yet. Pulse Score needs a public GitHub repository and is updated daily.
                             </p>
                             )}
                             
                             <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.06]">
                                 <div>
                                     <div className="text-lg font-semibold text-white tabular-nums">{(agentData.stars || 0).toLocaleString()}</div>
                                     <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Stars</div>
                                 </div>
                                 <div>
                                     <div className="text-lg font-semibold text-zinc-300">Active</div>
                                     <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Status</div>
                                 </div>
                             </div>
                        </div>

                        <div className="w-full bg-zinc-900 border border-white/[0.06] p-4 rounded-xl">
                           <VoteButton
                             repo={agentData.repo}
                             initialVotes={agentData.votes || 0}
                             initialDownvotes={agentData.downvotes || 0}
                           />
                        </div>
                        <div className="flex items-center gap-2 text-zinc-300 font-semibold text-lg tabular-nums">
                            <Star size={18} className="text-zinc-500" />
                            {(agentData.stars || 0).toLocaleString()}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[#111113] border border-white/[0.08] p-6 md:p-8 rounded-xl min-w-0 w-full">
                    <div className="flex items-center gap-2 mb-6 text-zinc-400 border-b border-white/[0.08] pb-4">
                        <FileText size={16} />
                        <span className="text-sm font-medium">README</span>
                    </div>
                    <article className="prose prose-invert prose-zinc max-w-none prose-headings:text-white prose-a:text-zinc-300 break-words prose-pre:overflow-x-auto prose-pre:bg-zinc-900">
                        {readmeContent ? (
                            <ReactMarkdown 
                              components={{
                                img: ({node, ...props}) => (
                                   // eslint-disable-next-line @next/next/no-img-element
                                   <img {...props} className="rounded-lg border border-white/10 max-h-[500px] object-contain bg-black/50" alt={props.alt || ''} />
                                )
                              }}
                            >
                                {readmeContent}
                            </ReactMarkdown>
                        ) : (
                            <p className="text-sm text-zinc-400">
                                No README is published for this repository yet. View the source on GitHub to learn more.
                            </p>
                        )}
                    </article>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-[#111113] border border-white/[0.08] p-5 rounded-xl">
                        <h3 className="font-medium text-sm text-white mb-2">Category</h3>
                        <p className="text-xs text-zinc-400">
                            {agentData.category || 'General'}
                        </p>
                    </div>

                    <div className="bg-[#111113] border border-white/[0.08] p-5 rounded-xl">
                        <h3 className="font-medium text-sm mb-3 flex items-center gap-2 text-white">
                           <Code size={16} /> Embed badge
                        </h3>
                        <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                           Add your Pulse Score to your GitHub README.
                        </p>
                        
                        <div className="mb-4 inline-block bg-zinc-900 p-2 rounded-lg border border-white/[0.06]">
                           {/* eslint-disable-next-line @next/next/no-img-element */}
                           <img src={`/api/badge/${owner}/${repo}`} alt={`MoltPulse Pulse Score badge for ${owner}/${repo}`} />
                        </div>
                        
                        <CopyBadgeSnippet textToCopy={`[![MoltPulse Score](${SITE_URL}/api/badge/${owner}/${repo})](${pageUrl})`} />
                    </div>
                </div>
            </div>
        </div>
    );
}
