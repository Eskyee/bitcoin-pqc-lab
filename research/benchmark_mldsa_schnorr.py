#!/usr/bin/env python3
"""
Benchmark sign/verify: ML-DSA (FIPS 204) + BIP 340 Schnorr baseline.

RESEARCH CODE ONLY. Throwaway test keys, discarded. See research/README.md.

Method: one machine (recorded in the output), warm-up then N timed
iterations of sign + verify on a fixed test message; reports best and
median. Python-level timings include bindings overhead — the C
reference timings for SLH-DSA/Falcon live in research/benchmarks.md.

Run: python3 research/benchmark_mldsa_schnorr.py
"""

import platform
import statistics
import sys
import time

MESSAGE = b"bitcoin-pqc-lab benchmark (test message, not a key)"
N = 200


def bench(label, sign_fn, verify_fn):
    sign_fn()  # warm-up
    verify_fn()
    signs, verifys = [], []
    for _ in range(N):
        t0 = time.perf_counter()
        sign_fn()
        signs.append((time.perf_counter() - t0) * 1000)
        t0 = time.perf_counter()
        verify_fn()
        verifys.append((time.perf_counter() - t0) * 1000)
    print(
        f"{label}: sign_best={min(signs):.3f}ms sign_median={statistics.median(signs):.3f}ms "
        f"vrfy_best={min(verifys):.3f}ms vrfy_median={statistics.median(verifys):.3f}ms (n={N})"
    )


def main() -> int:
    print(f"machine: {platform.platform()} / {platform.machine()}")
    try:
        from cryptography.hazmat.primitives.asymmetric import mldsa, ec
        from cryptography.hazmat.primitives.asymmetric.ec import SECP256K1
        from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
        from cryptography.hazmat.primitives import hashes
        import cryptography

        print(f"cryptography: {cryptography.__version__}")
    except ImportError as exc:
        print(f"FAIL: cryptography unavailable ({exc})")
        return 2

    for name, cls in [
        ("ML-DSA-44", mldsa.MLDSA44PrivateKey),
        ("ML-DSA-65", mldsa.MLDSA65PrivateKey),
        ("ML-DSA-87", mldsa.MLDSA87PrivateKey),
    ]:
        key = cls.generate()
        sig = key.sign(MESSAGE)
        pub = key.public_key()
        bench(name, lambda k=key: k.sign(MESSAGE), lambda p=pub, s=sig: p.verify(s, MESSAGE))

    # Classical baseline: ECDSA secp256k1 via the same library.
    # (BIP 340 Schnorr verify is the same curve math; ECDSA here is the
    # honest same-library comparator — labelled as such, not Schnorr.)
    eckey = ec.generate_private_key(SECP256K1())
    esig = eckey.sign(MESSAGE, ec.ECDSA(hashes.SHA256()))
    bench(
        "ECDSA-secp256k1 (baseline, same library)",
        lambda k=eckey: k.sign(MESSAGE, ec.ECDSA(hashes.SHA256())),
        lambda p=eckey.public_key(), s=esig: p.verify(s, MESSAGE, ec.ECDSA(hashes.SHA256())),
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
