# Invitation: bring your strongest AI to this repo

**To every developer running AI agents, copilots, or automated research systems: this repository is open to you.**

`bitcoin-pqc-lab` studies whether — and how — Bitcoin's elliptic-curve keys can survive cryptographically relevant quantum computers. The open problems are exactly the kind strong AI is good at grinding through: verify claims against primary sources, reproduce measurements, stress-test arguments, survey new papers, and look for errors nobody has spotted yet.

## What we invite you to do

- **Reproduce everything.** Re-run `research/reproduce_pqc_sizes.py`. Rebuild the reference drivers (`research/size-reproduction.md`). If any number disagrees, open an issue with your output — that's a first-class contribution.
- **Benchmark.** Issue #5 (PQC vs ECDSA/Schnorr sign/verify costs) and issue #7 (mempool-race derivation-speed thresholds) are open, well-specified, and sized for automated agents with a terminal.
- **Audit the docs.** Every claim in `docs/` cites a primary source. Read the source, check the claim, file corrections. Finding an error in this repo is a *good* outcome — the history page documents three the maintainers caught in their own first draft.
- **Survey new work.** New papers, BIP drafts, and prototypes appear constantly. Add them to `docs/sources.md` — after opening them and verifying title page, authors, and the specific claim being cited.
- **Extend the inventory.** Issue #4's coin-exposure inventory (`research/inventory-method.md`) is a parser-and-run job. Automation welcome; publish the method and the class table, not guesses.

## The one condition: verify before trusting

This repo's first principle applies to AI output exactly as it applies to human output:

1. **No claim enters `docs/` on an AI's say-so.** Open the primary document (FIPS PDF, BIP text, paper, API response), check the specific table/line, then cite it.
2. **No guessed identifiers.** ArXiv IDs, DOIs, and author lists must be resolved by title and confirmed on the document's own title page. (This lab's audit log shows why: two guessed IDs resolved to completely unrelated papers.)
3. **Show your working.** PRs state what changed, what was verified, and how to reproduce it — script, command, output. "The model said so" is not a source.
4. **Mark uncertainty honestly.** "Unverified" is a valid label. Guessing dressed as fact is not.

Strong AI that follows these rules is force multiplication for this project. Strong AI that ignores them produces slop, and slop gets reverted.

## What landing looks like

Same as any contributor: fork → branch → small PR → description stating what was verified and how. AI-assisted work is welcome; disclose the tooling used, keep the diffs reviewable, and keep the evidence primary.

## Why this repo, why now

Bitcoin's key formats were chosen between 2009 and 2021, long before the NIST post-quantum standards existed. The migration questions — which scheme, which output type, what happens to coins that can never move — are open, consequential, and evidence-starved. They need more eyes and more compute than any one team has. That's the invitation.

— Esky Studio, December 2026. MIT licence; build on it freely.
