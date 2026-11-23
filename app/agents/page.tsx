import { Suspense } from 'react';
import { createPublicClient } from '@/utils/supabase/public';
import DirectoryFilter from '@/components/DirectoryFilter';
import { getStaticAgents, isStaticOnlyMode } from '@/lib/static-fallback';

// ISR Cache for 1 hour — serves from CDN edge without spinning serverless compute
export const revalidate = 3600;

async function getAgents() {
  // Short-circuit: skip Supabase init entirely when quota is exceeded
  if (isStaticOnlyMode()) return getStaticAgents();

  const supabase = createPublicClient();
  if (!supabase) return getStaticAgents();

  const AGENT_FIELDS = 'name,repo,description,stars,last_update,created_at,category,velocity,pulse_score,growth_score,votes,downvotes,is_verified,is_visible,quality_score,language,topics';

  try {
    const { data, error } = await supabase
      .from('agents')
      .select(AGENT_FIELDS)
      .or('is_visible.eq.true,is_visible.is.null')
      .order('pulse_score', { ascending: false, nullsFirst: false });

    if (error) throw error;
    if (data && data.length > 0) return data;
  } catch {
    console.warn('[Fallback] Supabase unavailable, serving from agents-static.json');
  }

  return getStaticAgents();
}

export default async function AgentsPage() {
  const agents = await getAgents();
  return (
    <div className="space-y-8">
       <header className="space-y-2 border-b border-white/[0.08] pb-6">
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          Directory
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Browse AI-built applications, autonomous agents, and tools ranked by Pulse Score.
        </p>
       </header>
       
       <Suspense fallback={<div className="h-96 w-full bg-[#111113] rounded-xl border border-white/[0.08]"></div>}>
         <DirectoryFilter initialAgents={agents as any} />
       </Suspense>
    </div>
  );
}
