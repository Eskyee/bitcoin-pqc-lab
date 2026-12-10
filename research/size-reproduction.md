# Size reproduction — what we measured, in plain English (issue #6)

Deep version, no shortcuts: numbers in `docs/standards.md` were not trusted until they were reproduced. This note records exactly what was run, what came out, and where the easy mistakes are.

## The short answer

| Scheme | Public key | Signature | How we checked |
| --- | --- | --- | --- |
| ML-DSA-44 / 65 / 87 | 1,312 / 1,952 / 2,592 B | 2,420 / 3,309 / 4,627 B | Generated real keys (Python `cryptography` ≥45 library) — **exact match** |
| SLH-DSA-128s / 128f / 256s | 32 / 32 / 64 B | 7,856 / 17,088 / 29,792 B | Official SPHINCS+ reference C code, compiled + run — **exact match** |
| Falcon-512 / 1024 | 897 / 1,793 B | variable: measured 658, 656 B / 1,272, 1,271 B | Official Falcon Round-3 reference C code, compiled + run — public keys exact; signatures vary run to run (see below) |

Plain meaning: the standards tables are real. Anyone can re-run `research/reproduce_pqc_sizes.py` and get the same fixed sizes. Nothing here was copied from a summary article.

## The Falcon trap (why sources disagree)

Falcon compresses its signatures, so **every signature has a slightly different length**. Three different numbers circulate for the same scheme:

1. **666 B / 1,280 B** — the spec's nominal length (`sbytelen`).
2. **690 B / 1,330 B** — the fixed buffer the reference code allocates (`CRYPTO_BYTES`).
3. **752 B / 1,462 B** — the maximum over all possible signatures (what the Open Quantum Safe library quotes).

All three are "correct" for different questions. For Bitcoin, the question is: *what is the largest signature a verifier must accept?* — that is number 3, and any fee/size estimate using 666 B underestimates the worst case. Our measured runs (658/656 B and 1,272/1,271 B) sat just under nominal, as expected.

## Ways this could have gone wrong (and was guarded)

- **Wrong arXiv/paper IDs.** Two guessed IDs resolved to unrelated maths papers. Guard: resolve by title, read page 1, confirm authors.
- **Junk packages.** A PyPI package named `sphincs_plus` turned out to be an empty stub with a misleading name. Guard: uninstalled; used only the official SPHINCS+ reference sources from `github.com/sphincs/sphincsplus`.
- **Renamed fields.** Newer `cryptography` exposes ML-DSA as the `mldsa` module, not `ml_dsa`. Guard: checked the installed package before writing the script.
- **Variable-length signatures.** Treating Falcon's 666 B as fixed would have produced flaky "failures". Guard: assert public key exact + signature under cap.

## Rebuild notes (reference drivers)

The C drivers are **not committed** (they build against multi-megabyte upstream reference trees). To rebuild:

- **SLH-DSA:** fetch `github.com/sphincs/sphincsplus`, build `ref/` with `-DPARAMS=sphincs-sha2-<set>` (e.g. `sphincs-sha2-128s`) plus the driver's `crypto_sign_keypair/crypto_sign` calls. Measured above with the full `ref/*.c` set for sha2.
- **Falcon:** fetch the NIST Round-3 submission zip, build `Reference_Implementation/falcon512int` / `falcon1024int` sources (`codec.c common.c fft.c fpr.c keygen.c nist.c rng.c shake.c sign.c vrfy.c`) with a small `/dev/urandom` `randombytes` shim in the driver only; reference files unmodified.

Both drivers sign one fixed test message and print byte lengths. Keys are generated in-process and thrown away.

## What this does not prove

- **Speed.** Sizes ≠ performance. Signing/verifying times are issue #5.
- **Safety.** Reference code is not constant-time wallet code; Falcon floating-point signing risk stands (`docs/curves-and-weaknesses.md`).
- **Final sizes.** FIPS 206 is still draft; Falcon numbers may move when it finalises.
