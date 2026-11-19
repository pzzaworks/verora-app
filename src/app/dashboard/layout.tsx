import type { Metadata } from 'next';

// The dashboard page is a client component, so its metadata lives in this server layout.
export const metadata: Metadata = {
  title: 'Dashboard',
};

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
