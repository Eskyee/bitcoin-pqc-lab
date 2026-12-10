# FAQ — plain answers, sourced

For public readers arriving from social media. Short answers first; every factual claim links to the doc that proves it. Written 2026-12-10.

## Is Bitcoin going to be hacked by quantum computers tomorrow?

No. No machine today is within orders of magnitude of breaking secp256k1. The best published 2026 estimate needs ~1,462 logical qubits and ~26 days on optimistic trapped-ion assumptions ([mempool-race](research/mempool-race.md)). This lab tracks *estimates and thresholds*, not countdown clocks — and anyone selling you a date is guessing.

## So why research it now?

Because migrations take years. Wallet software, exchanges, and users need lead time; designing under time pressure is how mistakes happen. The question "what would we do, and what would it cost?" is answerable now, with measurements ([benchmarks](research/benchmarks.md), [fee economics](docs/fee-economics.md)).

## What exactly is at risk?

Only coins whose **public key is already on-chain**: early P2PK outputs (including Satoshi-era coinbases), reused addresses, unspent Taproot outputs. Hash-protected outputs (P2PKH and friends) hide the key until spent ([address types](docs/address-types.md)). At spend time, every classical transaction briefly exposes its key in the mempool — the "race" ([mempool race](research/mempool-race.md)).

## Can my coins be stolen from a hash?

Not practically. A hash reveals no key; quantum speedups there are quadratic (Grover), not exponential (Shor). BIP 341's own footnote calls hash protection weak *in practice* because spends expose keys anyway — different claim, both documented ([threat model](docs/threat-model.md)).

## What would the fix look like?

Three layers, not one: (1) a new output type with no exposed key (BIP 360 P2MR), (2) post-quantum signatures inside it (ML-DSA / SLH-DSA / Falcon — measured in this repo), (3) a debated decision about coins that can never move ([migration options](docs/migration-options.md), [decision paper](docs/decision-paper.md)).

## Won't bigger signatures wreck fees?

They change them a lot: at measured sizes, a block holds ~20–625 PQC-signed inputs vs ~14,500 classical ones ([fee economics](docs/fee-economics.md)). That cost is the central engineering trade-off — which is why this independent lab measures instead of advocates.

## Should AI rewrite Bitcoin Core from scratch?

No — patch the lock, don't demolish the house. Full argued position: [Rewrite or patch?](docs/rewrite-or-patch.md). Short version: quantum breaks one signature scheme, not the whole client; a rewrite risks consensus bugs and a chain split, while staged output types + PQC signatures keep the proven foundation.

## Is there a serious "don't migrate yet" argument?

Yes — and this repo files it as attributed argument, not evidence: Cryderman (Dec 2026), *The Security Inversion*, argues premature migration trades a distant threat for immediate implementation risk (young lattice assumptions, side channels, size/DoS surface), and distinguishes signatures from encryption (*harvest-now-decrypt-later* does not apply to unspent outputs). Read it in `research/community-discussion.md` context; the lab's position is to measure both sides.

## Does AI help or hurt here?

Both. The repo invites AI builders ([AI invitation](docs/ai-invitation.md)) under one rule: **verify before trusting**. AI output is a draft until checked against the primary document. Strong agents that show their sources are force multiplication; confident guesses are slop and get reverted.

## What can I do?

- **Read** the [Index](INDEX.md) 10-step path.
- **Verify** any claim that matters to you — sources are linked everywhere ([sources](docs/sources.md)).
- **Contribute** measurements, corrections, or the open coin inventory (#4) — see [Contributing](CONTRIBUTING.md).
- **Not** move funds based on this repo. It is research, not advice, and nothing here is production-ready.

## Who runs this?

Esky Studio (founder-led, London). Public MIT research; national-standard documents and peer-reviewed papers are the evidence base. Funding/affiliation claims: none beyond the studio itself — judge the receipts, which are all in the repo.
