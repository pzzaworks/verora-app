import { createConfig } from 'wagmi';
import { foundry, sepolia } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';
import { rpcTransport, targetChain } from '@/config/chain';

export const config = createConfig({
  chains: [targetChain],
  connectors: [injected()],
  // Only the target chain is used; the map is keyed by every supported chain to satisfy the types
  transports: {
    [foundry.id]: rpcTransport,
    [sepolia.id]: rpcTransport,
  },
  ssr: true,
});

declare module 'wagmi' {
  interface Register {
    config: typeof config;
  }
}
