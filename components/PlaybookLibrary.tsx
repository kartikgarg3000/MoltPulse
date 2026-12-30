"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import PlaybookCard from './PlaybookCard';
import { BookOpen, Search, Sparkles, ExternalLink, FileText, PenTool } from 'lucide-react';
import type { PlaybookRecord } from '@/lib/playbooks';

interface Props {
  playbooks: PlaybookRecord[];
  categories?: readonly string[];
}

export default function PlaybookLibrary({ playbooks, categories: categoryOptions }: Props) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = ['All', ...(categoryOptions ?? ['Development', 'Business', 'Security'])];

  const filteredPlaybooks = playbooks.filter((p) => {
    const matchesSearch =
      (p.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'All' || p.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <section id="library" className="py-4">

      <div className="flex flex-col md:flex-row gap-6 items-center justify-between mb-10">
        <div className="flex items-center gap-3">
          <BookOpen size={18} className="text-zinc-400" />
          <h2 className="text-xl font-semibold text-white">Library</h2>
        </div>

        <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={14} />
            <input
              type="text"
              placeholder="Search guides…"
              aria-label="Search guides"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-zinc-900 border border-white/[0.08] rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-white/20 transition-colors w-full md:w-56 text-white placeholder:text-zinc-600"
            />
          </div>

          <div className="flex p-1 bg-zinc-900 rounded-md border border-white/[0.06]">
            {categories.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={category === tab}
                onClick={() => setCategory(tab)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  category === tab
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-16">
        {filteredPlaybooks.length > 0 ? (
          filteredPlaybooks.map((playbook) => (
            <PlaybookCard key={playbook.slug} playbook={playbook} />
          ))
        ) : (
          <div className="col-span-full py-16 text-center bg-[#111113] rounded-xl border border-dashed border-white/10">
            <p className="text-zinc-400 text-sm">No playbooks match your filters.</p>
            <button
              type="button"
              onClick={() => { setSearch(''); setCategory('All'); }}
              className="mt-3 text-zinc-300 text-sm hover:text-white"
            >
              Clear filters
            </button>
          </div>
        )}

        <Link
          href="https://github.com/kartikgarg3000/MoltPulse/blob/main/README.md#-contributing"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#111113] rounded-xl p-6 border border-dashed border-white/10 flex flex-col items-center justify-center text-center space-y-3 hover:border-white/20 transition-colors min-h-[240px]"
        >
          <div className="w-10 h-10 rounded-md bg-zinc-800 flex items-center justify-center">
            <Sparkles size={18} className="text-zinc-400" />
          </div>
          <h3 className="font-medium text-white text-sm">Submit a guide</h3>
          <p className="text-xs text-zinc-400 max-w-[200px] leading-relaxed">
            Have a solid agent tutorial? Contribute it to the MoltPulse repo.
          </p>
        </Link>
      </div>

      <div className="border-t border-white/[0.08] pt-12">
        <h3 className="text-lg font-semibold mb-6 flex items-center gap-2 text-white">
          <ExternalLink size={16} className="text-zinc-500" />
          External resources
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <a href="https://arxiv.org/abs/1706.03762" target="_blank" rel="noopener noreferrer" className="p-5 rounded-xl bg-[#111113] border border-white/[0.08] hover:border-white/15 transition-colors group">
            <FileText className="text-zinc-400 mb-3" size={18} />
            <h4 className="font-medium text-white mb-1 text-sm">Attention Is All You Need</h4>
            <p className="text-xs text-zinc-400">The paper that introduced Transformers.</p>
          </a>

          <a href="https://langchain.com" target="_blank" rel="noopener noreferrer" className="p-5 rounded-xl bg-[#111113] border border-white/[0.08] hover:border-white/15 transition-colors group">
            <PenTool className="text-zinc-400 mb-3" size={18} />
            <h4 className="font-medium text-white mb-1 text-sm">LangChain docs</h4>
            <p className="text-xs text-zinc-400">Framework for chaining LLM capabilities.</p>
          </a>

          <a href="https://platform.openai.com/docs" target="_blank" rel="noopener noreferrer" className="p-5 rounded-xl bg-[#111113] border border-white/[0.08] hover:border-white/15 transition-colors group">
            <Sparkles className="text-zinc-400 mb-3" size={18} />
            <h4 className="font-medium text-white mb-1 text-sm">OpenAI API</h4>
            <p className="text-xs text-zinc-400">Official docs for popular LLM endpoints.</p>
          </a>

          <a href="https://github.com/topics/autonomous-agents" target="_blank" rel="noopener noreferrer" className="p-5 rounded-xl bg-[#111113] border border-white/[0.08] hover:border-white/15 transition-colors group">
            <BookOpen className="text-zinc-400 mb-3" size={18} />
            <h4 className="font-medium text-white mb-1 text-sm">Awesome Agents</h4>
            <p className="text-xs text-zinc-400">Curated autonomous agent projects on GitHub.</p>
          </a>
        </div>
      </div>

    </section>
  );
}
