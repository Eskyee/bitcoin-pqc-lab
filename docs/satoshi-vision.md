# Deep dive: Satoshi's original vision (2008 whitepaper)

Why this page exists: every migration proposal in this repo will be judged against Bitcoin's *original stated purpose*, in Satoshi Nakamoto's own words — not later slogans. Written 2026-12-10 from the whitepaper PDF (`bitcoin.org/bitcoin.pdf`, 9 pages, read directly for this lab). Quotes are from the paper; section numbers (§) are the paper's own. Anything labelled **lab reading** is our inference, kept separate from quotes.

![Vision pillars](../assets/satoshi-vision.svg)

## The problem, in Satoshi's words (§1 Introduction)

Commerce online depended on financial institutions as trusted third parties. Satoshi lists the costs of that trust model precisely:

- Transactions cannot be completely non-reversible, because institutions "cannot avoid mediating disputes."
- Mediation costs limit "the minimum practical transaction size," cutting off "small casual transactions."
- Reversibility spreads the need for trust: merchants must collect more information than they otherwise would; some fraud is accepted as unavoidable.

The proposed replacement is one sentence, and it is the vision everything else in this lab is measured against:

> "What is needed is an electronic payment system based on cryptographic proof instead of trust, allowing any two willing parties to transact directly with each other without the need for a trusted third party." (§1)

## The six pillars

### 1. Cryptographic proof instead of trust (§1, §12)

The mechanism proposed is "a peer-to-peer distributed timestamp server to generate computational proof of the chronological order of transactions" (§1), securing the system "as long as honest nodes collectively control more CPU power than any cooperating group of attacker nodes" (§1). The conclusion restates the whole idea: "We have proposed a system for electronic transactions without relying on trust" (§12).

**Lab reading:** a quantum migration is faithful to the vision only if it *preserves* trustlessness. A fix that requires trusting a committee, custodian, or emergency key to move or freeze coins trades one trust dependency for another — that trade-off must be named, not hidden inside a signature algorithm choice.

### 2. Ownership as a signature chain (§2 Transactions)

> "We define an electronic coin as a chain of digital signatures. Each owner transfers the coin to the next by digitally signing a hash of the previous transaction and the public key of the next owner..." (§2)

Note what the paper does and does not say: it speaks of *digital signatures* generically. It does not name ECDSA or secp256k1 in the extracted text (this lab searched the PDF for "ECDSA" and "elliptic" — no hits). The 2009 implementation chose secp256k1; the paper's commitment is to the *function* — strong control of ownership by signature (§12: "coins made from digital signatures, which provides strong control of ownership") — not to one curve forever.

**Lab reading:** replacing the signature scheme to preserve that function, when the underlying hard problem fails, is continuity with the vision, not a departure from it. Conversely, a migration that weakened ownership control (e.g. discretionary freezes) would depart from the vision even if the cryptography were sound.

### 3. A public history nobody can rewrite (§1, §3, §12)

Transactions are timestamped by hashing into "an ongoing chain of hash-based proof-of-work, forming a record that cannot be changed without redoing the proof-of-work" (§1). The conclusion: a peer-to-peer network using proof-of-work records "a public history of transactions that quickly becomes computationally impractical for an attacker to change if honest nodes control a majority of CPU power" (§12).

**Lab reading — the quantum exception.** The paper's security condition is about *majority CPU power*. Key recovery breaks that frame for exposed keys: an attacker who derives a private key from a published public key does not need majority hashpower, does not race a chain, and does not rewrite history — they simply create a *valid* new spend, offline, at leisure. This is exactly BIP 360's "long exposure" (§10 of [threat model](threat-model.md)). For buried, already-spent-from addresses the majority assumption still protects (key known, funds gone); for unspent exposed outputs it does not.

### 4. Incentives that make honesty profitable (§6 Incentive)

The paper is explicit that security is economic, not just mathematical:

- The coinbase "adds an incentive for nodes to support the network, and provides a way to initially distribute coins into circulation, since there is no central authority to issue them" (§6).
- New coins are analogous to gold mining: "In our case, it is CPU time and electricity that is expended" (§6).
- Fees fund the incentive after issuance: "Once a predetermined number of coins have entered circulation, the incentive can transition entirely to transaction fees and be completely inflation free" (§6).
- Even a majority attacker "ought to find it more profitable to play by the rules... than to undermine the system and the validity of his own wealth" (§6).

**Lab reading:** migration design inherits two constraints from this section. Fees are not an accident — they are the eventual security budget, so a migration that makes ordinary transactions unaffordable (see [fee economics](fee-economics.md)) attacks the incentive model, not just UX. And "completely inflation free" rules out funding a migration by minting new coins; freezing is a different act (confiscation by inaction) and must be debated as itself, not smuggled in as issuance policy. See [decision paper](decision-paper.md).

### 5. Privacy by unlinkability, not by secrecy (§10 Privacy)

Satoshi does not promise banking-style secrecy — all transactions are announced publicly. Privacy comes from breaking the identity link:

> "...privacy can still be maintained by breaking the flow of information in another place: by keeping public keys anonymous. The public can see that someone is sending an amount to someone else, but without information linking the transaction to anyone." (§10)

> "As an additional firewall, a new key pair should be used for each transaction to keep them from being linked to a common owner." (§10)

With an honest caveat: "Some linking is still unavoidable with multi-input transactions... if the owner of a key is revealed, linking could reveal other transactions that belonged to the same owner." (§10)

