# bitcoin-pqc-lab

Independent, community-reviewable research on Bitcoin and post-quantum cryptography (PQC).

This is a research project, not a fork of Bitcoin Core and not a live network. Its purpose is to gather the evidence, prototypes, and open questions needed to assess how Bitcoin could migrate to quantum-resistant signatures in a way anyone can inspect, reproduce, and dispute.

## Why this exists

Bitcoin's security rests on ECDSA signatures over secp256k1. A sufficiently large quantum computer running Shor's algorithm could derive a private key from a public key. That does not mean quantum computers threaten Bitcoin today — it means the migration question is worth studying now, while there is time to do it carefully rather than under pressure.

This lab exists to separate three things that are often conflated in public discussion:

1. **What is known** — the cryptography, the standards, the measured sizes and costs.
2. **What is unknown** — timelines, hardware progress, and which migration design survives scrutiny.
3. **What is opinion** — preferences about timing, urgency, and protocol design.

Only the first two are useful to a consensus change. So this repository tracks evidence, not positions.

## What lives here

| Path | Contents |
| --- | --- |
| `docs/standards.md` | NIST PQC standards relevant to signatures (ML-DSA, SLH-DSA, FN-DSA/Falcon), verified sizes with sources. |
| `docs/threat-model.md` | Long/short exposure, quantum resource estimates, the mempool race — sourced. |
| `docs/curves-and-weaknesses.md` | secp256k1 vs NIST curves; weakness classes of current and candidate schemes. |
| `docs/migration-options.md` | Candidate migration paths (incl. BIP 360 P2MR) and trade-offs, stated neutrally. |
| `docs/address-types.md` | Which outputs expose a public key, and which do not. Taproot: resolved, exposed. |
| `docs/open-questions.md` | The unresolved questions this lab is tracking, mapped to issues. |
| `docs/sources.md` | Primary-source bibliography every number traces to. |
| `docs/history-and-references.md` | Background: who built each scheme, the papers, full timeline. |
| `docs/bitcoin-key-history.md` | Bitcoin keys from v0.1 (2009) to today: every format change and its quantum exposure. |
| `docs/ai-invitation.md` | Invitation to AI builders: run your strongest agents on this repo, under verify-before-trusting. |
| `docs/decision-paper.md` | Migration decision paper: measured costs, activation risk, the lost-coin problem. |
| `docs/nist-competition.md` | Deep dive: the NIST competition 2016–2024, round by round, with verification labels. |
| `docs/schemes-deep-dive.md` | Deep dive: ML-DSA / SLH-DSA / Falcon maths, strengths, weakness classes, benchmark table. |
| `docs/taproot-p2mr-deep-dive.md` | Deep dive: Taproot's published key Q vs BIP 360's key-path removal. |
| `docs/satoshi-vision.md` | Deep dive: Satoshi's original vision (2008), broken down pillar by pillar — and what it means for the future. |
| `docs/boards-and-creators.md` | Boards, creators & learning links (verified) — Delving, bitcoindev, bips, rbtc, podcasts. |
| `docs/bk-curves-and-classical-break-claims.md` | Classical-bump pack (bk383/bk511, SHRINCS, Tripwire) + BN254 claim — verified, benchmarked, labelled. |
| `docs/pairings-not-panic.md` | Anthropic/BN254 claims vs secp256k1 — exact embedding-degree proof, conditional models, reproducible checks. |
| `docs/rewrite-or-patch.md` | Position paper: should AI/quantum rewrite Bitcoin Core from scratch? No — patch the lock, don't demolish the house. |
| `research/` | Notes, measurements, and prototypes as they are produced. |
| `SECURITY.md` | How to report a security issue with this research. |
| `CONTRIBUTING.md` | How to contribute evidence, corrections, and code. |


## Run it with your agent (esky-node)

[`esky-node/`](esky-node/) is the lab's runnable companion: a local Bitcoin Core
(testnet4/regtest, pruned) wrapped in an MCP server so OpenClaw, Claude Code or
any MCP client can read your own verified chain — status, wallet, fees, PQC
exposure analysis, guarded test payments, watch alerts, invoices and PSBT
basics. Localhost only, zero dependencies, testnet/regtest only.

<!-- GLAMA-BACKLINK:START — activate after Glama listing is created (see esky-node/PUBLISH.md).
     Replace OWNER/REPO with the Glama slug, e.g. Eskyee/bitcoin-pqc-lab
[![Esky Bitcoin Node MCP server](https://glama.ai/mcp/servers/OWNER/REPO/badges/score.svg)](https://glama.ai/mcp/servers/OWNER/REPO)

Browse its tools and quality score on Glama, and test it online via the
[Glama MCP Inspector](https://glama.ai/mcp/inspector) before installing.
GLAMA-BACKLINK:END -->

## Start here

**Live site:** <https://bitcoin-pqc-lab-site.vercel.app> — an interactive research site with a [real key and SHA-256 lab](https://bitcoin-pqc-lab-site.vercel.app/docs/key-lab.html), a [curated research library](https://bitcoin-pqc-lab-site.vercel.app/resources/index.html), and a [chill-out video room](https://bitcoin-pqc-lab-site.vercel.app/resources/chill.html). Content syncs weekly from this repo; site source is [Eskyee/bitcoin-pqc-lab-site](https://github.com/Eskyee/bitcoin-pqc-lab-site).

**New to the project?** Follow the [Index](INDEX.md) — a 10-step reading path from "why quantum matters" to the migration decision paper, then the evidence trail behind every claim.

**In a hurry?** The [60-second tour](TOUR.md) gives the whole story on one page. **Following along?** The [progress log](PROGRESS.md) is updated as work lands.

## Contributing

**Open to any developer — fork it, build on it, extend it.** See `CONTRIBUTING.md` for how. The short version: small PRs, primary sources only, verify before trusting.

**AI builders: you're invited too.** Run your strongest agents, copilots, and automated researchers against this repo — reproduce the measurements, hunt for errors in the docs, extend the benchmarks, survey new papers. The one condition is the repo's first principle: AI output is a draft until a human (or a reproducible test) verifies it against a primary source. Bring the receipts — paper, table, script, output — and your work lands like anyone else's. Details in `docs/ai-invitation.md`.

## Principles

- **Verify before trusting — always.** Open the primary document, check the claim, then cite it. If it cannot be verified, omit it or label it clearly as unverified. Guessed identifiers, remembered author lists, and plausible-sounding numbers are how slop enters a research repo; this lab's own history page documents three such catches (see its audit note).
- **Evidence over advocacy.** Claims need a source, a measurement, or a reproducible test.
- **No timeline promises.** Nobody knows when a cryptographically relevant quantum computer arrives. This lab does not guess.
- **Crypto-agility is not a migration.** Having an option in code is not the same as having moved funds.
- **Funds at risk are the priority.** Migration design starts from what happens to coins whose owners cannot or do not move them.
- **Small, reviewable steps.** Prototypes here are for study. Nothing here is production code.

## Status

Research in progress. The M1 evidence baseline (standards verification, threat-model sourcing, Taproot resolution) is written and sourced from primary papers. Measurements, the coin-inventory run, and the migration decision paper are tracked as GitHub issues #4–#8.

## Licence

MIT — see `LICENSE`.

## Disclaimer

This repository is educational research. It is not financial advice, not a recommendation to buy, sell, or move bitcoin, and not affiliated with Bitcoin Core or the Bitcoin developers. Nothing here is production-ready and nothing here should be deployed on mainnet.
