# The 60-second tour

**Bitcoin's locks are maths. Quantum computers could pick some of them. Here's the honest picture — measured, not hyped.**

---

## 1. The lock (10 seconds)

Every Bitcoin coin is protected by a signature scheme called ECDSA. Your private key is a secret number; your public key is published maths derived from it. Spend = prove you hold the secret. ([Key history](docs/bitcoin-key-history.md))

Why Bitcoin exists at all is worth 2 minutes: [Satoshi's original vision](docs/satoshi-vision.md) — proof instead of trust, and what that means for the future fix.

## 2. The problem (15 seconds)

A big enough quantum computer running Shor's algorithm can work backwards: public key in, private key out. Wherever your public key sits on the blockchain exposed, that coin becomes spendable by whoever gets there first.

- **Exposed today:** old-style P2PK coins (Satoshi-era), reused addresses, unspent Taproot outputs.
- **Hidden until you spend:** hash-protected addresses (P2PKH & friends) — but the moment you spend, your key flashes across the network briefly: the mempool race.

![Exposure map](assets/exposure-map.svg)

## 3. How close are we? (10 seconds)

Nobody can honestly give a date. What we *can* measure: breaking a Bitcoin key needs roughly **1,500–2,300 logical qubits** and tens of billions of quantum operations (2026 estimates). Win the race and you need that in **minutes**. Best published cases: **days**. Gap today: orders of magnitude. ([Mempool race](research/mempool-race.md))

## 4. The fixes (15 seconds)

NIST already standardised quantum-resistant signatures (2022–2024). We tested all of them ourselves:

![Signature sizes](assets/signature-sizes.svg)

- **ML-DSA** — balanced. 2.4–4.6 KB signatures, fastest signing.
- **SLH-DSA** — hashes only, most conservative, but 8–50 KB signatures. Slow to sign.
- **Falcon** — smallest signatures (~0.7 KB), fastest to verify, trickiest signer to build safely.

And Bitcoin needs a new *envelope* for them: BIP 360's P2MR removes the exposed key from new outputs entirely. ([Taproot vs P2MR](docs/taproot-p2mr-deep-dive.md), [Migration options](docs/migration-options.md))

## 5. The catch (10 seconds)

Bigger signatures = bigger fees and less room per block (20–625 PQC inputs per block vs ~14,500 today). And lost coins can't move themselves — somebody has to decide their fate on purpose, not by accident. ([Fee economics](docs/fee-economics.md), [Decision paper](docs/decision-paper.md))

---

**That's it.** No panic, no date predictions, no product. A public lab measuring what migration would actually involve — every number reproducible, every source linked.

👉 **Go deeper:** [Index](INDEX.md) · **Follow along:** [Progress log](PROGRESS.md) · **Check our work:** [Sources](docs/sources.md) · **Build on it:** [Contributing](CONTRIBUTING.md)

*Research only. Not financial advice. Nothing here is production-ready.*