**Lab reading:** the original privacy model *assumes* fresh keys and anonymous pubkeys. Address reuse and permanently published keys — the exact patterns that create quantum long exposure — also break this 2008 privacy design. The quantum problem and the privacy problem have the same root cause here: a public key published once, forever, linkable to an owner. PQC output types that hide keys until spend (hash commitments, P2MR) restore both properties at once; that convergence is a point in their favour that pure signature-swapping misses.

### 6. Robust simplicity; nodes vote with CPU (§12 Conclusion)

> "The network is robust in its unstructured simplicity. Nodes work all at once with little coordination. They do not need to be identified, since messages are not routed to any particular place and only need to be delivered on a best effort basis. Nodes can leave and rejoin the network at will, accepting the proof-of-work chain as proof of what happened while they were gone. They vote with their CPU power, expressing their acceptance of valid blocks by working on extending them and rejecting invalid blocks by refusing to work on them. Any needed rules and incentives can be enforced with this consensus mechanism." (§12)

Storage was considered in the same spirit (§7): old blocks can be compacted/pruned, and even keeping all headers costs only ~4.2 MB/year at 10-minute blocks — "storage should not be a problem" under 2008 growth assumptions (§7).

**Lab reading:** activation legitimacy in this vision comes from the node's choice to extend a chain, not from a foundation's announcement. A PQC migration that needs a flag-day, a trusted coordinator, or mandatory identity fails the simplicity/churn test even if its cryptography is perfect. Soft-fork-shaped, opt-in steps (new output types) fit the vision's mechanics; hard deadlines are the ones that strain it — see [decision paper](docs/decision-paper.md) activation analysis.

## Broken down: what each pillar means for the future

| Pillar (source) | What it means for the future |
|---|---|
| **Proof instead of trust** (§1, §12) | A migration must not replace mathematical security with trust in a coordinator, custodian, foundation, or emergency committee. Any proposal needing trusted migration infrastructure fails the founding test even if the new cryptography is strong. |
| **Signature-chain ownership** (§2, §12) | Future ownership should remain provable by the holder’s key/signature, not by permission from an intermediary. Replacing secp256k1 is compatible with the vision; weakening owner control is not. |
| **Public history + majority work** (§1, §3, §12) | Quantum key recovery creates a new attack outside the paper’s majority-hashpower model. Future design must specifically protect exposed public keys; ordinary confirmation depth alone cannot protect a published key. |
| **Incentives ending inflation-free** (§6) | Future security must be funded without new issuance. Large PQC signatures raise fee pressure, so migration must preserve affordable ordinary use and avoid solving costs by inflation or confiscatory shortcuts. |
| **Privacy by unlinkability** (§10) | The future-safe pattern is fresh, anonymous keys and commitments that are not permanently linkable. Address reuse is doubly bad: privacy loss today and quantum exposure tomorrow. |
| **Robust simplicity / vote with CPU** (§12) | Future upgrades should spread like earlier Bitcoin upgrades: opt-in, backward-compatible where possible, and adopted by nodes choosing to extend the chain—not imposed by flag day. |
| **Disk-space pruning** (§7) | Node cost remains a first-order constraint. A future signature scheme must be judged by bandwidth, validation, storage, and home-node practicality, not cryptographic elegance alone. |

### The future test

A credible post-quantum path should pass all six checks:

1. **No new trusted party.**
2. **Owners still prove ownership directly.**
3. **Exposed keys are retired or never published.**
4. **Ordinary transactions remain economically usable.**
5. **Fresh keys/commitments limit linkability and exposure.**
6. **Adoption is opt-in and node-enforced, with the lost-coin decision made explicitly.**

That framing—not nostalgia—is the useful legacy of the original vision.

## What the vision does not settle

Honesty about the source cuts both ways:

- **The paper never mentions quantum computers.** Written in 2008, eight years before NIST's PQC call (2016), it cannot be cited *for* or *against* any specific migration. Anyone claiming "Satoshi would have…" is speculating; this lab grades proposals against the paper's *stated functions* instead.
- **"Small casual transactions" vs fee-funded security** is a tension inside the vision itself (§1 wants small txns cheap; §6 funds security from fees). PQC signature sizes intensify it ([fee economics](fee-economics.md)) — the paper provides the criteria, not the resolution.
- **Escrow is contemplated, not forbidden** (§1: "routine escrow mechanisms could easily be implemented to protect buyers") — irreversibility protects sellers by default, but the vision allows layered protections above the base protocol. Relevant context, not a quantum argument.
- **Majority-CPU security is an assumption, not a guarantee** (§1, §11 Calculations) — the paper itself models attacker catch-up probability. Quantum key recovery is a *different* failure mode than the one modelled: it bypasses the race entirely for exposed keys (pillar 3 above).

## The one-paragraph summary

Satoshi's vision, stripped to its testable commitments: **direct transfers, cryptographic proof instead of trusted intermediaries, ownership by signature chains, a public history secured by majority work, honest incentives ending inflation-free, privacy by unlinkable fresh keys, and rules enforced by nodes voting with CPU — in an unstructured network anyone can join or leave.** A post-quantum migration earns its place by preserving those functions under a failed hardness assumption. Measured against that standard, the ordering in our [decision paper](decision-paper.md) — inert output types first, measured scheme choice second, explicit lost-coin decision last — is not a styling preference. It is the vision, applied.

Sources: Nakamoto, S. (2008). *Bitcoin: A Peer-to-Peer Electronic Cash System.* bitcoin.org/bitcoin.pdf — §1 (problem/vision), §2 (signature chains), §6 (incentive), §7 (disk space), §10 (privacy), §11 (calculations), §12 (conclusion). All quotes verified against the PDF text 2026-12-10; "lab reading" paragraphs are inference and labelled as such.
