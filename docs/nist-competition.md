# Deep dive: the NIST post-quantum competition (2016–2024)

How the standards Bitcoin might one day use were chosen — round by round, with what is verified and what is labelled. Written 2026-12-10.

## Why a competition at all

Shor's algorithm (1994) breaks factoring and discrete logarithms — the two problems under RSA and elliptic-curve cryptography. NIST's reasoning, stated in its own announcements: standards should be chosen *before* the threat arrives, by open public cryptanalysis, not after. In December 2016 NIST called for submissions (verified: the 2022 announcement itself links "in 2016 NIST called upon the world's cryptographers").

Security categories were defined up front: category 1 must be at least as hard as breaking AES-128, category 2 as SHA-256 collision, category 3 as AES-192, category 4 as SHA-384 collision, category 5 as AES-256. (This is the FIPS 204/205 framing used in `docs/standards.md` — the categories are benchmarks against symmetric primitives, not bit-security claims.)

## The rounds — what this lab can state verified

| Stage | Date | What happened | Verification |
| --- | --- | --- | --- |
| Call for proposals | Dec 2016 | NIST invites the world to submit PQC schemes | NIST 2022 announcement links the 2016 call |
| Round 1 | 2017 | Submissions received (Dilithium, SPHINCS+ among them — both first published/submitted 2017 per their specs) | Submission specs (FIPS 204 ref [6]; FIPS 205 refs [4]/[10]) |
| Round 2 | 2019 | Field narrows; candidates revised | **Counts not asserted here**: NIST news pages for round transitions did not resolve during checking (2026-12-10); this lab does not quote "69 → 26" style figures from memory |
| Round 3 | 2020–2022 | Finalists refined; Falcon spec v2020-14 era | Falcon Round-3 submission zip (local copy used for #6) |
| Selection announced | 2022-07-05 | First four algorithms chosen: CRYSTALS-Kyber (KEM), CRYSTALS-Dilithium, SPHINCS+, Falcon | NIST news release, read directly: "based on structured lattices and hash functions… two families of math problems that could resist a quantum computer's assault" |
| Standards final (3 of 4) | 2024-08-13 | FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA) published | CSRC publication pages (read) |
| FIPS 206 (FN-DSA/Falcon) | still draft at checking | Expected after the other three | CSRC `/pubs/fips/206/final` returns 404 — a checkable absence, stated as such |

Why two signature families (lattices *and* hashes)? The 2022 announcement says it plainly: NIST wanted "more than one algorithm for each use case in the event one proves vulnerable." That design decision is the direct ancestor of this lab's scheme comparison: ML-DSA/FN-DSA (lattices, compact-ish) vs SLH-DSA (hashes, conservative, bulky).

## Renaming: submission name → standard name

| Submission | Standard | FIPS |
| --- | --- | --- |
| CRYSTALS-Dilithium | ML-DSA | 204 |
| SPHINCS+ | SLH-DSA | 205 |
| Falcon | FN-DSA | 206 (draft) |
| CRYSTALS-Kyber | ML-KEM | 203 |

Most secondary-source errors this lab has caught (wrong sizes, wrong categories) come from mixing pre-standardisation documents with FIPS documents. When in doubt: FIPS number wins.

## What the competition got right (and its limits for Bitcoin)

- **Open cryptanalysis worked as intended.** Parameter sets were revised across rounds in response to attacks and analysis — the SPHINCS+ v3→v3.1 changes and Dilithium v3.0→v3.1 are documented in the FIPS appendices ("Differences from the submission").
- **Diversity was deliberate.** If lattice assumptions fall, SLH-DSA stands. Bitcoin migration design should preserve that hedge rather than betting everything on one family (`docs/decision-paper.md`).
- **The competition optimised for general IT, not blockchains.** Sizes that are fine for TLS certificates (2–50 KB signatures) are punishing when every node stores them forever. NIST categories say nothing about fee markets or UTXO growth — that translation layer is this lab's job (see `docs/standards.md` §"Why the sizes matter").

## Open verification items (labelled, not hidden)

1. Round 1/2 candidate counts and dates — NIST CSRC project pages should state them; the specific news URLs tried 404'd. Add only after a page is opened successfully.
2. CNSA 2.0 mandate dates — see `research/community-discussion.md` (IR 8547 verified; CNSA held open).
3. FIPS 206 final publication date — check `/pubs/fips/206/final` until it stops 404ing.

Sources: NIST 2022 announcement (nist.gov, read 2026-12-10); FIPS 204/205 publication pages and PDFs; Falcon Round-3 submission; `docs/sources.md`.
