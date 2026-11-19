import type { Metadata } from 'next';

// The brand page is a client component, so its metadata lives in this server layout.
export const metadata: Metadata = {
  title: 'Brand Kit',
  description: 'Verora logos, colors, typography, and downloadable brand assets.',
};

export default function BrandLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
