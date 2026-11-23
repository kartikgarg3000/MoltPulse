"use client";

import React from 'react';
import { Gem, TrendingUp, Award, Zap, ShieldCheck, Sparkles, Bot, Layers, Compass } from 'lucide-react';

export type BadgeType = 
  | 'blue-chip' 
  | 'gem' 
  | 'trending' 
  | 'new' 
  | 'verified'
  | 'ai-built'
  | 'autonomous'
  | 'task-bot'
  | 'software';

interface StatusBadgeProps {
  type: BadgeType;
  className?: string;
}

export default function StatusBadge({ type, className = '' }: StatusBadgeProps) {
  const config: Record<BadgeType, { label: string; icon: React.ElementType; style: string; iconStyle: string }> = {
    'ai-built': {
      label: 'AI-built',
      icon: Sparkles,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'autonomous': {
      label: 'Autonomous',
      icon: Bot,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'task-bot': {
      label: 'Task bot',
      icon: Compass,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'software': {
      label: 'Software',
      icon: Layers,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'blue-chip': {
      label: 'Established',
      icon: Award,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'gem': {
      label: 'Rising',
      icon: Gem,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'trending': {
      label: 'Trending',
      icon: TrendingUp,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'new': {
      label: 'New',
      icon: Zap,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-zinc-400'
    },
    'verified': {
      label: 'Verified',
      icon: ShieldCheck,
      style: 'bg-zinc-800 text-zinc-300 border-white/10',
      iconStyle: 'text-emerald-400'
    }
  };

  const { label, icon: Icon, style, iconStyle } = config[type] || config['verified'];

  return (
    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium tracking-wide ${style} ${className}`}>
      <Icon size={10} className={iconStyle} />
      {label}
    </div>
  );
}
