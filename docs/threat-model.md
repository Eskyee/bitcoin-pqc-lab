# Threat model

Status: first draft for review. This document describes what a quantum adversary could do. It does not predict when such an adversary exists.

## The adversary

A cryptographically relevant quantum computer (CRQC): a machine able to run Shor's algorithm against secp256k1 fast enough to be practical. Whether and when such a machine exists is unknown. This lab does not estimate a date.

## What Shor's algorithm does here

Given a public key on secp256k1, Shor's algorithm can compute the corresponding private key in polynomial time on a large enough error-corrected quantum computer. Someone with the private key can sign valid transactions spending those coins.

## Which coins are exposed

Exposure depends on whether the public key is revealed. See `address-types.md` for the per-type breakdown. In short:

- **Exposed now:** coins in outputs whose public key is already on-chain — reused addresses, and P2PK outputs (including early coinbase outputs).
- **Not yet exposed:** coins in hash-protected outputs (P2PKH, P2SH, P2WPKH, P2WSH, Taproot) where only a hash is published, until the owner spends — at which point the public key is revealed in the spending transaction.

This second category is time-sensitive in a different way: a spending transaction broadcast when a CRQC exists reveals its public key and can be raced.

## The race condition

For a hash-protected output being spent, the public key appears in the mempool before confirmation. An adversary with a fast-enough quantum computer could derive the private key and broadcast a competing spend with a higher fee. Whether this is practical depends on derivation speed versus block time (10 minutes) and fee dynamics. Estimates vary widely and are an open research question for this lab.

## What a quantum adversary cannot do

- Derive a private key from a hash alone (that is Grover's algorithm territory, giving at most a quadratic speedup against pre-image resistance — not a practical key recovery).
- Forge signatures for outputs whose public key has never been revealed, without first exposing it.
- Change consensus rules, rewrite history, or inflate supply. A quantum attack is a theft risk to exposed keys, not a protocol takeover.

## Secondary effects

- **Miners and the mempool:** racing spends create an auction for exposed outputs; fee markets would reflect the value at risk.
- **Lost coins:** coins whose owners are lost, deceased, or inactive cannot move themselves. Any migration design must decide what happens to them — this is a central open question, not a detail. See `open-questions.md`.
- **Confidence:** even a credible *report* of a CRQC, true or not, could move markets before it moves coins.

## Out of scope

Timelines, probability estimates of a CRQC by a given year, and claims about specific vendors' machines. Those are opinions; this lab tracks them as attributed opinions only.
