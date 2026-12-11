# Deep dive: the three candidate schemes — maths, strengths, known attacks

Written 2026-12-10. Scheme descriptions follow the FIPS/spec documents; attack notes are limited to what those documents and this lab's verified sources state. Anything beyond that is labelled as a tracking item, not asserted.

## ML-DSA (FIPS 204) — module lattices

**The maths in one paragraph.** Keys live in a ring of polynomials modulo `x^256 + 1` over Z_q (q = 8,380,417). The public key is a matrix-vector product `t = A·s1 + s2` with small secret vectors — an instance of *Module Learning With Errors* (MLWE): given A and t, recovering the small secrets is believed hard, classically and quantumly. Signing is a Fiat-Shamir-with-aborts construction (Lyubashevsky 2009/2012, FIPS 204 refs [10]/[11]): pick random masking `y`, compute a challenge hash, answer `z = y + c·s1`, and *abort* (retry) if `z` would leak secret bits through its size. Verification is one matrix multiply plus a hash check. Security proof: FIPS 204 §3 claims SUF-CMA under MLWE/MSIS in the random oracle model.

**Strengths.** Balanced sizes (smallest parameter set: 1,312 B key / 2,420 B signature); fast sign *and* verify (measured #5: sign 0.11–0.21 ms, verify 0.03–0.07 ms — faster than ECDSA in the same library); integer arithmetic only; a 32-byte seed can regenerate the full secret key.

**Known weakness classes (tracked, not exaggerated).**
- *Assumption risk:* MLWE/MSIS are younger than hash assumptions. Lattice cryptanalysis progress (including quantum lattice algorithms) is the standing theoretical risk; security categories (2/3/5) are benchmark claims, not proofs.
- *Implementation risk:* the abort/rejection logic and the "hedged" signing variant exist because bad randomness leaks the key. A Bitcoin signer must use hedged signing with a properly seeded RNG. FIPS 204 spells out minimum RNG strengths per parameter set (128/192/256 bits) — a wallet that skimps here is broken regardless of the maths.
- *Size risk:* 2.4–4.6 KB signatures are ~35–65x Schnorr. On-chain, that is a fee and block-space decision, not a security one.

## SLH-DSA (FIPS 205) — hash-based

**The maths in one paragraph.** No lattices, no trapdoors — only a hash function (SHA-256 or SHAKE). Three layers: **FORS** (a few-time signature: reveal precomputed hash-chain values for the message digest's slices), **WOTS+** (Winternitz one-time signatures chained per hypertree leaf), and **XMSS hypertrees** (Merkle trees of WOTS+ keys, themselves signed layer by layer, `d` layers deep). The public key is just two hash outputs (`PK.seed`, `PK.root`) — 32–64 bytes total. Breaking it means breaking the hash function's preimage/collision resistance, which Grover only halves (in exponent terms).

**Strengths.** Most conservative assumption in the set — security reduces to hash properties that have survived decades of cryptanalysis. Tiny public keys. No floating point anywhere (FIPS 205 *forbids* it in implementations). No secret-dependent sampling to leak through side channels; the failure modes are performance, not key recovery.

**Weakness classes.**
- *Size:* 7,856–49,856 B signatures (#6). SLH-DSA-256f's ~50 KB signature is larger than many transactions today.
- *Signing speed:* "s" sets ~0.3–0.44 s/signature measured (#5); "f" sets ~14 ms at 2.2x the size. Cold storage fine; hot flows painful.
- *Fault attacks are the published concern* — FIPS 205's references include fault-attack papers against SPHINCS-family implementations (e.g. Castelnovi–Martinelli–Prest 2018 on grafting trees; Genêt 2023 on fault protection). A signer that can be faulted into signing twice with different randomness is the risk to engineer against, not the maths.
- *Message-bound caveat:* FIPS 205 §11 explicitly warns that SLH-DSA signatures are not automatically message-bound (a key owner can grind collisions on H_msg so one signature covers two messages) — relevant if a Bitcoin use ever relies on signature uniqueness.

## FN-DSA / Falcon (draft FIPS 206) — NTRU lattices

**The maths in one paragraph.** Falcon works over the NTRU lattice (polynomials modulo `x^n + 1` with `n = 512` or `1024`, modulus q = 12289). The secret key is a short basis of the lattice (four small polynomials f, g, F, G with f·G − g·F = q); the public key is a single polynomial `h = g·f^{-1} mod q`. Signing uses the GPV hash-and-sign framework: sample a target vector, then use the gold/Rosen? — in Falcon's terms, a **balanced² Gaussian sampler over the lattice** to produce a short signature whose norm passes a bound check. That sampler runs in floating point. This is where the compact 666/1,280-byte signatures come from — and where the implementation danger lives.

**Strengths.** Smallest signatures and fastest verification of the three standards (measured #5: verify ~0.012–0.022 ms; signatures ~656–1,270 B across runs, #6). If block-space cost is the deciding factor, Falcon wins.

**Weakness classes — the serious ones.**
- *Floating-point signer:* Gaussian sampling in floating point has a published history of key-recovery via side channels (timing/cache/fault) across lattice signers generally. Falcon's own spec team has published on hedged/fast samplers precisely because the naive sampler leaks. A Bitcoin wallet signer in this family needs a constant-time, fault-resistant sampler story that does not yet exist as a commodity.
- *Variable-length signatures:* consensus must fix and enforce a maximum (690/1,330 B reference buffer vs 752/1,462 B observed maxima — #6). Fee estimation must budget the maximum.
- *Draft status:* FIPS 206 parameters could still move. Anything built on Falcon sizes today is built on the Round-3 spec, labelled as such in `docs/standards.md`.
- *Assumption risk:* NTRU-lattice hardness — older than module lattices (NTRU dates to 1998) but the *signature* construction (GPV + FFT sampling) is the complex part.

## Side-by-side (verified numbers only)

| | ML-DSA-44 | SLH-DSA-128s | Falcon-512 |
| --- | --- | --- | --- |
| Public key | 1,312 B | 32 B | 897 B |
| Signature | 2,420 B | 7,856 B | ~666 B nominal (≤752 B max) |
| Sign (measured #5) | 0.111 ms | ~278 ms | ~2.3 ms |
| Verify (measured #5) | 0.031 ms | ~0.28 ms | ~0.012 ms |
| Assumption | Module-LWE/SIS | Hash functions only | NTRU lattices |
| Standout risk | Younger assumption; RNG/rejection pitfalls | Size + slow signing | Floating-point signer side channels |
| Status | FIPS 204 final | FIPS 205 final | Draft (Round-3 spec) |

## Benchmarks in depth (measured, issue #5 — Apple M4, 2026-12-10)

Full method and caveats live in `research/benchmarks.md`; the engineering read-out:

| Scheme | Sign best | Sign median | Verify best | Verify median | n | Harness |
| --- | --- | --- | --- | --- | --- | --- |
| ML-DSA-44 | 0.053 ms | 0.111 ms | 0.028 ms | 0.031 ms | 200 | Python bindings |
| ML-DSA-65 | 0.078 ms | 0.170 ms | 0.043 ms | 0.044 ms | 200 | Python bindings |
| ML-DSA-87 | 0.118 ms | 0.207 ms | 0.070 ms | 0.074 ms | 200 | Python bindings |
| ECDSA baseline | 0.128 ms | 0.142 ms | 0.118 ms | 0.130 ms | 200 | same library |
| SLH-DSA-128s | 277 ms | 278 ms | 0.267 ms | 0.277 ms | 10 | C reference -O2 |
| SLH-DSA-128f | 13.4 ms | 13.7 ms | 0.796 ms | 0.863 ms | 10 | C reference -O2 |
| SLH-DSA-256s | 436 ms | 440 ms | 0.577 ms | 0.603 ms | 10 | C reference -O2 |
| Falcon-512 | 2.05 ms | 2.33 ms | 0.010 ms | 0.012 ms | 30 | C reference -O2 |
| Falcon-1024 | 4.20 ms | 4.23 ms | 0.021 ms | 0.022 ms | 30 | C reference -O2 |

Ratios that matter for Bitcoin: verifying an SLH-DSA-128s signature costs ~9x an ML-DSA-44 verify but ~0.28 ms absolute — irrelevant next to its 7,856-byte size. Signing SLH-DSA-256s (~440 ms) is ~4,000x slower than ML-DSA-44 (~0.11 ms) — relevant for any signing device, irrelevant for archival cold storage. Cross-harness comparisons are order-of-magnitude only (see `research/benchmarks.md` caveats).

## What this lab does not claim

- No break of any parameter set is asserted. Where cryptanalysis exists, this page describes the *class* (lattice progress, fault/side-channel implementation attacks) rather than citing specific attacks not yet extracted into `docs/sources.md` under the verify-first rule.
- Benchmarks are one machine, mixed harnesses (#5 caveats apply).
- "Fastest/smallest" claims are within these three families only; the wider PQC signature field (e.g. code-based, multivariate candidates still in NIST's second signature round) is **not surveyed yet** — a labelled gap, tracked in `docs/open-questions.md`.

Sources: FIPS 204 (§3–4, refs), FIPS 205 (§11 + refs), Falcon Round-3 spec, measurements #5/#6. Full citations in `docs/sources.md`.

## Watch alongside

- ML-DSA/Dilithium intuition: https://youtu.be/JvqUS8Ai87g · Falcon/FN-DSA intuition: https://youtu.be/caLRQfGOElY (Cryptography 101 — verify sizes/claims against standards.md).
