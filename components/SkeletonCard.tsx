import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="bg-[#111113] rounded-lg p-5 h-full border border-white/[0.08]">
      <div className="flex justify-between items-start mb-3">
        <div className="space-y-2 flex-1">
          <div className="h-5 bg-zinc-800 rounded w-2/3" />
          <div className="h-3 bg-zinc-900 rounded w-1/3" />
        </div>
        <div className="h-8 w-10 bg-zinc-800 rounded" />
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-3 bg-zinc-900 rounded w-full" />
        <div className="h-3 bg-zinc-900 rounded w-4/5" />
      </div>
      <div className="pt-3 border-t border-white/[0.06] flex justify-between">
        <div className="h-3 bg-zinc-900 rounded w-16" />
        <div className="h-3 bg-zinc-900 rounded w-12" />
      </div>
    </div>
  );
}
