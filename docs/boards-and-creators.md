# Boards, creators & learning links

Real developer boards and creators working on this subject — verified live 2026-12-11. **Podcasts/social are learning aids, not evidence.** Anything that matters must still trace to a paper, BIP, or spec in [sources](../docs/sources.md). Unverified items are labelled at the bottom — never silently upgraded.

## Developer boards (where the actual work happens)

| Board | What it's for | Link |
| --- | --- | --- |
| Delving Bitcoin | Bitcoin protocol design — the cryptography-upgrade design (SHRINCS/P-521/Tripwire) lives here | https://delvingbitcoin.org/t/design-for-a-bitcoin-cryptography-upgrade/3338 |
| Bitcoin Dev mailing list | BIP proposals & review (Tripwire origin: Wuille, bitcoindev 2026-06-25) | https://groups.google.com/g/bitcoindev |
| bitcoin/bips (GitHub) | BIP texts & PRs (BIP 360 P2MR, SHRINCS submissions) | https://github.com/bitcoin/bips |
| rbitcoin-org/bips | Draft pack: bk383/bk511 curves, bk-tapscript, OP_CHECKSHRINCS, OP_TRIPWIRE | https://github.com/rbitcoin-org/bips (branches `bk-tapscript`, `rbtc/pq-outline`) |
| Ethereum Magicians | Ethereum pqai debate: pq-orbit (#30718), EIP-8288 (#28723) | https://ethereum-magicians.org |
| NIST PQC | Standards process & FIPS texts | https://csrc.nist.gov/projects/post-quantum-cryptography |

## Creators & implementations (real devs, real code)

| Creator / project | What they built | Link |
| --- | --- | --- |
| Brandon Black (rbtc) | bk383/bk511 curves, libbkcurves port, SHRINCS tapscript drafts | https://github.com/rbitcoin-org/libbkcurves |
| SHRINCS team (conduition, Heilman, Kudinov, Kurbatov, Nick, remix7531) | SHRINCS hash-based PQ signatures (SHA-256 only) | https://github.com/SHRINCS/bips |
| SQIsign team | Smallest PQ signatures (200–406 B) — spec v3.0 | https://sqisign.org |
| AntoineP, Pieter Wuille (sipa) et al. | Delving cryptography-upgrade design (P2MR + SHRINCS + P-521 + Tripwire) | Delving topic 3338 above |
| zhiran233 | P2MR + ML-DSA-65 prototype with measured Core costs | https://github.com/zhiran233/bitcoin-quantum-resilience |
| Fireblocks Labs | PQB fork-free hash-puzzle vault (unaudited research) | https://github.com/fireblocks-labs/pqb |
| cryptoquick | libbitcoinpqc (ML-DSA-44 + SLH-DSA-SHA2-128s primitives) | https://github.com/cryptoquick/libbitcoinpqc |

## Watch / listen (verified titles — context, not evidence)

- **Ted Hesser — “I Asked an RSA Inventor If AI Could Break His Encryption”** (YouTube, 2026-12-02, 44 min). Interview with Len Adleman (RSA co-inventor) prompted by the “AI cracked RSA-2048” rumour cycle. Title/channel/date/description verified from the page 2026-12-11. **Relevance labelled honestly: this is about RSA/AI rumours, not Bitcoin or secp256k1.** Watch it as a masterclass in how break-claims should be tested — then read our [threat model](../docs/threat-model.md) for the ECC/quantum side. https://youtu.be/F_amnD9Hw80

## Watch alongside the guides (verified titles/channels/dates)

Pair each video with its guide. Videos build intuition; the guides carry the receipts.

| Pair with | Watch | Why this one |
| --- | --- | --- |
| [Threat model](threat-model.md) · [Mempool race](../research/mempool-race.md) | **SandboxAQ — “NIST's PQC Standardization Explained – Full Conversation”** (2024-08-14, 17 min) — https://youtu.be/E5GrgcyoA3o | Standards-process context from the FIPS 204/205 announcement week. Context, not citation — the threat model above governs. |
| [Standards](standards.md) | **SandboxAQ — “NIST's PQC Standardization Explained – Full Conversation”** (2024-08-14, 17 min) — https://youtu.be/E5GrgcyoA3o | Standards-process context from the FIPS 204/205 announcement week. |
| [Schemes deep dive](schemes-deep-dive.md) | **Computerphile — “Post Quantum Cryptography”** (2026-04-02, 13 min) — https://youtu.be/_MoRcYLN-7U · **Cryptography 101 — ML-DSA** (2026-07-08, 9 min) https://youtu.be/JvqUS8Ai87g · **Falcon/FN-DSA** (2026-07-13, 8 min) https://youtu.be/caLRQfGOElY | Lattice/signature intuition before the maths. Check every number in the guides. |
| [Taproot vs P2MR](taproot-p2mr-deep-dive.md) · [Key history](bitcoin-key-history.md) | **MIT OpenCourseWare — “16. MAST, Taproot, Graftroot”** (2019-07-12, 76 min) https://youtu.be/gF4Mkkhyz1Q · **Bitcoin Optech — “Taproot and Schnorr Workshop Intro”** (2019-10-29, 8 min) https://youtu.be/1gRCVLgkyAE · **aantonop — Taproot SOB#455** (2021-02-22, 24 min) https://youtu.be/_dqDP1qZHd4 | The actual Taproot design lineage (MAST→Taproot) from primary-adjacent lectures. |
| RSA/AI rumour-testing (context) | **Ted Hesser — Len Adleman interview** (2026-12-02, 44 min) — https://youtu.be/F_amnD9Hw80 | RSA, not Bitcoin — labelled non-evidence above. Useful for how break-claims get tested. |

Excluded deliberately: short-form “quantum will steal your Bitcoin” channels (VirtualBacon/Crypto Tips titles found in search, 2026) — sensational framing, no primary sourcing. If a creator earns inclusion with receipts, add them with title/channel/date verified the same way.

## Labelled unverified (do not cite as fact)

- **Vitalik Bitcoin Taproot+opcode summary** (X paraphrase, “SHRINCS”): no primary post located — see `community-discussion.md`.
- **“First quantum-resistant Lightning transaction”** (DocumentingBTC screenshot): no txid/network/code supplied — screenshot only.
- **BN254 $/power/ASICS figures** (EV_Trapper post): qualitative pairing-bridge contrast correct; cost model unverified. Classical ≠ quantum.
- **CNSA 2.0 “2030/2033” dates**: NSA fact sheet still unreachable from this lab (403s, 2026-12-11 retry). IR 8547 (2030/2035) verified; CNSA held open.
- **Claimed classical secp256k1 break**: claimed (Delving #1), undemonstrated in every primary fetched.

## How to use this page

Boards first (Delving + bitcoindev + bips are where decisions actually form), code second (read the drafts, run the benches, file corrections), videos last (context and intuition — never as the citation). If you find a primary for anything labelled unverified above, open an issue or PR with the link and the page gets upgraded. Verify before trusting — always.
