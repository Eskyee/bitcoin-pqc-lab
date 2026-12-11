# Index — read this repo in order

**New here? Start at the top and follow the numbers.** Each step takes a few minutes; the whole path is about an hour. Every claim in every document traces to a primary source listed in [sources](docs/sources.md) — verify-before-trusting is the house rule ([README](README.md) principles).

**In a hurry?** [60-second tour](TOUR.md) · **Following along?** [Progress log](PROGRESS.md) · **Share it:** [share card](assets/share-card.svg)

## The 10-step path (public reading route)

1. **What is this?** — [README](README.md): purpose, principles, disclaimer. *2 min*
2. **Why quantum matters for Bitcoin keys** — [Threat model](docs/threat-model.md): long vs short exposure, the mempool race, what quantum *cannot* do. *8 min*
3. **Which coins are exposed today** — [Address types](docs/address-types.md): P2PK exposed, hashes hide keys until spent, Taproot resolved (exposed). *5 min*
4. **How Bitcoin got here** — [Key history v0.1 → today](docs/bitcoin-key-history.md): every format change 2009–2021 and its exposure consequence. *8 min*
5. **The replacement maths** — [Standards](docs/standards.md): ML-DSA, SLH-DSA, FN-DSA sizes, verified against FIPS PDFs. *8 min*
6. **What it costs** — [Fee economics](docs/fee-economics.md): what 2.4 KB–50 KB signatures do to fees and block space. *6 min*
7. **How fast, measured** — [Benchmarks](research/benchmarks.md): sign/verify timings on real hardware, all three families vs ECDSA. *5 min*
8. **How it was chosen** — [NIST competition](docs/nist-competition.md) + [History & references](docs/history-and-references.md): 2016–2024, who built what, full timeline. *12 min*
9. **The Taproot question** — [Taproot vs P2MR deep dive](docs/taproot-p2mr-deep-dive.md): the published key Q, and BIP 360's fix. *7 min*
10. **What should happen** — [Migration options](docs/migration-options.md) → [Decision paper](docs/decision-paper.md): options, measured costs, activation risk, the lost-coin problem. *10 min*

**One question everyone asks:** [Should AI rewrite Bitcoin Core from scratch?](docs/rewrite-or-patch.md) — short answer: no. Patch the lock, don't demolish the house. *3 min*

## Visuals

- [Share card](assets/share-card.svg) — 1200×630, for sharing the repo anywhere.
- [Satoshi vision pillars](assets/satoshi-vision.svg) — the six commitments from the 2008 paper, as the test for any migration.
- [Exposure map](assets/exposure-map.svg) — which output types publish a key, and when (BIP 360 classification).
- [Migration path](assets/migration-path.svg) — options 0–5 from the decision paper, at a glance.
- [Signature size chart](assets/signature-sizes.svg) — measured signature sizes, log scale (issue #6 data).

## Deep dives (second pass)

- [Schemes: maths, strengths, weaknesses, benchmarks](docs/schemes-deep-dive.md)
- [Curves and weakness classes](docs/curves-and-weaknesses.md)
- [Other NIST candidates beyond the big three](docs/other-candidates.md)
- [Signatures vs KEMs: why Bitcoin needs the left column](docs/signatures-vs-kem.md)
- [Satoshi's original vision — and what it means for the future](docs/satoshi-vision.md)
- [Rewrite Bitcoin Core from scratch, or patch it?](docs/rewrite-or-patch.md)
- [Classical curve bumps vs quantum: bk383/bk511, P-521, SHRINCS, Tripwire, BN254 claims tested](docs/bk-curves-and-classical-break-claims.md)
- [Anthropic’s cryptography shock: pairings, not panic](docs/pairings-not-panic.md) — MORFMOD’s BN254 model tested; exact secp256k1 separation reproduced
- [FAQ for public readers](FAQ.md)
- [Boards, creators & learning links](docs/boards-and-creators.md)

## Research notes (evidence trail)

- [Size reproduction](research/size-reproduction.md) — how every byte count was re-measured in code
- [Mempool race maths](research/mempool-race.md) — derivation-speed thresholds under stated assumptions
- [Coin inventory method](research/inventory-method.md) + [inventory script](research/inventory.py) — class definitions; full-chain run still open (issue #4)
- [P2MR + ML-DSA-65 prototype survey](research/p2mr-mldsa-prototype.md)
- [Fireblocks PQB survey](research/pqb-fireblocks.md)
- [Community discussion (attributed opinion only)](research/community-discussion.md)

## Reference

- [Sources bibliography](docs/sources.md) — every number's primary source
- [Open questions](docs/open-questions.md) — what's still unknown, mapped to issues
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [AI invitation](docs/ai-invitation.md)

## Follow along

- **Issues** track open work; **Discussions** hold debate. Weekly share posts to Discussions every Thursday.
- [Progress log](PROGRESS.md) — dated build log with evidence links.
- Star/watch the repo to follow. PRs welcome — small, sourced, reproducible (see [Contributing](CONTRIBUTING.md)).
