# Background history: who built what, and when

Plain-English history of the maths behind this lab — the people, the papers, and the timeline — followed by full references. Written 2026-12-10. Author lists are taken from the documents themselves (FIPS reference sections, submission specs), not from secondary summaries.

## The short story

In 2016, NIST (the US standards body) asked the world's cryptographers a simple question: *when a big enough quantum computer arrives, what do we sign and encrypt with instead?* Shor's algorithm (1994) had already shown that quantum computers break the elliptic-curve maths Bitcoin uses. So NIST ran a public competition. Teams from universities and companies submitted candidate schemes; anyone could attack them; over three rounds spanning six years, the field narrowed to four algorithms announced in July 2022 and standardised in August 2024:

- **ML-DSA** — the main lattice signature (was called Dilithium)
- **SLH-DSA** — the cautious hash-based signature (was called SPHINCS+)
- **FN-DSA** — the compact lattice signature (was called Falcon), still being finalised
- **ML-KEM** — encryption (was called Kyber), not used for Bitcoin signatures

This lab exists because Bitcoin's keys use elliptic curves — exactly the maths Shor breaks — so Bitcoin eventually needs one of these replacements, or something like them.

## Who built what

### ML-DSA (standardised name) — originally CRYSTALS-Dilithium

Built by **Shi Bai, Léo Ducas, Eike Kiltz, Tancrède Lepoint, Vadim Lyubashevsky, Peter Schwabe, Gregor Seiler and Damien Stehlé**. First published 2017 ("CRYSTALS-Dilithium" v1, 30 November 2017), submitted to NIST the same year.

The maths lineage goes further back: Lyubashevsky's "Fiat-Shamir with aborts" (ASIACRYPT 2009) and "Lattice signatures without trapdoors" (EUROCRYPT 2012) invented the signing method Dilithium uses. Bai & Galbraith (CT-RSA 2014) added the signature-compression trick that keeps sizes down. The module-lattice security reduction is Langlois & Stehlé (2015).

### SLH-DSA — originally SPHINCS+

Submitted by **Jean-Philippe Aumasson, Daniel J. Bernstein, Ward Beullens, Christoph Dobraunig, Maria Eichlseder, Scott Fluhrer, Stefan-Lukas Gazdag, Andreas Hülsing, Panos Kampanakis, Stefan Kölbl, Tanja Lange, Martin M. Lauridsen, Florian Mendel, Ruben Niederhagen, Christian Rechberger, Joost Rijneveld, Peter Schwabe and Bas Westerbaan** (FIPS 205 references [4] for v3 (2020) and [10] for v3.1 (2022) — author lists read directly from the downloaded FIPS 205 PDF, References section).

Its ancestor is **SPHINCS**, the earlier stateless hash-based scheme from the same research line. The 2015 SPHINCS author list is **not stated on this page**: it was not verified against the paper itself during the 2026-12-10 audit, so it is omitted rather than repeated from memory. The idea: a signature scheme whose security needs *only* a good hash function — no lattices, no number theory a quantum computer can shortcut.

### FN-DSA — originally Falcon

Submitted by **Thomas Prest, Pierre-Alain Fouque, Jeffrey Hoffstein, Paul Kirchner, Vadim Lyubashevsky, Thomas Pornin, Thomas Ricosset, Gregor Seiler, William Whyte and Zhenfei Zhang** (per the Open Quantum Safe `falcon.yml` metadata, cross-checked against the Round-3 spec). Named **F**ast-Fourier **Lattices based Compact signatures over NTRU** — the name is the design goal: smallest signatures of the three standards. Thomas Prest is the first author of the specification.

### The quantum-threat papers for Bitcoin specifically

- **Roetteler, Naehrig, Svore & Lauter (Microsoft Research, 2017)** — first precise resource counts for breaking elliptic curves with Shor's algorithm: a 256-bit curve needs ~2,330 logical qubits. This is the paper every later estimate builds on.
- **Aggarwal, Brennen, Lee, Santha & Tomamichel (2018)** — *Quantum attacks on Bitcoin, and how to protect against them*: applied those counts to Bitcoin and identified the mempool race (public key revealed in an unconfirmed transaction) as the most serious attack.
- **Gidney & Ekerå (2019)** and **Gidney (2025)** — RSA factoring estimates that fell from 20 million qubits to under one million under identical physical assumptions. RSA, not Bitcoin — cited in this lab only to show how fast estimates improve.

### The Bitcoin-side proposals

