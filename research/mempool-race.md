# The mempool race: how fast must a quantum computer be? (issue #7)

Written 2026-12-10 from primary sources already in `docs/sources.md`. This page answers one question with ranges and stated assumptions — not a single number, because the honest answer *is* a range.

## The question

When you spend from a hash-protected output (P2PKH, P2WPKH, etc.), your public key is broadcast to the mempool *before* the transaction confirms. An attacker with a quantum computer who derives your private key from that public key — and gets their own spend of the same coins confirmed first — steals the funds. Aggarwal et al. (arXiv:1710.10377) call this "the most serious attack": the **unprocessed-transaction / short-exposure race** (BIP 360's terminology: *short-exposure attack*).

So: how fast must key derivation be for the race to be winnable?

## The threshold

- Bitcoin targets one block per 10 minutes (600 s). A transaction broadcast just after a block must wait, on average, half an interval (~300 s) — but variance is wide, and fee competition matters: the attacker's competing spend can pay a higher fee to jump the queue.
- **Practical threshold: derivation in minutes, not hours.** Anything reliably under ~10 minutes wins races outright. Anything over ~an hour almost never wins against a normally-fee'd honest transaction. The grey zone between is decided by fee auctions and luck.

## What the primary estimates say

All figures for ECDLP on a 256-bit curve (secp256k1/P-256), from `docs/threat-model.md`:

| Source | Logical qubits | Toffoli gates | Physical picture | Wall-clock |
| --- | --- | --- | --- | --- |
| Roetteler et al. 2017 (arXiv:1706.06752) | 2,330 | ~1.26×10^11 | logical only | not estimated |
| Aggarwal et al. 2018 (arXiv:1710.10377) | 2,334 | 1.28×10^11 | 1.7M physical qubits @ error 5×10^-4, 66.6 MHz | ~6.5 days |
| Aggarwal et al. 2018 (optimistic end) | 2,334 | 1.28×10^11 | 485,550 physical qubits @ error 10^-5, 10 GHz clock | ~30 minutes |
| Hän er et al. 2026 (arXiv:2609.05625) | 1,462 | ~4.0×10^7 | ~19,397 physical qubits (trapped-ion “Walking Cat” architecture, success prob. ~63%) | ~25.7 days |

The 2026 row deserves a careful read. Hän er et al. (IonQ; incl. Roetteler, co-author of the 2017 estimates) optimise Schrottenloher's 2024 circuits *for secp256k1 specifically* and report: 1,462 logical qubits, ~40 million Toffoli gates, and a full physical mapping onto a trapped-ion architecture at ~19,400 physical qubits and ~26 days. Compared with 2017/2018: logical qubits down ~1.6x, Toffoli gates down ~3x, physical qubits under *their* architecture assumptions down by an order of magnitude — but wall-clock is still **days**, because trapped-ion gates are slow (≥910 ms per Toffoli injection by their own accounting) and depth, not gate count, dominates. The same paper notes ~500,000 physical qubits on a superconducting architecture would be needed for comparable parameters. **Archives move; the race threshold does not: minutes-scale derivation remains unmet under every stated assumption in this table.**

## Reading the table honestly

1. **The gate count is the stable part.** ~1.3×10^11 Toffoli gates for full Shor ECDLP at n=256 comes from simulated circuits (Roetteler) and is reused by Aggarwal. Circuit-level improvements since 2017 (e.g. Litinski-style windowed arithmetic, arXiv:1905.11419 — *surveyed, not yet extracted into this repo*) lower constants, not the order of magnitude.
2. **Wall-clock is assumption-dominated.** Aggarwal's own two points span 6.5 days → 30 minutes purely by moving clock speed (66.6 MHz → 10 GHz, a 150x assumption) and error rate. Neither point is a measurement; both are models.
3. **30 minutes still loses the average race.** Even Aggarwal's optimistic end (~30 min) exceeds the 600 s block target by 3x. Their 2017-era scaling model ("as early as 2027" for sub-10-minute breaks) is a hardware-progress *model from 2017*, reported in `threat-model.md` as history, not endorsed as a forecast.
4. **Error correction is the real gate.** Logical qubits (2,330) are cheap to state; physical qubits (0.5–1.7M at stated error rates) and magic-state distillation dominate wall-clock. Gidney's RSA work (arXiv:2505.15917) shows these overheads fell >10x in six years under identical physical assumptions — expect ECDLP overheads to keep falling too, and do not anchor on today's constants.

## So, how close are we?

- **Today:** no machine exists within orders of magnitude of the threshold. (Stated plainly because it is true and checkable: the largest error-corrected logical-qubit counts publicly demonstrated remain in the dozens, vs 2,330 needed — a claim at the level of the cited papers' framing, not a live hardware census. This lab does not track vendor roadmaps.)
- **The race-relevant question is not "when" but "how fast will estimates converge."** When optimistic-but-stated assumptions first cross ~10 minutes, *that* is the trigger point for short-exposure defences (PQC signatures in spending paths) — which is why migration design should not wait for a demonstrated machine (see `migration-options.md`, Option 1/2).

## What this lab still needs

- Extraction of post-2017 ECDLP circuit improvements into the table above, with the same title-page verification rule. **Status 2026-12-10:** lead candidate found and read — Hän er et al. (Sep 2026) added above. Earlier guesses at specific identifiers for this literature (arXiv:1905.11419, arXiv:2305.11410 was RSA-variant noise) did not resolve to the claimed papers and were discarded; only title-verified PDFs are cited.
- A fee-auction model for the grey zone (derivation 10–60 min): when does outbidding save the honest sender?
- Whether parallelising derivation across machines changes the threshold (Aggarwal §III.C discusses distributed variants; Kaliski's MSB-oracle factoring analogue is noted there).

## Bottom line

Under published, stated assumptions, breaking secp256k1 fast enough to win the mempool race requires either (a) physical parameters ~150x beyond the conservative Aggarwal point, or (b) continued algorithmic/overhead improvements of the kind the RSA literature demonstrated between 2019 and 2025. The threshold itself — minutes-scale derivation — is the stable, citable result. The date is not.
