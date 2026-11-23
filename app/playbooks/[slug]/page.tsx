import { createPublicClient } from '@/utils/supabase/public';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import Link from 'next/link';
import { ArrowLeft, Calendar, User, Tag } from 'lucide-react';

export const revalidate = 3600;

interface PageProps {
    params: Promise<{
        slug: string;
    }>;
}

async function getPlaybook(slug: string) {
    try {
        const supabase = createPublicClient();
        if (!supabase) return null;
        const { data } = await supabase
            .from('playbooks')
            .select('*')
            .eq('slug', slug)
            .single();
        return data;
    } catch {
        return null;
    }
}

export default async function PlaybookPage({ params }: PageProps) {
    const { slug } = await params;
    const playbook = await getPlaybook(slug);

    if (!playbook) {
        return notFound();
    }

    return (
        <div className="max-w-3xl mx-auto py-10 px-4">
            <Link href="/playbooks" className="inline-flex items-center gap-2 text-zinc-500 hover:text-white transition-colors mb-8 text-sm">
                <ArrowLeft size={14} />
                Back to Playbooks
            </Link>

            <article className="bg-[#111113] rounded-xl p-6 md:p-10 border border-white/[0.08] min-w-0 w-full">
                <header className="mb-10 space-y-5">
                    <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-0.5 rounded border border-white/10 bg-zinc-800 text-zinc-300 text-[10px] font-medium uppercase tracking-wider">
                            {playbook.category || 'Guide'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded border border-white/[0.06] bg-zinc-900 text-zinc-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1.5">
                            <Tag size={10} />
                            {playbook.difficulty || 'General'}
                        </span>
                    </div>

                    <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight leading-tight">
                        {playbook.title}
                    </h1>

                    <div className="flex items-center gap-5 text-xs text-zinc-500 border-t border-white/[0.06] pt-5">
                        <div className="flex items-center gap-1.5">
                             <Calendar size={12} />
                             {new Date(playbook.created_at).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1.5">
                             <User size={12} />
                             MoltPulse
                        </div>
                    </div>
                </header>

                <div className="prose prose-invert prose-zinc max-w-none prose-headings:font-semibold prose-headings:text-white prose-a:text-zinc-300 prose-code:text-zinc-300 prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-white/[0.08] break-words prose-pre:overflow-x-auto">
                    <ReactMarkdown>{playbook.content}</ReactMarkdown>
                </div>
            </article>
        </div>
    );
}
