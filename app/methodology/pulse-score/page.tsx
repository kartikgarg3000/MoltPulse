import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Pulse Score Methodology: How AI Agents Are Ranked | MoltPulse',
  description: 'Learn how MoltPulse calculates the 0-100 Pulse Score from Growth (30%), Activity (25%), Popularity (25%), and community Trust (20%).',
  path: '/methodology/pulse-score',
});

const PILLARS = [
  {
    name: 'Growth',
    weight: 30,
    description: 'New GitHub stars and forks in the last 7 days. Each star adds 0.5 points and each fork 0.3, up to 30.',
  },
  {
    name: 'Activity',
    weight: 25,
    description: 'Commits to the default branch in the last 30 days, at 0.5 points each, plus up to 3 points for a recent commit. Projects with more than 50 open issues lose 1 point. Up to 25.',
  },
  {
    name: 'Popularity',
    weight: 25,
    description: 'Total GitHub stars on a logarithmic scale, plus a small amount for watchers, so very large projects do not drown out the rest. Up to 25.',
  },
  {
    name: 'Trust',
    weight: 20,
    description: 'Votes and watchlist additions by signed-in MoltPulse users. An upvote adds 1 point, a watchlist addition 0.5, and a downvote removes 1.5. Up to 20.',
  },
];

const FAQS = [
  {
    question: 'What is a Pulse Score?',
    answer: 'Pulse Score is a 0–100 metric published by MoltPulse that evaluates listed AI agents and AI-built software across four weighted pillars: Growth (30%), Activity (25%), Popularity (25%), and Trust (20%).',
  },
  {
    question: 'Where does MoltPulse get its data?',
    answer: 'MoltPulse uses publicly available GitHub repository metadata (stars, forks, watchers, open issues, and commits) and on-platform community votes and watchlist additions. No private repository data is accessed.',
  },
  {
    question: 'How often are Pulse Scores updated?',
    answer: 'Public GitHub data is refreshed daily, and site pages are revalidated hourly so rankings reflect recent repository activity and community signals.',
  },
];

export default function PulseScoreMethodologyPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Pulse Score methodology', item: `${SITE_URL}/methodology/pulse-score` },
        ],
      },
      {
        '@type': 'Article',
        headline: 'Pulse Score Methodology: How AI Agents Are Ranked',
        description: 'How MoltPulse calculates the 0-100 Pulse Score from Growth, Activity, Popularity, and community Trust.',
        url: `${SITE_URL}/methodology/pulse-score`,
        publisher: { '@id': `${SITE_URL}/#organization` },
        dateModified: '2026-12-29',
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
    ],
  };

  return (
    <div className="max-w-3xl mx-auto py-10 px-4 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="space-y-4 border-b border-white/[0.08] pb-8">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Methodology
        </p>
        <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
          How the Pulse Score works
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Pulse Score is a 0–100 metric that ranks AI-built software and autonomous agents on MoltPulse.
          It combines four weighted pillars derived from public GitHub telemetry and on-platform community signals,
          so listings are ordered by sustained activity rather than a single star spike.
        </p>
      </header>

      <section className="space-y-6" aria-labelledby="pillars-heading">
        <h2 id="pillars-heading" className="text-xl font-semibold text-white">
          The four pillars
        </h2>
        <div className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#111113]">
          {PILLARS.map((pillar) => (
            <div key={pillar.name} className="flex flex-col sm:flex-row sm:items-center gap-3 p-5">
              <div className="sm:w-40 flex items-baseline gap-3">
                <span className="font-semibold text-white">{pillar.name}</span>
                <span className="text-sm font-mono text-zinc-400">{pillar.weight}%</span>
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed flex-1">{pillar.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="data-heading">
        <h2 id="data-heading" className="text-xl font-semibold text-white">
          Data sources & limitations
        </h2>
        <p className="text-sm text-zinc-400 leading-relaxed">
          MoltPulse collects publicly available GitHub metadata through the GitHub API and combines it with
          verified community votes and watchlist additions on MoltPulse. No private repository data is accessed.
          Scores are directional indicators of project momentum, not an endorsement or security audit; always
          review a project&apos;s README, license, and code before adopting it.
        </p>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Star growth uses GitHub&apos;s daily star counts. When a project gains 100 or more forks in a week, its
          weekly forks are estimated from the rate of the latest 100. Products without a public GitHub repository are listed without a Pulse Score.
        </p>
        <p className="text-sm text-zinc-400 leading-relaxed">
          The complete platform source code is available on{' '}
          <a
            href="https://github.com/kartikgarg3000/MoltPulse"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white underline underline-offset-4 hover:text-zinc-300"
          >
            GitHub
          </a>.
        </p>
      </section>

      <section className="space-y-4" aria-labelledby="methodology-faq-heading">
        <h2 id="methodology-faq-heading" className="text-xl font-semibold text-white">
          Frequently asked questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((faq) => (
            <div key={faq.question} className="bg-[#111113] border border-white/[0.08] rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-semibold text-white">{faq.question}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-4 border-t border-white/[0.08] pt-8 text-sm">
        <Link href="/rankings" className="px-4 py-2.5 rounded-lg bg-white text-black font-medium hover:bg-zinc-200 transition-colors">
          View rankings
        </Link>
        <Link href="/agents" className="px-4 py-2.5 rounded-lg bg-zinc-800 border border-white/10 text-white font-medium hover:bg-zinc-700 transition-colors">
          Browse directory
        </Link>
        <Link href="/submit" className="px-4 py-2.5 rounded-lg bg-zinc-800 border border-white/10 text-white font-medium hover:bg-zinc-700 transition-colors">
          Submit a product
        </Link>
      </div>
    </div>
  );
}
