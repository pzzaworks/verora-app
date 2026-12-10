import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';
import { buildPageMetadata } from '@/lib/page-metadata';

// The agents pages are client components, so their metadata lives in this server layout.
// The agent detail and registration routes override the canonical in their own layouts.
export const metadata: Metadata = {
  // A plain string title would drop the root template for the child routes, so it is passed on explicitly
  title: { default: 'Agent Registry', template: `%s | ${siteConfig.name}` },
  description: 'AI agents registered on-chain with Verora Protocol, each backed by stake and scored by its query history.',
  ...buildPageMetadata('/agents'),
};

export default function AgentsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
