import type { Metadata } from 'next';
import Link from 'next/link';
import PlaybookLibrary from '@/components/PlaybookLibrary';
import { Layers, Cpu, Code, Target, ArrowRight } from 'lucide-react';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import { getPlaybooks, PLAYBOOK_CATEGORIES } from '@/lib/playbooks';

export const revalidate = 3600;

const PLAYBOOKS_URL = `${SITE_URL}/playbooks`;

export const metadata: Metadata = pageMetadata({
  title: 'AI Agent Playbooks: Build, Ship & Monetize | MoltPulse',
  description: 'Practical guides on agent architecture, implementation, deployment, security, and monetization for builders shipping AI software.',
  path: '/playbooks',
});

const START_STEPS = [
  { title: 'Read a beginner guide in the library', href: '/playbooks/how-to-build-your-first-ai-agent' },
  { title: 'Secure your tools and deploy with guardrails', href: '/playbooks/reliably-deploying-ai-agents' },
  { title: 'Submit to MoltPulse', href: '/submit' },
];

export default async function PlaybooksPage() {
  const playbooks = await getPlaybooks();

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Playbooks', item: PLAYBOOKS_URL },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: 'AI Agent Playbooks',
        description: metadata.description,
        url: PLAYBOOKS_URL,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: playbooks.length,
          itemListElement: playbooks.map((playbook, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: playbook.title,
            url: `${PLAYBOOKS_URL}/${encodeURIComponent(playbook.slug)}`,
          })),
        },
      },
    ],
  };

  return (
    <div className="space-y-16 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="border-b border-white/[0.08] pb-10 space-y-3">
        <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
          <Link href="/" className="hover:text-white">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-zinc-300">Playbooks</span>
        </nav>
        <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
          Playbooks
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Practical guides for building, securing, deploying, and growing AI software and autonomous agents. {playbooks.length} guides in the library.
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
              Frameworks, TypeScript and Python practices, evaluation, and deployment patterns that ship reliably.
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

          <ol className="space-y-0 list-none">
            {START_STEPS.map((step, i) => (
              <li key={step.href}>
                <Link
                  href={step.href}
                  className="flex items-center gap-4 text-zinc-300 hover:text-white transition-colors py-1"
                >
                  <span className="w-7 h-7 rounded-md bg-white text-black flex items-center justify-center font-semibold text-xs shrink-0">
                    {i + 1}
                  </span>
                  <span>{step.title}</span>
                  <ArrowRight size={14} className="text-zinc-500 ml-auto shrink-0" />
                </Link>
                {i < START_STEPS.length - 1 && <div className="w-px h-4 bg-white/10 ml-3.5" />}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <PlaybookLibrary playbooks={playbooks} categories={[...PLAYBOOK_CATEGORIES]} />
    </div>
  );
}
