#!/usr/bin/env python3
"""Research arithmetic only; unaudited and not for keys, funds, or production.

Reproduce limited claims from MORFMOD's 2026-12-10 BN254/secp256k1 paper:
https://evtrapper.com/pairbasedcurves

The Lucas certificates validate primality of the supplied embedding-degree
factors. Modular tests fix the exact multiplicative order. The scenario checks
validate reported arithmetic, not physical feasibility or a lower cost bound.
This does not replay CurveSmash submissions or any full-size cryptanalysis.
"""

from math import gcd, prod

P = 2**256 - 2**32 - 977
N = int("FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141", 16)
BP = 21888242871839275222246405745257275088696311157297823662689037894645226208583
BN = 21888242871839275222246405745257275088548364400416034343698204186575808495617
K = (N - 1) // 6

# Recursive Lucas certificates, copied from MORFMOD's appendix.
CERT = {
    3: (2, {2: 1}),
    37: (2, {2: 2, 3: 2}),
    149: (2, {2: 2, 37: 1}),
    5: (2, {2: 2}),
    7: (3, {2: 1, 3: 1}),
    631: (3, {2: 1, 3: 2, 5: 1, 7: 1}),
    11: (2, {2: 1, 5: 1}),
    23: (5, {2: 1, 11: 1}),
    16699: (3, {2: 1, 3: 1, 11: 2, 23: 1}),
    13: (2, {2: 2, 3: 1}),
    2861: (2, {2: 2, 5: 1, 11: 1, 13: 1}),
    85831: (3, {2: 1, 3: 1, 5: 1, 2861: 1}),
    97: (5, {2: 5, 3: 1}),
    67: (2, {2: 1, 3: 1, 11: 1}),
    2011: (3, {2: 1, 3: 1, 5: 1, 67: 1}),
    4681609: (23, {2: 3, 3: 1, 97: 1, 2011: 1}),
    107361793816595537: (3, {2: 4, 16699: 1, 85831: 1, 4681609: 1}),
    17: (3, {2: 4}),
    29: (2, {2: 2, 7: 1}),
    59: (2, {2: 1, 29: 1}),
    4051: (10, {2: 1, 3: 4, 5: 2}),
    19: (2, {2: 1, 3: 2}),
    113: (3, {2: 4, 7: 1}),
    120233: (3, {2: 3, 7: 1, 19: 1, 113: 1}),
    199: (3, {2: 1, 3: 2, 11: 1}),
    797: (2, {2: 2, 199: 1}),
    41: (6, {2: 3, 5: 1}),
    9349: (2, {2: 2, 3: 1, 19: 1, 41: 1}),
    44706919: (6, {2: 1, 3: 1, 797: 1, 9349: 1}),
    174723607534414371449: (3, {2: 3, 17: 1, 59: 1, 4051: 1, 120233: 1, 44706919: 1}),
    109: (6, {2: 2, 3: 3}),
    73: (5, {2: 3, 3: 2}),
    293: (2, {2: 2, 73: 1}),
    2731: (3, {2: 1, 3: 1, 5: 1, 7: 1, 13: 1}),
    305873: (3, {2: 4, 7: 1, 2731: 1}),
    1409: (3, {2: 7, 11: 1}),
    28181: (2, {2: 2, 5: 1, 1409: 1}),
    545358713: (5, {2: 3, 41: 1, 59: 1, 28181: 1}),
    461: (2, {2: 2, 5: 1, 23: 1}),
    1871: (14, {2: 1, 5: 1, 11: 1, 17: 1}),
    # Lab correction: the source omits 3^1; its listed factors multiply to
    # 542_590, while 1_627_771 - 1 = 3 * 542_590.
    1627771: (3, {2: 1, 3: 1, 5: 1, 29: 1, 1871: 1}),
    297159362677: (2, {2: 2, 3: 2, 11: 1, 461: 1, 1627771: 1}),
    29047611873442575647497758179: (2, {2: 1, 293: 1, 305873: 1, 545358713: 1, 297159362677: 1}),
    341948486974166000522343609283189: (2, {2: 2, 3: 3, 109: 1, 29047611873442575647497758179: 1}),
}


def certified_prime(q: int) -> bool:
    """Check the paper's recursive Lucas primality certificate for q."""
    if q == 2:
        return True
    base, factorization = CERT[q]
    return (
        prod(r**e for r, e in factorization.items()) == q - 1
        and all(certified_prime(r) for r in factorization)
        and pow(base, q - 1, q) == 1
        and all(gcd(pow(base, (q - 1) // r, q) - 1, q) == 1 for r in factorization)
    )


def main() -> None:
    factors = {
        2: 5,
        149: 1,
        631: 1,
        107361793816595537: 1,
        174723607534414371449: 1,
        341948486974166000522343609283189: 1,
    }
    assert (N - 1) % 6 == 0
    assert prod(q**e for q, e in factors.items()) == K
    assert all(certified_prime(q) for q in factors)
    assert pow(P, K, N) == 1
    assert all(pow(P, K // q, N) != 1 for q in factors)
    assert pow(BP, 12, BN) == 1
    assert all(pow(BP, 12 // q, BN) != 1 for q in (2, 3))
    print(f"PASS: secp256k1 k = {K:,}")
    print("PASS: corrected Lucas factor certificates and exact multiplicative-order tests")
    print("PASS: BN254 embedding-degree arithmetic k = 12")

    old_score = 75.461288948
    new_score = 74.741203441
    reduction = old_score - new_score
    percent = 100 * (1 - 2**-reduction)
    assert abs(reduction - 0.720085507) < 5e-10
    assert abs(percent - 39.293854) < 5e-7
    print(f"PASS: modeled score reduction = {reduction:.9f} bits ({percent:.6f}% less work)")

    work = 20000 * 2**76.099654526
    servers = work / (365 * 86400) / 1e12
    power_gw = servers * 600 / 1e9
    energy_twh = power_gw * 8.76
    capital_b = servers * 15000 / 1e9
    electricity_b = energy_twh * 1e9 * 0.05 / 1e9
    actual = {
        "servers (M)": servers / 1e6,
        "power (GW)": power_gw,
        "energy (TWh)": energy_twh,
        "capital ($B)": capital_b,
        "electricity ($B)": electricity_b,
        "total ($B)": capital_b + electricity_b,
    }
    reported = {
        "servers (M)": 51.35,
        "power (GW)": 30.81,
        "energy (TWh)": 269.87,
        "capital ($B)": 770.18,
        "electricity ($B)": 13.49,
        "total ($B)": 783.67,
    }
    for name, value in actual.items():
        difference = abs(value - reported[name])
        assert difference < 0.01, (name, value, reported[name])
        print(f"  {name}: calculated={value:.6f}; report={reported[name]}")
    print("PASS: scenario arithmetic agrees within 0.01 in each displayed unit")
    print("LIMIT: arithmetic checks only; no full attack replay, feasibility proof, or lower cost bound")


if __name__ == "__main__":
    main()
