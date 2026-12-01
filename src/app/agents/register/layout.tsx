import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/page-metadata';

// The registration page is a client component, so its canonical URL is set in this server layout.
export const metadata: Metadata = buildPageMetadata('/agents/register');

export default function RegisterAgentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
