import { cache } from 'react';
import { BaseError, ContractFunctionRevertedError, createPublicClient, type Hex } from 'viem';
import { rpcTransport, targetChain } from '@/config/chain';
import { CONTRACT_ADDRESSES, QUERY_CONSUMER_ABI } from '@/config/contracts';
import { api, ApiRequestError, type ApiAgent } from '@/lib/api';

/**
 * Server-side existence checks for the agent and query detail routes, so an unknown ID answers with a
 * real 404 instead of a 200 "not found" page. Only a definite answer counts as missing: a malformed ID,
 * a 404 from the API, or a QueryNotFound revert from the contract. A timeout, network error or
 * misconfigured backend is "unknown", and the route renders normally so the client page can retry and
 * show its own error state.
 */
export type Lookup<T> = { state: 'found'; value: T } | { state: 'missing' } | { state: 'unknown' };

/** Agent and query IDs are bytes32 values */
const BYTES32_PATTERN = /^0x[0-9a-fA-F]{64}$/;

/** How long a lookup may hold up the response before the backend is treated as unavailable */
const LOOKUP_TIMEOUT_MS = 5_000;

const MISSING = { state: 'missing' } as const;
const UNKNOWN = { state: 'unknown' } as const;

const publicClient = createPublicClient({ chain: targetChain, transport: rpcTransport });

const isApiNotFound = (error: unknown) => error instanceof ApiRequestError && error.status === 404;

/** True when a contract read reverted with the named custom error */
function isRevertWith(error: unknown, errorName: string): boolean {
  if (!(error instanceof BaseError)) return false;
  const revert = error.walk((cause) => cause instanceof ContractFunctionRevertedError);
  return revert instanceof ContractFunctionRevertedError && revert.data?.errorName === errorName;
}

/** Rejects when the promise has not settled in time; the RPC failover can otherwise take tens of seconds */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** The indexed agent for a route ID. Memoized per request, so metadata and layout share one API call. */
export const lookupAgent = cache(async (id: string): Promise<Lookup<ApiAgent>> => {
  if (!BYTES32_PATTERN.test(id)) return MISSING;
  try {
    const agent = await api.getAgent(id.toLowerCase() as Hex, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
    return { state: 'found', value: agent };
  } catch (error) {
    return isApiNotFound(error) ? MISSING : UNKNOWN;
  }
});

/**
 * Whether a query exists. The API index trails the chain (a query submitted seconds ago is not indexed
 * yet), so an API 404 is confirmed against the QueryConsumer contract before the query counts as missing.
 */
export const lookupQuery = cache(async (id: string): Promise<Lookup<Hex>> => {
  if (!BYTES32_PATTERN.test(id)) return MISSING;
  const queryId = id.toLowerCase() as Hex;

  try {
    await api.getQuery(queryId, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
    return { state: 'found', value: queryId };
  } catch (error) {
    if (!isApiNotFound(error)) return UNKNOWN;
  }

  try {
    await withTimeout(
      publicClient.readContract({
        address: CONTRACT_ADDRESSES.queryConsumer,
        abi: QUERY_CONSUMER_ABI,
        functionName: 'getQuery',
        args: [queryId],
      }),
      LOOKUP_TIMEOUT_MS,
    );
    return { state: 'found', value: queryId };
  } catch (error) {
    return isRevertWith(error, 'QueryNotFound') ? MISSING : UNKNOWN;
  }
});
