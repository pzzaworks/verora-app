import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/page-metadata';

// The dashboard page is a client component, so its metadata lives in this server layout.
// It only shows the connected wallet's queries and stake, so it stays out of search results.
export const metadata: Metadata = {
  title: 'Dashboard',
  robots: { index: false, follow: true },
  ...buildPageMetadata('/dashboard'),
};

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
