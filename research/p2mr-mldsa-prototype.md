# Survey: P2MR + ML-DSA-65 prototype (bitcoin-quantum-resilience)

Source: `zhiran233/bitcoin-quantum-resilience` README, read 2026-12-10. Discussion thread linked from the repo: bitcoindev Google Group thread `grlb67pHBzc`. BIP proposal PR: bitcoin/bips#2398.

## What it is

A protocol proposal + prototype combining BIP 360's P2MR output (witness version 2, `bc1z`) with an ML-DSA-65 authorisation leaf:

| Component | Definition (per repo) |
| --- | --- |
| Output | P2MR, witness version 2 |
| Authorisation leaf | `0xc4`, control byte `0xc5` |
| Signature | FIPS 204 ML-DSA-65 — 3,309 bytes |
| Paths | Primary and recovery paths may use separate post-quantum keys |

## Components in the repo

- **BIP specification** (`bip-p2mr-mldsa65.md`) and submission as bitcoin/bips PR #2398.
- **Python authorization code** with executable test vectors.
- **Native Bitcoin Core regtest prototype** — a patched `bitcoind` validating P2MR/PQC signatures directly, with three-node P2P tests and what the repo calls "measured Core costs" (`core-pqc/results/REPORT.md`).
- **Bitforge** — a Rust blockchain simulator (UTXO state, mempool conflicts, fork/reorg scenarios, parallel validation benchmarks).

## Lab position

This is the most complete public attempt at the "P2MR now, PQC signatures in it" path, and its measured Core costs are exactly the kind of evidence issue #5 wants. Two cautions:

1. Repo-published measurements are claims until reproduced. Issue #6 (size reproduction) and issue #5 (verification benchmark) should use this prototype's test vectors as a cross-check, not as truth.
2. "Network activation remains a deployment decision" — the authors' own framing. A regtest prototype proves implementability, not activatability.

## Related primitive work

`cryptoquick/libbitcoinpqc` provides ML-DSA-44, SLH-DSA-SHA2-128s and BIP 340 signatures behind a unified C API, explicitly *without* BIP 360 consensus rules. Useful as a benchmark harness candidate for issue #5; its size table (1,312/2,560/2,420 B and 32/64/7,856 B) matches FIPS 204/205 exactly, which is a good sign for its correctness on sizes at least.
