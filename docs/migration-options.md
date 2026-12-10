# Migration options

Status: first draft for review. Options are described neutrally, with trade-offs. This document does not recommend one.

Moving Bitcoin to quantum-resistant signatures is a consensus change. Every option below has costs that fall on different people: spenders, node operators, miners, holders who cannot move, and users who never asked for any of this.

## Option 1: New PQC output type, voluntary migration

Add a new address type using a PQC signature scheme. Owners who can move their coins do so; the protocol changes nothing else.

- **Upside:** smallest consensus change; old coins remain valid under old rules until spent.
- **Downside:** does nothing for lost, dormant, or exposed coins. If a CRQC arrives, exposed P2PK coins are taken. Voluntary migration also needs wallet support and user action over years.
- **Open issue:** larger signatures raise fees for migrants.

## Option 2: Hybrid signatures during transition

Transactions may carry both a classical and a PQC signature (or PQC keys with classical fallback) while the ecosystem migrates.

- **Upside:** hedges against breaks in either scheme.
- **Downside:** largest transactions of all; two schemes to implement and audit.

## Option 3: Deprecation of ECDSA/Schnorr after a deadline

At a set block height, classical signatures stop being valid for spending.

- **Upside:** the migration actually completes; no permanent dual system.
- **Downside:** any coin not moved by the deadline becomes unspendable. That is a confiscation of lost and dormant coins by inaction, and the deadline would be chosen under uncertainty. This is the most contentious option and the one most dependent on a CRQC timeline nobody can reliably give.

## Option 4: Freeze exposed outputs only

After a deadline, outputs whose public key is exposed (P2PK) can no longer be spent with classical signatures, while hash-protected outputs remain spendable — their keys are not yet exposed, so they can still migrate by spending.

- **Upside:** targets the actually-exposed coins; preserves a migration path for everyone else.
- **Downside:** still strands exposed coins whose owners are absent; defining "exposed" in consensus rules is itself a design exercise.

## Option 5: Do nothing until a CRQC is demonstrated

Wait for evidence, then design under time pressure.

- **Upside:** no cost paid for a threat that may be distant; maximum information before acting.
- **Downside:** consensus changes, wallet rollouts, and user migration take years. Starting late may mean the migration cannot finish before the threat arrives.

## Cross-cutting trade-offs

- **Lost coins.** Estimates commonly place roughly 15-20% of supply in lost or long-dormant coins, many of them early P2PK. Any deadline-based option decides their fate. This is an economic and ethical decision, not only a technical one.
- **Hash-based vs lattice signatures.** SLH-DSA is conservative but large and slow to sign; ML-DSA is balanced; FN-DSA has small signatures but complex implementation. There is no free choice here.
- **Activation risk.** A rushed or contested activation risks a chain split, which would be worse than the problem it solves.

## What this lab needs

1. Measured signature sizes and verification costs per scheme, on Bitcoin-relevant hardware.
2. A coin inventory by exposure class (`address-types.md`).
3. Activation-mechanism analysis: soft fork vs hard fork implications per option.
4. Any BIP drafts tracked with status and authorship.
