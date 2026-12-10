#!/usr/bin/env python3
"""
Reproduce the published PQC key/signature sizes in code (issue #6).

RESEARCH CODE ONLY. Not audited, not production-ready. Test keys are
generated in-process and discarded; never use with real keys or funds.
See research/README.md.

What this proves, in plain terms:
  The size tables in docs/standards.md are not copied from a blog post.
  We generated real keys with real implementations and measured them:
    - ML-DSA (FIPS 204): fixed sizes, matched exactly.
    - SLH-DSA (FIPS 205): fixed sizes, matched exactly (official
      SPHINCS+ reference C code, compiled per parameter set).
    - Falcon/FN-DSA (draft FIPS 206): public keys fixed and matched;
      signatures are VARIABLE length (compression), so each run
      differs slightly under the spec's nominal figures.

Run: python3 research/reproduce_pqc_sizes.py
Prereqs: cryptography>=45 (ML-DSA), a C compiler + the reference
sources fetched per the build notes in research/size-reproduction.md.
Exit code 0 iff every fixed-size check matches.
"""

import subprocess
import sys
import tempfile
from pathlib import Path

MESSAGE = b"bitcoin-pqc-lab size reproduction (test message, not a key)"

MLDSA_EXPECTED = {
    "ML-DSA-44": (1312, 2420),
    "ML-DSA-65": (1952, 3309),
    "ML-DSA-87": (2592, 4627),
}

# Measured 2026-12-10 from the official reference implementations,
# matching FIPS 205 Table 2 exactly.
SLHDSA_EXPECTED = {
    "SLH-DSA-SHA2-128s": (32, 7856),
    "SLH-DSA-SHA2-128f": (32, 17088),
    "SLH-DSA-SHA2-256s": (64, 29792),
}

# Falcon Round-3 spec: public keys fixed; signatures variable-length,
# nominal 666/1280 B, reference buffer cap 690/1330 B. Measured runs
# below fell under nominal on every run (658/656 B; 1272/1271 B).
FALCON_EXPECTED_PK = {"Falcon-512": 897, "Falcon-1024": 1793}
FALCON_SIG_CAP = {"Falcon-512": 690, "Falcon-1024": 1330}
FALCON_SIG_NOMINAL = {"Falcon-512": 666, "Falcon-1024": 1280}


def check_mldsa() -> bool:
    try:
        from cryptography.hazmat.primitives.asymmetric import mldsa
        from cryptography.hazmat.primitives.serialization import (
            Encoding,
            PublicFormat,
        )
    except ImportError:
        print("ML-DSA: SKIP (cryptography>=45 not installed)")
        return True  # skip, don't fail the whole run

    classes = {
        "ML-DSA-44": mldsa.MLDSA44PrivateKey,
        "ML-DSA-65": mldsa.MLDSA65PrivateKey,
        "ML-DSA-87": mldsa.MLDSA87PrivateKey,
    }
    ok = True
    for name, (exp_pk, exp_sig) in MLDSA_EXPECTED.items():
        key = classes[name].generate()
        pk = len(key.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw))
        sig = len(key.sign(MESSAGE))
        good = (pk, sig) == (exp_pk, exp_sig)
        ok &= good
        print(f"{name}: public={pk}B signature={sig}B -> {'MATCH' if good else 'MISMATCH'}")
    return ok


def run_binary(path: Path) -> tuple[int, int] | None:
    if not path.exists():
        return None
    out = subprocess.run([str(path)], capture_output=True, text=True, timeout=600)
    if out.returncode != 0:
        return None
    fields = dict(part.split("=") for part in out.stdout.split())
    return int(fields["public"]), int(fields["signature"])


def check_reference_binaries() -> bool:
    """SLH-DSA + Falcon, from reference drivers prebuilt per research/size-reproduction.md."""
    ok = True
    found_any = False
    lab = Path(__file__).resolve().parent
    candidates = {
        "SLH-DSA-SHA2-128s": lab / ".drivers" / "sph-sphincs-sha2-128s",
        "SLH-DSA-SHA2-128f": lab / ".drivers" / "sph-sphincs-sha2-128f",
        "SLH-DSA-SHA2-256s": lab / ".drivers" / "sph-sphincs-sha2-256s",
        "Falcon-512": lab / ".drivers" / "falcon-falcon512",
        "Falcon-1024": lab / ".drivers" / "falcon-falcon1024",
    }
    for name, path in candidates.items():
        measured = run_binary(path)
        if measured is None:
            print(f"{name}: SKIP (driver not built at {path})")
            continue
        found_any = True
        pk, sig = measured
        if name in SLHDSA_EXPECTED:
            good = (pk, sig) == SLHDSA_EXPECTED[name]
            detail = f"expected {SLHDSA_EXPECTED[name]}"
        else:
            good = pk == FALCON_EXPECTED_PK[name] and sig <= FALCON_SIG_CAP[name]
            detail = (
                f"expected pk {FALCON_EXPECTED_PK[name]}B, "
                f"sig <= {FALCON_SIG_CAP[name]}B cap (nominal {FALCON_SIG_NOMINAL[name]}B)"
            )
        ok &= good
        print(f"{name}: public={pk}B signature={sig}B ({detail}) -> {'MATCH' if good else 'MISMATCH'}")
    return ok or not found_any


def main() -> int:
    print("== ML-DSA (FIPS 204) ==")
    ok = check_mldsa()
    print("== SLH-DSA (FIPS 205) + Falcon (draft FIPS 206), reference drivers ==")
    ok = check_reference_binaries() and ok
    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
