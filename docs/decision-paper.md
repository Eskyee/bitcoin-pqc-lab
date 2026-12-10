# Migration decision paper: options, costs, activation (issue #8)

Status: draft for review, 2026-12-10. Inputs: measured benchmarks (#5), mempool-race thresholds (#7), BIP 360 classification, verified standards (#1, #6). The coin inventory (#4) is still pending — every place it would change an answer is marked **[needs #4]**.

This paper does not pick a winner. It makes the trade-offs explicit enough that a choice can be defended with evidence instead of adjectives.

## The options (from `migration-options.md`)

0. **P2MR only (BIP 360)** — remove the key path; no new signatures yet.
1. **PQC output type (e.g. P2MR + ML-DSA-65)** — voluntary migration to post-quantum signatures.
2. **Hybrid signatures** — classical + PQC together during transition (fork-based), or hash-puzzle vaults under today's rules (PQB).
3. **Deadline deprecation** — classical signatures stop working at a set height.
4. **Freeze exposed outputs only** — deadline applies classes A (P2PK/P2MS/reused/P2TR) only.
5. **Wait for a demonstrated CRQC.**

## Cost table (measured where we have measurements)

| Option | Signature bytes added per spend | Sign cost | Verify cost | Who pays |
| --- | --- | --- | --- | --- |
| 0 P2MR alone | 0 (script-path parity with P2TR) | unchanged when migrating spend happens | unchanged | Migrants only; exposed coins unaddressed |
| 1 ML-DSA-65 in P2MR | +3,309 B (measured, #6) | ~0.17 ms (#5) | ~0.04 ms (#5) | Migrants (fees); all nodes (bandwidth/validation bytes) |
| 1 SLH-DSA-128s instead | +7,856 B | ~278 ms (#5) | ~0.28 ms (#5) | Migrants, heavily |
| 1 Falcon-512 instead | +~666 B nominal, up to 752 B max (#6) | ~2.3 ms (#5) | ~0.012 ms (#5) | Migrants, least; signer risk highest (`curves-and-weaknesses.md`) |
| 2 Hybrid ML-DSA-65 + Schnorr | +3,309 + 64 B | sum | sum | Migrants, most bytes of lattice options |
| 2 PQB-style vault (no fork) | 4,696 B script + hybrid sig | minutes of GPU solve per spend (project-claimed) | normal ECDSA | Vault users; unaudited **[needs audit]** |
| 3/4 Deadlines | 0 | 0 | 0 | **Holders who don't/cannot move** — value at risk **[needs #4]** |

## The two thresholds that discipline the choice

1. **Long exposure is already running.** Every day, coins sit in classes A (exposed pubkeys: P2PK, P2TR, reused keys). BIP 360's framing — long-exposure attacks come first because the attacker has unlimited time — means Option 5's "wait" quietly accepts that class A is lost *if* a CRQC arrives before migration. **[needs #4 for the value]**.
2. **Short exposure needs minutes-scale derivation.** #7: under stated assumptions, optimistic points reach ~30 minutes; the race threshold is ~10 minutes. Short-exposure defences (Options 1/2) only become urgent if estimates converge below that bar — a measurable, trackable criterion, unlike a date.

## Activation analysis

- **Options 0–2 (new output types / hybrids): soft-fork-shaped.** New witness versions / leaf versions are the established soft-fork pattern (SegWit v0 → Taproot v1 → P2MR v2 in proposals). Old nodes simply don't use the new types. Split risk: low, *provided* the new type is inert to old rules — the property that made SegWit/Taproot deployable.
- **Options 3–4 (deadlines): hard-fork-shaped.** Invalidating previously-valid spends is a rule *tightening against existing coins*. History says such changes carry real split risk (a minority chain continuing under old rules is coherent and would hold the frozen coins). Any deadline proposal must therefore carry: a long lead time, a supermajority signalling mechanism, and an explicit answer for the minority-chain coins.
- **PQB (Option 2, no fork):** zero activation risk by construction — and zero protection for anyone not already vaulted, plus an unaudited construction doing the protecting. **[needs independent audit before this paper can rank it above "interesting".]**

## The lost-coin problem (the real decision)

Classes A and dormant B contain coins whose owners may be dead, lost, or simply done with Bitcoin. Options 3–4 decide their fate by inaction; Options 0–2 leave exposed class-A coins to an attacker *if* a CRQC arrives. There is no option where lost exposed coins survive a CRQC — physics doesn't offer one. The honest framing:

- **Protect the movable, decide the stranded explicitly.** A deadline (3/4) at least makes the stranding a *chosen, debated* outcome with a date, rather than a theft with a discovery date.
- **Never let the perfect block the good.** Option 0 (P2MR) can ship without resolving lost coins at all; it strictly reduces future exposure. Sequencing 0 → 1 → (only if evidence demands) 3/4 is the only path where each step is independently justifiable.

## Recommendation-shaped conclusion (not a recommendation)

The evidence assembled supports this ordering of *further work*, which is this lab's actual output:

1. **Ship the cheap, inert steps first** (P2MR-shaped output types) — they cost nothing to coins that don't use them.
2. **Measure before choosing a scheme** — #5 says verify cost is a non-issue for all candidates; the choice ML-DSA vs Falcon vs SLH-DSA is therefore about signature bytes, signer risk, and assumption conservatism, in that order of measurability.
3. **Run #4 before any deadline debate** — nobody should argue about seizing (or abandoning) coins whose count and class split are unmeasured.
4. **Treat "~10-minute derivation under stated assumptions" as the tripwire** for short-exposure urgency (#7), reviewed as estimates improve.

## Open items this paper hands back

- #4 inventory run (blocks all value-at-risk numbers above).
- Independent reproduction of the P2MR+ML-DSA-65 prototype's Core costs (repo-claimed; see `research/p2mr-mldsa-prototype.md`).
- Audit status of PQB before ranking Option 2's fork-free variant.
- Post-2017 ECDLP circuit improvements into #7's table.
