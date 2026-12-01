import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/page-metadata';

interface AgentLayoutProps {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}

// The agent page is a client component, so its canonical URL is set in this server layout.
export async function generateMetadata({ params }: AgentLayoutProps): Promise<Metadata> {
  const { id } = await params;
  return buildPageMetadata(`/agents/${encodeURIComponent(id)}`);
}

export default function AgentLayout({ children }: AgentLayoutProps) {
  return children;
}
