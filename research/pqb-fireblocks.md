# Survey: Fireblocks Labs PQB (Post-Quantum Bitcoin)

Source: `fireblocks-labs/pqb` README and linked whitepaper (`whitepaper/PQB.pdf`), read 2026-12-10. This is a survey note, not an endorsement and not an audit. The project describes itself as unaudited research code; take that at face value.

## What it claims to be

A way to lock bitcoin into a quantum-resistant output on mainnet **without a soft fork**, using only today's consensus rules.

## Mechanism (as documented)

- The locking script is a table of hashed one-time secrets — 4,696 bytes of script.
- Spending reveals some secrets; three GPU-solved hash puzzles (hash-puzzle machinery in the Binohash / StarkWare QSB lineage, per the README) tie the reveal to the exact spending transaction.
- To redirect the spend, an attacker must solve all three puzzles again simultaneously, without knowledge of the unrevealed secrets.
- Signature scheme is hybrid: a hash-based one-time signature **and** a normal ECDSA signature.
- Claimed security: NIST Level 1 (128-bit classical, 64-bit under Grover).
- Claimed cost: ~$3 of rented GPU time (8 × RTX 4090-hours); spending takes 10–30 minutes of GPU work.

## Why it matters to this lab

It is the clearest existing proof that the short-exposure problem can be attacked *without* a consensus change — by replacing "reveal pubkey in mempool" with "reveal pre-committed hash material bound to this transaction". That is a genuinely different point in the design space from BIP 360 + ML-DSA proposals, and it works (if it works) today.

## Open questions before anyone relies on it

1. Independent audit — none claimed by the authors.
2. The 64-bit-under-Grover security claim: whose analysis, and does the puzzle-binding argument survive adaptive quantum adversaries?
3. Operational risk: a single-line hex seed in `~/.pqb/seed` recovers every vault. Loss/theft of that file is total loss; there is no recovery path by design.
4. Spend latency is minutes-to-tens-of-minutes of GPU rental — fine for cold storage, not for payments.
5. Does the construction actually prevent the mempool race, or merely raise its cost? That is a measurement/analysis question (candidate extension of issue #7).

## Lab position

Track, don't adopt. Reproduce the whitepaper's construction arguments on paper before any code is run against real UTXOs. Never test with real keys (see `research/README.md`).
