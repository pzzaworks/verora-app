import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/page-metadata';

interface QueryLayoutProps {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}

// The query page is a client component, so its canonical URL is set in this server layout.
export async function generateMetadata({ params }: QueryLayoutProps): Promise<Metadata> {
  const { id } = await params;
  return buildPageMetadata(`/queries/${encodeURIComponent(id)}`);
}

export default function QueryLayout({ children }: QueryLayoutProps) {
  return children;
}
