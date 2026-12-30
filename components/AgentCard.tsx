"use client";
import Link from 'next/link';
import { Star, ExternalLink } from 'lucide-react';

import VoteButton from './VoteButton';
import StatusBadge, { BadgeType } from './StatusBadge';
import PulseChart from './PulseChart';

import { Agent } from '@/types';
import { deterministicSeries, formatUtcDate } from '@/lib/seo';

interface AgentCardProps {
  agent: Agent;
}

export default function AgentCard({ agent }: AgentCardProps) {
  const formatStars = (num: number) => {
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
  };

  const getAppTypeBadge = (): BadgeType | null => {
    if (agent.app_type === 'ai_software') return 'ai-built';
    if (agent.app_type === 'autonomous_agent') return 'autonomous';
    if (agent.app_type === 'task_bot') return 'task-bot';
    return null;
  };

  const getBadgeType = (): BadgeType | null => {
    if (agent.pulse_score && agent.pulse_score > 80 && agent.stars > 1000) return 'blue-chip';
    if (agent.pulse_score && agent.pulse_score > 65 && agent.stars < 200) return 'gem';
    if ((agent.growth_score && agent.growth_score > 20) || (agent.velocity && agent.velocity > 0.5)) return 'trending';

    return null;
  };

  const appTypeBadge = getAppTypeBadge();
  const badgeType = getBadgeType();

  const sparklineData = deterministicSeries(agent.repo, agent.velocity ?? 0, 10, 6);

  const [owner, repoName] = agent.repo.split('/');

  // Stretched-link pattern: the whole card is clickable via an overlay <Link>,
  // while the Demo <a> and Vote <button>s remain siblings (never nested in <a>).
  // Fixes React hydration #418 caused by invalid nested interactive HTML.
  return (
    <div className="relative group h-full">
      <div className="relative bg-[#111113] border border-white/[0.08] rounded-lg p-5 hover:border-white/15 transition-colors duration-150 cursor-pointer h-full flex flex-col">
        <Link
          href={`/agents/${owner}/${repoName}`}
          aria-label={`View ${agent.name} (${agent.repo}) on MoltPulse`}
          className="absolute inset-0 z-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
        />

        <div className="relative z-10 pointer-events-none flex flex-col flex-1">
          <div className="flex justify-between items-start mb-2.5">
            <div className="flex-1 pr-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-zinc-100 group-hover:text-white transition-colors line-clamp-1">
                  {agent.name}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                <p className="text-xs text-zinc-400 font-mono truncate max-w-[140px]">{agent.repo}</p>
                {appTypeBadge && <StatusBadge type={appTypeBadge} />}
                {!appTypeBadge && agent.is_verified && <StatusBadge type="verified" />}
                {badgeType && <StatusBadge type={badgeType} />}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {agent.pulse_score != null && (
                <>
                  <div className="w-14 h-7 opacity-40 group-hover:opacity-100 transition-opacity hidden sm:block">
                    <PulseChart
                      data={sparklineData}
                      color={agent.velocity && agent.velocity > 0 ? "#71717a" : "#52525b"}
                      height={28}
                      showAxis={false}
                    />
                  </div>
                  <div className="flex flex-col items-end relative group/pulse cursor-help">
                    <span className="text-[9px] text-zinc-400 font-medium tracking-wide uppercase border-b border-dashed border-zinc-700 pb-0.5">Pulse</span>
                    <div className="text-xl font-semibold text-white mt-0.5 leading-none font-mono tabular-nums">
                      {Math.round(agent.pulse_score)}
                    </div>

                    <div className="absolute right-0 top-full mt-2 w-48 p-2.5 bg-[#18181b] border border-white/10 rounded-md text-xs text-zinc-400 opacity-0 invisible group-hover/pulse:opacity-100 group-hover/pulse:visible transition-all duration-150 z-50 pointer-events-none">
                      Based on activity, development velocity, and community momentum.
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <p className="text-zinc-400 text-xs mb-3 line-clamp-2 leading-relaxed">
            {agent.tagline || agent.description || ""}
          </p>

          {(agent.capabilities || agent.built_with) && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {agent.capabilities?.slice(0, 2).map((cap, i) => (
                <span key={i} className="px-2 py-0.5 rounded bg-zinc-900 border border-white/[0.06] text-[10px] text-zinc-400 font-medium">
                  {cap}
                </span>
              ))}
              {agent.built_with?.slice(0, 2).map((tool, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded bg-zinc-900 border border-white/[0.06] text-[9px] text-zinc-400 font-mono">
                  {tool}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto flex items-center justify-between text-xs text-zinc-400 pt-3 border-t border-white/[0.06]">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 hover:text-white transition-colors">
                <Star size={13} className="text-zinc-500" />
                <span className="font-mono text-[11px] tabular-nums">{formatStars(agent.stars)}</span>
              </div>
              <div className="pointer-events-auto">
                <VoteButton
                  repo={agent.repo}
                  initialVotes={agent.votes || 0}
                  initialDownvotes={agent.downvotes || 0}
                  compact
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {agent.demo_url && (
                <a
                  href={agent.demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto flex items-center gap-1 min-h-[24px] text-[10px] font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-white/10 px-2 py-1 rounded transition-colors"
                  title="Open demo"
                >
                  <ExternalLink size={10} />
                  <span>Demo</span>
                </a>
              )}
              <time dateTime={agent.last_update} className="text-[11px] text-zinc-400">{formatUtcDate(agent.last_update)}</time>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
