# Address types and public-key exposure

Status: first draft for review.

The single most important variable in the quantum risk to a coin is whether its public key has ever been published on-chain.

## Types that expose the public key

| Type | When exposed | Quantum risk |
| --- | --- | --- |
| P2PK (pay-to-public-key) | Always — the key is the output | Exposed immediately and permanently until spent |
| Any address reused after spending | Key revealed by the first spend | Exposed for any remaining balance |
| Taproot key-path spends | Taproot output key revealed on spend | Exposed after first spend |

## Types that hide the public key behind a hash

| Type | Published on-chain | Revealed on spend |
| --- | --- | --- |
| P2PKH | HASH160(public key) | Public key |
| P2SH | HASH160(redeem script) | Redeem script, then public key |
| P2WPKH | HASH160(public key) | Public key |
| P2WSH | SHA256(witness script) | Witness script, then public key |
| P2TR (unspent) | Tweaked x-only public key | Output key is itself a public key — see note |

Pay-to-witness and pay-to-script outputs publish only a hash of the key or script. Deriving the key from that hash is a pre-image problem, not a Shor problem.

Note on Taproot (P2TR): the output key is a tweaked public key published on-chain, so it is technically a revealed public key. However, the tweaked key is not directly the signer's secp256k1 key in a way that lets an attacker sign as that signer without the private key; key-path spends require the internal key plus tweak knowledge. Treat Taproot's quantum exposure as a distinct case requiring its own analysis — it is tracked in `open-questions.md` rather than settled here.

## Practical consequences

1. **Reuse is the enemy.** Every reuse of a spent-from address publishes the key for any remaining funds.
2. **Dormant P2PK coins are permanently exposed.** Early coinbase outputs are P2PK. Their owners cannot be assumed to be able or willing to move them.
3. **Hash protection is a delay, not immunity.** It holds until the moment of spending, when the race described in `threat-model.md` begins.

## What this lab needs

- A verified inventory count of coins by exposure class, with method and block height.
- Confirmation of the Taproot case above from primary sources.