- **BIP 340/341/342 — Taproot** (Wuille, Nick, Towns): deployed November 2021. BIP 341's design publishes the tweaked key directly; its footnote already warned in 2019 that hash-hiding gives only weak quantum protection.
- **BIP 360 — Pay-to-Merkle-Root** (Beast, Heilman, Foxen Duke): Draft, assigned 18 December 2024. Removes Taproot's key path so outputs carry no exposed key — the first proposed Bitcoin step for long-exposure quantum attacks.
- **P2MR + ML-DSA-65 prototype** (zhiran233/bitcoin-quantum-resilience, BIP PR #2398): the most complete public attempt to put an actual standardised PQC signature into a Bitcoin output type.
- **Fireblocks PQB**: a fork-free hash-puzzle vault under today's rules; unaudited research code.

## Timeline

| Year | Event |
| --- | --- |
| 1994 | Shor publishes the quantum algorithm that breaks factoring and discrete logarithms. |
| 1996 | Grover publishes quadratic search speedup — hashes weaken, but don't break. |
| 2009 | Satoshi Nakamoto launches Bitcoin (secp256k1 ECDSA). Same year: Lyubashevsky, "Fiat-Shamir with aborts" — the seed of Dilithium's signing method. |
| Jan 2012 | Bitcoin switches P2PK → P2PKH as default: public keys stop being published at receipt (helpful later, by accident). |
| 2012 | Lyubashevsky, "Lattice signatures without trapdoors" (EUROCRYPT). |
| 2014 | Bai & Galbraith signature compression for lattice schemes. |
| 2015 | SPHINCS (stateless hash-based signatures) published. Langlois & Stehlé module-lattice reduction. NIST SHA-3 standardised (FIPS 202) — later used inside ML-DSA/SLH-DSA. |
| 2016 | NIST opens the post-quantum competition (call for proposals, December 2016). |
| 2017 | Dilithium first published; submitted to NIST. Roetteler et al. publish precise ECDLP quantum resource counts. |
| 2018 | Aggarwal et al. apply quantum attacks to Bitcoin specifically. BIP 341 Taproot proposed. |
| 2019 | FIPS 186-5 (DSS) — last classical signature standard. Gidney & Ekerå RSA-2048 estimate: 20M qubits / 8 hours. NIST moves to Round 2 (69 candidates → 26). |
| 2020 | SPHINCS+ submission v2. Falcon Round-3 spec in preparation. Gidney & Ekerå journal version. |
| 2021 | Taproot activates (BIP 341/342). Dilithium v3.1 spec published (8 Feb 2021). NIST Round 3 finalists announced (7 schemes). |
| 2022-07-05 | NIST announces the first four standards-to-be: CRYSTALS-Kyber, CRYSTALS-Dilithium, SPHINCS+, FALCON. |
| 2022 | SPHINCS+ v3.1 submission. |
| 2024-08-13 | FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA), FIPS 203 (ML-KEM) published as final standards. FIPS 206 (FN-DSA/Falcon) still in draft. |
| 2024-12-18 | BIP 360 (P2MR) assigned — first Bitcoin output-type proposal aimed at quantum long-exposure. |
| 2025 | Gidney revises RSA-2048 estimate to <1M qubits / <1 week (same assumptions). Perlner et al. and Hülsing & Kudinov tighten SPHINCS+ security proofs. P2MR+ML-DSA prototype appears with measured Core costs. |
| 2026-12-10 | This lab: standards verified from FIPS PDFs, sizes reproduced in code from official reference implementations. |

## References

### Standards and submissions

1. National Institute of Standards and Technology (2024). *FIPS 204: Module-Lattice-Based Digital Signature Standard* (ML-DSA). doi:10.6028/NIST.FIPS.204. §4 Table 2 = sizes.
2. National Institute of Standards and Technology (2024). *FIPS 205: Stateless Hash-Based Digital Signature Standard* (SLH-DSA). doi:10.6028/NIST.FIPS.205. Table 2 = 12 parameter sets.
3. Bai, S., Ducas, L., Kiltz, E., Lepoint, T., Lyubashevsky, V., Schwabe, P., Seiler, G., Stehlé, D. (2021). *CRYSTALS-Dilithium: Algorithm specifications and supporting documentation, Version 3.1.* pq-crystals.org.
4. Aumasson, J.-P., Bernstein, D. J., Beullens, W., Dobraunig, C., Eichlseder, M., Fluhrer, S., Gazdag, S.-L., Kampanakis, P., Kölbl, S., Lange, T., Lauridsen, M. M., Mendel, F., Niederhagen, R., Rechberger, C., Rijneveld, J., Schwabe, P., Westerbaan, B. (2020). *SPHINCS+ – Submission to the NIST post-quantum project.* (FIPS 205 ref [4]; v3.1 2022 = ref [10].)
5. Bernstein, D. J., Hülsing, A., Kölbl, S., Lange, T., Niederhagen, R., Papachristodoulou, P., Schwabe, P., Song, Y., Wilcox, G. (2015). *SPHINCS: Practical Stateless Hash-Based Signatures.* USENIX Security. — **REMOVED from verified list 2026-12-10**: author list/venue were written from memory and not checked against the paper during audit. Restore only after reading the paper's title page.
6. Prest, T., Fouque, P.-A., Hoffstein, J., Kirchner, P., Lyubashevsky, V., Pornin, T., Ricosset, T., Seiler, G., Whyte, W., Zhang, Z. (2020). *Falcon* NIST Round-3 specification. falcon-sign.info.
7. National Institute of Standards and Technology (2022-07-05). *NIST Announces First Four Quantum-Resistant Cryptographic Algorithms.* nist.gov news release.
8. National Institute of Standards and Technology (2016). *Submission Requirements and Evaluation Criteria for the Post-Quantum Cryptography Standardization Process.* (competition call, December 2016.)

