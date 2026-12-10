import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildPageMetadata } from '@/lib/page-metadata';
import { lookupAgent } from '@/lib/route-lookup';

interface AgentLayoutProps {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}

/** Search snippets stay within the usual description length */
const MAX_DESCRIPTION_LENGTH = 160;

function snippet(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > MAX_DESCRIPTION_LENGTH ? `${flat.slice(0, MAX_DESCRIPTION_LENGTH - 3).trimEnd()}...` : flat;
}

// The agent page is a client component, so its metadata is built in this server layout from the indexed agent.
export async function generateMetadata({ params }: AgentLayoutProps): Promise<Metadata> {
  const { id } = await params;
  const lookup = await lookupAgent(id);
  if (lookup.state === 'missing') return {};

  const base = buildPageMetadata(`/agents/${encodeURIComponent(id)}`);
  if (lookup.state === 'unknown') return base;

  // Same fallback name as the registry table
  const agent = lookup.value;
  const name = agent.metadata?.name?.trim() || `Agent ${agent.id.slice(0, 8)}...`;
  const description = agent.metadata?.description?.trim();
  return {
    title: name,
    ...(description ? { description: snippet(description) } : {}),
    ...base,
  };
}

// Unknown IDs get a real 404 here, before any HTML is streamed; a backend outage still renders the page
export default async function AgentLayout({ children, params }: AgentLayoutProps) {
  const { id } = await params;
  if ((await lookupAgent(id)).state === 'missing') notFound();
  return children;
}
