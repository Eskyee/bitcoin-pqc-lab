# Open questions

The questions this lab is tracking. Each should become a research issue with evidence attached. "Unknown" is an acceptable, honest answer.

## Quantum capability

1. How fast would a CRQC need to derive a secp256k1 key to win the mempool race against a 10-minute block target? (Resource estimates vary by orders of magnitude; cite the primary sources.)
2. What error-correction overheads do current resource estimates assume, and how sensitive are they?

## Exposure

3. How many coins sit in P2PK outputs, and how many of those are in outputs whose owner could plausibly still hold the key?
4. What is the quantum exposure of a Taproot key-path output, precisely? (Tweaked key published on-chain.)
5. How much value sits in reused addresses where the key is already exposed?

## Schemes

6. Measured verification cost of ML-DSA, SLH-DSA, and FN-DSA versus ECDSA/Schnorr on commodity hardware.
7. Signing cost and side-channel requirements for each scheme in a wallet context.
8. Are there any known attacks or weakened parameter sets for the NIST-selected schemes?

## Migration design

9. What happens to lost and dormant coins under each option in `migration-options.md`, and who bears that cost?
10. Hybrid versus clean-cut: what do transaction-size measurements say?
11. Activation mechanism: what are the split risks of each path?
12. Does a PQC output type need SegWit-style witnessing to keep block weight sane, and what does that imply for Taproot?

## Governance

13. Who decides, and by what process? A migration design without an activation path is a paper.
14. What evidence threshold should trigger action — a demonstrated CRQC, a credible resource estimate, or a standards milestone?
