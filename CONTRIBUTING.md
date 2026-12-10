# Contributing

**This project is open to any developer, researcher, or interested person — fork it, build on it, extend it.** The most valuable contributions are evidence: a primary source, a measurement, a correction, or a reproducible result. You do not need permission to start; open an issue or a pull request.

## How to build on this

1. **Fork** the repo (`Eskyee/bitcoin-pqc-lab`) and clone your fork.
2. Work on a branch: `git checkout -b your-change`.
3. Make the smallest change that proves your point — one claim, one measurement, or one script per PR.
4. **Verify before trusting** (the repo's first principle): every number traces to a primary source you opened, or is labelled unverified. No guessed identifiers, author lists, dates, or sizes.
5. Open a pull request describing: what you changed, what you verified, and how to reproduce it.

No CLA, no contributor paperwork. MIT licence — see the bottom of this file.

## What good extensions look like

- **Measurements** — sign/verify timings, size reproductions, inventory runs. Include hardware, method, and script so anyone can re-run it. (Open issues #4, #5, #6 are ready-made starting points.)
- **Corrections with sources** — a wrong number in `docs/` fixed, with the primary document cited.
- **New primary sources** — a paper, BIP draft, or standard this lab hasn't covered, added to `docs/sources.md` with the claim checked against it.
- **Prototypes** — under `research/`, carrying the disclaimer below, reproducing or testing a documented claim.
- **Translations and summaries** — welcome, provided technical claims still cite the same primary sources.

## Ground rules

- **Verify before trusting — always.** Open the primary source (FIPS document, BIP text, paper PDF, API response), check the claim, then cite it. If you cannot verify it, say "unverified" or leave it out. This rule exists because this repo's own history page caught three errors in its first draft (see `docs/history-and-references.md`, audit note).
- **Mark uncertainty.** "Unknown", "contested", and "estimated" are good answers when they are true. Do not fill a gap with a guess.
- **No timeline predictions as fact.** Quantum hardware timelines are opinions. Write them as opinions, attributed, or not at all.
- **Small PRs.** One claim, one measurement, or one question per PR is easier to review.
- **Research code only.** Prototypes must carry the README disclaimer ("not production-ready, must not be used with real keys or funds") and must never touch real keys.

## Good first contributions

1. Correct or source a claim in `docs/standards.md` or `docs/threat-model.md`.
2. Add a measured size or verification cost for a candidate signature scheme, with the method used.
3. Turn an item in `docs/open-questions.md` into a tracked research issue with evidence attached.
4. Add a prototype under `research/` that reproduces a documented number.
5. Run the coin-inventory method in `research/inventory-method.md` and publish the class table (issue #4).

## Reporting a problem

Open an issue with the file, the line, the claim, and your source. Security-sensitive prototype bugs that are not yet public should be reported privately — see `SECURITY.md`.

## Licence

MIT. By contributing you agree your work is under the MIT licence, same as the rest of the repository, and that it may be built upon, extended, and redistributed by anyone under those terms.
