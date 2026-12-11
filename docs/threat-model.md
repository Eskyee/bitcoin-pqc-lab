# Threat model

Status: **sourced from primary papers on 2026-12-10** (issue #2). Every factual claim below names its source. Timeline statements are reported as other authors' model outputs, never as this lab's predictions.

## Terminology (BIP 360)

BIP 360 (*Pay-to-Merkle-Root*, Draft) defines the two attack classes this lab uses:

- **Long-exposure attack** — carried out on public keys or scripts already exposed on-chain, with as much time as the exposure lasts. Likely to be the first quantum attacks possible, because the attacker is not time-pressured.
- **Short-exposure attack** — must complete while a spending transaction is unconfirmed in the mempool, i.e. within roughly one block interval (target 10 minutes). Requires a much faster quantum computer.

## The adversary

A cryptographically relevant quantum computer (CRQC): a machine able to run Shor's algorithm against 256-bit elliptic curves fast enough to be practical. Whether and when such a machine exists is unknown. This lab does not estimate a date.

## Resource estimates for breaking a 256-bit curve (primary sources)

### Logical resources — Roetteler, Naehrig, Svore & Lauter (2017)

*Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms*, arXiv:1706.06752. Reversible circuits simulated with Microsoft's LIQUi|⟩ toolkit for prime-field curves including P-256 (same field size as secp256k1):

- Controlled point addition needs at most `9n + 2⌈log2 n⌉ + 10` logical qubits for an n-bit field.
- For P-256: **2,330 logical qubits**, full Shor algorithm ≈ **1.26 × 10^11 Toffoli gates**.
- Their comparison point: RSA-3072 needs 6,146 qubits and 1.86 × 10^13 Toffoli gates — ECC is the easier target at comparable classical strength.

### Bitcoin-specific analysis — Aggarwal, Brennen, Lee, Santha & Tomamichel (2018)

*Quantum attacks on Bitcoin, and how to protect against them*, arXiv:1710.10377 (also *Quantum Information and Computation* 2018). Using the Roetteler et al. circuits:

- ECDLP on Bitcoin's curve: 2,334 logical qubits (including ancillae), 1.28 × 10^11 Toffoli gates, depth 1.16 × 10^11.
- Physical estimates are assumption-driven. Two of theirs: at physical gate error 5×10^-4 and 66.6 MHz clock, ~6.49 days with 1.7 × 10^6 physical qubits; at error 10^-5 and an optimistic 10 GHz clock, ~30 minutes with 485,550 physical qubits.
- Their scenario taxonomy: (1) already-spent-from addresses — key known, funds gone, low value; (2) processed transactions from never-spent addresses — reasonably safe once buried under blocks; (3) **unprocessed (mempool) transactions — "the most serious attack"**, because the public key is broadcast before confirmation and a fast-enough derivation wins the race to spend the same inputs.
- Historical note, reported not endorsed: their 2017-era scaling model put sub-10-minute derivation "as early as 2027" under optimistic assumptions. A model output from 2017 is not a prediction this lab makes; it is evidence of how sensitive the answer is to clock-speed and error-rate assumptions.

### How fast estimates move — Gidney (2025)

*How to factor 2048-bit RSA integers with less than a million noisy qubits*, arXiv:2505.15917. This is about RSA, **not** ECC, and this lab does not transfer its numbers to Bitcoin. It is cited for one methodological point: factoring RSA-2048 went from "20 million noisy qubits, 8 hours" (Gidney & Ekerå 2019, arXiv:1905.09749) to "under one million noisy qubits, under a week" (2025) under the *same* stated physical assumptions — i.e. **algorithmic and architectural improvements alone moved the estimate by more than an order of magnitude**. Gidney also writes he sees "no way" to reduce the count another order of magnitude under those assumptions, while agreeing attacks always get better. Both halves of that statement matter.

## Which coins are exposed (BIP 360 classification)

BIP 360's long-exposure table, verbatim classification:

| Type | Long-exposure vulnerable |
| --- | --- |
| P2PK | Yes |
| P2PKH | No* |
| P2MS | Yes |
| P2SH | No* |
| P2WPKH | No* |
| P2WSH | No* |
| P2TR | **Yes** |
| P2MR (proposed, BIP 360) | No* |

`*` Funds become vulnerable if/when a script reveals a public key. Full reasoning, including Taproot, is in `address-types.md`.

## The race condition (short exposure)

For a hash-protected output being spent, the public key appears in the mempool before confirmation. An adversary who can derive the private key and get a competing spend confirmed first steals the inputs. Aggarwal et al. call this the most serious attack and note it needs derivation time close to the block interval. How close current resource estimates are to that bar, under stated assumptions, is issue #7.

## What a quantum adversary cannot do

- **Recover a key from a hash alone in any practical sense.** Hash outputs give pre-image/collision resistance; Grover's algorithm gives at most a quadratic speedup (Aggarwal et al. §III.A; BIP 341's rationale footnote makes the same point and adds that hash protection is "very weak at best" because transactions are unprotected while confirming and a large share of supply is not hash-protected anyway).
- **Rewrite history, inflate supply, or change consensus.** A quantum attack is theft from exposed keys, not a protocol takeover.
- **Spend P2MR-type outputs by key recovery** — there is no key path; that is the entire point of BIP 360 (see `migration-options.md`).

## Secondary effects

- **Mempool auctions:** racing spends put a fee premium on exposed outputs.
- **Lost coins:** owners who cannot move cannot migrate. Counts by exposure class are issue #4; no number is asserted in this lab until the inventory method produces one.
- **Confidence:** a credible CRQC demonstration (real or not) would move markets before it moved coins. BIP 360 makes the same observation.

## Out of scope

Timelines, vendor claims, and social-media assertions about quantum hardware. Hardware progress is tracked only through peer-reviewed resource estimates like those above.

## Watch alongside

- SandboxAQ — “NIST's PQC Standardization Explained – Full Conversation” (2024-08-14) — https://youtu.be/E5GrgcyoA3o (standards-process context; the numbers in this guide still govern).
