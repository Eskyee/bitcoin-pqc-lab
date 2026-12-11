# Sources

Primary sources only. Every quantitative claim in this repository should trace to a row below (or be labelled an estimate with its method). Social posts, forum threads, and secondary summaries are **not** evidence and are filed separately in `research/community-discussion.md` as attributed opinion.

Checked 2026-12-10.

## Standards

| ID | Document | Used for | Status |
| --- | --- | --- | --- |
| FIPS 204 | NIST FIPS 204, *Module-Lattice-Based Digital Signature Standard* (ML-DSA), 2024-08-13. §4 Table 2. | ML-DSA key/signature sizes, categories 2/3/5 | Final |
| FIPS 205 | NIST FIPS 205, *Stateless Hash-Based Digital Signature Standard* (SLH-DSA), 2024-08-13. Table 2. | SLH-DSA sizes (12 parameter sets), categories 1/3/5 | Final |
| Falcon R3 spec | Prest et al., *Falcon* NIST PQC Round-3 submission specification (falcon-sign.info), §5 parameters + §9 benchmarks. | FN-DSA sizes 897/1,793 B keys; 666/1,280 B nominal signatures | Draft — FIPS 206 not final at checking |
| Falcon ref impl | NIST Round-3 reference implementation `api.h` (`CRYPTO_BYTES` 690/1,330) | Maximum signature buffer sizes | Reference code |
| liboqs `falcon.yml` | Open Quantum Safe project metadata | Cross-check only: 752/1,462 B maximum lengths | Secondary — records maxima, not nominal |

## Bitcoin protocol

| ID | Document | Used for |
| --- | --- | --- |
| BIP 340 | Schnorr signatures for secp256k1 | 64 B signature / 32 B key baseline |
| BIP 341 | Taproot (Wuilles, Nick, Towns) — deployed | P2TR construction `Q = P + hash(P‖m)G`; rationale footnote on hash-hiding vs quantum protection |
| BIP 360 | Pay-to-Merkle-Root (Beast, Heilman, Foxen Duke), Draft, assigned 2024-12-18 | Long vs short exposure definitions; per-type vulnerability table; P2MR design; CNSA 2.0 / NIST IR 8547 context |

## Quantum resource estimates

| ID | Paper | Used for |
| --- | --- | --- |
| Roetteler 2017 | Roetteler, Naehrig, Svore & Lauter, *Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms*, arXiv:1706.06752 | 9n + 2⌈log2 n⌉ + 10 logical qubits; P-256: 2,330 qubits, ~1.26×10^11 Toffoli; ECC cheaper than RSA at matched classical strength |
| Aggarwal 2018 | Aggarwal, Brennen, Lee, Santha & Tomamichel, *Quantum attacks on Bitcoin, and how to protect against them*, arXiv:1710.10377 | Bitcoin numbers (2,334 logical qubits, 1.28×10^11 Toffoli); exposure scenario taxonomy; mempool race as most serious attack; Grover mining analysis |
| Gidney+Ekerå 2019 | *How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits*, arXiv:1905.09749 | Baseline RSA estimate (methodology comparison only — not transferred to ECC) |
| Litinski 2023 | Litinski, *How to compute a 256-bit elliptic curve private key with only 50 million Toffoli gates*, arXiv:2306.08585 | ~44M+ Toffoli/key-instance; 3,000 logical/instance; headline 6,000 modules×1,152 phys (≈6.9M) @10µs non-local FBQC → 1 key/10 min (model); 2D-local → 38h |
| Schrottenloher 2026 (+Babbush 2026) | Schrottenloher, *Optimized Point Addition Circuits for Elliptic Curve Discrete Logarithms*, arXiv:2606.02235 | secp256k1 full Shor: 1,208q/2^26.11 space-opt, 1,462q/2^25.78 gate-opt (125M→58–72M Toffoli); Babbush [2]: 1,191q/2^26.27, 1,441q/2^25.94 — circuits undisclosed/ZK, reported not reproduced |
| Gidney 2025 | *How to factor 2048 bit RSA integers with less than a million noisy qubits*, arXiv:2505.15917 | Estimate movement under identical physical assumptions; RSA only, cited for method |

## Existing implementations / proposals surveyed

| ID | Project | What it is | Evidence status |
| --- | --- | --- | --- |
| BIP 360 P2MR | bitcoin/bips (Draft BIP) | Removes Taproot key path; script-tree output, witness v2 `bc1z` | Specification, not deployed |
| zhiran233/bitcoin-quantum-resilience | GitHub repo + bitcoindev discussion + BIP PR #2398 | P2MR (leaf `0xc4`) + ML-DSA-65 (3,309 B sigs); Python/Rust + patched-Core regtest prototype with measured Core costs | Prototype — results in repo's own reports; treat repo measurements as claims to reproduce, issue #5/#6 |
| fireblocks-labs/pqb | Fireblocks Labs PQB + whitepaper | Hash-based one-time-signature vault usable under today's rules; 4,696 B script, hybrid ECDSA, GPU-solved hash puzzles (Binohash/QSB lineage) | Unaudited research code per its own SECURITY.md warning — see `research/pqb-fireblocks.md` |
| cryptoquick/libbitcoinpqc | C library | ML-DSA-44 + SLH-DSA-SHA2-128s + BIP 340 primitives; explicitly *not* BIP 360 | Primitive library; sizes match FIPS tables (1,312/2,560/2,420 and 32/64/7,856) |

## Method note

