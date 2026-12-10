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

## Explicitly not used

- Social-media timeline claims ("quantum in 2027", vendor announcements) — no entry without a primary paper behind it.
- Forum threads whose content could not be verified at the cited URL (one attempted fetch during the 2026-12-10 sweep redirected to an unrelated thread; discarded rather than cited).
- AI-generated summaries — including this lab's own. If a claim matters, open the paper.

## To be added (with attribution + verification task)

- Charging/burning proposals for exposed coins (deadline options) — positions exist across developer forums; each needs its author's own text and a `migration-options.md` cross-reference.
- Activation-process opinions (soft fork vs hard fork appetite) — track via issue #8 research.
