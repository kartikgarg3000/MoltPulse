import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AgentCard from '@/components/AgentCard';
import { DIRECTORY_PAGE_SIZE, getVisibleAgents } from '@/lib/agents-data';
import {
  categoryDescription,
  categoryFromSlug,
  getCategoryHubs,
  MIN_HUB_LISTINGS,
  publicCategory,
} from '@/lib/categories';
import { pageMetadata, SITE_URL } from '@/lib/seo';

export const revalidate = 3600;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getCategoryHubs(await getVisibleAgents()).map(({ slug }) => ({ slug }));
}

async function getCategoryPage(slug: string) {
  const agents = await getVisibleAgents();
  const category = categoryFromSlug(slug, agents);
  if (!category) return null;
  return { category, listings: agents.filter((a) => publicCategory(a.category) === category) };
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCategoryPage(slug);
  if (!page) return pageMetadata({ title: 'Category Not Found | MoltPulse', description: 'Category not found.', path: `/categories/${slug}` });
  const { category, listings } = page;
  return {
    ...pageMetadata({
      title: `${category} AI Agents & Software Directory | MoltPulse`,
      description: categoryDescription(category),
      path: `/categories/${slug}`,
    }),
    // Thin hubs stay usable for visitors but out of search results.
    ...(listings.length < MIN_HUB_LISTINGS ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const page = await getCategoryPage(slug);
  if (!page) return notFound();

  const { category, listings: inCategory } = page;
  const featured = inCategory.slice(0, DIRECTORY_PAGE_SIZE);
  const categoryUrl = `${SITE_URL}/categories/${slug}`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Directory', item: `${SITE_URL}/agents` },
          { '@type': 'ListItem', position: 3, name: category, item: categoryUrl },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: `${category} AI Agents & Software`,
        description: categoryDescription(category),
        url: categoryUrl,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: inCategory.length,
          itemListElement: featured.map((agent, index) => {
            const [owner, repoName] = agent.repo.split('/');
            return {
              '@type': 'ListItem',
              position: index + 1,
              name: agent.name,
              url: `${SITE_URL}/agents/${owner}/${repoName}`,
            };
          }),
        },
      },
    ],
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="space-y-3 border-b border-white/[0.08] pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
          <Link href="/" className="hover:text-white">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/agents" className="hover:text-white">Directory</Link>
          <span className="mx-2">/</span>
          <span className="text-zinc-300">{category}</span>
        </nav>
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          {category} AI Agents & Software
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          {categoryDescription(category)} Currently tracking {inCategory.length} listed{' '}
          {inCategory.length === 1 ? 'product' : 'products'} in this category.
        </p>
      </header>

      <section className="space-y-4" aria-labelledby="category-listings-heading">
        <h2 id="category-listings-heading" className="text-lg font-semibold text-white">
          Top {category} listings by Pulse Score
        </h2>
        {featured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featured.map((agent) => (
              <AgentCard key={agent.repo} agent={agent} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-400">
            No listings in this category yet.
          </p>
        )}
      </section>

      <div className="flex flex-wrap gap-3 border-t border-white/[0.08] pt-6 text-sm">
        <Link href="/agents" className="px-4 py-2.5 rounded-lg bg-white text-black font-medium hover:bg-zinc-200 transition-colors">
          Browse full directory
        </Link>
        <Link href="/rankings" className="px-4 py-2.5 rounded-lg bg-zinc-800 border border-white/10 text-white font-medium hover:bg-zinc-700 transition-colors">
          View rankings
        </Link>
        <Link href="/submit" className="px-4 py-2.5 rounded-lg bg-zinc-800 border border-white/10 text-white font-medium hover:bg-zinc-700 transition-colors">
          Submit a product
        </Link>
      </div>
    </div>
  );
}
