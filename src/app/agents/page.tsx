import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import { ALL_AGENTS_QUERY_KEY, fetchAllAgents, type Agent } from '@/lib/agents';
import { AgentRegistry } from './agent-registry';
import { AgentsSummary } from './agents-summary';

// Regenerated at most once a minute, so the server-rendered list stays close to the live registry
export const revalidate = 60;

/** How long the prefetch may hold up a render before the page falls back to loading the list in the browser */
const PREFETCH_TIMEOUT_MS = 5_000;

/**
 * The registry is rendered on the server with the agents already in its query cache, so the HTML carries
 * every agent as a real link for crawlers and for visitors before JavaScript loads. When the API is
 * unreachable the prefetch leaves the cache empty and the client loads the list as before.
 */
export default async function AgentsPage() {
  const queryClient = new QueryClient();
  // prefetchQuery never throws, and only successful queries are dehydrated
  await queryClient.prefetchQuery({
    queryKey: ALL_AGENTS_QUERY_KEY,
    queryFn: () => fetchAllAgents({ signal: AbortSignal.timeout(PREFETCH_TIMEOUT_MS) }),
  });
  // The summary reads the same prefetched list; it is undefined when the API did not answer in time
  const agents = queryClient.getQueryData<Agent[]>(ALL_AGENTS_QUERY_KEY);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AgentRegistry summary={<AgentsSummary agents={agents} />} />
    </HydrationBoundary>
  );
}
