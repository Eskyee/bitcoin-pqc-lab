# Esky Studio Bitcoin Lab — esky-node

The runnable lab: your own pruned Bitcoin node (testnet4/regtest) + MCP/API/dashboard layer for AI agents. Free core — free forever when you self-run it; optional paid reports/hosting later. No keys ever leave your machine.

Your own Bitcoin node, running locally, with an AI-ready layer on top.
**Testnet only. Localhost only. Zero cloud spend.**

## What this is

A pruned (2 GB) Bitcoin Core **testnet3** node on this Mac, plus a tiny
zero-dependency Node.js app that turns it into a product surface:

| Piece | What it does |
| --- | --- |
| `src/rpc.mjs` | Bitcoin Core JSON-RPC client (localhost, credentials from the 0600 conf file) |
| `src/server.mjs` | HTTP API + dashboard on `127.0.0.1:8787` |
| `src/insights.mjs` | Deterministic node-health findings (sync %, peers, mempool, pruning). Optional OpenAI-compatible LLM summary via env — off by default, costs nothing |
| `src/mcp.mjs` | MCP server (stdio) so OpenClaw / Claude / any agent can query *your* node: `bitcoin_status`, `bitcoin_block`, `bitcoin_tip`, `bitcoin_new_address` |

Why it matters: every other "Bitcoin + AI" demo trusts someone else's
explorer API. This one verifies headers itself and answers from its own
disk. No third party to trust, rate-limit, or pay.

## Run it (all local)

```bash
# 1. Node binaries + data live OUTSIDE this repo (never committed):
#    ~/esky-bitcoin/node/bin/bitcoind   (Bitcoin Core 28.1, arm64, SHA256-verified)
#    ~/esky-bitcoin/data/bitcoin.conf   (testnet=1, prune=2048, rpc 127.0.0.1:18332)

~/esky-bitcoin/bin/bitcoin-testnet.sh start     # start / stop / status / sync / log / balance / address

# 2. The Esky Studio layer:
cd esky-node && npm start        # dashboard + API → http://127.0.0.1:8787
cd esky-node && npm run mcp      # MCP server for OpenClaw / Claude Code / Cursor
cd esky-node && npm run verify   # tests + syntax checks (no network, no cost)
```

API: `GET /api/status` · `GET /api/block?height=N` · `GET /api/address` · `GET /health` · dashboard at `/`.

## Pricing model (decided 2026-12-12)

- **Core: free** — node, MCP tools, analyser, dashboard, installer. Free forever when the user runs it themselves (their machine, their node, £0 to Esky Studio).
- **Paid (optional, later):** hosted nodes/API, custodian-grade PQC reports, support/installation services. Never paywalled self-hosting; nothing is charged until a hosted offer exists and Esky approves it.

## Market positioning

**"Your own verified view of Bitcoin — with an AI layer that never has to
trust anyone else's explorer."**

- **ICP:** Bitcoin builders, PQC researchers (see the parent lab), educators,
  and fintech teams who need chain data they can verify themselves.
- **Edge:** runs on a laptop, costs nothing, testnet by default, and ships
  with an MCP server so AI agents consume *your* node directly.
- **Roadmap:** wallet funding flows on testnet → address-type exposure
  analyser for the PQC migration research → optional hosted version only
  after the local product is proven. No mainnet until explicitly approved.

## Safety rules (baked in, not bolted on)

- Testnet3 only — the money in this wallet is worthless by design.
- RPC binds `127.0.0.1` only; the app refuses non-localhost RPC hosts.
- RPC password lives in `~/esky-bitcoin/` (0600). Never in this repo, never in chat.
- Prune = 2048 MB. The node can never grow past its budget.

## Status

Live and tested 2026-12-11: Core 28.1 downloaded from bitcoincore.org,
SHA256 `abf4d2f7…` verified against the official `SHA256SUMS`, ad-hoc
codesigned for macOS Gatekeeper (the tarball ships unsigned), syncing
testnet headers from block 0. See `npm run verify` output in the PR.
