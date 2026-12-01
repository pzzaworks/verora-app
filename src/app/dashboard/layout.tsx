import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/page-metadata';

// The dashboard page is a client component, so its metadata lives in this server layout.
export const metadata: Metadata = {
  title: 'Dashboard',
  ...buildPageMetadata('/dashboard'),
};

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
