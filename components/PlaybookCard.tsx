"use client";

import Link from 'next/link';
import { BookOpen, ArrowRight, Clock } from 'lucide-react';
import type { PlaybookRecord } from '@/lib/playbooks';

export default function PlaybookCard({ playbook }: { playbook: PlaybookRecord }) {
  return (
    <Link href={`/playbooks/${encodeURIComponent(playbook.slug)}`} className="group block h-full">
      <div className="h-full bg-[#111113] rounded-xl p-6 border border-white/[0.08] hover:border-white/15 transition-colors flex flex-col">

        <div className="mb-5 flex items-start justify-between gap-2">
          <div className="px-2.5 py-0.5 rounded border border-white/10 bg-zinc-800 text-zinc-300 text-[10px] font-medium uppercase tracking-wider">
            {playbook.difficulty}
          </div>
          <div className="w-8 h-8 rounded-md bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-zinc-300 transition-colors shrink-0">
            <BookOpen size={14} />
          </div>
        </div>

        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-zinc-200 transition-colors">
            {playbook.title}
          </h3>
          <p className="text-zinc-400 leading-relaxed text-sm">
            {playbook.description}
          </p>
        </div>

        <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs text-zinc-400">
          <span className="flex items-center gap-2 min-w-0">
            <span className="truncate">{playbook.category}</span>
            {playbook.reading_minutes ? (
              <span className="flex items-center gap-1 shrink-0 text-zinc-500">
                <Clock size={11} />
                {playbook.reading_minutes} min
              </span>
            ) : null}
          </span>
          <div className="flex items-center gap-1.5 group-hover:translate-x-0.5 transition-transform text-zinc-300 shrink-0">
            <span>Read</span>
            <ArrowRight size={12} />
          </div>
        </div>

      </div>
    </Link>
  );
}
