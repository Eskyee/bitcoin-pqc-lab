# PQC signature standards relevant to Bitcoin

Status: first draft for review. Numbers below are the published NIST parameter sizes; verify against the FIPS documents before relying on them.

## The standards

NIST finalised three signature standards in August 2024:

| Standard | Scheme | Basis |
| --- | --- | --- |
| FIPS 204 | ML-DSA (formerly Dilithium) | Module lattice |
| FIPS 205 | SLH-DSA (formerly SPHINCS+) | Hash-based |
| FIPS 206 | FN-DSA (formerly Falcon) | Lattice, NTRU-based |

## Sizes and security levels

Approximate published sizes:

| Scheme (level) | Public key | Signature | Notes |
| --- | --- | --- | --- |
| ML-DSA-44 (Level 1) | 1,312 B | 2,420 B | Smallest ML-DSA set |
| ML-DSA-65 (Level 3) | 1,952 B | 3,309 B | |
| ML-DSA-87 (Level 5) | 2,592 B | 4,627 B | |
| SLH-DSA-128s (Level 1) | 32 B | 7,856 B | Tiny key, large signature, slow signing |
| SLH-DSA-128f (Level 1) | 32 B | 17,088 B | Faster signing, larger signature |
| SLH-DSA-256s (Level 5) | 64 B | 29,792 B | |
| FN-DSA-512 (Level 1) | 897 B | ~666 B | Smallest signatures; complex implementation |
| FN-DSA-1024 (Level 5) | 1,793 B | ~1,280 B | |

For comparison, an ECDSA signature is ~71-72 bytes and a secp256k1 public key is 33 or 65 bytes.

## Why the sizes matter for Bitcoin

Signature and public-key size is not an aesthetic concern on a blockchain — it is a cost imposed on every node, forever:

- **UTXO growth and block space.** PQC signatures are 10x–100x larger than ECDSA. Larger inputs raise fees and reduce throughput unless compensated elsewhere.
- **Validation cost.** Every node must verify every signature. Hash-based schemes sign slowly; lattice schemes verify relatively quickly but signing can be heavier.
- **State and bandwidth.** Public keys stored or transmitted per transaction grow accordingly.

These are measured engineering trade-offs, not arguments for or against any scheme.

## Assumptions to track

- **ML-DSA / FN-DSA** rest on lattice problems (Module-SIS / Module-LWE, NTRU). Newer than hash-based assumptions, and implementation side channels matter.
- **SLH-DSA** rests only on hash-function security, so it is conservative — at a large size and performance cost.
- **Hybrid signatures** (classical + PQC together) are a candidate during transition, at roughly the sum of both sizes.

## Open items for this lab

- Measured verify times for each candidate on commodity hardware.
- Signer-side cost, including any need for protective measures against side channels.
- Deterministic versus randomised signing requirements for wallet implementations.
