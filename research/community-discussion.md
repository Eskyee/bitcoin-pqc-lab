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
- **CNSA 2.0 dates (2030/2033): STILL UNVERIFIED in this lab.** NSA pages returned access-denied from this environment (2026-12-10); no primary NSA document has been read. Treat BIP 360's CNSA figures as *BIP 360's claim*, not a lab-verified fact, until someone opens the CNSA 2.0 fact sheet directly. (This is exactly the verify-before-trusting rule working as intended: one citation verified, one held open.)

### BIP 341 footnote (2019)
Wuilles' BIP 341 rationale footnote: hash-hiding public keys is often said to protect against quantum computers, but that protection is "very weak at best" — transactions are unprotected while confirming, and a large portion of supply is not hash-protected regardless. This is now supported by the BIP 360 classification in `docs/address-types.md`; the footnote is retained as the historical argument.

### The counter-position: "premature migration is itself insecure" (Cryderman, Dec 2026)

Source: Brandon Cryderman, *The Security Inversion: Why Premature Post-Quantum Migration Makes Systems Less Secure Today* (github.com/GenericCPU/case-against-premature-pqc, Dec 2026 — **not peer-reviewed; a GitHub-published paper**). Position, faithfully summarised: replacing battle-tested ECC with standalone PQC today trades a distant quantum threat for immediate classical risk — young lattice assumptions (~10–15 years scrutiny vs ~40 for ECC; SIKE and Rainbow fell to classical attacks), leaky implementations (rejection sampling, NTTs, floating-point Gaussian sampling; KyberSlash-class bugs), 16x–779x size growth breaking wallets/MTUs, stateful hash-scheme hazards, and dual-mode parser/downgrade complexity. Its constructive halves: hybrid KEMs where long-term *confidentiality* needs them, address hygiene (never reuse) instead of panic, and gating signature migration on verifiable quantum milestones.

**Lab handling:** filed here as attributed argument. Its HNDL-vs-signatures distinction is adopted (and sourced) in `docs/signatures-vs-kem.md`; its risk magnitudes are NOT adopted as lab facts. The lab's measured data (#5/#6) is the evidence its claims should be tested against — e.g. its "16x to 779x larger" size claim is consistent with our reproduced ratios (Falcon ~10x a Schnorr signature at the small end; SLH-DSA-256f ~780x at the large end), while its side-channel warnings match `docs/curves-and-weaknesses.md`. Read the paper itself before citing it further.

## Explicitly not used

- Social-media timeline claims ("quantum in 2027", vendor announcements) — no entry without a primary paper behind it.
- Forum threads whose content could not be verified at the cited URL (one attempted fetch during the 2026-12-10 sweep redirected to an unrelated thread; discarded rather than cited).
- AI-generated summaries — including this lab's own. If a claim matters, open the paper.

## To be added (with attribution + verification task)

- Charging/burning proposals for exposed coins (deadline options) — positions exist across developer forums; each needs its author's own text and a `migration-options.md` cross-reference.
- Activation-process opinions (soft fork vs hard fork appetite) — track via issue #8 research.
