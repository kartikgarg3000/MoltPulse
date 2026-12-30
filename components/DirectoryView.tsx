import {
  countVerified,
  countWithDemo,
  DIRECTORY_PAGE_SIZE,
  directoryPageCount,
} from '@/lib/agents-data';
import DirectoryFilter from '@/components/DirectoryFilter';
import DirectoryPagination from '@/components/DirectoryPagination';
import { getCategoryHubs } from '@/lib/categories';
import type { Agent } from '@/types';

interface DirectoryViewProps {
  agents: Agent[];
  page: number;
}

/** Shared body of /agents and /agents/page/[page]. */
export default function DirectoryView({ agents, page }: DirectoryViewProps) {
  const start = (page - 1) * DIRECTORY_PAGE_SIZE;

  return (
    <div className="space-y-8">
      <header className="space-y-2 border-b border-white/[0.08] pb-6">
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          AI Agent Directory{page > 1 ? `, page ${page}` : ''}
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Browse AI-built applications, autonomous agents, and tools ranked by Pulse Score.
          Compare public GitHub activity, demos, and community votes across {agents.length.toLocaleString('en-US')} listings.
        </p>
      </header>

      <DirectoryFilter
        key={page}
        initialAgents={agents.slice(start, start + DIRECTORY_PAGE_SIZE)}
        totalCount={agents.length}
        demoCount={countWithDemo(agents)}
        verifiedCount={countVerified(agents)}
        categories={getCategoryHubs(agents).map((hub) => hub.name)}
        pagination={<DirectoryPagination page={page} pageCount={directoryPageCount(agents)} />}
      />
    </div>
  );
}
