import Link from 'next/link';
import { ArrowRight, Newspaper } from 'lucide-react';
import type { Agent } from '@/types';
import type { BriefNote } from '@/data/weekly-brief';

type Props = {
  weekLabel: string;
  note: BriefNote | null;
  highlights: Agent[];
  newCount: number;
};

export default function WeeklyBriefTeaser({ weekLabel, note, highlights, newCount }: Props) {
  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Newspaper size={15} className="text-zinc-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white">Weekly Brief</h2>
            <p className="text-[11px] text-zinc-500 truncate">{weekLabel}</p>
          </div>
        </div>
        <Link
          href="/brief"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors shrink-0"
        >
          Read this week
          <ArrowRight size={13} />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:divide-x divide-white/[0.06]">
        <div className="p-5 space-y-3">
          {note ? (
            <>
              <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Signal</p>
              <h3 className="text-sm font-semibold text-white leading-snug">{note.title}</h3>
              <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">{note.body}</p>
              {note.href && (
                <Link
                  href={note.href}
                  className="inline-flex text-xs text-zinc-300 hover:text-white underline-offset-2 hover:underline"
                >
                  {note.label || 'Learn more'}
                </Link>
              )}
            </>
          ) : (
            <p className="text-xs text-zinc-500">New listings and rising agents updated weekly.</p>
          )}
        </div>

        <div className="p-5 border-t md:border-t-0 border-white/[0.06]">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
              {newCount > 0 ? 'New this week' : 'Rising'}
            </p>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {newCount > 0 ? `${newCount} listed` : 'By velocity'}
            </span>
          </div>
          {highlights.length === 0 ? (
            <p className="text-xs text-zinc-600">Check back as new agents clear the directory.</p>
          ) : (
            <ul className="space-y-2.5">
              {highlights.map((agent) => {
                const [owner, repoName] = agent.repo.split('/');
                return (
                  <li key={agent.repo}>
                    <Link
                      href={`/agents/${owner}/${repoName}`}
                      className="flex items-center justify-between gap-3 group"
                    >
                      <span className="text-sm text-zinc-300 group-hover:text-white truncate transition-colors">
                        {agent.name}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-600 shrink-0 tabular-nums">
                        {agent.pulse_score != null ? `P${Math.round(agent.pulse_score)}` : '—'}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