arXiv identifiers in this repository were resolved by title search against the arXiv API and the title page of each PDF was checked before citation. Two initially-guessed identifiers (1712.05501, 1712.07278) resolved to unrelated mathematics papers and were discarded. Any future addition follows the same rule: find by title, open page 1, confirm authors/title, then cite.

## Classical-bump draft pack + Delving 3338 (checked 2026-12-11)

| ID | Document | Used for | Status |
| --- | --- | --- | --- |
| bk-curves draft | Brandon Black, *bk383 and bk511 Elliptic Curves*, draft BIP (`rbitcoin-org/bips`, branch `bk-tapscript` / `rbtc/pq-outline`) | Curve parameters, selection rule, parity-bit encoding, security table | Draft proposal — parameters lab-rechecked 2026-12-11 |
| bk-schnorr draft | Brandon Black, *Schnorr Signatures over bk383 and bk511*, draft BIP (same repo) | Full-point Schnorr, full-width hashing rationale, 2^128 collision caveat | Draft proposal |
| bk-tapscript draft | Brandon Black, *bk383 and bk511 Public Keys in Tapscript*, draft BIP (same repo) | Weights 147/195, validation-budget goals/caveats, 49-byte residual case | Draft proposal — weights machine-conditional |
| libbkcurves | `rbitcoin-org/libbkcurves` @ `068619a` (libsecp256k1 port) + local `bk/bench.sh` run (Apple M4, clang, tests passed) | bk383 2.59× / bk511 asm 4.39× vs secp256k1 parse+verify | Lab-measured 2026-12-11; see paper §A3 |
| CHECKSHRINCS draft | Brandon Black, *OP_CHECKSHRINCS: SHRINCS Signatures in Tapscript*, draft BIP (same repo) | Opcodes 0xd2–0xd4, 49-byte keys, 548–5,778 B sigs, weight 500 provisional | Draft proposal |
| SHRINCS spec | conduition, Heilman, Kudinov, Kurbatov, Nick, remix7531 — *SHRINCS: A Compact Hash-Based Signature Scheme* v0.2.0 (`SHRINCS/bips`, pinned `7bfbd44`) | Stateful FXMSS + stateless SLH-DSA-like fallback, category-1 target, sizes | Draft spec, fetched 2026-12-11. bitcoin/bips#2407 pin did NOT resolve via API — unverified link |
| Tripwire draft | Brandon Black, *OP_TRIPWIRE: Opt-in Disabling of Broken Key Types in Tapscript*, draft BIP (`rbtc/pq-outline`) | Opt-in dead-key semantics, NUMS trip outputs, non-confiscation rationale | Draft proposal |
| Delving 3338 | AntoineP et al., *Design for a Bitcoin cryptography upgrade*, Delving Bitcoin topic 3338 (186 posts fetched) | P2MR+SHRINCS+P-521 design, Tripwire expectation, objections (proof demand, nonce bias, confiscation) | Forum proposal/discussion — attributed, not consensus |

Social posts (EV_Trapper BN254 thread, DocumentingBTC Lightning screenshot) are **not** in this table by design: filed in `research/community-discussion.md` / tested in `docs/bk-curves-and-classical-break-claims.md` §A6–A7 with unverified figures labelled.

## AI-lab claims and pairing-target cryptanalysis (checked 2026-12-11)

| ID | Document | Used for | Status |
| --- | --- | --- | --- |
| Anthropic + OpenAI statement | [Joint statement on recent advances in cryptography](https://www.anthropic.com/news/joint-statement-cryptography), 2026-12-05 | What the labs actually disclosed; no named algorithms, methods or immediate public threat | Primary announcement; not a technical attack disclosure |
| US joint statement | [ONCD/NSA/CISA statement on recent advances](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities), 2026-12-02 | Official “no immediate and widespread threat” assessment | Primary policy statement; not a cryptanalytic proof |
| MORFMOD report | EVTRAPPER, [*BN254 Target-Field Cryptanalysis and the Mathematical Separation of secp256k1*](https://evtrapper.com/pairbasedcurves), 2026-12-10 | BN254 conditional scores; physical-resource scenario; exact secp256k1 embedding degree | Author-published study; limited arithmetic lab-reproduced with one explicit certificate correction; back-channel attribution and full submissions unverified |
| exTNFS | Kim & Barbulescu, [*Extended Tower Number Field Sieve*](https://eprint.iacr.org/2015/1027), 2015/CRYPTO 2016 | Prior art for extension-field discrete logs and degrees 6/12 | Peer-reviewed publication |
| Twisted Towers | Gautam Botrel, [*Fully Costed Special Tower NFS Attacks on BLS12-381 and BN254*](https://eprint.iacr.org/2026/2831), revised 2026-12-02 | Conditional 2^95.4 / 2^120.4 instruction estimates and unpriced-memory caveats | Preprint; no full-size run; hypotheses and scaling premises remain |
| Ethereum BN254 warning | Drake & Sanso, [*A security warning about the BN254 curve*](https://blog.ethereum.org/2026/12/06/bn254-security-warning), 2026-12-06 | Affected proof-system guidance; ordinary wallets and Ethereum L1 distinguished | Primary security advisory |
| Pairing verification script | [`research/verify-pairing-claims.py`](../research/verify-pairing-claims.py) | Exact k arithmetic, corrected Lucas certificates, score delta, cost-scenario reconstruction | Lab-executed arithmetic only; not a full attack or benchmark replay |
