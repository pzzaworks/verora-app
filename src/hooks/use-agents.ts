'use client';

import { useQuery } from '@tanstack/react-query';
import type { Hex } from 'viem';
import { api, type AgentMetadata } from '@/lib/api';
import { ALL_AGENTS_QUERY_KEY, fetchAllAgents, toAgent, type Agent } from '@/lib/agents';

export type { Agent, AgentMetadata };

/** Every indexed agent; the agents page seeds this cache with a server-side prefetch */
export function useAllAgents() {
  const query = useQuery({
    queryKey: ALL_AGENTS_QUERY_KEY,
    queryFn: () => fetchAllAgents(),
    staleTime: 15_000,
  });
  return { data: query.data ?? [], isLoading: query.isLoading, error: query.error, refetch: query.refetch };
}

export function useAgent(agentId: Hex | undefined) {
  return useQuery({
    queryKey: ['agent', agentId],
    queryFn: async () => toAgent(await api.getAgent(agentId as Hex)),
    enabled: !!agentId,
    staleTime: 10_000,
  });
}

/** Network-wide query and agent totals from the indexer */
export function useNetworkStats() {
  return useQuery({
    queryKey: ['networkStats'],
    queryFn: () => api.getNetworkStats(),
    staleTime: 15_000,
  });
}
