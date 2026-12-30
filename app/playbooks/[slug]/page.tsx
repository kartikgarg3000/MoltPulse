import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Link from 'next/link';
import { ArrowLeft, Calendar, User, Tag, Clock } from 'lucide-react';
import { formatUtcDate, pageMetadata, SITE_URL } from '@/lib/seo';
import { getPlaybookBySlug, getPlaybooks, staticPlaybookSlugs } from '@/lib/playbooks';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  const slugs = new Set<string>(staticPlaybookSlugs());
  try {
    const playbooks = await getPlaybooks();
    for (const p of playbooks) slugs.add(p.slug);
  } catch {
    // Editorial slugs are always available.
  }
  return Array.from(slugs).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const playbook = await getPlaybookBySlug(slug);
  if (!playbook) return { title: 'Playbook Not Found | MoltPulse' };
  return pageMetadata({
    title: `${playbook.title} | MoltPulse Playbooks`,
    description: playbook.description || `Read ${playbook.title} on MoltPulse Playbooks.`,
    path: `/playbooks/${slug}`,
    type: 'article',
  });
}

export default async function PlaybookPage({ params }: PageProps) {
  const { slug } = await params;
  const playbook = await getPlaybookBySlug(slug);

  if (!playbook) {
    return notFound();
  }

  const playbookUrl = `${SITE_URL}/playbooks/${encodeURIComponent(slug)}`;
  const faqs = playbook.faqs ?? [];
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Playbooks', item: `${SITE_URL}/playbooks` },
          { '@type': 'ListItem', position: 3, name: playbook.title, item: playbookUrl },
        ],
      },
      {
        '@type': 'Article',
        headline: playbook.title,
        description: playbook.description || undefined,
        url: playbookUrl,
        datePublished: playbook.created_at,
        dateModified: playbook.created_at,
        author: { '@type': 'Organization', name: 'MoltPulse', url: SITE_URL },
        publisher: { '@id': `${SITE_URL}/#organization` },
        mainEntityOfPage: playbookUrl,
      },
      ...(faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: { '@type': 'Answer', text: faq.answer },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Link href="/playbooks" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors mb-8 text-sm">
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
            {playbook.reading_minutes ? (
              <span className="px-2.5 py-0.5 rounded border border-white/[0.06] bg-zinc-900 text-zinc-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={10} />
                {playbook.reading_minutes} min read
              </span>
            ) : null}
          </div>

          <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight leading-tight">
            {playbook.title}
          </h1>

          <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
            {playbook.description}
          </p>

          <div className="flex items-center gap-5 text-xs text-zinc-400 border-t border-white/[0.06] pt-5">
            <div className="flex items-center gap-1.5">
              <Calendar size={12} />
              <time dateTime={playbook.created_at}>{formatUtcDate(playbook.created_at)}</time>
            </div>
            <div className="flex items-center gap-1.5">
              <User size={12} />
              MoltPulse
            </div>
          </div>
        </header>

        <div className="prose prose-invert prose-zinc max-w-none prose-headings:font-semibold prose-headings:text-white prose-a:text-zinc-300 prose-code:text-zinc-300 prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-white/[0.08] break-words prose-pre:overflow-x-auto">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{playbook.content || ''}</ReactMarkdown>
        </div>

        {faqs.length > 0 ? (
          <section className="mt-12 pt-8 border-t border-white/[0.08] space-y-4" aria-labelledby="playbook-faq-heading">
            <h2 id="playbook-faq-heading" className="text-lg font-semibold text-white">FAQ</h2>
            <div className="space-y-3">
              {faqs.map((faq) => (
                <div key={faq.question} className="bg-[#09090b] border border-white/[0.06] rounded-lg p-4 space-y-1.5">
                  <h3 className="text-sm font-medium text-white">{faq.question}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <div className="mt-10 pt-6 border-t border-white/[0.08] flex flex-wrap gap-3">
          <Link href="/agents" className="px-4 py-2.5 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-200 transition-colors">
            Browse the directory
          </Link>
          <Link href="/submit" className="px-4 py-2.5 rounded-lg bg-zinc-800 border border-white/10 text-white text-sm font-medium hover:bg-zinc-700 transition-colors">
            Submit your agent
          </Link>
        </div>
      </article>
    </div>
  );
}
