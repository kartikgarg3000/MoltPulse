import { createPublicClient } from '@/utils/supabase/public';
import PlaybookLibrary from '@/components/PlaybookLibrary';
import { Layers, Cpu, Code, Target } from 'lucide-react';

export const revalidate = 3600;

export default async function PlaybooksPage() {
    let playbooks: any[] = [];
    try {
      const supabase = createPublicClient();
      if (supabase) {
        const { data } = await supabase
          .from('playbooks')
          .select('*')
          .order('created_at', { ascending: false });
        playbooks = data || [];
      }
    } catch {
      playbooks = [];
    }

    return (
      <div className="space-y-16 pb-20">
         
         <header className="border-b border-white/[0.08] pb-10 space-y-3">
            <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
              Playbooks
            </h1>
            <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Guides for building, deploying, and growing AI software and autonomous agents.
            </p>
         </header>

         <section>
            <div className="mb-8 flex items-center justify-between border-b border-white/[0.08] pb-4">
               <h2 className="text-lg font-semibold flex items-center gap-2 text-white">
                  <Layers size={18} className="text-zinc-400" />
                  Framework
               </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
               <div className="bg-[#111113] p-6 rounded-xl border border-white/[0.08]">
                  <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-300 mb-4">
                     <Cpu size={18} />
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">Architecture</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                     Cognitive loops, memory systems, and tool-use patterns that define modern autonomous agents.
                  </p>
               </div>

               <div className="bg-[#111113] p-6 rounded-xl border border-white/[0.08]">
                  <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-300 mb-4">
                     <Code size={18} />
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">Implementation</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                     Frameworks, TypeScript and Python practices, and deployment patterns that ship reliably.
                  </p>
               </div>

               <div className="bg-[#111113] p-6 rounded-xl border border-white/[0.08]">
                  <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-300 mb-4">
                     <Target size={18} />
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">Monetization</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                     SaaS subscriptions, usage billing, and distribution strategies for sustaining your product.
                  </p>
               </div>
            </div>
         </section>

         <section className="bg-[#111113] border border-white/[0.08] rounded-xl py-12 px-6 md:px-10">
            <div className="max-w-3xl">
               <h2 className="text-xl font-semibold text-white mb-2">Getting started</h2>
               <p className="text-zinc-400 text-sm mb-8">
                  A simple path from idea to a listed product on MoltPulse.
               </p>
               
               <div className="space-y-0">
                  <div className="flex items-center gap-4 text-zinc-300 text-sm">
                     <div className="w-7 h-7 rounded-md bg-white text-black flex items-center justify-center font-semibold text-xs">1</div>
                     <span>Read a beginner guide in the library</span>
                  </div>
                  <div className="w-px h-4 bg-white/10 ml-3.5" />
                  <div className="flex items-center gap-4 text-zinc-300 text-sm">
                     <div className="w-7 h-7 rounded-md bg-zinc-800 border border-white/10 flex items-center justify-center text-white font-semibold text-xs">2</div>
                     <span>Fork a starter repo and ship a demo</span>
                  </div>
                  <div className="w-px h-4 bg-white/10 ml-3.5" />
                  <div className="flex items-center gap-4 text-zinc-300 text-sm">
                     <div className="w-7 h-7 rounded-md bg-zinc-800 border border-white/10 flex items-center justify-center text-white font-semibold text-xs">3</div>
                     <span>Submit to MoltPulse</span>
                  </div>
               </div>
            </div>
         </section>

         <PlaybookLibrary playbooks={playbooks || []} />
      </div>
    );
}
