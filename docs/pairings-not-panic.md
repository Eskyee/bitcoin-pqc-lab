# Anthropic’s Cryptography Shock: Pairings, Not Panic

Status: lab article written 2026-12-11. This is a source-checked assessment of public claims, **not** an independent disclosure of Anthropic’s private research. Conditional cost models are labelled as models throughout.

> **Bottom line:** the public material examined by MORFMOD describes optimizations to an existing STNFS attack pipeline against pairing-friendly curves, particularly BN254. It does not demonstrate a general ECDLP break or imply that the same mechanism breaks Bitcoin’s secp256k1. It also does not independently identify Anthropic’s undisclosed discovery.

## The announcement—and the information vacuum

On 5 December 2026, [Anthropic and OpenAI announced](https://www.anthropic.com/news/joint-statement-cryptography) that researchers testing unreleased models had separately found weaknesses in some cryptography protecting the internet. They said the weaknesses had always existed in the underlying mathematics, did not affect NIST’s post-quantum standards, and presented no immediate threat to the public.

The companies did not identify the affected algorithms or publish their methods. Their link to the [US government’s 2 December statement](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities) likewise says the discoveries do not present an “immediate and widespread threat”; it does not provide a technical attack description.

That restraint may be appropriate for coordinated disclosure. It also leaves the public unable to test claims about scope. Speculation subsequently moved faster than the evidence, including claims that elliptic-curve cryptography in general—and Bitcoin’s signatures in particular—had been broken.

MORFMOD entered that vacuum with [*BN254 Target-Field Cryptanalysis and the Mathematical Separation of secp256k1*](https://evtrapper.com/pairbasedcurves), a 17-page report dated 10 December. Its strongest result is a curve-specific mathematical distinction, not the social-media label “Anthropic debunked.”

## What exTNFS and STNFS actually attack

Pairing-friendly curves provide an efficiently computable bilinear map into a finite-field target group. In simplified form, a suitable pairing gives:

\[
P=dG \implies e(P,Q)=e(G,Q)^d.
\]

Recovering \(d\) in the target group therefore recovers the same discrete logarithm. The attacker can compare a direct group attack with a reduction into the pairing’s finite-field target.

That is where the extended and special tower number field sieve families—exTNFS and STNFS—enter. They solve discrete logarithms in suitable finite fields; they are not universal breaks of elliptic-curve arithmetic and are not the same threat model as Shor’s quantum algorithm.

BN254 has embedding degree \(k=12\), producing an accessible target field \(\mathbb F_{p^{12}}\). Its roughly 254-bit base prime gives a conventional dense field-element size of \(12\times254=3,048\) bits.

The [original exTNFS preprint](https://eprint.iacr.org/2015/1027) appeared in October 2015 and was published at CRYPTO 2016. It specifically discussed degree-6 and degree-12 fields and the need to update pairing-based key sizes. The structural pathway therefore predates the December 2026 announcements by more than a decade.

A complete attack involves relation collection, sieving, filtering, sparse linear algebra and individual-logarithm descent. Describing the process as merely “factoring everything” hides the stages that dominate a realistic cost assessment.

## Why Bitcoin’s secp256k1 does not follow this path

Bitcoin’s ECDSA and BIP 340 Schnorr signatures use secp256k1, not a pairing-friendly curve.

MORFMOD derives the exact embedding degree for the SEC 2 order \(n\) as:

\[
k=(n-1)/6\approx1.93\times10^{76}.
\]

No smaller extension field over the base field contains the required order-\(n\) multiplicative subgroup. The low-degree target used by the BN254 attack is consequently absent. A conventional dense representation would require approximately \(4.94\times10^{78}\) bits per general field element, so the analogous field route offers no practical computational gain.

The report supplies Lucas primality certificates and modular checks. The accompanying [local verification script](../research/verify-pairing-claims.py) independently evaluates the certificates, confirms the supplied factorization of \(k\), and checks the group-order conditions.

**Reproduction correction:** the report’s certificate for \(q=1{,}627{,}771\) lists \(q-1\) as the product of \(2,5,29,1871\), but those factors multiply to 542,590 while \(q-1=3\times542{,}590=1{,}627{,}770\). The script adds the omitted \(3^1\) factor, records the source discrepancy, and successfully checks the complete Lucas and group-order conditions. This correction does not change \(k\).

The supported conclusion is precise:

> Improvements to the BN254 STNFS pipeline do not transfer directly to secp256k1 through the pairing-reduction mechanism. No full-size recovery of a Bitcoin key or signature is demonstrated by this work.

That is **not** a guarantee against every possible future classical algorithm, and it does not remove secp256k1’s exposure to a sufficiently capable quantum computer running Shor’s algorithm. See the lab’s [threat model](threat-model.md) before converting this result into either complacency or a new quantum timeline.

## What MORFMOD’s numbers actually show

The [social summary](https://x.com/EV_Trapper/status/2131409372303495591) describes a “1–2 bit” reduction. The report reconstructs a more specific result across three supplied BN254 target-group descriptions:

\[
75.461288948-74.741203441=0.720085507\text{ bits}.
\]

That is approximately **39.29% less modeled work**. The separate pairing-inversion lineage improves by about 0.707 bits and shares the target-logarithm solver as its computational core; it is not an independent second cryptanalytic mechanism.

After applying the challenge’s 20,000-instruction normalization and 0.39 success floor, the latest target-group score corresponds to an upper-bound estimate of approximately \(2^{90.387}\) instruction equivalents per expected success. It must not be read as \(2^{74.74}\) raw instructions or as a hardware-independent, universally comparable “74.74-bit security level.”

The report explicitly limits its evidence:

- No full-size discrete logarithm was recovered.
- Production-scale statistical premises remain assumptions.
- Source packages, raw audit logs and some claimed acceptance statuses were not independently retrieved.
- Six supplied descriptions and two challenge objectives do not constitute six independent attacks.
- The pairing-target work does not establish the identity of Anthropic’s undisclosed result.

Those qualifications are not rhetorical fine print. They determine what has—and has not—been proved.

## The $20 billion and $783 billion cost claims

MORFMOD’s public summary and report contain two scenarios:

| Scenario and source | Equipment | Continuous power | One-year cost |
| --- | ---: | ---: | ---: |
| Idealized ASIC case, attributed to the social summary | 1.5 million custom ASICs | 1 GW | $20 billion |
| Server sensitivity case, reconstructed from the report | 51.35 million servers | 30.81 GW | $783.67 billion |

The server case begins from an opened-run workload of approximately \(1.61923\times10^{27}\) instruction equivalents. It assumes:

- \(10^{12}\) sustained instruction equivalents per server per second;
- one year at 100% utilization with a perfectly divisible workload;
- 600 watts and $15,000 capital cost per server;
- electricity at $0.05/kWh;
- no cooling or interconnect charge.

Those assumptions reproduce approximately 51.345 million servers, 30.807 GW, 269.872 TWh, $770.182 billion of capital and $13.494 billion of electricity. The report displays the sum of its rounded capital and electricity subtotals as $783.67 billion; the unrounded sum is approximately $783.6755 billion.

The verification script checks that arithmetic. It validates the scenario model, **not** a real procurement quote, a demonstrated sustained STNFS throughput, physical feasibility, or a minimum attack cost. Memory capacity and bandwidth, synchronization, parallel depth, cooling, interconnect and architecture feasibility remain unresolved. The report calls the figures sensitivity scenarios, not measured costs or lower bounds.

The $20 billion ASIC case is more speculative still: the report discusses a hypothetical efficiency improvement without establishing the social post’s ASIC count or cost. That figure must remain **attributed and unverified**, not be promoted to a lab measurement.

## Calm does not mean complacency

BN254 is a **curve**, not a protocol, and it is not the only pairing-friendly curve worth reassessing.

Gautam Botrel’s independent [*Twisted Towers* preprint](https://eprint.iacr.org/2026/2831) models conditional complete-run costs of approximately \(2^{95.4}\) scalar instructions for BN254 and \(2^{120.4}\) for BLS12-381. It also reports no full-size execution and leaves enormous aggregate-memory capacity unpriced. Different instruction ledgers, normalization rules and security levels cannot be compared as if they were interchangeable units.

Meanwhile, the Ethereum Foundation’s [6 December security warning](https://blog.ethereum.org/2026/12/06/bn254-security-warning) says to treat BN254 as insecure against classical attackers while explicitly distinguishing affected proof systems from Ethereum L1 and ordinary wallets. Its recommendation to affected Tornado Cash users is orderly withdrawal over the coming weeks, without panic.

The practical lesson is to distinguish the curve, target field, protocol, secret material and actual attack consequences. Affected systems should reassess their security margins and migration options carefully while others avoid importing pairing-specific risk into unrelated signature schemes.

## Evidence before fear

MORFMOD’s most convincing result is mathematical separation: the public BN254 optimizations it examined do not expose secp256k1 through the same low-degree pairing target.

Its least established claim is attribution. Its report states that the back-channel communications and undisclosed underlying proof were not provided for independent examination:

> “The technical results are consistent with the author’s BLS12-381 and BN254 attribution hypothesis but do not establish the identity of undisclosed external cryptanalytic discoveries.”

Public evidence therefore supports neither “all elliptic-curve cryptography is broken” nor “Anthropic’s private result has conclusively been debunked.” It supports a conditional optimization of a specialized attack, substantial uncertainty about complete physical costs, and no demonstrated Bitcoin key recovery through this mechanism.

Extraordinary claims require extraordinary evidence. Fear is not evidence—but neither is attribution through unnamed channels. Ignorance is not security, including optimistic ignorance. Publish the methods, price every stage, reproduce the experiments and let reviewers test the mathematics.

Mathematics is not a crime.

## Reproduce the limited arithmetic checks

```sh
python3 research/verify-pairing-claims.py
```

This uses only the Python standard library and no private keys or network access. It verifies the explicitly corrected Lucas certificates, exact embedding-degree arithmetic, score reduction and displayed server-cost scenario. It does **not** reproduce CurveSmash submissions, certify their production premises, execute a BN254 attack, or verify Anthropic’s private findings.
