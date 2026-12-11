# Packaging esky-node for external agents (Tier 1, idea 3)

Goal: any OpenClaw / Claude Code / Cursor user can point their agent at
their own Bitcoin node in under a minute. £0 to run — it lives on their Mac.

## What ships
- `src/mcp.mjs` — 11 tools (status, tip, block, fees, balance, utxos,
  analyse, transaction, mempool, peers, new_address). Read-mostly;
  only `bitcoin_new_address` writes (testnet/regtest wallet).
- `config/mcporter.example.json` — copy-paste MCP registration.
- `skills/esky-bitcoin/SKILL.md` — teaches the agent the rules
  (testnet/localhost only, honest sync states, prune limits).

## Install paths for users
1. **OpenClaw:** `openclaw mcp set esky-bitcoin '{"command":"node","args":["<path>/src/mcp.mjs"]}'`
2. **mcporter:** merge `config/mcporter.example.json` into `config/mcporter.json`
3. **Claude Code / Cursor:** same stdio server entry in their MCP config

## Safety defaults (baked in)
- RPC host hardcoded to localhost; refuses non-localhost hosts.
- Credentials read from the operator's own `bitcoin.conf` (0600) or env —
  never shipped, never logged.
- Testnet/regtest only in docs and defaults; mainnet = operator's explicit choice.

## Listings prep (not yet published — Esky decides)
- [ ] ClawHub skill listing (`esky-bitcoin`)
- [ ] Awesome-MCP lists (bitcoin category)
- [ ] README demo: agent answers "am I exposed?" from its own node

Status: built + verified locally 2026-12-11 (regtest). Publishing = Esky's call.
