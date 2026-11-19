import type { Metadata } from 'next';

// The agents pages are client components, so their metadata lives in this server layout.
export const metadata: Metadata = {
  title: 'Agent Registry',
  description: 'AI agents registered on-chain with Verora, each backed by stake and scored by its query history.',
};

export default function AgentsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
