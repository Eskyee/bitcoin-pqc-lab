# Open questions

The questions this lab is tracking. Each maps to a GitHub issue. "Unknown" is an acceptable, honest answer.

Resolved questions are struck through with a pointer to where they were settled, and stay listed so the audit trail is visible.

## Quantum capability

1. How fast would a CRQC need to derive a secp256k1 key to win the mempool race against a 10-minute block target? Resource estimates vary by orders of magnitude with clock-speed and error-rate assumptions (Aggarwal et al. 2018, arXiv:1710.10377; Roetteler et al. 2017, arXiv:1706.06752). → issue #7, still open as a *current-assumptions* analysis.
2. What error-correction overheads do current resource estimates assume, and how sensitive are they? Partially answered in `threat-model.md` (the same physical assumptions produced a 20x change in RSA estimates between 2019 and 2025 — Gidney arXiv:2505.15917).

## Exposure

3. How many coins sit in P2PK outputs, and how many could plausibly still be controlled? → issue #4; method in `research/inventory-method.md`, counts not yet produced.
4. ~~What is the quantum exposure of a Taproot key-path output, precisely?~~ **Resolved 2026-12-10**: P2TR is long-exposure vulnerable — the published output key Q *is* the target point (BIP 341 construction; BIP 360 classification). See `address-types.md`. → issue #3 closed.
5. How much value sits in reused addresses where the key is already exposed? → issue #4 (same inventory run).

## Schemes

6. Measured verification cost of ML-DSA, SLH-DSA, and FN-DSA versus ECDSA/Schnorr on commodity hardware. → issue #5, open. A published prototype claims measured Core costs (`research/p2mr-mldsa-prototype.md`) — to be reproduced, not trusted.
7. Signing cost and side-channel requirements for each scheme in a wallet context. Partially mapped in `curves-and-weaknesses.md` (Falcon floating-point signing is the standout risk).
8. Are there any known attacks or weakened parameter sets for the NIST-selected schemes? Tracked in `curves-and-weaknesses.md`; no weakened parameter sets asserted without a primary cryptanalysis source.

## Migration design

9. What happens to lost and dormant coins under each option in `migration-options.md`, and who bears that cost? → issue #8.
10. Hybrid versus clean-cut: what do transaction-size measurements say? Partially answered by FIPS size tables in `standards.md`; fork-free hash-based hybrids surveyed in `research/pqb-fireblocks.md`.
11. Activation mechanism: what are the split risks of each path? → issue #8.
12. Does a PQC output type need SegWit-style witnessing to keep block weight sane? Living example: the P2MR+ML-DSA-65 prototype uses witness v2 (`research/p2mr-mldsa-prototype.md`).

## Governance

13. Who decides, and by what process? A migration design without an activation path is a paper.
14. What evidence threshold should trigger action — a demonstrated CRQC, a credible resource estimate, or a standards milestone?
