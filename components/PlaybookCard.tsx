"use client";

import Link from 'next/link';
import { BookOpen, ArrowRight } from 'lucide-react';

interface Playbook {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: string;
  created_at: string;
}

export default function PlaybookCard({ playbook }: { playbook: Playbook }) {
  
  const getDifficultyColor = (diff: string) => {
    switch (diff.toLowerCase()) {
      case 'beginner': return 'text-zinc-300 bg-zinc-800 border-white/10';
      case 'intermediate': return 'text-zinc-300 bg-zinc-800 border-white/10';
      case 'advanced': return 'text-zinc-300 bg-zinc-800 border-white/10';
      default: return 'text-zinc-400 bg-zinc-900 border-white/[0.06]';
    }
  };

  return (
    <Link href={`/playbooks/${playbook.slug}`} className="group block h-full">
      <div className="h-full bg-[#111113] rounded-xl p-6 border border-white/[0.08] hover:border-white/15 transition-colors flex flex-col">
        
        <div className="mb-5 flex items-start justify-between">
           <div className={`px-2.5 py-0.5 rounded border text-[10px] font-medium uppercase tracking-wider ${getDifficultyColor(playbook.difficulty)}`}>
              {playbook.difficulty}
           </div>
           <div className="w-8 h-8 rounded-md bg-zinc-800 flex items-center justify-center text-zinc-500 group-hover:text-zinc-300 transition-colors">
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

        <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-500">
           <span>{playbook.category}</span>
           <div className="flex items-center gap-1.5 group-hover:translate-x-0.5 transition-transform text-zinc-300">
              <span>Read</span>
              <ArrowRight size={12} />
           </div>
        </div>

      </div>
    </Link>
  );
}
