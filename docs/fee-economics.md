# Fee economics: what big signatures do to Bitcoin's fee market

Written 2026-12-10. All byte counts are measured (#6, `research/size-reproduction.md`); all arithmetic is shown so anyone can re-run it with their own assumptions. Block weight rules (4M weight units/block, SegWit discount) are stated as assumptions — change them and the conclusions scale linearly.

## The baseline (today, classical)

A typical single-sig P2WPKH spend weighs ~**276 weight units** (~69 vbytes): 68 vB input + its share of fees/outputs. A Schnorr P2TR key-path spend is ~**230 WU** (~57.5 vB).

## The PQC inputs (measured sizes, #6)

| Scheme | Pubkey | Signature | Input weight* |
| --- | --- | --- | --- |
| ML-DSA-44 | 1,312 B | 2,420 B | ~15,100 WU (~3,775 vB) |
| ML-DSA-65 | 1,952 B | 3,309 B | ~21,200 WU (~5,300 vB) |
| Falcon-512 | 897 B | 666 B nominal (≤752 B) | ~6,400 WU (~1,600 vB) |
| SLH-DSA-128s | 32 B | 7,856 B | ~31,600 WU (~7,900 vB) |
| SLH-DSA-128f | 32 B | 17,088 B | ~68,700 WU (~17,200 vB) |
| SLH-DSA-256f | 64 B | 49,856 B | ~200,000 WU (~50,000 vB) |

\*Assumed construction: P2MR-style witness v2 output, signature+pubkey in witness (SegWit 1/4 weight), ~10.5 vB base input overhead. If a design puts keys in scriptPubKey instead of witness, multiply the key/sig contribution by 4. **The output-type design choice matters more than the scheme choice for SLH-DSA's tiny keys** — another argument for witness-carried PQC (cf. `docs/taproot-p2mr-deep-dive.md`).

## What that does to a block

At 4,000,000 WU per block:

| Input type | Inputs per full block | vs today (~14,500 P2WPKH inputs) |
| --- | --- | --- |
| P2WPKH (today) | ~14,500 | 1× |
| Falcon-512 | ~625 | ~23× fewer |
| ML-DSA-44 | ~265 | ~55× fewer |
| ML-DSA-65 | ~190 | ~76× fewer |
| SLH-DSA-128s | ~127 | ~114× fewer |
| SLH-DSA-256f | ~20 | ~725× fewer |

Read honestly: these are *upper-bound style* numbers for a block composed entirely of one input type. Real blocks mix types. But the order of magnitude is the point — **adopting any PQC signature as-is cuts per-block transaction throughput by one to two orders of magnitude** unless something else changes. That is the single strongest argument for (a) Falcon-class compactness, (b) aggressive witness discounting of PQC material, or (c) hash-based one-time constructions that avoid per-spend signatures entirely (PQB-style, `research/pqb-fireblocks.md` — unaudited).

## Fee translation (illustrative, assumptions stated)

At a fee rate of *r* sat/vB, one ML-DSA-65 input costs ~5,300·r sats vs ~69·r for P2WPKH — a **77× fee multiplier** per input at the same fee rate. Falcon-512: ~23×. SLH-DSA-128s: ~114×.

Fee markets would not sit still: with fewer transactions per block, fee rates rise until demand rations to available space (the same dynamic as any supply cut). The distributional consequence: **small holders are priced out first.** A 0.001 BTC UTXO spent via SLH-DSA-256f at moderate fee rates could see fees exceed the value moved. Migration UX therefore cannot be "just move everything to PQC addresses" — batching, fee sponsorship, and consolidation windows become first-order design problems, not afterthoughts.

## Mitigations the design space offers

1. **Witness discount** (already assumed above): keys/sigs at 1/4 weight. Already counted — worse without it.
2. **Signature aggregation:** Schnorr aggregates; ML-DSA/SLH-DSA/Falcon do not (no standard aggregation). Batch verification helps CPU (#5: verify is cheap anyway), not bytes.
3. **Hash-commitment spends:** reveal a pre-committed secret instead of a signature (PQB-style). Bytes move from signature to script/puzzle data — not obviously smaller, but the *security* assumption changes to hashes-only.
4. **Hybrid weight rules:** discount PQC witness bytes further during a transition window. A consensus choice with its own abuse surface (weight discounts are block-space subsidies) — flagged here, not endorsed.
5. **Larger effective block weight for witness:** equivalent to (4) at protocol scale; the block-size debate in new clothes, with the same governance history.

## CPU side (from #5, for completeness)

Verification cost per input is *not* the constraint: worst measured PQC verify (SLH-DSA-128f, 0.86 ms) on a hypothetical full block of ~58 such inputs is ~50 ms of CPU. Bandwidth/storage of the chain itself grows by the signature bytes — the real node cost. Signing cost bites wallets (SLH-DSA "s" sets ~0.3–0.44 s), not validators.

## Bottom line for the decision paper

Scheme choice for Bitcoin is dominated by **bytes**, in this order: Falcon (~0.7 KB) ≪ ML-DSA (~2.4–4.6 KB) ≪ SLH-DSA (8–50 KB). Any migration that ignores the fee/throughput translation above is designing the cryptography and forgetting the economics — and the economics will decide adoption whether the lab models them or not.

*Assumptions register: 4M WU blocks; witness-v2 P2MR-style inputs; 10.5 vB base overhead; Falcon at nominal size (budget max +13% for worst case). Re-run with `research/size-reproduction.md` numbers under your own assumptions — the arithmetic is linear.*
