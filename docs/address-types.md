# Address types and public-key exposure

Status: **resolved from primary sources on 2026-12-10** (issue #3). The Taproot question that this page previously left open is settled by BIP 340/341 construction and BIP 360's classification.

## The rule

A coin is long-exposure vulnerable if its public key (or a key from which the spending key can be derived) is already published on-chain and remains valid for spending that coin.

## Per type

| Type | Published on-chain | Long-exposure vulnerable? | Source |
| --- | --- | --- | --- |
| P2PK | Public key (33/65 B) | **Yes** | BIP 360 table |
| P2MS | Public keys in script | **Yes** | BIP 360 table |
| P2PKH | HASH160(pubkey) | No* | BIP 360 table |
| P2SH | HASH160(script) | No* | BIP 360 table |
| P2WPKH | HASH160(pubkey) | No* | BIP 360 table |
| P2WSH | SHA256(script) | No* | BIP 360 table |
| P2TR | Tweaked output key Q (32 B) | **Yes** | BIP 341 construction; BIP 360 table |
| P2MR (BIP 360, Draft) | Script-tree Merkle root (32 B) | No* | BIP 360 |

`*` BIP 360's caveat, verbatim in substance: funds in these types "can become vulnerable to long exposure quantum attacks anytime their script reveals a public key" — e.g. address reuse after a spend, or a script-path spend that reveals a key, leaves any *remaining* funds under that key exposed.

## Taproot (P2TR) — the resolved question

BIP 341 constructs the output key as `Q = P + hash(P || m)·G`, where `P` is the internal key and `m` is the script-tree root. The 32-byte `Q` is the witness program, published in the output. Q can be spent two ways: a key-path signature under Q, or a script-path reveal proving Q commits to a leaf.

Consequence: anyone who solves the discrete logarithm of `Q` obtains Q's private key and can produce a valid key-path signature spending the output — without knowing P's private key, the script tree, or anything else. Knowing the tweak `hash(P || m)` is not required; the published point Q *is* the key to attack. This is why BIP 341 deliberately publishes Q directly (its rationale footnote argues hash-hiding the key would cost the same for 128-bit collision security and that hash protection against quantum attack is weak in practice), and why BIP 360 classifies P2TR as long-exposure vulnerable.

P2MR (BIP 360) removes exactly this: no internal key, no key path — the output commits only to the Merkle root, so there is no published point whose discrete log spends the coin.

## Short exposure applies to (almost) everything

At spend time, most output types reveal a public key in the mempool before confirmation. BIP 360: "Bitcoin outputs are generally vulnerable to short exposure attacks, as most Bitcoin transactions require revealing the associated public key when spending. Full protection … may require the use of post-quantum signatures." P2MR alone does not fix short exposure; it is a long-exposure mitigation and a future carrier for PQC signatures.

## Practical consequences

1. **Reuse exposes.** Any balance remaining under a key whose pubkey has been revealed by a prior spend is long-exposure vulnerable.
2. **Dormant P2PK coins are permanently exposed** (early coinbase outputs included) until spent.
3. **Unspent Taproot outputs are exposed from creation**, unlike hash-protected types — a frequently missed point, now sourced above.
4. **Extended public keys (xpubs/descriptors)** leak quantum-vulnerable key material off-chain (BIP 360 glossary note); treat their publication as exposure.

## What this lab still needs

- Coin inventory by exposure class, from a reproducible parser run (issue #4; method in `research/inventory-method.md`). No counts are asserted until that runs.
