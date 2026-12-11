# Community discussion — attributed opinion only

Status: started 2026-12-10. **Nothing in this file is evidence.** It exists so arguments circulating in public (developer forums, mailing lists, social media) are recorded as *attributed positions* that the lab can then test against primary sources — never cited as fact.

## Rules for entries here

- Name the author/source and date.
- Summarise the position in one or two sentences.
- Link the claim to the primary-source check it needs (issue or doc).
- No paraphrase drift: if unsure what was said, quote or omit.

## Entries

### BIP 360 rationale (primary-adjacent, filed here as argument)

BIP 360's own motivation argues that users' *fear* of quantum computers may justify low-risk quantum-resistant options "regardless of CRQC viability", and cites CNSA 2.0 (upgrade mandates by 2030/2033) and NIST IR 8547 (ECC disallowed in US federal systems after 2035, hybrid excepted) as adoption pressure.

**Verification status (2026-12-10):**
- **IR 8547: VERIFIED.** Final version published October 2026 (`nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf`, read directly). States quantum-vulnerable public-key cryptography to be deprecated after 2030 and disallowed under NIST standards/guidelines after 2035 (2035 also the NSM-10 completion target). BIP 360's summary is accurate.
- **CNSA 2.0 dates (2030/2033): STILL UNVERIFIED in this lab.** NSA pages returned access-denied from this environment (2026-12-10); no primary NSA document has been read. Treat BIP 360's CNSA figures as *BIP 360's claim*, not a lab-verified fact, until someone opens the CNSA 2.0 fact sheet directly. **Retry 2026-12-11:** NSA + defense.gov fact sheet still 403/access-denied from this environment; DHS mirror 404. Status unchanged: HELD OPEN, labelled unverified everywhere it appears. (This is exactly the verify-before-trusting rule working as intended: one citation verified, one held open.)

### BIP 341 footnote (2019)
Wuilles' BIP 341 rationale footnote: hash-hiding public keys is often said to protect against quantum computers, but that protection is "very weak at best" — transactions are unprotected while confirming, and a large portion of supply is not hash-protected regardless. This is now supported by the BIP 360 classification in `docs/address-types.md`; the footnote is retained as the historical argument.

### The counter-position: "premature migration is itself insecure" (Cryderman, Dec 2026)

Source: Brandon Cryderman, *The Security Inversion: Why Premature Post-Quantum Migration Makes Systems Less Secure Today* (github.com/GenericCPU/case-against-premature-pqc, Dec 2026 — **not peer-reviewed; a GitHub-published paper**). Position, faithfully summarised: replacing battle-tested ECC with standalone PQC today trades a distant quantum threat for immediate classical risk — young lattice assumptions (~10–15 years scrutiny vs ~40 for ECC; SIKE and Rainbow fell to classical attacks), leaky implementations (rejection sampling, NTTs, floating-point Gaussian sampling; KyberSlash-class bugs), 16x–779x size growth breaking wallets/MTUs, stateful hash-scheme hazards, and dual-mode parser/downgrade complexity. Its constructive halves: hybrid KEMs where long-term *confidentiality* needs them, address hygiene (never reuse) instead of panic, and gating signature migration on verifiable quantum milestones.

**Lab handling:** filed here as attributed argument. Its HNDL-vs-signatures distinction is adopted (and sourced) in `docs/signatures-vs-kem.md`; its risk magnitudes are NOT adopted as lab facts. The lab's measured data (#5/#6) is the evidence its claims should be tested against — e.g. its "16x to 779x larger" size claim is consistent with our reproduced ratios (Falcon ~10x a Schnorr signature at the small end; SLH-DSA-256f ~780x at the large end), while its side-channel warnings match `docs/curves-and-weaknesses.md`. Read the paper itself before citing it further.

## Explicitly not used

- Social-media timeline claims ("quantum in 2027", vendor announcements) — no entry without a primary paper behind it.
- Forum threads whose content could not be verified at the cited URL (one attempted fetch during the 2026-12-10 sweep redirected to an unrelated thread; discarded rather than cited).
- AI-generated summaries — including this lab's own. If a claim matters, open the paper.

### Ethereum pqai: pq-orbit + EIP-8288 (verified primaries, Dec 2026)

Two distinct Ethereum items were supplied/asserted in chat on 2026-12-11 and must not be conflated with a Bitcoin proposal:

