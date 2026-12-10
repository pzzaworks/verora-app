import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildPageMetadata } from '@/lib/page-metadata';
import { lookupQuery } from '@/lib/route-lookup';

interface QueryLayoutProps {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}

// The query page is a client component, so its canonical URL and title are set in this server layout.
export async function generateMetadata({ params }: QueryLayoutProps): Promise<Metadata> {
  const { id } = await params;
  const lookup = await lookupQuery(id);
  if (lookup.state === 'missing') return {};

  return {
    ...(lookup.state === 'found' ? { title: `Query ${lookup.value.slice(0, 10)}...` } : {}),
    ...buildPageMetadata(`/queries/${encodeURIComponent(id)}`),
  };
}

// Unknown IDs get a real 404 here, before any HTML is streamed; a backend outage still renders the page
export default async function QueryLayout({ children, params }: QueryLayoutProps) {
  const { id } = await params;
  if ((await lookupQuery(id)).state === 'missing') notFound();
  return children;
}
