'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Search, X, ArrowUpDown, Shield, Sparkles, Bot, Compass, Wrench, ExternalLink, ChevronDown } from 'lucide-react';
import AgentCard from './AgentCard';
import { Agent, AppType } from '@/types';
import { DIRECTORY_PAGE_SIZE } from '@/lib/agents-data';
import { publicCategory } from '@/lib/categories';

interface DirectoryFilterProps {
  /** Current page of Pulse Score–sorted agents, server-rendered as real <a> links. */
  initialAgents: Agent[];
  totalCount: number;
  demoCount: number;
  verifiedCount: number;
  /** Categories that have a hub page, largest first. */
  categories: string[];
  /** Server-rendered page links, shown while no filter is active. */
  pagination: React.ReactNode;
}

const APP_TYPES: { value: 'all' | AppType; label: string; icon: React.ElementType }[] = [
  { value: 'all', label: 'All Products', icon: Sparkles },
  { value: 'ai_software', label: 'AI-Built Software', icon: Sparkles },
  { value: 'autonomous_agent', label: 'Autonomous Agents', icon: Bot },
  { value: 'task_bot', label: 'Task Bots', icon: Compass },
  { value: 'dev_tool', label: 'Dev Frameworks', icon: Wrench },
];

type SortOption = 'pulse' | 'stars' | 'newest' | 'activity' | 'quality';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'pulse', label: 'Pulse Score' },
  { value: 'stars', label: 'Stars' },
  { value: 'newest', label: 'Newest' },
  { value: 'activity', label: 'Most Active' },
  { value: 'quality', label: 'Quality Score' },
];

function filterAndSort(
  agents: Agent[],
  search: string,
  activeCategory: string,
  selectedType: 'all' | AppType,
  sortBy: SortOption,
  verifiedOnly: boolean,
  demoOnly: boolean
): Agent[] {
  const searchLower = search.toLowerCase().trim();
  const filtered = agents.filter((agent) => {
    const matchesSearch =
      !searchLower ||
      agent.name.toLowerCase().includes(searchLower) ||
      agent.repo.toLowerCase().includes(searchLower) ||
      (agent.description || '').toLowerCase().includes(searchLower) ||
      (agent.tagline || '').toLowerCase().includes(searchLower) ||
      (agent.category || '').toLowerCase().includes(searchLower) ||
      (agent.capabilities || []).some((c) => c.toLowerCase().includes(searchLower)) ||
      (agent.built_with || []).some((b) => b.toLowerCase().includes(searchLower));

    const matchesCategory =
      activeCategory === 'All' || publicCategory(agent.category) === activeCategory;

    const matchesType =
      selectedType === 'all' ||
      agent.app_type === selectedType ||
      (!agent.app_type && selectedType === 'dev_tool');

    const matchesVerified = !verifiedOnly || agent.is_verified === true;
    const matchesDemo = !demoOnly || Boolean(agent.demo_url || agent.website_url);

    return matchesSearch && matchesCategory && matchesType && matchesVerified && matchesDemo;
  });

  return filtered.sort((a, b) => {
    switch (sortBy) {
      case 'pulse':
        return (b.pulse_score || 0) - (a.pulse_score || 0) || (b.stars || 0) - (a.stars || 0);
      case 'stars':
        return (b.stars || 0) - (a.stars || 0);
      case 'newest':
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      case 'activity':
        return new Date(b.last_update || 0).getTime() - new Date(a.last_update || 0).getTime();
      case 'quality':
        return (b.quality_score || 0) - (a.quality_score || 0);
      default:
        return 0;
    }
  });
}

