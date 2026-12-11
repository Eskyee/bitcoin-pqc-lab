# Beyond the big three: other NIST signature candidates

Written 2026-12-10. Scope: the additional signature schemes NATO/NIST considered after selecting ML-DSA, SLH-DSA and FN-DSA — what families they belong to, what they assume, and why none is in this lab's core comparison *yet*. Assumption/family lines are taken from the Open Quantum Safe library's algorithm metadata (github.com/open-quantum-safe/liboqs `docs/algorithms/sig/*.yml`), which mirrors each team's submission. Sizes are **not** reproduced here — these are surveys, and per the house rule, unmeasured numbers don't go in tables.

## The families

### Code-based (syndrome decoding)

- **CROSS** — restricted syndrome decoding on random codes (liboqs metadata, verbatim family).
- **SDitH** — syndrome decoding for random linear codes.
- **FAEST** — syndrome decoding in the random-code model *plus AES* (liboqs metadata): FAEST is notable as AES-based (the "AES-NI-friendly" design point), trading lattice-style algebra for symmetric-crypto-only assumptions with different performance characteristics.

Code-based crypto is old (McEliece, 1978) and rests on decoding-random-codes hardness — a completely different assumption from lattices, which is precisely its hedge value. Costs typically appear as larger keys/signatures; exact Bitcoin-relevant numbers await measurement.

### Multivariate (oil-and-vinegar family)

- **UOV** — the original oil-and-vinegar scheme (1988 lineage), long-standing multivariate candidate.
- **MAYO** — a UOV-variant design aimed at smaller signatures through a compact construction.
- **SNOVA** — UOV-family with a different algebraic presentation.
- **QR-UOV** — UOV variant (liboqs: "QR-UOV").

Multivariate quadratic systems are NP-hard in general and have decades of cryptanalysis behind them. The family's historical risk is parameter-setting under attack progress (several multivariate schemes have fallen to improved attacks over the years — a general statement about the family, not a claim about these specific parameter sets, which this lab has not audited).

### Hash-based, alternative

- **MQOM** — multivariate-quadratic-flavoured signature built for efficiency (liboqs metadata lists its assumption as solving multivariate quadratic problems). Included here because the name collides with the multivariate family in catalogues; its design point is described by its team as minimising signature size.

### Isogeny-based

- **SQIsign** — supersingular-isogeny signatures (liboqs: "hardness of the supersingular endomorphism ring problem"). Famous for the *smallest* signatures in the entire PQC signature field — and correspondingly slow signing/verification and a much younger assumption. For Bitcoin's byte-starved design space, the size property alone earns it a survey slot; the performance property is why it is not in the core three. (Sizes/timings: unmeasured here — labelled gap.)

**Update 2026-12-10 — measured from SQIsign's own spec (v3.0, sqisign.org/spec/sqisign-20260901.pdf, Table 1/2 read directly):** signatures are **200 B (NIST-I) / 306 B (NIST-III) / 406 B (NIST-V)** with public keys 83/129/169 B — confirmed smallest in the field, ~3x smaller than Falcon-512's nominal signature. The trade: optimised 64-bit signing costs 93.9M / 320.3M / 674.7M cycles (median, i7-13700K) vs ML-DSA's sub-millisecond signing measured here (#5) — roughly two orders of magnitude slower signing, with verification also the slowest of the set. The spec itself flags fresh cryptanalysis: a 2026 improvement to endomorphism-ring attacks (Wesolowski, cited as [Wes26] in the spec) lowering complexity from Õ(p^1/2) toward Õ(p^1/3) time–memory trade-offs, with parameter implications still being assessed by the team. Verdict unchanged: survey slot earned, core-table promotion waits on maturity — but on bytes alone it is now the verified size leader.

## Why the lab's core comparison stays at three

1. **Standardisation status.** ML-DSA and SLH-DSA are final FIPS standards; FN-DSA is the selected third. The others are candidates under consideration — their parameters can still move.
2. **Measurement.** Every number in the core comparison was reproduced in code (#6) or timed (#5). Promoting a candidate into the core tables requires the same treatment.
3. **Diversity is already represented.** Lattices (ML-DSA, FN-DSA) + hashes (SLH-DSA) cover the two families NIST itself prioritised in its July 2022 announcement.

## What would change the ranking

- A **measured** candidate beating Falcon's ~0.7 KB signatures with acceptable sign speed (watch SQIsign-SNOVA-class size claims — then measure them).
- A **cryptanalytic break** of a core family (the contingency NIST's two-family selection exists for). If lattices fall, code-based/multivariate/hash alternates become the live options overnight.
- **FIPS 206 stalling** — Falcon's draft status is its practical weakness today, independent of its maths.

## SQIsign local timing — status 2026-12-11

Attempted from the upstream SQIsign reference repo: its Makefile requires PARI (libpari) + GMP with `-lpari`, neither installed on this machine and no prebuilt macOS package confirmed in-session. **Local timing run therefore PENDING, not faked.** Spec numbers above (200/306/406 B; cycle counts on i7-13700K) remain spec-quoted, clearly labelled. To close: install PARI/GMP (brew `pari`/`gmp` or build from source), `make` the bench targets, run on this Apple M4, publish harness + numbers here.

## Tracking items (open)

- [ ] Measure CROSS/FAEST/UOV-family sizes + timings under #5/#6 protocol; promote any that beat a core scheme on bytes×speed.
- [x] SQIsign: verify signature-size claims from its specification (sqisign.org) — **done 2026-12-10** (200/306/406 B, Table 1 of spec v3.0; see update above). Remaining: measure sign/verify time locally under #5 protocol; track the Wesolowski-class cryptanalysis maturation.
- [ ] Watch CSRC's additional-signatures project page for selection signals; update this page when any candidate is standardised.

Sources: liboqs `docs/algorithms/sig/{cross,faest,mayo,mqom,qruov,sdith,snova,sqisign,uov}.yml` (read 2026-12-10); NIST July 2022 announcement (two-family rationale). No sizes asserted in this survey — by design.
