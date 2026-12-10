# Method: coin inventory by exposure class (issue #4)

Status: method draft, 2026-12-10. No counts are asserted by this lab yet. This document describes how counts *would* be produced reproducibly, so the eventual numbers can be checked.

## Classes (BIP 360 long-exposure classification)

| Class | Definition |
| --- | --- |
| A. Long-exposure vulnerable | P2PK outputs; P2MS outputs; unspent balances under any key already revealed by a prior spend (address reuse); unspent P2TR outputs |
| B. Hash-protected, never spent from | Unspent P2PKH / P2SH / P2WPKH / P2WSH outputs whose key/script has never been revealed |
| C. Hash-protected but key revealed, balance remains | Same as B types, but the key was revealed by an earlier spend and funds remain under it (subset of A by value, tracked separately for migration design) |
| D. Taproot spent-from, balance remains | P2TR outputs spent via key path at least once with remaining balance under the same key (subset of A, tracked separately because P2TR is exposed from creation) |

Short-exposure risk applies at spend time to nearly all classes and is not counted here; this inventory measures the long-exposure classes BIP 360 enumerates.

## Reproducible procedure

1. Parse the full UTXO set at a stated block height with a stated parser (Bitcoin Core `dumptxoutset`, or an independent parser — ideally both, cross-checked).
2. For every UTXO, record: script type, value, and (for reuse detection) whether the spending key/script has ever appeared in a confirmed spend.
3. Reuse detection requires a spent-output index: scan all historical spends, collect every revealed pubkey/hash-of-pubkey/script, then mark UTXOs whose controlling key is in that set.
4. Aggregate value by class. Publish: block height, parser + version, script, and the aggregate table. Individual addresses/UTXOs need not be published.
5. Cross-check totals against the known supply at that height.

## Known pitfalls

- **P2SH ambiguity:** a P2SH UTXO's inner script is unknown until spent; class B until revealed, then reclassify by the revealed script.
- **"Lost" is not measurable from chain data.** Dormancy is measurable; loss is not. This lab will report "unmoved since YEAR X" distributions, never "lost coins = N".
- **Taproot internal keys:** unspent P2TR is class A regardless of script path (the output key Q is published — see `docs/address-types.md`).

## Deliverable

A script under `research/` implementing the above, run at a stated height, outputting the class table. Until that runs, this repository asserts **no inventory numbers** — only the method and the classification.
