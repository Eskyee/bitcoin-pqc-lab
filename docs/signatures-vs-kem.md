# Signatures vs KEMs: why Bitcoin needs one, not the other

Written 2026-12-10. One confusion causes most bad quantum takes about Bitcoin: mixing up *encryption* fixes with *signature* fixes. They solve different problems.

## The two different jobs

| | Digital signatures | KEMs / key establishment |
| --- | --- | --- |
| Question answered | "Did the key holder authorise this?" | "Can we agree a secret over a public channel?" |
| Bitcoin uses it for | **Authorising spends** — the only place keys matter | Nothing on-chain; Lightning/noise transports off-chain |
| Quantum threat | Shor derives private key from public key → forge signatures | Shor breaks key exchange → decrypt recorded traffic |
| Standardised fix | ML-DSA (FIPS 204), SLH-DSA (FIPS 205), FN-DSA (draft 206) | ML-KEM (FIPS 203) |

Bitcoin needs the left column. ML-KEM appearing in headlines does not protect a single coin.

## Harvest-now-decrypt-later ≠ spend-later

- **Encryption suffers retroactively:** ciphertext recorded today can be decrypted when a CRQC arrives. This "harvest now, decrypt later" (HNDL) pressure is real for TLS/VPN traffic — and the "case against premature PQC" paper (Cryderman, Dec 2026; filed as attributed argument in `research/community-discussion.md`) makes the sharp version of this point: hybrid key exchange (classical + ML-KEM) is a sound hedge because either half surviving suffices.
- **Signatures do not suffer retroactively the same way:** a past signature's validity doesn't depend on future quantum machines. The risk is *forward*: exposed public keys of unspent coins, and pubkeys revealed in mempools at spend time ([threat model](docs/threat-model.md), [mempool race](research/mempool-race.md)). Hash-protected unspent outputs are not "harvestable" in the HNDL sense — there is no key material recorded to attack until spend day.

Conflating the two produces both panic ("everything must migrate now") and complacency ("hashes are safe, nothing to do"). The accurate position is narrower: exposed-key coins are at long-exposure risk; unexposed coins face a minutes-scale race at spend time; both are signature problems, and both need signatures (or hash constructions) — not KEMs — to fix.

## Where KEMs *do* belong (off-chain, honestly scoped)

Lightning transport, wallet sync encryption, and RPC/TLS connections benefit from hybrid ML-KEM deployments. Recent arXiv work on post-quantum Lightning surfaces (e.g. arXiv:2609.13781, found in the 2026-12-10 sweep by title — *surveyed, not yet read in full*) is the right neighbourhood for that question. This lab's on-chain focus does not extend there yet; labelled gap, tracked in `docs/open-questions.md`.

## The migration consequence

Any Bitcoin proposal whose headline is a KEM is answering the wrong question for on-chain security. The selectable parts are signature schemes (measured in [benchmarks](../research/benchmarks.md)) and output types ([taproot-p2mr-deep-dive](taproot-p2mr-deep-dive.md)). Keep the columns separate and the debate gets much shorter.

Sources: FIPS 203/204/205 publication pages; BIP 360 (long/short exposure); Cryderman 2026 (attributed argument — see `research/community-discussion.md`).
