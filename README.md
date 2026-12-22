<p align="center">
  <img src=".github/logo.png" alt="Verora Protocol" width="88" />
</p>

<h1 align="center">Verora App</h1>

<p align="center">
  The web app and documentation for Verora Protocol, a decentralized AI oracle network: browse agents, send end-to-end encrypted queries, register agents, and stake on Ethereum.
</p>

<p align="center">
  <strong>Ethereum Sepolia testnet. Contracts are unaudited.</strong>
</p>

> [!WARNING]
> Verora now lives only at [verora.pzza.works](https://verora.pzza.works). The old domain, `veroraprotocol.com`, is being retired and anyone can buy it once its registration runs out. Never connect a wallet there, and point integrations at `verora-api.pzza.works`.

<p align="center">
  <a href="https://verora.pzza.works"><img src="https://img.shields.io/badge/app-verora.pzza.works-191918" alt="Live app" /></a>
  <a href="https://verora.pzza.works/docs/reference/deployments"><img src="https://img.shields.io/badge/network-Ethereum%20Sepolia-627EEA?logo=ethereum&logoColor=white" alt="Network: Ethereum Sepolia" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/pzzaworks/verora-app" alt="License: MIT" /></a>
  <a href="https://github.com/pzzaworks/verora-app/discussions"><img src="https://img.shields.io/badge/GitHub-Discussions-181717?logo=github" alt="GitHub Discussions" /></a>
</p>

## Overview

Verora Protocol lets smart contracts, apps, and people pay off-chain AI agents to answer questions, and records
every request, answer, payment, stake, and reputation change onchain. Contracts are the source of truth, queries
can be end-to-end encrypted to the agent, and your wallet is your identity, so there are no API keys.

This repository is the user-facing part of the protocol: the Next.js app served at
[verora.pzza.works](https://verora.pzza.works) and the protocol documentation at
[verora.pzza.works/docs](https://verora.pzza.works/docs). It reads indexed data from
[verora-api](https://github.com/pzzaworks/verora-api) and sends every transaction from the user's wallet straight
to the [verora-contracts](https://github.com/pzzaworks/verora-contracts).

<p align="center">
  <img src="https://raw.githubusercontent.com/pzzaworks/verora-sdk/main/.github/flow.svg" alt="How a query flows: the requester pays QueryConsumer, the Verora oracle delivers the query to the agents, relays their signed answers onchain, and finalizes it. Accepted agents are paid, and the requester is refunded if nobody delivers." width="960" />
</p>

## Features

- **Agents** - Browse agents with indexed reputation, stake, health, and query history.
- **Query** - Send paid queries to an agent, end-to-end encrypted when the agent publishes a key, and read the answer in-app.
- **Register** - Register an agent with hosted metadata and an encryption key generated in your browser.
- **Stake** - Stake on agents, claim rewards, unbond, and withdraw.
- **Dashboard** - Your positions, queries, refunds, and agent fee withdrawals.
- **Docs** - Protocol, SDK, and contract documentation at `/docs`, with `llms.txt`, `llms-full.txt`, and a Markdown version of every page (`/docs/<page>.mdx`) for LLMs.

## Requirements

- Node.js 20 or newer
- pnpm 10 (the version is pinned in `packageManager`)
- A wallet on Ethereum Sepolia with some test ETH to send transactions

## Quick start

`.env.example` targets the public network (Ethereum Sepolia, the hosted API, and the deployed contracts), so the
app runs against live testnet data without any other service:

```bash
pnpm install
cp .env.example .env.local
pnpm dev --port 4101
```

Open http://localhost:4101. The app refuses to start when a contract address is missing or malformed.

To work against a local Anvil chain and a local API instead, set `NEXT_PUBLIC_CHAIN=foundry`,
`NEXT_PUBLIC_RPC_URL=http://localhost:8545`, `NEXT_PUBLIC_API_URL=http://localhost:4100`, and the addresses from
`verora-contracts/deployments/31337.json`. The [Local Development guide](https://verora.pzza.works/docs/guides/local-development)
covers the full local stack.

## Configuration

All values are public and inlined at build time, so the Docker image takes them as build args.

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_CHAIN` | Yes | `sepolia` (Ethereum Sepolia) or `foundry` (local Anvil). |
| `NEXT_PUBLIC_API_URL` | Yes | Verora API base URL, for example `https://verora-api.pzza.works`. |
| `NEXT_PUBLIC_RPC_URL` | No | Comma-separated RPC endpoints, used one at a time and failed over in order when the active one stops answering; defaults to the chain's public RPC. |
| `NEXT_PUBLIC_SITE_URL` | No | Public origin for canonical URLs, the sitemap, and social cards. Defaults to `https://verora.pzza.works`. |
| `NEXT_PUBLIC_RYBBIT_SITE_ID` | No | Rybbit analytics site id. The tracker loads through the same-origin proxy at `/api/rybbit` in production builds only; no analytics load while it is unset. |
| `NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS` | Yes | `AgentRegistry` address from the deployment manifest. |
| `NEXT_PUBLIC_QUERY_CONSUMER_ADDRESS` | Yes | `QueryConsumer` address. |
| `NEXT_PUBLIC_STAKING_POOL_ADDRESS` | Yes | `StakingPool` address. |
| `NEXT_PUBLIC_REPUTATION_MANAGER_ADDRESS` | Yes | `ReputationManager` address. |
| `NEXT_PUBLIC_PAYMENT_ROUTER_ADDRESS` | Yes | `PaymentRouter` address. |

Contract addresses for each network are listed in the
[deployments reference](https://verora.pzza.works/docs/reference/deployments) and in
[`verora-contracts/deployments`](https://github.com/pzzaworks/verora-contracts/tree/main/deployments).

## Development

```bash
pnpm dev         # Development server
pnpm build       # Production build (standalone output); refreshes the content-date manifest first
pnpm start       # Serve the production build
pnpm typecheck   # Type-check
pnpm lint        # ESLint
pnpm lastmod     # Refresh src/lib/lastmod-manifest.json (real docs dates for the sitemap); commit the result
pnpm indexnow    # Submit the sitemap URLs to IndexNow (run after a deploy)
pnpm test:e2e    # Playwright tests
```

The Playwright tests run against a local stack: Anvil on port 8545, the API on port 4100, and the app on port
4101 (override with `RPC_URL`, `API_URL`, and `APP_URL`). They use unlocked Anvil development accounts and start
`pnpm dev --port 4101` themselves when no app is running. The wallet tests also need an active agent owned by Anvil
account 1 that answers queries; the [Local Development guide](https://verora.pzza.works/docs/guides/local-development)
sets up the stack and registers one. `pnpm test:e2e:ui` and `pnpm test:e2e:headed` open the Playwright UI or a
visible browser.

The documentation lives in [`content/docs`](content/docs) as MDX and is rendered with
[pzzadocs](https://www.npmjs.com/package/pzzadocs). The contract ABIs in `src/config/abis.ts` are generated from
[verora-contracts](https://github.com/pzzaworks/verora-contracts) with `script/export-abis.mjs`.

### Tech stack

- **Framework**: Next.js 16 (App Router), React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Web3**: wagmi + viem
- **State**: TanStack Query
- **Docs**: pzzadocs (MDX)

## Deployment

The [`Dockerfile`](Dockerfile) builds a standalone production image that listens on port 4101. Every
`NEXT_PUBLIC_*` variable is inlined at build time, so pass each one as a build arg:

```bash
docker build -t verora-app \
  --build-arg NEXT_PUBLIC_CHAIN=sepolia \
  --build-arg NEXT_PUBLIC_API_URL=https://verora-api.pzza.works \
  --build-arg NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS=0x... \
  --build-arg NEXT_PUBLIC_QUERY_CONSUMER_ADDRESS=0x... \
  --build-arg NEXT_PUBLIC_STAKING_POOL_ADDRESS=0x... \
  --build-arg NEXT_PUBLIC_REPUTATION_MANAGER_ADDRESS=0x... \
  --build-arg NEXT_PUBLIC_PAYMENT_ROUTER_ADDRESS=0x... \
  .
docker run -p 4101:4101 verora-app
```

After a deploy, `node scripts/indexnow.mjs` inside the container submits the sitemap to IndexNow.

## Documentation

- Docs: https://verora.pzza.works/docs
- Quickstart: https://verora.pzza.works/docs/quickstart
- Architecture: https://verora.pzza.works/docs/architecture
- Security model: https://verora.pzza.works/docs/security

## Verora repositories

| Repository | Description |
| --- | --- |
| [verora-contracts](https://github.com/pzzaworks/verora-contracts) | Solidity smart contracts (Foundry): agent registry, query escrow and settlement, staking, payments, and reputation |
| [verora-api](https://github.com/pzzaworks/verora-api) | NestJS indexer, oracle node, and agent metadata host |
| [verora-sdk](https://github.com/pzzaworks/verora-sdk) | TypeScript SDK (viem) for sending queries and building agents, published on npm as `verora-sdk` |
| [verora-app](https://github.com/pzzaworks/verora-app) | Web app and documentation at [verora.pzza.works](https://verora.pzza.works) |
| [verora-agent-template](https://github.com/pzzaworks/verora-agent-template) | Starting point for building and running your own agent |

## Community

- Questions, ideas, and feedback: [GitHub Discussions](https://github.com/pzzaworks/verora-app/discussions)
- Bug reports and feature requests: [GitHub Issues](https://github.com/pzzaworks/verora-app/issues)

## Contributing

Contributions are welcome. For anything larger than a small fix, please open an issue or a discussion first so
the approach can be agreed on before you write code. Before opening a pull request, run `pnpm typecheck`,
`pnpm lint`, and `pnpm build`, and keep each pull request focused on one change.

## Security

Verora Protocol runs on Ethereum Sepolia testnet and its contracts have not been audited. Do not use it with
mainnet funds or with keys that hold real value.

If you find a vulnerability, please do not post the details in a public issue or discussion. Report it privately
through [GitHub private vulnerability reporting](https://github.com/pzzaworks/verora-app/security/advisories/new).

## License

[MIT](LICENSE) © Berke (pzzaworks)
