# Curves, and where the weaknesses are

Status: sourced 2026-12-10. This page covers two things: (1) the elliptic curves in play and how quantum resource estimates differ between them, and (2) the known weakness classes of the candidate replacement schemes — because a migration that trades a known quantum weakness for an unknown lattice or side-channel weakness has not obviously gained anything.

## The curves

| Curve | Field | Used by | Notes |
| --- | --- | --- | --- |
| secp256k1 | 256-bit prime, `p = 2^256 − 2^32 − 977` | Bitcoin (ECDSA, BIP 340 Schnorr) | Chosen for fast arithmetic; generator G. Quantum cost is the ECDLP cost for n=256. |
| NIST P-256 | 256-bit prime (NIST prime) | TLS etc.; the Roetteler et al. benchmark curve | Same bit length as secp256k1; resource estimates transfer by size, not by curve identity. |
| NIST P-384 / P-521 | 384 / 521-bit primes | TLS etc. | Larger n → larger quantum circuits (qubits scale ~9n, gates ~n³ log n). |

Key point from Roetteler et al. (arXiv:1706.06752): **quantum cost scales with field size, and ECC at a given classical security level is a cheaper quantum target than RSA** — P-256 needs 2,330 logical qubits / ~1.26×10^11 Toffoli gates, vs RSA-3072's 6,146 qubits / 1.86×10^13 gates. secp256k1 and P-256 are both n=256, so the P-256 numbers are the right order of magnitude for secp256k1; Aggarwal et al. (arXiv:1710.10377) compute 2,334 logical qubits / 1.28×10^11 Toffoli gates for Bitcoin's curve specifically.

### Curve-choice facts worth knowing

- **No mainstream curve is quantum-safe.** Shor's algorithm solves ECDLP on any of these curves in polynomial time given a large enough fault-tolerant machine. Curve selection changes the constant factors, not the asymptotics.
- **secp256k1's special prime** (`2^256 − 2^32 − 977`) is a classical-performance optimisation. It does not change the quantum picture.
- **Hash functions are not broken by Shor.** SHA-256 pre-image resistance only weakens quadratically under Grover (Aggarwal et al. §III.A). This is why hash-committed outputs (P2PKH etc. before spend, and P2MR) degrade gracefully while key-revealing outputs do not.

## Weakness classes in the candidate PQC schemes

### ML-DSA (FIPS 204) — module lattices

- **Assumption risk:** security rests on Module-LWE / Module-SIS. Newer than hash-based assumptions; progress in lattice cryptanalysis (including quantum lattice algorithms) is the main theoretical risk.
- **Implementation risk:** rejection sampling and the "hedged" signing variant exist specifically because nonce/randomness failure leaks the key. A Bitcoin signer must use the hedged construction and a properly seeded RNG; deterministic-with-bad-entropy signing is a key-recovery bug.
- **Sizes:** signatures 2,420–4,627 B — the largest per-spend cost increase among the lattice options.

### FN-DSA / Falcon (FIPS 206 draft) — NTRU lattices

- **Assumption risk:** NTRU-lattice hardness; smaller signatures than ML-DSA (666/1,280 B nominal) because Falcon is more aggressively optimised.
- **Implementation risk — the big one:** Falcon signing uses **floating-point arithmetic** and Gaussian sampling. Floating-point side channels and faults have a published history of key-recovery attacks against Falcon-style hedged samplers. This is the scheme where "reference implementation" and "safe wallet signer" differ most. (FIPS 205, by contrast, *forbids* floating-point arithmetic in SLH-DSA implementations.)
- **Variable signature length:** nominal 666/1,280 B, maxima differ by source (690/1,330 B reference buffer; 752/1,462 B per liboqs metadata). A consensus rule must pick and enforce a maximum — see `standards.md`.

### SLH-DSA (FIPS 205) — hash-based

- **Assumption risk:** lowest of the three — security reduces to hash-function properties. No lattice cryptanalysis exposure.
- **Cost risk:** signatures 7,856–49,856 B and slow signing (especially "s" sets). On Bitcoin terms this is a fee and block-space problem, not a security problem.
- **Implementation risk:** comparatively boring — hashes, no secrets leaking through sampling. The failure mode is performance, not key recovery.

### Hybrid / transitional constructions

- **Risk:** roughly the *union* of both schemes' implementation risks and the *sum* of both sizes. Sound during a transition if both are implemented well; the worst option if either is implemented carelessly.

### Output-type risk (independent of scheme choice)

- **Long exposure** (BIP 360): P2PK, P2MS, reused keys, and P2TR are exposed *now*, before any CRQC exists. P2MR removes the key path but does not by itself add PQC signatures.
- **Short exposure** (BIP 360; Aggarwal et al. "unprocessed transactions"): pubkey revealed in mempool at spend time. Only PQC signatures (or hash-based one-time constructions) address this.
- **xpub/descriptor leakage:** extended public keys published for watch-only wallets are quantum-vulnerable key material (BIP 360 glossary).

## What "weakness to come" means concretely for this lab

1. Lattice cryptanalysis advances shrink ML-DSA/FN-DSA margins — track parameter-set security categories, not just sizes.
2. Side-channel research against Falcon signing is active; any Bitcoin design adopting FN-DSA needs a constant-time, fault-resistant signer story.
3. Quantum resource estimates for ECDLP have improved by orders of magnitude before (Roetteler 2017 → later circuit work). Treat today's logical-qubit counts as upper bounds that history says will fall.
4. Hash-based designs (SLH-DSA, and hash-puzzle constructions like the ones in `research/pqb-fireblocks.md`) trade these risks for size/performance costs that must be measured, not waved at.

Sources: FIPS 204, FIPS 205, Falcon Round-3 specification, Roetteler et al. arXiv:1706.06752, Aggarwal et al. arXiv:1710.10377, BIP 341, BIP 360. Full citations in `sources.md`.
