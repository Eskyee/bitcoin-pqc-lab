# Deep dive: Taproot's key path vs BIP 360's P2MR

Written 2026-12-10 from BIP 340/341/342 and BIP 360 texts (all fetched and read this session). This is the lab's most consequential single design question: *does the output itself publish the very key a quantum computer attacks?*

## How Taproot spends (BIP 341)

A Taproot output is a 32-byte value `Q` in a SegWit v1 witness program, where:

```
Q = P + hash(P || m)·G
```

- `P` — internal (BIP 340 x-only) public key; may be a NUMS point for script-only use.
- `m` — Merkle root of the script tree (tagged hashes: "TapLeaf"/"TapBranch").
- `G` — secp256k1 generator.

Two spend paths share the same output:

1. **Key path:** present a BIP 340 Schnorr signature valid under `Q`. The signer needs Q's private key: `p + hash(P||m)` computed from P's private key. No script is revealed — this is the efficiency/privacy path most Taproot spends take.
2. **Script path:** reveal P, a leaf script, control block, and Merkle path proving Q commits to that leaf; satisfy the script (e.g. `OP_CHECKSIG` with P or another key).

## Why Q is the whole quantum story

The output publishes `Q` — a full secp256k1 public key — permanently, from the moment the coin is created. Shor's algorithm needs exactly one thing: a public key. Solve `DLP(Q)` → obtain Q's private key → sign a key-path spend → done. The attacker does not need P, the script tree, the tweak value, or anything else; Q's discrete log *is* a valid spending key by construction.

This was a deliberate, documented trade-off. BIP 341's rationale footnote (quoted in `docs/address-types.md`) argues publishing Q directly costs no more than a 256-bit hash commitment at 128-bit collision security, and that hash-hiding's quantum benefit is weak in practice: spends are exposed in the mempool anyway, and much of the supply never had hash protection. In 2019 that reasoning was sound engineering. Under a CRQC it means every unspent P2TR output is a standing target with unlimited attack time — BIP 360's "long exposure."

## Short exposure still applies to script paths

Even script-path spends eventually reveal keys (the script's `OP_CHECKSIG` keys are in the witness). And *every* classical spend reveals its pubkey in the mempool before confirmation — the short-exposure race of `research/mempool-race.md`. Taproot changes the long-exposure column, not the short one. Any honest P2TR-vs-P2MR comparison must keep both columns separate.

## BIP 360 P2MR: remove the key, keep the tree

P2MR (BIP 360, Draft) is Taproot minus the key path:

- Output = 32-byte Merkle root of a tapscript tree. **No internal key, no Q, no key-path spend.**
- Witness version 2 (`bc1z` addresses in the BIP's examples).
- Same leaf/version machinery (tapscript leaf versions), same tagged-hash discipline — the BIP defines its construction directly from BIP 341's tree hashing with the key commitment removed.

Consequences:

- **Long exposure: closed for P2MR outputs.** There is no published point whose discrete log spends the coin. BIP 360 classifies P2MR "No*" (the asterisk: if a revealed script contains a key, *that* key is exposed at spend time — same short-exposure caveat as everything else).
- **Short exposure: unchanged.** Spending a P2MR script that contains `OP_CHECKSIG` still reveals a classical pubkey in the mempool. BIP 360 says this itself: full short-exposure protection "may require the introduction of post-quantum signatures."
- **Carrier for PQC:** because P2MR leaves are script, a future PQC authorisation leaf (like the ML-DSA-65 leaf `0xc4` in the prototype surveyed in `research/p2mr-mldsa-prototype.md`) slots in without another output-type change. That is the design's real point: P2MR is the *docking station*, not the weapon.

## Strengths and weaknesses, honestly

| | P2TR (deployed) | P2MR (BIP 360 draft) |
| --- | --- | --- |
| Long exposure | **Vulnerable** (Q published) | Resistant (root only) |
| Short exposure | Vulnerable at spend | Vulnerable at spend (classical leaves) |
| Key-path efficiency/privacy | Yes — indistinguishable key spends | No key path; script spends reveal structure |
| Multisig/threshold via key aggregation | Yes (Schnorr aggregation) | Via script only |
| PQC upgrade path | Script leaves only; key path stays classical forever | Designed as the PQC carrier |
| Status | Deployed (Nov 2021) | Draft BIP, assigned 2024-12-18 |

The honest cost of P2MR: you give up the key path's privacy/efficiency, and coins already in P2TR/P2PK/reused-key outputs gain nothing until their owners move them (the inventory problem, issue #4).

## Where this leaves the migration (links)

- `docs/migration-options.md` Option 0 — P2MR-first sequencing.
- `docs/decision-paper.md` — activation analysis (P2MR is soft-fork-shaped; deadlines are not).
- `research/p2mr-mldsa-prototype.md` — the ML-DSA-65 leaf prototype with measured Core costs (claims to reproduce).
- `research/mempool-race.md` — why short exposure needs signatures, not just output types.

Sources: BIP 341 (construction + rationale footnote), BIP 340 (Schnorr), BIP 360 (classification table, long/short definitions, P2MR design), all read 2026-12-10.

## Watch alongside

- MIT OCW Lecture 16, MAST/Taproot/Graftroot (76 min): https://youtu.be/gF4Mkkhyz1Q
- Bitcoin Optech Taproot/Schnorr workshop intro (8 min): https://youtu.be/1gRCVLgkyAE
