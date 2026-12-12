# Esky Studio Bitcoin Node — Product Plan

Status: **DRAFT FOR ESKY'S APPROVAL — nothing below Phase 0 is built yet.**
Date: 2026-12-11 · All work local-first on this Mac · Testnet only · No cloud spend

## 1. The product in one line

> **"Your own verified view of Bitcoin — with an AI layer that never has to trust anyone else's explorer."**

A pruned Bitcoin node running on your own machine, wrapped in an API,
dashboard and AI/MCP layer — so you (and your agents) read chain data
you verified yourself, instead of trusting a third-party API.

## 2. Who it's for (market entry)

| Segment | Pain today | Our wedge |
|---|---|---|
| Bitcoin devs / indie builders | Explorers rate-limit, die, or silently censor; hosted APIs cost money | Free, local, verifiable node + clean API |
| PQC researchers (this lab) | No easy way to inspect *your own* UTXO exposure | Node + address-type analyser built on the lab's research |
| AI agent builders | Agents need chain truth before they can act; they hallucinate blocks | MCP server: agents query a real node, don't guess |
| Educators / creators | "How does Bitcoin actually work?" demos need live data | Live testnet dashboard, zero-cost, offline-capable |

Moat: nobody else pairs a self-verified node with the `bitcoin-pqc-lab`
evidence base. The research repo is the credibility; the node is the product.

## 3. What's already live (Phase 0 — done, verified 2026-12-11)

- Bitcoin Core 28.1 (arm64) downloaded from bitcoincore.org, SHA256
  verified vs official `SHA256SUMS`, ad-hoc codesigned for macOS.
- Testnet3 node: **prune 2048 MB** (node-enforced), RPC `127.0.0.1:18332`,
  password in `~/esky-bitcoin/` (0600, never committed).
- Header pre-sync in progress (~90% at draft time); block sync to follow.
- `esky-node` app (zero dependencies): dashboard + API on
  `127.0.0.1:8787`, deterministic health insights, MCP server
  (`bitcoin_status`, `bitcoin_block`, `bitcoin_tip`, `bitcoin_new_address`).
- Verified: 3/3 tests, live `/api/status`, live MCP `tools/call`.
- Pushed: `Eskyee/bitcoin-pqc-lab` commit `3b2d271`.

Existing mainnet Knots data (`~/Library/Application Support/Bitcoin`)
is untouched and fully separate.

## 4. Feature roadmap

### Phase 1 — Wallet-grade basics (testnet) *[next build, pending approval]*
- Wallet funding flow: faucet instructions, balance/UTXO list, receive addresses
- Send testnet tx + confirmation tracking, fully local
- Address-type labels on every UTXO (legacy / P2SH / P2WPKH / P2TR) — first taste of the PQC analyser
- Fee estimator panel (next-block / hour / day rates from your own node)

### Phase 2 — PQC Exposure Analyser (the differentiated tool)
- Scan a wallet/address → classify each output: does it expose a pubkey?
- Risk report: "X% of your coins are quantum-exposed *now*", in plain English
- Explains *why* (links to lab docs: `address-types.md`, `threat-model.md`)
- Exportable report (HTML/PDF) — the thing a custodian or exchange would pay for

