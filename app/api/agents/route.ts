import { NextResponse } from 'next/server';
import { getVisibleAgents } from '@/lib/agents-data';

export const revalidate = 3600;

/** Compact, cacheable directory index for client-side search and filtering. */
export async function GET() {
  const agents = await getVisibleAgents();
  return NextResponse.json(agents, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
