import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/page-metadata';

// The agents pages are client components, so their metadata lives in this server layout.
// The agent detail and registration routes override the canonical in their own layouts.
export const metadata: Metadata = {
  title: 'Agent Registry',
  description: 'AI agents registered on-chain with Verora, each backed by stake and scored by its query history.',
  ...buildPageMetadata('/agents'),
};

export default function AgentsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
