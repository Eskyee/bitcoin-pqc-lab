# History of the Bitcoin key: v0.1 to today

How Bitcoin keys have worked from the first release to now — the formats, the upgrades, and *why each change mattered for quantum exposure*. Written 2026-12-10. Facts are taken from primary documents (Satoshi's paper, the BIPs themselves, block explorers for on-chain facts) and every load-bearing claim names its source. Anything not verified is omitted, per this repo's rule.

## v0.1 (January 2009) — the original design

Bitcoin launched 3 January 2009 with Satoshi Nakamoto's client v0.1. The whitepaper (October 2008, `bitcoin.org/bitcoin.pdf`, verified page 1 for this lab) defines ownership purely by key pairs:

> "We define an electronic coin as a chain of digital signatures. Each owner transfers the coin to the next by digitally signing a hash of the previous transaction and the public key of the next owner and adding these to the end of the coin." (whitepaper §2)

And the model that still governs everything: "By convention, the first transaction in a block is always a special case that creates a new coin and belongs to the block creator." (§5 Transactions — the coinbase.)

The cryptography underneath, from the start: **ECDSA on secp256k1**. A private key is a random 256-bit number; the public key is that number multiplied by the curve's generator point. Signing proves you know the private key. This choice — visible pubkey or not — becomes the entire quantum story later, so note the pattern:

- **P2PK (pay-to-public-key)** — the original output format. The full public key sits on-chain in every output. Secure in 2009; permanently exposed to a future quantum computer from the moment the coin is created.
- The genesis block (block 0, mined 3 Jan 2009, timestamp 1231006505 = 2009-01-03 18:15:05 UTC, verified via blockstream.info API) paid its 50 BTC coinbase to a P2PK output. Those coins have never moved — Satoshi's ~1M BTC are substantially early P2PK coinbases, exposed by construction.

## 2010–2011 — addresses appear (P2PKH)

The place where most people meet "keys" changed: instead of publishing the public key, outputs published a **20-byte hash of it**. The address you give someone is base58check(HASH160(pubkey)).

- This was a usability/privacy improvement in its day — shorter addresses, a checksum against typos.
- Quantum consequence (only appreciated later): the pubkey is *hidden* behind a hash until spent. Nobody in 2010 was designing for quantum computers; the benefit was accidental but real, and BIP 341's footnote (2019) is blunt that it was never strong protection.

## April 2012 — P2SH (BIP 16, deployed)

**BIP 16** (Gavin Andresen, assigned 2012-01-03, deployed) added pay-to-script-hash: outputs commit to HASH160(script) instead of a key. Multisig and complex conditions became practical.

- Validation under the new rules applies to blocks with timestamps ≥ 1333238400 (1 April 2012), per the BIP text itself.
- Quantum consequence: another hash-committed type. BIP 360 later classifies it long-exposure-safe until the script is revealed.

## 2012–2015 — the wallet era (BIP 32/39/44)

Key *management* got standardised — this matters because "how keys are derived" decided what later leaked:

- **BIP 32 (assigned 2012-02-11; Wuille)** — hierarchical deterministic wallets: one seed → a tree of keys. Extended public keys (xpubs) let a watch-only wallet derive addresses without private keys. (BIP header verified 2026-12-10.)
- **BIP 39 (assigned 2013-09-10; Palatinus)** — mnemonic seeds: 12–24 words anyone can back up. (Header verified.)
- **BIP 44 (assigned 2014-04-24; Palatinus)** — a standard path layout for multi-account wallets. (Header verified.)

Quantum consequence, noted in BIP 360's glossary: publishing an xpub publishes quantum-vulnerable key material. A convenience feature became an exposure surface.

## August 2017 — SegWit (BIP 141/142/143/144, deployed)

**BIP 141** (Lombrozo, Lau, Wuille; assigned 2015-12-21, deployed) moved scripts/signatures into a separate "witness" and created native witness outputs:

- **P2WPKH** — HASH160(pubkey) in a SegWit v0 witness program; the pubkey appears only in the witness at spend time.
- **P2WSH** — SHA256(script) commitment; same pattern for scripts.

SegWit also fixed transaction malleability (txids no longer cover signature data). Quantum consequence: same hash-protection as P2PKH, plus the witness discount made larger scripts cheaper — groundwork Taproot later stood on.

Activation verified on-chain: block 481824, timestamp 1503539857 = 2017-08-24 01:57:37 UTC (blockstream.info API, checked 2026-12-10).

## November 2021 — Taproot (BIP 340/341/342, deployed)

**BIP 341** (Wuille, Nick, Towns) + **BIP 340 Schnorr** + **BIP 342 Tapscript**. The clever part and the quantum catch are the same line of the spec:

> "Q is computed as P + hash(P||m)G" — and BIP 341: "The public key is directly included in the output in contrast to typical earlier constructions which store a hash of the public key or script in the output."

That rationale footnote is unusually honest for a deployed BIP: hash-hiding was skipped for efficiency, with explicit acknowledgement that quantum protection from hashing is "very weak at best" anyway (transactions are unprotected while confirming; much of the supply never had hash protection). Consequence, classified in BIP 360: **P2TR outputs are long-exposure vulnerable from creation** — the published point Q is exactly what a quantum computer attacks. (Full derivation in `address-types.md`.)

Taproot also brought Schnorr signatures (BIP 340): 64-byte signatures, key aggregation for multisig — better classical crypto, same elliptic-curve family, same quantum problem.

## 2024–2026 — the quantum-response proposals

- **BIP 360 P2MR (Draft, assigned 2024-12-18)** — Beast, Heilman, Foxen Duke. Removes Taproot's key path entirely: output commits only to a Merkle root. BIP 360's abstract names the goal directly: "resistant to long exposure attacks by Cryptographically Relevant Quantum Computers." It does not add PQC signatures; it is designed to carry them later.
- **P2MR + ML-DSA-65 prototype** (zhiran233/bitcoin-quantum-resilience; BIP PR #2398) — first complete design putting a NIST-standard PQC signature (FIPS 204 ML-DSA-65, 3,309-byte signatures) inside a P2MR leaf, with a patched-Core regtest prototype.
- **Fireblocks PQB** — a hash-puzzle, one-time-signature vault that needs no fork at all; unaudited research code, surveyed in `research/pqb-fireblocks.md`.

## The pattern (why this history is in a PQC lab)

Every key-format change from 2009 to 2021 traded on the same assumption: elliptic-curve discrete logarithms stay hard. Each change was good classical engineering — shorter addresses, cheaper multisig, malleability fixes, aggregated Schnorr keys — and each one decided, often incidentally, *whether a public key sits on-chain waiting to be attacked*:

| Era | Format | Pubkey on-chain? | Quantum exposure |
| --- | --- | --- | --- |
| 2009 | P2PK | Always | Long exposure from creation |
| ~2010 | P2PKH | Only at spend | Hash-protected until spent; brief mempool window |
| 2012 | P2SH | Only at spend (script) | Same, one level removed |
| 2017 | P2WPKH / P2WSH | Only at spend (witness) | Same as P2PKH/P2SH |
| 2021 | P2TR | **Always (tweaked key Q)** | Long exposure from creation — a step backwards, knowingly |
| Proposed | P2MR (BIP 360) | Never (Merkle root only) | No key to attack; short-exposure needs PQC sigs |

That last column is the whole reason the migration question exists: Bitcoin never chose its exposure profile for a quantum adversary — it inherited it, one reasonable upgrade at a time. The lab's job is to make the *next* change deliberately.

## References

1. Nakamoto, S. (2008). *Bitcoin: A Peer-to-Peer Electronic Cash System.* bitcoin.org/bitcoin.pdf. (§2 signature chains; §5 coinbase.)
2. Genesis block 0 — hash `000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f`, timestamp 1231006505 (blockstream.info API, checked 2026-12-10).
3. Andresen, G. (2012). *BIP 16: Pay to Script Hash.* Assigned 2012-01-03; rules for blocks ≥ 1333238400.
4. Wuille, P. (2012). *BIP 32: Hierarchical Deterministic Wallets.* Assigned 2012-02-11 (header verified 2026-12-10).
5. Palatinus, M. (2013). *BIP 39: Mnemonic code for generating deterministic keys.* Assigned 2013-09-10 (header verified).
6. Lombrozo, E., Lau, J., Wuille, P. (2015). *BIP 141: Segregated Witness.* Assigned 2015-12-21; activated at block 481824 (2017-08-24 01:57:37 UTC, API-verified).
7. Wuille, P., Nick, J., Towns, A. (2019/2020). *BIP 341: Taproot.* Deployed November 2021; Q construction + rationale footnote quoted from the BIP text.
8. Wuille, P., Nick, J. (2020). *BIP 340: Schnorr Signatures for secp256k1.*
9. Beast, H., Heilman, E., Foxen Duke, I. (2024). *BIP 360: Pay-to-Merkle-Root (P2MR).* Draft, assigned 2024-12-18.
10. zhiran233 (2025). *bitcoin-quantum-resilience* (P2MR + ML-DSA-65); bitcoin/bips PR #2398.
11. Fireblocks Labs (2025). *PQB: Post-Quantum Bitcoin.* github.com/fireblocks-labs/pqb.

*Audit note (updated 2026-12-10): BIP 32/39/44 headers, BIP 16's timestamp rule, BIP 341's Q construction/footnote, BIP 360's classification, whitepaper §2/§5 wording, genesis timestamp, and SegWit's activation block (481824) were all verified directly against the documents/APIs named above. This note previously flagged BIP 32/39 and SegWit activation as unverified; both have now been checked and the flags removed.*
