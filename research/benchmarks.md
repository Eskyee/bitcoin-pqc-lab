# Benchmarks: PQC sign/verify vs classical (issue #5)

Measured 2026-12-10 on an Apple M4 (arm64), macOS 27.2. Methods differ per family — read the caveats before quoting any number. Sizes are from issue #6 (`research/size-reproduction.md`); this page is about *time*.

## Results

| Scheme | Sign (median) | Verify (median) | Signature | Harness |
| --- | --- | --- | --- | --- |
| ML-DSA-44 | 0.111 ms | 0.031 ms | 2,420 B | Python `cryptography` 51 bindings |
| ML-DSA-65 | 0.170 ms | 0.044 ms | 3,309 B | same |
| ML-DSA-87 | 0.207 ms | 0.074 ms | 4,627 B | same |
| ECDSA secp256k1 (baseline) | 0.142 ms | 0.130 ms | ~70 B (DER) | same library |
| SLH-DSA-SHA2-128s | ~278 ms | ~0.28 ms | 7,856 B | C reference (`-O2`) |
| SLH-DSA-SHA2-128f | ~14 ms | ~0.86 ms | 17,088 B | C reference |
| SLH-DSA-SHA2-256s | ~440 ms | ~0.60 ms | 29,792 B | C reference |
| Falcon-512 | ~2.3 ms | ~0.012 ms | ~656 B (variable) | C reference |
| Falcon-1024 | ~4.2 ms | ~0.022 ms | ~1,270 B (variable) | C reference |

Best-of values were close to medians in all cases (no outliers driving the result). n=200 (Python), n=10 (SLH-DSA "s" sets — slow), n=30 (Falcon).

## What this means, honestly

1. **Verification is not the bottleneck for any candidate.** All PQC verifies land within roughly 0.01–0.9 ms on this machine — same order as ECDSA. A node validating a block full of PQC-signed inputs pays in *bytes* far more than in milliseconds.
2. **Signing is where SLH-DSA hurts.** The "s" parameter sets take ~0.3–0.44 s per signature — fine for cold storage, noticeable for any hot-wallet flow. The "f" sets trade a 2.2x larger signature for ~14 ms signing.
3. **ML-DSA signs *faster* than ECDSA in this harness** (0.11–0.21 ms vs 0.14 ms) — lattice signing with rejection sampling is cheap; the cost is the 2.4–4.6 KB signature. Note the Python harness measures library bindings, so treat the ML-DSA/ECDSA comparison as indicative, not precise.
4. **Falcon verifies fastest of all** (~12–22 µs) with the smallest signatures — consistent with its design goal — but its signer is the floating-point side-channel concern documented in `docs/curves-and-weaknesses.md`. Speed here buys nothing if the signer leaks.

## Caveats (do not quote without them)

- **Different harnesses.** ML-DSA/ECDSA via Python bindings; SLH-DSA/Falcon via compiled C reference code. Cross-family comparisons are order-of-magnitude, not rankings.
- **Reference ≠ production.** No constant-time hardening, no optimised asm (the SPHINCS+ repo has AVX2/A64 variants that would be faster), no network/DB overhead.
- **One machine.** Apple M4, single-threaded. x86 servers will differ; ratios should transfer better than absolutes.
- **Falcon driver caveat.** The Falcon harness supplies OS randomness via a shim in the driver only; reference files unmodified. Timings measure the maths, not a deployable signer.
- **ECDSA ≠ Schnorr.** The baseline is ECDSA secp256k1 through the same library, labelled as such. BIP 340 Schnorr verify would be the same order.

## Reproduce

```console
$ python3 research/benchmark_mldsa_schnorr.py        # ML-DSA + ECDSA baseline
# SLH-DSA / Falcon: build the timing drivers per research/size-reproduction.md
# (sphincs_bench.c / falcon_bench.c patterns), -O2, same machine class.
```

Scripts: `research/benchmark_mldsa_schnorr.py`. C driver sources are kept with the build notes (drivers gitignored; rebuild instructions in `size-reproduction.md`).
