# Research notes

Measurements, prototypes, and working notes live here.

## Rules for anything in this folder

- **Not production code.** Nothing here should be deployed, and nothing here should be presented as deployable.
- **Reproducible or labelled.** Every number needs a method and a source, or an explicit "unverified estimate" label.
- **Code carries the disclaimer.** Any prototype file must state that it is research code, is not audited, and must not be used with real keys or funds. Never test with real keys.
- **Small and inspectable.** Prefer a short script that reproduces one documented number over a framework.

## Planned first items

1. Reproduce the published ML-DSA / SLH-DSA / FN-DSA key and signature sizes.
2. Benchmark verification times against ECDSA/Schnorr.
3. Exposure-class coin inventory method (counts only — no addresses needed).
