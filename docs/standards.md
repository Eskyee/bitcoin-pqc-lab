# PQC signature standards relevant to Bitcoin

Status: **verified against primary sources on 2026-12-10** (issue #1). ML-DSA and SLH-DSA numbers are extracted from the final FIPS documents. FN-DSA numbers are from the Falcon NIST Round-3 submission specification because FIPS 206 was not final at the time of checking — they are labelled draft below.

Every number in the tables traces to a named table in a named document. See `sources.md`.

## The standards

NIST published the first post-quantum standards on 13 August 2024:

| Standard | Scheme | Basis | Status at checking |
| --- | --- | --- | --- |
| FIPS 204 | ML-DSA (formerly Dilithium) | Module lattice (MLWE/MSIS) | Final, 2024-08-13 |
| FIPS 205 | SLH-DSA (formerly SPHINCS+) | Hash-based | Final, 2024-08-13 |
| FIPS 206 | FN-DSA (formerly Falcon) | Lattice, NTRU-based | **Draft / not final** at checking |

## ML-DSA — FIPS 204, Table 2

| Parameter set | Security category | Public key | Signature | Private key |
| --- | --- | --- | --- | --- |
| ML-DSA-44 | 2 | 1,312 B | 2,420 B | 2,560 B |
| ML-DSA-65 | 3 | 1,952 B | 3,309 B | 4,032 B |
| ML-DSA-87 | 5 | 2,592 B | 4,627 B | 4,896 B |

Source: FIPS 204 §4, Table 2 ("Sizes (in bytes) of keys and signatures of ML-DSA"). The private key can be held as a 32-byte seed instead of the full encoding.

Correction to the earlier draft of this page: ML-DSA-44 is category **2**, not "Level 1". NIST security categories are benchmarked against symmetric primitives (category 1 ≈ AES-128, 2 ≈ SHA-256, 3 ≈ AES-192, 4 ≈ SHA-384, 5 ≈ AES-256); they are not bit-for-bit classical security claims.

## SLH-DSA — FIPS 205, Table 2

SLH-DSA has twelve approved parameter sets: SHA2 and SHAKE variants of 128s, 128f, 192s, 192f, 256s, 256f. Sizes are identical between the SHA2 and SHAKE variants.

| Parameter set | Security category | Public key | Signature |
| --- | --- | --- | --- |
| SLH-DSA-128s | 1 | 32 B | 7,856 B |
| SLH-DSA-128f | 1 | 32 B | 17,088 B |
| SLH-DSA-192s | 3 | 48 B | 16,224 B |
| SLH-DSA-192f | 3 | 48 B | 35,664 B |
| SLH-DSA-256s | 5 | 64 B | 29,792 B |
| SLH-DSA-256f | 5 | 64 B | 49,856 B |

Source: FIPS 205, Table 2 ("SLH-DSA parameter sets", columns `pk bytes` and `sig bytes`). The earlier draft omitted the 192 parameter sets; they are included now.

"s" sets sign slowly with smaller signatures; "f" sets sign faster with larger signatures. The public key is just two hash outputs (`PK.seed`, `PK.root`), which is why it is tiny.

## FN-DSA / Falcon — draft, Round-3 submission specification

FIPS 206 had not been published as a final standard when this page was checked. The numbers below are from the Falcon Round-3 submission specification (Prest et al., submitted to the NIST PQC process), Table in §5 (parameter sets) and the benchmark table in Appendix/§9 material. Treat them as **draft-standard numbers**:

| Parameter set | Security category | Public key | Signature |
| --- | --- | --- | --- |
| Falcon-512 | 1 | 897 B | 666 B |
| Falcon-1024 | 5 | 1,793 B | 1,280 B |

Two precision notes, because this is where secondary sources go wrong:

1. The specification's signature byte length ("sbytelen") is **666 B / 1,280 B**. The reference implementation fixes a maximum signature buffer of **690 B / 1,330 B** (`CRYPTO_BYTES` in `api.h`). Sources quoting 752 B / 1,462 B (e.g. the Open Quantum Safe library's `falcon.yml`) are quoting the *maximum* length across all signatures, not the nominal compressed length. All three figures are "correct" for different definitions; a Bitcoin design must budget for the maximum the verifier will accept, so this lab records all of them and says which is which.
2. Public-key length includes a one-byte header identifying degree and modulus (specification benchmark notes).

Until FIPS 206 is final, any Bitcoin-facing claim based on Falcon sizes should cite the Round-3 specification, not Wikipedia or library metadata.

## For comparison

- ECDSA (secp256k1, DER): ~70–72 B signature.
- Schnorr (BIP 340): 64 B signature, 32 B public key.
- ML-DSA-44 signature is therefore ~34x a Schnorr signature; SLH-DSA-128s is ~110x; Falcon-512 is ~10x.

## Why the sizes matter for Bitcoin

Signature and public-key size is a cost imposed on every node, forever:

- **Block space and fees.** Larger inputs consume more weight per spend.
- **Validation cost.** Every node verifies every signature. Hash-based schemes verify with many hashes; lattice schemes verify relatively quickly but signing is heavier and (for Falcon) uses floating-point arithmetic, which FIPS 205 explicitly forbids for SLH-DSA implementations and which is a known implementation-risk area for FN-DSA.
- **Bandwidth and UTXO growth.** Keys and scripts revealed at spend time grow accordingly.

## Assumptions to track

- **ML-DSA** rests on Module-LWE / Module-SIS. **FN-DSA/Falcon** rests on NTRU lattices and uses a Gaussian-sampling signer — implementation side channels are a serious, published concern.
- **SLH-DSA** rests only on hash-function security, so it is conservative — at a large size and signing-speed cost.
- **Hybrid use** (classical + PQC) hedges either assumption at roughly the sum of both sizes.

## Open items for this lab

- Measured verify/sign times per scheme on commodity hardware (issue #5).
- Whether a Bitcoin verifier would accept variable-length Falcon signatures and, if so, the enforced maximum.
- Side-channel requirements for wallet signers per scheme.

## Watch alongside

- SandboxAQ conversation on NIST PQC standardization (2024-08-14): https://youtu.be/E5GrgcyoA3o
- Computerphile, “Post Quantum Cryptography” (13 min): https://youtu.be/_MoRcYLN-7U
