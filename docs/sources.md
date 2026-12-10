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
