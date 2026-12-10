# Should AI and quantum rewrite Bitcoin Core from fresh?

**Short answer: no. Patch the lock, don't demolish the house.**

Lab position paper, written 2026-12-10 at Esky's request ("what you think"). This is an argued position — labelled as such — built only from evidence already verified in this repo. Disagree with receipts attached; that's the house rule.

![Migration path](../assets/migration-path.svg)

## Why a fresh rewrite sounds tempting

It feels clean: throw away 17 years of accreted code, let modern AI write a tidy new client with post-quantum signatures from day one, start over. No legacy formats, no exposed keys, no migration mess.

It fails on contact with reality, for five reasons.

## 1. Quantum breaks one lock, not the whole house

Shor's algorithm threatens elliptic-curve signatures (ECDSA/Schnorr over secp256k1). It does **not** break:

- proof-of-work / SHA-256 mining ([threat model](threat-model.md): Grover gives only a quadratic speedup),
- the UTXO accounting model,
- block storage, networking, or most consensus logic,
- hash commitments (P2PKH-style outputs hide keys until spent).

Rewriting everything to fix one signature scheme is demolishing a house to replace a lock.

## 2. A rewrite puts the money at risk

Bitcoin Core embodies ~17 years of battle-tested consensus code. A from-scratch client — especially an AI-authored one — risks subtle bugs in exactly the places that cannot be patched after the fact:

- consensus disagreements that split the chain,
- balance/accounting errors that create or destroy coins,
- edge cases (script limits, sighash modes, mempool policy interactions) that only emerge under adversarial load.

AI code can look plausible while being wrong in precisely these quiet ways. On a financial network carrying real value, "looks right" is not a standard. Every line would still need human review, formal test vectors, and years of adversarial testing — which deletes the rewrite's imagined speed advantage.

## 3. A new chain is not the same Bitcoin

Starting over means a new genesis block. That discards:

- the existing distribution (who holds what, including the exposure classes in [address types](address-types.md)),
- the security history and node/miner/exchange ecosystem built around one chain,
- the social consensus that *this* ledger is Bitcoin.

A rewrite doesn't migrate Bitcoin; it replaces it with a competitor wearing its name. Users, exchanges and holders would have to choose chains — the exact fragmentation Satoshi's design avoids ([Satoshi's vision](satoshi-vision.md): nodes vote with CPU power, by extending *the* chain).

## 4. The patch path already exists — and this repo measured it

Surgical, staged migration is not hypothetical:

- **Step 0 — new output type:** BIP 360 P2MR removes the exposed key path; inert to old nodes ([Taproot vs P2MR](taproot-p2mr-deep-dive.md)).
- **Step 1 — PQC signatures inside it:** prototypes exist (P2MR + ML-DSA-65 surveyed in `research/p2mr-mldsa-prototype.md`); sizes/timings measured here ([standards](standards.md), [benchmarks](../research/benchmarks.md)).
- **Step 2 — wallets, test vectors, staged activation:** boring, reviewable, reversible at each step.

Each step keeps the proven Core foundation and changes only the cryptographic surface that quantum actually threatens.

## 5. The costs of patching are known; the costs of rewriting are not

Patching's costs are measured in this repo: signature bytes ([fee economics](fee-economics.md): ~20–625 PQC inputs/block vs ~14,500 classical), signer risks ([curves and weaknesses](curves-and-weaknesses.md)), and the lost-coin decision ([decision paper](decision-paper.md)). A rewrite's costs are unbounded and unknowable until production — on mainnet, with real money. Engineering does not trade known costs for unknown ones.

## Where AI genuinely helps (a lot)

This lab's position is not anti-AI — it *invites* AI builders ([AI invitation](ai-invitation.md)). The useful AI jobs are the verification-shaped ones:

- drafting specifications and threat models for human review,
- generating test vectors and fuzzing cases,
- auditing implementations against BIPs/FIPS documents,
- modelling migration costs and attack scenarios,
- building wallet migration tooling with reproducible tests.

AI as drafter/auditor/multiplier: yes. AI as unsupervised author of consensus code: no.

## The verdict, in one line

**Replace the broken lock, not the entire house** — keep Bitcoin Core, add quantum-resistant output types and signatures in reviewable stages, and let AI accelerate the measuring and checking while humans and tests stay in charge of anything that touches consensus.

*Cross-refs: [migration options](migration-options.md) · [decision paper](decision-paper.md) · [Satoshi vision](satoshi-vision.md) · [signatures vs KEM](signatures-vs-kem.md)*
