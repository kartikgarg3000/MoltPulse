import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import DirectoryView from '@/components/DirectoryView';
import { directoryPageCount, getVisibleAgents } from '@/lib/agents-data';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 3600;

interface DirectoryPageProps {
  params: Promise<{ page: string }>;
}

/** Accept only canonical page numbers: "2", never "02", "2.0" or "-1". */
function parsePage(value: string): number | null {
  return /^[1-9]\d{0,5}$/.test(value) ? Number(value) : null;
}

export async function generateStaticParams() {
  const total = directoryPageCount(await getVisibleAgents());
  return Array.from({ length: Math.max(0, total - 1) }, (_, i) => ({ page: String(i + 2) }));
}

export async function generateMetadata({ params }: DirectoryPageProps): Promise<Metadata> {
  const { page } = await params;
  return pageMetadata({
    title: `AI Agent Directory, Page ${page} | MoltPulse`,
    description: `Page ${page} of the MoltPulse directory of AI agents, AI-built apps, and task bots, ordered by Pulse Score.`,
    path: `/agents/page/${page}`,
  });
}

// Lives outside the (list) route group on purpose: a loading.tsx above this page
// would commit a 200 status before notFound() could return a real 404.
export default async function DirectoryPaginatedPage({ params }: DirectoryPageProps) {
  const page = parsePage((await params).page);
  if (page === null) notFound();
  if (page === 1) permanentRedirect('/agents');

  const agents = await getVisibleAgents();
  if (page > directoryPageCount(agents)) notFound();

  return <DirectoryView agents={agents} page={page} />;
}
