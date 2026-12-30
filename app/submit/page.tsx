import type { Metadata } from 'next';
import Link from 'next/link';
import SubmitForm from '@/components/SubmitForm';
import { pageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Submit Your AI Agent or App to MoltPulse',
  description: 'List your open-source AI agent or AI-built app on MoltPulse. Reach 10k+ builders, get a Pulse Score, and choose free, Priority, or Featured placement.',
  path: '/submit',
});

const FAQS = [
  {
    question: 'How do I submit an AI agent to MoltPulse?',
    answer: 'Enter your product name, GitHub repository or demo URL, category, and contact details on this page, choose a listing tier, and submit. Standard review is free and takes 7–14 days; Priority review takes 24 hours.',
  },
  {
    question: 'What does a MoltPulse listing include?',
    answer: 'Every approved listing gets a dedicated page with its Pulse Score, GitHub activity, category, community voting, and an embeddable Pulse Score badge for your README. Featured listings also appear on the homepage and directory for 48 hours.',
  },
  {
    question: 'Is it free to list my open-source project?',
    answer: 'Yes. The Standard tier is $0 for open-source and hobby projects, with review in 7–14 days. Priority (₹1,000 one-time, ~$12) and Featured (₹2,100 one-time, ~$25) are optional paid ways to get reviewed or promoted faster.',
  },
  {
    question: 'How is the Pulse Score calculated?',
    answer: 'Pulse Score is a 0–100 metric built from Growth (30%), Activity (25%), Popularity (25%), and community Trust (20%), using public GitHub telemetry and on-platform votes.',
  },
];

export default function SubmitPage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 space-y-10">
      <header className="space-y-2 border-b border-white/[0.08] pb-8">
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          Submit a product
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          List your AI-built software or agent on MoltPulse and reach 10k+ builders and early adopters.
        </p>
      </header>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <SubmitForm />

      <section className="space-y-6 border-t border-white/[0.08] pt-10" aria-labelledby="submit-faq-heading">
        <h2 id="submit-faq-heading" className="text-xl font-semibold text-white">
          Frequently asked questions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FAQS.map((faq) => (
            <div key={faq.question} className="bg-[#111113] border border-white/[0.08] rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-semibold text-white">{faq.question}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-zinc-400">
          Want to explore first?{' '}
          <Link href="/agents" className="text-white underline underline-offset-4 hover:text-zinc-300">
            Browse the AI agent directory
          </Link>{' '}
          or see how listings are ordered on the{' '}
          <Link href="/rankings" className="text-white underline underline-offset-4 hover:text-zinc-300">
            rankings leaderboard
          </Link>{' '}
          and read our{' '}
          <Link href="/methodology/pulse-score" className="text-white underline underline-offset-4 hover:text-zinc-300">
            Pulse Score methodology
          </Link>.
        </p>
      </section>
    </div>
  );
}
