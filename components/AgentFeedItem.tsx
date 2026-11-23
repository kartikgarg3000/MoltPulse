"use client";

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Star } from 'lucide-react';

import { Agent } from '@/types';

interface AgentFeedItemProps {
  agent: Agent;
}

export default function AgentFeedItem({ agent }: AgentFeedItemProps) {
  const [owner, repoName] = agent.repo.split('/');

  const getTimeSince = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  const isVerified = agent.is_verified === true;

  return (
    <div className="group flex items-start gap-4 p-4 border-b border-white/[0.06] hover:bg-white/[0.02] transition-colors">
      <div className="w-9 h-9 rounded-md bg-zinc-800 flex items-center justify-center text-[11px] font-semibold text-zinc-300 shrink-0 border border-white/[0.06]">
        {agent.name.slice(0, 2).toUpperCase()}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1 gap-2">
          <Link href={`/agents/${owner}/${repoName}`} className="block min-w-0">
             <h4 className="font-medium text-sm text-white hover:text-zinc-300 transition-colors truncate">
               {agent.name}
             </h4>
          </Link>
          {isVerified ? (
            <span className="flex items-center gap-1 text-[10px] text-zinc-400 shrink-0">
              <ShieldCheck size={10} className="text-emerald-500" />
              Verified
            </span>
          ) : (
            <span className="text-[10px] text-zinc-500 shrink-0">
              New
            </span>
          )}
        </div>
        
        <p className="text-xs text-zinc-500 line-clamp-1 mb-2">
          {agent.description || "No description provided."}
        </p>
        
        <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-mono">
           <span>{getTimeSince(agent.created_at)}</span>
           <span className="w-0.5 h-0.5 bg-zinc-600 rounded-full" />
           <span className="flex items-center gap-1">
             <Star size={10} className="text-zinc-500" />
             {agent.stars >= 1000 ? (agent.stars/1000).toFixed(1) + 'k' : agent.stars}
           </span>
           {agent.category && (
              <>
                <span className="w-0.5 h-0.5 bg-zinc-600 rounded-full" />
                <span className="text-zinc-400">{agent.category}</span>
              </>
           )}
        </div>
      </div>
    </div>
  );
}