1. **pq-orbit (Ethlabs note, 2026-12-10, Ethereum Magicians #30718 — primary fetched).** Co-authored by Francesco, Barnabé and Caspar; Vitalik is listed among contributors giving input, with an explicit note that opinions are Ethlabs' own. Proposal: replace BLS validator signatures with leanXMSS (~2.2 KB vs 96 B BLS, ~23×, no native aggregation) and cap attesters per epoch (early indications 8k–16k) via a core (largest validators) + rotating orbit, targeting Q1 2027 as a stepping stone to leanVM. Reddit/thread caveats already visible in-thread: economic security/finality weight concentrates in core; leanXMSS is stateful, so backup/restore/failover freshness guarantees matter operationally.
2. **EIP-8288 (Buterin + Coratger, Draft, created 2026-06-03 — EIP page fetched).** "In-mempool signature and proof aggregation": EIP-8141 frame dependencies `(scheme, data_hash, verification_key_hash)` aggregated off-chain into a single recursive STARK required for block validity; schemes include leanSPHINCS (0x10) and leanSTARK (0x11). Motivation (EIP's own numbers): hash-based sigs ~2–3 kB / 150k–200k gas, STARKs >128 kB — aggregation is the size fix. Thread (#28723, fetched) shows the live objections: omission accountability (valid included ≠ complete admitted set), binding `deps` to transactions/`AGGREGATED_VK`, and Vitalik's stated preference for a minimal hash-only base layer.

**NOT verified in this lab session:** (a) the user-pasted "sprint an I* with EIP-8288 + leanPCS by June / CROPS privacy / leave leanSPHINCS out initially" text — no primary post located (web search provider error; Magicians search found EIP-8288/leanPCS references but not that sprint text); file as user-supplied, unverified. (b) The X-summarised "Vitalik Bitcoin path: new Taproot version removing EC key path + opcode for SPHINCS (spelled SHRINCS in the summary), no paternalism" — no primary Vitalik Bitcoin post located this session; treat as social summary only. Note: EIP-8288 explicitly chose a frame mode *instead of* an EVM opcode in its rationale headings — do not import "opcode" language into Bitcoin claims without a Bitcoin primary.

**Theory test against THIS lab's measured numbers (#5/#6, rerun 2026-12-11: all MATCH):**
- Size thesis **supported**: raw PQ signatures are 2–3 kB-class (SLH-DSA-128s measured 7,856 B here; EIP-8288 quotes ~2–3 kB leanSPHINCS) vs 64 B Schnorr — aggregation/sampling is unavoidable at validator-set scale, exactly pq-orbit's premise. Our fee-economics page reaches the analogous Bitcoin conclusion (throughput collapses 23×–725× without mitigation).
- "Leave leanSPHINCS aggregation out first, bound risk to opt-in users" is **consistent with staged/opt-in migration** in `docs/decision-paper.md`, but the lab cannot verify Vitalik proposed that staging for Ethereum, let alone Bitcoin.
- Stateful XMSS risk is real in *both* designs' neighbourhoods: state reuse across backup/failover can leak keys. SLH-DSA (stateless FIPS 205) avoids that specific hazard at large size/slow-sign cost — a genuine trade, not a free win either way.
- Bitcoin relevance is by analogy only: Bitcoin has no validator attestation set to sample down to 8k–16k; its analogue pressure is block weight/fees and mempool race, not epoch attester counts. Import the lesson (aggregation/sampling trade-offs), not the mechanism.

**Verification task for contributors:** locate primaries for (a) and (b) above (exact post URLs), then upgrade/downgrade these labels. Until then: pq-orbit + EIP-8288 = verified Ethereum primaries; sprint/leanPCS-by-June + Bitcoin-Taproot-opcode summary = unverified.

### Classical curve-bump pack: bk383/bk511 + SHRINCS + Tripwire, BN254 post (filed 2026-12-11)

**Summary (attributed):** rbtc draft BIPs (Brandon Black) propose bk383/bk511 Koblitz-style Schnorr curves with spare-bit parity encodings, reuse of `OP_CHECKSIG*` at weights 147/195, `OP_CHECKSHRINCS*` for hash-based SHRINCS, and opt-in `OP_TRIPWIRE` disabling — responding to Delving 3338's P2MR+SHRINCS+P-521 design (AntoineP/sipa et al.) and a *claimed, undemonstrated* classical secp256k1 ECDLP breakthrough. Social posts (EV_Trapper BN254-vs-secp256k1, DocumentingBTC Lightning screenshot) argue classical-attack immunity/firsts.

**Lab test (full paper: `docs/bk-curves-and-classical-break-claims.md`):** bk parameters independently rechecked (primality, generator rule, twist, n·G=∞ — all pass); libbkcurves bench rerun on Apple M4 (bk383 2.59× under weight; bk511 asm 4.39×/portable 4.62× — *over* its 195 ceiling here, matching the draft's portable-C caveat); Delving #1/#3/#5/#186 fetched (Tripwire expectations verified; Jan-2027/existential framing not found); BN254 k=12→3,048-bit arithmetic verified, and classical tower-NFS must never be conflated with quantum Shor exposure. Lightning image = screenshot only, unverified. **Follow-up:** MORFMOD’s later 17-page report and new cost model are assessed in [`docs/pairings-not-panic.md`](../docs/pairings-not-panic.md), with reproducible math, one explicit Lucas-certificate correction, and its unverified Anthropic attribution retained as a limitation.

**Labels:** draft BIPs = verified-as-proposals; parameter arithmetic = lab-verified; validation-budget claim = conditional/machine-dependent; P-521 “~75%” = unverified; classical break = claimed/undemonstrated; Vitalik-Bitcoin-Taproot-opcode summary = still unverified (no primary located).

## To be added (with attribution + verification task)

- Charging/burning proposals for exposed coins (deadline options) — positions exist across developer forums; each needs its author's own text and a `migration-options.md` cross-reference.
- Activation-process opinions (soft fork vs hard fork appetite) — track via issue #8 research.
