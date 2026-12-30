import type { Metadata } from 'next'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Mail, Calendar, Vote, Heart, ExternalLink } from 'lucide-react'
import Link from 'next/link'

export const metadata: Metadata = {
  robots: { index: false, follow: true },
}

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return redirect('/login')
  }

  const { data: userVotes } = await supabase
    .from('agent_votes')
    .select(`
      created_at,
      agent_repo,
      agents (
        name,
        description,
        category
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const avatarUrl = user.user_metadata?.avatar_url
  const fullName = user.user_metadata?.full_name || user.email
  const githubUsername = user.user_metadata?.preferred_username || user.email

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 space-y-10">
      <header className="bg-[#111113] p-6 md:p-8 rounded-xl border border-white/[0.08]">
        <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
          {avatarUrl ? (
            <img 
              src={avatarUrl} 
              alt={fullName || 'User'} 
              className="w-20 h-20 rounded-xl border border-white/10"
            />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-zinc-800 border border-white/10 flex items-center justify-center text-2xl font-semibold text-zinc-300">
              {(fullName || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 text-center md:text-left space-y-3">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold text-white tracking-tight">{fullName}</h1>
              <p className="text-zinc-500 text-sm font-mono">
                @{githubUsername}
              </p>
            </div>
            
            <div className="flex flex-wrap justify-center md:justify-start gap-5 pt-1">
              <div className="flex items-center gap-2 text-zinc-400 text-sm">
                <Mail size={14} className="text-zinc-500" />
                <span>{user.email}</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-400 text-sm">
                <Calendar size={14} className="text-zinc-500" />
                <span>Joined {new Date(user.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
          
          <div className="p-4 bg-zinc-900 rounded-lg border border-white/[0.06] text-center min-w-[100px]">
             <p className="text-xl font-semibold text-white tabular-nums">{userVotes?.length || 0}</p>
             <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">Votes</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
           <section className="space-y-3">
              <h2 className="text-sm font-semibold flex items-center gap-2 text-white">
                <Heart size={16} className="text-zinc-400" />
                Stats
              </h2>
              <div className="space-y-2">
                 <div className="p-3.5 bg-[#111113] rounded-lg border border-white/[0.08] flex justify-between items-center text-sm">
                    <span className="text-zinc-500">Contribution rank</span>
                    <span className="text-white font-medium tabular-nums">#2,401</span>
                 </div>
                 <div className="p-3.5 bg-[#111113] rounded-lg border border-white/[0.08] flex justify-between items-center text-sm">
                    <span className="text-zinc-500">Reputation</span>
                    <span className="text-white font-medium tabular-nums">120 pts</span>
                 </div>
              </div>
           </section>

           <Link 
             href="/settings"
             className="flex items-center justify-center gap-2 w-full py-2.5 bg-zinc-900 border border-white/[0.08] rounded-md text-zinc-300 hover:bg-zinc-800 transition-colors text-sm font-medium"
           >
             Edit profile
           </Link>
        </div>

        <div className="lg:col-span-2 space-y-6">
           <section className="space-y-4">
              <h2 className="text-sm font-semibold flex items-center gap-2 text-white">
                <Vote size={16} className="text-zinc-400" />
                Recent votes
              </h2>

              {!userVotes || userVotes.length === 0 ? (
                <div className="py-16 bg-[#111113] rounded-xl border border-dashed border-white/10 text-center">
                   <p className="text-zinc-500 text-sm">No votes yet.</p>
                   <Link href="/agents" className="inline-block mt-3 text-zinc-300 text-sm hover:text-white">Browse directory</Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {userVotes.map((vote: any) => (
                    <div key={vote.agent_repo} className="p-4 bg-[#111113] rounded-xl border border-white/[0.08] hover:border-white/15 transition-colors group">
                       <div className="flex justify-between items-start gap-3">
                          <div className="space-y-1 min-w-0">
                             <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-medium text-white text-sm">
                                   {vote.agents.name}
                                </h3>
                                {vote.agents.category && (
                                  <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded border border-white/[0.06]">
                                     {vote.agents.category}
                                  </span>
                                )}
                             </div>
                             <p className="text-xs text-zinc-500 line-clamp-1">{vote.agents.description}</p>
                          </div>
                          <Link href={`/agents/${vote.agent_repo}`} className="p-1.5 bg-zinc-900 rounded-md text-zinc-500 hover:text-white transition-colors shrink-0">
                             <ExternalLink size={14} />
                          </Link>
                       </div>
                       <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center gap-2 text-[10px] text-zinc-500 uppercase tracking-wider">
                          <Vote size={11} className="text-zinc-500" />
                          Voted {new Date(vote.created_at).toLocaleDateString()}
                       </div>
                    </div>
                  ))}
                </div>
              )}
           </section>
        </div>
      </div>
    </div>
  )
}
