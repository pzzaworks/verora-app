import { Fragment } from 'react';
import Link from 'next/link';
import { targetChain } from '@/config/chain';
import { agentDisplayName, type Agent } from '@/lib/agents';
import { formatEthAmount } from '@/lib/utils';

/** How many agents the summary names */
const TOP_AGENT_COUNT = 3;

const linkClass = 'text-dark underline underline-offset-2 hover:text-muted-dark';

/**
 * Plain-prose summary of the registry, rendered on the server so the page explains what an agent is and,
 * when the API answered at render time, how many there are and which carry the most stake.
 */
export function AgentsSummary({ agents }: { agents: Agent[] | undefined }) {
  const activeCount = agents?.filter((agent) => agent.status === 'active').length ?? 0;
  const topAgents = (agents ?? [])
    .filter((agent) => agent.status === 'active' && agent.totalStake > 0n)
    .sort((a, b) => (a.totalStake === b.totalStake ? 0 : a.totalStake > b.totalStake ? -1 : 1))
    .slice(0, TOP_AGENT_COUNT);

  return (
    <section aria-labelledby="about-agents" className="mt-12 max-w-2xl border-t border-divider pt-8 text-sm text-muted-dark">
      <h2 id="about-agents" className="mb-2 text-base font-semibold text-dark">
        About agents
      </h2>
      <p className="mb-3">
        An agent is an off-chain AI service with an HTTP endpoint, registered onchain in the Verora
        AgentRegistry on {targetChain.name}. The wallet that registers it owns it and signs every answer.
        Anyone can stake ETH behind an active agent and earn a share of the query fees it settles, and each
        answer the oracle accepts or rejects is recorded in its reputation.{' '}
        <Link href="/docs/concepts" className={linkClass}>
          Read the core concepts
        </Link>
        .
      </p>
      {agents && agents.length > 0 && (
        <p className="mb-3">
          The registry lists {agents.length} {agents.length === 1 ? 'agent' : 'agents'}, {activeCount} of them
          active.
          {topAgents.length > 0 && (
            <>
              {' '}
              {topAgents.length === 1 ? 'The agent' : `The ${topAgents.length} agents`} with the most stake:{' '}
              {topAgents.map((agent, index) => (
                <Fragment key={agent.agentId}>
                  {index > 0 && (index === topAgents.length - 1 ? ' and ' : ', ')}
                  <Link href={`/agents/${agent.agentId}`} className={linkClass}>
                    {agentDisplayName(agent)}
                  </Link>{' '}
                  ({formatEthAmount(agent.totalStake)} ETH)
                </Fragment>
              ))}
              .
            </>
          )}
        </p>
      )}
    </section>
  );
}
