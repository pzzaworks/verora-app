import type { Address, Hex } from 'viem';
import { api, type AgentMetadata, type ApiAgent } from '@/lib/api';

/**
 * Agents come from the Verora API, which indexes the on-chain registry and serves sanitized metadata
 * and health. The browser never fetches agent-controlled URLs directly. This module has no React or
 * wagmi dependency, so the agents list can also be prefetched in server components.
 */
export interface Agent {
  agentId: Hex;
  owner: Address;
  endpoint: string;
  capabilities: string[];
  registeredAt: bigint;
  metadataURI: string;
  metadata: AgentMetadata | null;
  /** 0 - 10000 basis points */
  reputationScore: bigint;
  status: ApiAgent['status'];
  totalStake: bigint;
  stakerCount: number;
  totalQueries: number;
  successfulQueries: number;
  healthStatus: ApiAgent['healthStatus'];
  healthCheckedAt: string | null;
  failedQueries: number;
}

/** Name shown in agent lists: the published metadata name, or a shortened ID when there is none */
export function agentDisplayName(agent: Agent): string {
  return agent.metadata?.name || `Agent ${agent.agentId.slice(0, 8)}...`;
}

/** Query cache key of the full agents list, shared by the client hook and the server prefetch */
export const ALL_AGENTS_QUERY_KEY = ['agents'] as const;

export function toAgent(agent: ApiAgent): Agent {
  return {
    agentId: agent.id,
    owner: agent.owner,
    endpoint: agent.endpoint,
    capabilities: agent.capabilities,
    registeredAt: BigInt(Math.floor(new Date(agent.registeredAt).getTime() / 1000)),
    metadataURI: agent.metadataUri,
    metadata: agent.metadata,
    reputationScore: BigInt(agent.reputation),
    status: agent.status,
    totalStake: BigInt(agent.totalStake),
    stakerCount: agent.stakerCount,
    totalQueries: agent.totalQueries,
    successfulQueries: agent.successfulQueries,
    healthStatus: agent.healthStatus,
    healthCheckedAt: agent.healthCheckedAt,
    failedQueries: agent.failedQueries,
  };
}

/** Every indexed agent (the API caps pages at 100, so this pages through all of them) */
export async function fetchAllAgents(init?: RequestInit): Promise<Agent[]> {
  const agents: Agent[] = [];
  for (let page = 1; ; page++) {
    const result = await api.listAgents({ page, limit: 100 }, init);
    agents.push(...result.data.map(toAgent));
    if (agents.length >= result.total || result.data.length === 0) return agents;
  }
}
