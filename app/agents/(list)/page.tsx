import type { Metadata } from 'next';
import DirectoryView from '@/components/DirectoryView';
import { getVisibleAgents } from '@/lib/agents-data';
import { pageMetadata } from '@/lib/seo';

// ISR Cache for 1 hour — serves from CDN edge without spinning serverless compute
export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: 'AI Agent Directory: Browse 1,000+ Open-Source Agents | MoltPulse',
  description: 'Search and compare 1,000+ AI agents, AI-built apps, and task bots by category, GitHub stars, velocity, and Pulse Score.',
  path: '/agents',
});

export default async function AgentsPage() {
  return <DirectoryView agents={await getVisibleAgents()} page={1} />;
}