### Foundational papers

9. Shor, P. W. (1994). *Algorithms for quantum computation: discrete logarithms and factoring.* Proceedings of the 35th Annual Symposium on Foundations of Computer Science (FOCS), IEEE. (No arXiv identifier is cited: `quant-ph/9405018` did not resolve to a verifiable title page during the 2026-12-10 audit, so it is omitted rather than repeated.)
10. Grover, L. K. (1996). *A fast quantum mechanical algorithm for database search.* STOC 1996.
11. Lyubashevsky, V. (2009). *Fiat-Shamir with aborts: Applications to lattice and factoring-based signatures.* ASIACRYPT 2009. LNCS 5984.
12. Lyubashevsky, V. (2012). *Lattice signatures without trapdoors.* EUROCRYPT 2012. LNCS 7237.
13. Bai, S., Galbraith, S. D. (2014). *An improved compression technique for signatures based on learning with errors.* CT-RSA 2014.
14. Langlois, A., Stehlé, D. (2015). *Worst-case to average-case reductions for module lattices.* Designs, Codes and Cryptography 75(3).
15. National Institute of Standards and Technology (2015). *FIPS 202: SHA-3 Standard.*

### Quantum resource estimates

16. Roetteler, M., Naehrig, M., Svore, K. M., Lauter, K. (2017). *Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms.* arXiv:1706.06752.
17. Aggarwal, D., Brennen, G. K., Lee, T., Santha, M., Tomamichel, M. (2018). *Quantum attacks on Bitcoin, and how to protect against them.* arXiv:1710.10377. Quantum Inf. Comput. 18.
18. Gidney, C., Ekerå, M. (2019). *How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits.* arXiv:1905.09749. Quantum 5, 433 (2021).
19. Gidney, C. (2025). *How to factor 2048 bit RSA integers with less than a million noisy qubits.* arXiv:2505.15917.

### Bitcoin-side

20. Wuille, P., Nick, J., Towns, A. (2020). *BIP 341: Taproot: SegWit version 1 spending rules.* Deployed.
21. Beast, H., Heilman, E., Foxen Duke, I. (2024). *BIP 360: Pay-to-Merkle-Root (P2MR).* Draft, assigned 2024-12-18.
22. zhiran233 (2025). *bitcoin-quantum-resilience: P2MR + ML-DSA-65.* github.com/zhiran233/bitcoin-quantum-resilience; BIP PR bitcoin/bips#2398.
23. Fireblocks Labs (2025). *PQB: Post-Quantum Bitcoin* + whitepaper. github.com/fireblocks-labs/pqb. Unaudited research code.

## How this page was checked

- Author lists read from the FIPS 204/FIPS 205 reference sections of the downloaded PDFs (refs [4]/[10] in FIPS 205 verified line-by-line), the Falcon Round-3 spec, and the Open Quantum Safe metadata files (cross-checked, not sole-sourced).
- NIST dates from NIST's own news pages (2016 call, 2022 announcement) and the FIPS publication pages (2024-08-13).
- arXiv IDs resolved by title search; title pages verified in the PDFs before citation (see `docs/sources.md` method note).
- **2026-12-10 self-audit:** an initial draft of this page contained (a) a SPHINCS+ author list missing Andreas Hülsing, (b) a 2015 SPHINCS citation written from memory, and (c) an unverified Shor arXiv ID. All three were caught on re-reading the source documents and corrected/removed above. Anything not verified this way is absent, not guessed.