### Phase 3 — AI agent layer (deepen what's started)
- MCP tools: balance, UTXO scan, fee advice, sign-message proofs
- Natural-language questions answered *only* from node data ("how many
  confirmations does my payment have?" → real answer or "still syncing")
- Optional LLM prose via env var (OpenAI-compatible; off by default, $0)
- Agent wallet demo: an agent that receives, checks, and invoices on testnet

### Phase 4 — Productise (only after 1–3 are proven locally)
- One-command installer for other people's Macsfree/paid tiers decided later)
- Hosted option *only* if demand proves it — never by default
- Mainnet: **explicit Esky approval required**, separate node, separate everything

### Explicitly NOT now
- Mainnet anything · Lightning (phase 2+ conversation) · Custody of anyone's keys
- Public RPC exposure · Archive node (history) · Paid services/spend of any kind

## 5. Principles baked in

1. **Local-first, testnet-first** — proves itself here at zero cost before
   a penny is spent anywhere else.
2. **Verify, don't trust** — numbers come from your node; AI only rephrases.
3. **No secrets in repos/chat** — credentials live in 0600 files on this Mac.
4. **Honest states** — "still syncing at block 0/0" beats a fake 100%.

## 6. Decisions needed from Esky

- [ ] Approve Phase 1 scope as written, or cut/extend?
- [ ] Phase 2 vs Phase 3 first — analyser (sellable tool) or agent layer (demo-able)?
- [ ] Public positioning: keep it inside `bitcoin-pqc-lab`, or is this
      destined for its own repo/brand later?
- [x] Pricing model (2026-12-12): free core forever for self-runners; optional paid reports/hosting later. Brand: **Esky Studio Bitcoin Lab**.

## 7. Open risks (stated plainly)

- Pruned node = no historical block bodies (tips/wallets/fees fine;
  deep history analytics would need an archive node — separate decision).
- Testnet has no economic value — revenue only arrives at productise/mainnet.
- macOS unsigned-tarball friction (codesign workaround documented in README).

## 8. Architecture diagram (Phase 0–3)

```
┌──────────────────────────── YOUR MAC (this machine only) ────────────────────────────┐
│                                                                                      │
│  ┌──────────────────────────────┐      ┌────────────────────────────────────────┐    │
│  │  Bitcoin Core 28.1 (testnet) │      │  esky-node app (zero dependencies)     │    │
│  │  prune = 2048 MB             │◄────►│  src/server.mjs   dashboard + API      │    │
│  │  RPC 127.0.0.1:18332 (ws)    │ JSON │  src/insights.mjs health findings      │──► dashboard :8787
│  │  peers: testnet network      │ -RPC │  src/rpc.mjs      credential-safe      │    │
│  └──────────────────────────────┘      └───────────────┬────────────────────────┘    │
│         ▲ verifies headers itself                       │ MCP (stdio)                 │
│         │ once, keeps last 2GB                          ▼                             │
│         │                                   OpenClaw / Claude / any AI agent        │
│         │                                   asks YOUR node — never guesses          │
└─────────┼─────────────────────────────────────────────────────────────────────────────┘
          │
   testnet peers (public network, test coins only — worthless by design)
```

Why this shape: the node is the *only* thing that touches the network.
Everything else reads from it locally. If the app dies, your chain view
dies with it — but the verified data on disk never depends on a third party.

## 9. Why each phase exists ("why before what")

| Phase | Why (the problem) | What it proves | Why now |
|---|---|---|---|
| 0 Node+app | Explorers/APIs are trusted third parties — they can be wrong, rate-limited, or down | We can run + read our own verified chain for $0 | Done — foundation for everything |
| 1 Wallet basics | A node you can't spend from is a museum piece; builders need send/receive plumbing | We can move testnet value end-to-end, locally | Next — cheapest real functionality |
| 2 PQC analyser | Lab research says pubkey exposure is *the* quantum risk — but nobody can see *their own* exposure easily | Research → tool conversion (the moat) | First sellable artefact; differentiator |
| 3 Agent layer | Agents hallucinate chain state; they need a ground-truth tool | MCP demo: agent invoices/checks on testnet | Leverages Phase 0 MCP already built |
| 4 Productise | Local proof ≠ market product | Installer, tiers, (later) mainnet decision | Only after 1–3 prove demand locally |

Why testnet forever (until you say otherwise): every experiment above —
wallets, agents, analysers — can be done with worthless coins. Mistakes
cost nothing. That asymmetry is the whole point of local-first.

Why prune 2GB: a full node is ~600GB and growing. Pruned = full header
verification, last 2GB of blocks, fits a laptop, costs nothing to run.
Trade-off accepted openly: no deep-history analytics (archive node = a
separate, later decision if ever needed).

Why MCP: it's the timing wedge. AI agents are exploding *now* and every
one of them needs ground-truth chain reads. Shipping an MCP server on a
self-verified node puts Esky Studio in that stack at the ground floor —
for $0, from this Mac.

## 10. Networks — testnet3 vs testnet4 (decided 2026-12-11)

The public node started on **testnet3** (genesis `000000000933ea01…`).
The ecosystem is migrating to **testnet4** (BIP 442, genesis
`00000000da84f2fc…` — verify before use): faucets, signet tooling and
new work target testnet4. Testnet3 coins from testnet4 faucets are
invisible to a testnet3 node.

**Switch plan (when Esky says go — not automatic):**
1. Stop testnet3 node; keep its datadir as-is (archive, never delete silently).
2. `testnet=4` (Core 28.1 supports `-testnet4` / `[testnet4]` conf section), fresh datadir `data4/`.
3. `[testnet4]` section carries `rpcbind/rpcallowip/rpcport` (same gotcha as [test]/[regtest]).
4. Resync (~10 min at observed rates: 4.6M testnet3 headers in ~7 min).
5. New wallet `esky-testnet4`; faucets now work (browser, human-paced — anti-bot widgets are respected, never bypassed programmatically).

**Regtest (active now for Phase 1 testing):** private chain, own datadir
`~/esky-bitcoin/regtest-data`, port 18443, `listen=0`. Mine with
`generatetoaddress`. Coinbase maturity 100 blocks. Used to prove
wallet/UTXO/PQC-classification/send flows at zero cost before touching
any public network.
