# Progress log — follow along

Public build log for `bitcoin-pqc-lab`. Newest first. Every entry links its evidence; unverified items say so.

---

## 2026-12-11 — Paper: classical curve bumps vs quantum claims

- **Shipped:** `docs/bk-curves-and-classical-break-claims.md` — bk383/bk511 + SHRINCS + Tripwire drafts verified from primaries, parameters independently rechecked in pure Python, libbkcurves benched locally (M4: bk383 2.59× under weight; bk511 asm 4.39× over its 195 ceiling — budget claim conditional, as the draft concedes), Delving 3338 fetched (186 posts), BN254 post tested (k=12→3,048-bit ✓; $/power unverified; classical≠quantum), Lightning screenshot unverified. Discussion entry added.

## 2026-12-10 (late) — Position paper: rewrite or patch?

- **Shipped:** `docs/rewrite-or-patch.md` — labelled lab position: no fresh AI/quantum rewrite of Bitcoin Core. Patch the lock, don't demolish the house. Quantum breaks signatures, not UTXO/PoW/networking; a rewrite risks consensus bugs and chain loss; staged P2MR/PQC steps keep the proven foundation. Linked from INDEX + FAQ so first-time readers get it in one page.

## 2026-12-10 (late) — Satoshi vision deep dive

- **Shipped:** `docs/satoshi-vision.md` — original vision quoted section-by-section from the 2008 paper (§1, §2, §6, §7, §10, §12), broken down into six pillars with a “what it means for the future” test for any migration (no new trusted party; direct ownership proof; retire/never publish exposed keys; ordinary transactions stay usable; fresh unlinkable keys; opt-in node-enforced adoption with lost coins decided explicitly).
- **Visual:** `assets/satoshi-vision.svg` (XML-validated), linked from INDEX, TOUR and README.
- **Honesty note:** the paper predates quantum-threat migration debates; the page separates verified quotes from labelled lab inference.

---

## 2026-12-10 (evening) — Public launch batch

- **Shipped:** FAQ for public readers, signatures-vs-KEM explainer, SQIsign measured from its own spec (200–406 B signatures — smallest in the field, ~100× slower signing, fresh cryptanalysis flagged by the spec itself), the "case against premature migration" filed as attributed argument, 3 diagrams (exposure map, migration path, signature sizes).
- **Verified:** 3 SVGs hand-built and XML-validated (no AI-rendered text); SQIsign Table 1/2 read from spec v3.0 PDF page 4.
- **Commit:** `3dd68b4` · [Repo](https://github.com/Eskyee/bitcoin-pqc-lab)

## 2026-12-10 — Index + fee economics + other candidates

- **Shipped:** `INDEX.md` public reading path; fee-economics translation (a full block holds ~20–625 PQC inputs vs ~14,500 classical — assumptions stated); survey of code-based/multivariate/isogeny candidates with no unmeasured sizes asserted.
- **Commit:** `d5641f9`

## 2026-12-10 — Deep dives batch 2

- **Shipped:** NIST competition 2016–2024 (round counts labelled unverified — pages 404'd); scheme maths/strengths/weaknesses with full benchmark table; Taproot-vs-P2MR deep dive.
- **Commit:** `0083278`

## 2026-12-10 — Loose ends closed, honestly

- **Verified:** NIST IR 8547 final (Oct 2026) — deprecate after 2030, disallow after 2035. Read directly.
- **Held open:** CNSA 2.0 dates — NSA pages blocked from this environment; labelled "BIP 360's claim" until someone reads the fact sheet.
- **Updated:** mempool-race table with Hän er et al. Sep 2026 (1,462 logical qubits, ~40M Toffoli, ~26 days trapped-ion) — gates fell ~3×, threshold still unmet.
- **Commit:** `c95a75d`

## 2026-12-10 — M2 batch: benchmarks, race, inventory script, decision paper

- **Measured (#5):** Apple M4 — ML-DSA sign 0.11–0.21 ms / verify 0.03–0.07 ms; SLH-DSA "s" sign ~278–440 ms; Falcon verify ~0.012–0.022 ms. Verdict: verify is never the bottleneck; bytes are.
- **Written (#7):** mempool-race thresholds from primary estimates.
- **Scripted (#4):** coin-inventory classifier, tested on synthetic data. **Full-chain run still pending** — needs a synced node; no counts asserted until then. Issue #4 stays open for contributors.
- **Drafted (#8):** migration decision paper (marked draft; #4-dependent claims flagged).
- **Commit:** `d3779ae`

## 2026-12-10 — Improvements: history, verify rule, open invitation

- **Shipped:** background history + references (builders, papers, timeline 1994–2026); Bitcoin key history v0.1→today; verify-before-trusting made the repo's first principle *and* a standing directive; CONTRIBUTING rewritten (any dev/AI welcome, no paperwork); GitHub discussions + topics enabled; AI invitation page + announcement.
- **Self-audit caught:** SPHINCS+ author list missing Hülsing (fixed); 2015 SPHINCS citation from memory (removed); Shor arXiv ID unverified (removed).
- **Commits:** `1e62a17`, `43b12f8`, `81a933b`, `7308a94`, `788218c`

## 2026-12-10 — Sizes reproduced in code (#6 closed)

- Generated real keys with official implementations: ML-DSA exact (FIPS 204), SLH-DSA exact (FIPS 205 via SPHINCS+ reference C), Falcon public keys exact + variable-length signatures documented (666 vs 690 vs 752 B trap explained).
- Junk PyPI stub (`sphincs_plus`) uninstalled and documented; only official sources used.
- **Commit:** `ab5a708`

## 2026-12-10 — M1 evidence baseline (#1, #2, #3 closed)

- NIST sizes from FIPS PDFs (Table 2s extracted); threat model sourced (Roetteler 2017, Aggarwal 2018, Gidney 2025 method-note); Taproot resolved — P2TR is long-exposure vulnerable (BIP 341 + BIP 360).
- Two guessed arXiv IDs resolved to unrelated papers — caught by title-page checks, discarded, method written into `docs/sources.md`.
- **Commit:** `5462c07`

## 2026-12-10 — Repo created

- Public MIT repo `Eskyee/bitcoin-pqc-lab` created via `gh`; local workspace at `~/Documents/Apps im building/bitcoin-pqc-lab`; scaffolding pushed.
- **Commit:** `c176b9a`

---

## Open threads (come and grab one)

| # | Task | Status |
|---|---|---|
| #4 | Coin inventory full-chain run | Script ready; needs synced node. Biggest open win. |
| — | CNSA 2.0 date verification | Needs NSA fact-sheet read (blocked here). |
| — | SQIsign local timing run | Spec numbers verified; local measurement pending. |
| — | Post-2017 ECDLP circuits beyond Hän er et al. | Race table current to Sep 2026; keep updating. |

**Coming next (weekly):** Thursday share posts in [Discussions](https://github.com/Eskyee/bitcoin-pqc-lab/discussions). Star/watch to follow.
