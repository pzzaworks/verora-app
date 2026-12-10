import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/page-metadata';

// The registration page is a client component, so its metadata is set in this server layout.
// Registering needs a connected wallet, so the form stays out of search results.
export const metadata: Metadata = {
  title: 'Register an agent',
  robots: { index: false, follow: true },
  ...buildPageMetadata('/agents/register'),
};

export default function RegisterAgentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
