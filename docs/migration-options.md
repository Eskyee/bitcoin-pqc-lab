# Migration options

Status: updated 2026-12-10 with BIP 360 and prototype evidence (still no recommendation; the decision paper is issue #8).

Moving Bitcoin to quantum-resistant signatures is a consensus change. Every option below has costs that fall on different people: spenders, node operators, miners, holders who cannot move, and users who never asked for any of this.

## Option 0: P2MR now, PQC signatures later (BIP 360)

BIP 360 (Draft) adds Pay-to-Merkle-Root: a script-tree output with the Taproot key path removed. It fixes **long exposure** for migrated coins and is explicitly designed as a carrier for future PQC signatures. It does **not** fix short exposure (mempool race), which BIP 360 itself says "may require the introduction of post-quantum signatures".

- **Upside:** smallest step that removes a whole vulnerability class (P2TR-style exposed keys); no new signature scheme to standardise first.
- **Downside:** does nothing for coins already exposed (P2PK, reused keys, existing P2TR); script-path spends still reveal keys at spend time.

## Option 1: New PQC output type, voluntary migration

Add a new address type using a PQC signature scheme (e.g. the P2MR + ML-DSA-65 design in zhiran233/bitcoin-quantum-resilience: witness v2, leaf `0xc4`, 3,309-byte signatures).

- **Upside:** smallest consensus change that addresses short exposure; old coins remain valid until spent.
- **Downside:** nothing for lost/dormant/exposed coins; needs wallet support and years of user action; large signatures raise fees for migrants.

## Option 2: Hybrid signatures during transition

Transactions carry both a classical and a PQC signature while the ecosystem migrates (also the shape of hash-based vault designs that work under today's rules without any fork — see `../research/pqb-fireblocks.md`).

- **Upside:** hedges against a break in either scheme; fork-free variants exist today.
- **Downside:** largest transactions of all; two schemes to implement and audit; fork-free hash constructions are unaudited research code, not a migration plan.

## Option 3: Deprecation of ECDSA/Schnorr after a deadline

At a set block height, classical signatures stop being valid for spending.

- **Upside:** the migration actually completes; no permanent dual system.
- **Downside:** any coin not moved by the deadline becomes unspendable — confiscation by inaction, chosen under timeline uncertainty. The most contentious option.

## Option 4: Freeze exposed outputs only

After a deadline, outputs whose public key is exposed (P2PK, P2MS, reused-key balances, P2TR) can no longer be spent classically, while hash-protected outputs remain spendable so owners can still migrate by spending.

- **Upside:** targets the actually-exposed coins (using BIP 360's classification); preserves a migration path for everyone else.
- **Downside:** still strands exposed coins whose owners are absent; defining "exposed" in consensus rules is a design exercise.

## Option 5: Do nothing until a CRQC is demonstrated

Wait for evidence, then design under time pressure.

- **Upside:** no cost paid for a distant threat; maximum information before acting.
- **Downside:** consensus changes, wallet rollouts, and user migration take years. Starting late may mean the migration cannot finish before the threat arrives.

## Cross-cutting trade-offs

- **Lost coins.** Any deadline-based option decides their fate. This is an economic and ethical decision, not only a technical one. This lab asserts no count until issue #4's inventory runs.
- **Scheme choice.** SLH-DSA is conservative but large and slow to sign; ML-DSA is balanced but largest-signature of the lattice pair; FN-DSA has small signatures but a floating-point signer with a serious side-channel history. See `curves-and-weaknesses.md`.
- **Activation risk.** A rushed or contested activation risks a chain split, which would be worse than the problem it solves.

## What this lab needs

1. Measured signature sizes and verification costs per scheme (issues #5, #6).
2. A coin inventory by exposure class (issue #4).
3. Activation-mechanism analysis per option (issue #8).
4. Tracking of BIP drafts (BIP 360; P2MR+ML-DSA PR #2398) with status and authorship.