export default function DirectoryFilter({
  initialAgents,
  totalCount,
  demoCount,
  verifiedCount,
  categories,
  pagination,
}: DirectoryFilterProps) {
  // No useSearchParams(): avoids BAILOUT_TO_CLIENT_SIDE_RENDERING so all initial
  // cards are real server-rendered <a> links in the HTML.
  const [allAgents, setAllAgents] = useState<Agent[] | null>(null);
  const [loadingAll, setLoadingAll] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedType, setSelectedType] = useState<'all' | AppType>('all');
  const [sortBy, setSortBy] = useState<SortOption>('pulse');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [demoOnly, setDemoOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(DIRECTORY_PAGE_SIZE);

  const ensureAllAgents = useCallback(async () => {
    if (allAgents || loadingAll) return;
    setLoadingAll(true);
    try {
      const res = await fetch('/api/agents');
      if (res.ok) {
        const data: Agent[] = await res.json();
        if (Array.isArray(data) && data.length > 0) setAllAgents(data);
      }
    } catch {
      // Keep filtering the server-rendered first page if the API is unreachable.
    } finally {
      setLoadingAll(false);
    }
  }, [allAgents, loadingAll]);

  const onFilterChange = useCallback(() => {
    void ensureAllAgents();
    setVisibleCount(DIRECTORY_PAGE_SIZE);
  }, [ensureAllAgents]);

  const hasActiveFilters =
    Boolean(search) ||
    activeCategory !== 'All' ||
    selectedType !== 'all' ||
    verifiedOnly ||
    demoOnly ||
    sortBy !== 'pulse';

  // Unfiltered, this is one page of a paginated list. Filters search the full index.
  const sourceAgents = hasActiveFilters ? allAgents ?? initialAgents : initialAgents;

  const filteredAgents = useMemo(
    () => filterAndSort(sourceAgents, search, activeCategory, selectedType, sortBy, verifiedOnly, demoOnly),
    [sourceAgents, search, activeCategory, selectedType, sortBy, verifiedOnly, demoOnly]
  );

  const clearFilters = () => {
    setSearch('');
    setActiveCategory('All');
    setSelectedType('all');
    setVerifiedOnly(false);
    setDemoOnly(false);
    setSortBy('pulse');
    setVisibleCount(DIRECTORY_PAGE_SIZE);
  };

  return (
    <div className="space-y-6">
      {/* Product Type Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar w-full border-b border-white/10">
        {APP_TYPES.map((type) => {
          const Icon = type.icon;
          const isSelected = selectedType === type.value;
          return (
            <button
              key={type.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedType(type.value);
                onFilterChange();
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors border ${
                isSelected
                  ? 'bg-zinc-800 text-white border-white/20'
                  : 'bg-[#111113] border-white/[0.08] text-zinc-400 hover:text-white hover:bg-zinc-900'
              }`}
            >
              <Icon size={14} className={isSelected ? 'text-zinc-200' : 'text-zinc-500'} />
              <span>{type.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search, Sort, and Filter UI */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-1/2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
            <input
              type="search"
              aria-label="Search AI agents and software"
              placeholder="Search AI software, agents, capabilities, or built-with tools..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                onFilterChange();
              }}
              className="w-full bg-[#111113] border border-white/[0.08] rounded-md py-2.5 pl-10 pr-10 focus:outline-none focus:border-white/20 transition-colors text-sm text-white placeholder:text-zinc-600"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('');
                  onFilterChange();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
            <button
              type="button"
              aria-pressed={demoOnly}
              onClick={() => {
                setDemoOnly(!demoOnly);
                onFilterChange();
              }}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-colors border flex-1 md:flex-none ${
                demoOnly
                  ? 'bg-zinc-800 border-white/20 text-white'
                  : 'bg-[#111113] border-white/[0.08] text-zinc-400 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <ExternalLink size={13} />
              Has demo ({demoCount})
            </button>

            <button
              type="button"
              aria-pressed={verifiedOnly}
              onClick={() => {
                setVerifiedOnly(!verifiedOnly);
                onFilterChange();
              }}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-colors border flex-1 md:flex-none ${
                verifiedOnly
                  ? 'bg-zinc-800 border-white/20 text-white'
                  : 'bg-[#111113] border-white/[0.08] text-zinc-400 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <Shield size={13} />
              Verified ({verifiedCount})
            </button>

            <div className="relative flex-1 md:flex-none">
              <div className="flex items-center gap-1.5 text-gray-400 bg-[#111] border border-white/10 rounded-md px-3 py-2">
                <ArrowUpDown size={13} />
                <select
                  aria-label="Sort listings"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as SortOption);
                    onFilterChange();
                  }}
                  className="bg-transparent text-xs font-medium text-gray-300 focus:outline-none appearance-none cursor-pointer w-full"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#111] text-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar w-full" role="group" aria-label="Filter by category">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={activeCategory === cat}
              onClick={() => {
                setActiveCategory(cat);
                onFilterChange();
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap border ${
                activeCategory === cat
                  ? 'bg-gray-800 border-gray-600 text-white'
                  : 'bg-transparent border-transparent text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs text-zinc-400 px-1 gap-2">
        <span>
          Showing <strong className="text-white font-mono tabular-nums">{Math.min(visibleCount, filteredAgents.length)}</strong> of{' '}
          <strong className="text-white font-mono tabular-nums">{hasActiveFilters ? filteredAgents.length : totalCount}</strong>{' '}
          {hasActiveFilters ? 'matching' : 'listed'} products{hasActiveFilters && loadingAll ? ' (loading full index…)' : ''}
        </span>
        <div className="flex items-center gap-3 flex-wrap">
          {selectedType !== 'all' && <span>Type: <strong className="text-zinc-300">{APP_TYPES.find((t) => t.value === selectedType)?.label}</strong></span>}
          {demoOnly && <span>Filter: <strong className="text-zinc-300">Has demo</strong></span>}
          {verifiedOnly && <span>Filter: <strong className="text-zinc-300">Verified</strong></span>}
          {activeCategory !== 'All' && <span>Category: <strong className="text-zinc-300">{activeCategory}</strong></span>}
          <span className="text-zinc-400">Sorted by <strong className="text-white">{SORT_OPTIONS.find((o) => o.value === sortBy)?.label}</strong></span>
        </div>
      </div>

      {filteredAgents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAgents.slice(0, visibleCount).map((agent) => (
            <AgentCard key={agent.repo} agent={agent} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-3 bg-[#111113] rounded-xl border border-dashed border-white/10">
          <h2 className="text-base font-medium text-white">No results match your filters</h2>
          <p className="text-zinc-500 text-sm max-w-sm">Try a broader search, another category, or clear filters.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="text-zinc-300 hover:text-white text-sm font-medium pt-2"
          >
            Clear all filters
          </button>
        </div>
      )}

      <div className="flex flex-col items-center gap-3 pt-2">
        {!hasActiveFilters && pagination}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs text-zinc-500 hover:text-white underline underline-offset-4"
          >
            Clear all filters
          </button>
        )}
        {visibleCount < filteredAgents.length && (
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + DIRECTORY_PAGE_SIZE)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-zinc-800 border border-white/10 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
          >
            Show more ({filteredAgents.length - visibleCount} remaining)
            <ChevronDown size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
