# Classical curve-bump proposals vs the quantum threat — bk383/bk511, P-521, SHRINCS, Tripwire, and the BN254 claim

Status: lab paper written 2026-12-11. **Evidence tiers are explicit throughout.** This page separates three different conversations that social posts keep merging:

1. **Classical ECDLP break claims** against secp256k1 (algorithmic, no quantum computer needed).
2. **Quantum (Shor) exposure** of any elliptic curve, whatever its size.
3. **PQC signatures** (hash/lattice schemes) that do not rely on ECDLP at all.

Confusing (1) with (2) is how bad takes happen. A bigger curve helps against (1) and raises the cost of (2); it does not remove (2).

## A. What was verified from primaries in this repo session

### A1. The rbtc draft pack (fetched: `rbitcoin-org/bips`, branches `bk-tapscript`, `rbtc/pq-outline`)

All four are **Draft, unassigned BIPs by Brandon Black** (BSD-2-Clause). They are proposals, not Bitcoin Core, not deployed, and not merged upstream (`bitcoin/bips` has no such assignments as of fetching):

- **`bip-bk-curves`** — specifies **bk383** and **bk511**: short-Weierstrass `y² = x³ + b` curves, `a = 0`, prime order, cofactor 1, GLV endomorphism, pseudo-Mersenne primes `2^k − c` with `p ≡ 7 (mod 12)`.
  - bk383: `p = 2^383 − 1,694,677`, `b = 14`, 48-byte encodings, 96-byte Schnorr signatures.
  - bk511: `p = 2^511 − 66,464,101`, `b = 3`, 64-byte encodings, 128-byte Schnorr signatures.
  - **Parity-bit trick (the real novelty):** both leave exactly one spare top bit in field/scalar encodings (`n < p`). That bit carries the y-parity, so a *full point* costs the same bytes as an x-only point — no BIP340 implicit-even-y convention, no parity bookkeeping in tweaking/aggregation. Alternatives at 381/509 (3 spare bits) or 376/504 (flags byte) are documented; one bit was chosen.
  - **Rigid selection rule:** scan `c = 1,2,…` for prime `p = 2^k − c ≡ 7 (mod 12)`, then `b = 1,2,…` for prime order `n`, `n < p`, and quadratic twist `3·q` with `q` prime; generator = smallest valid x (bk383: x=3; bk511: (1,2)). The draft claims this rule also regenerates secp256k1's `p` and `b` (977, 7) without the twist condition.
  - Security table in the draft: rho ≈ 2^190.5 (bk383) / 2^254.5 (bk511); twist rho ≈ 2^189.7 / 2^253.7; embedding degrees (n−1)/10 and n−1. ECPP certificates are referenced in-repo (`bk/certs/`, Primo + PARI formats).
  - **The draft itself states the quantum limit:** "Neither curve resists a quantum computer large enough to run Shor's algorithm at these sizes." — i.e. bk curves are a *classical-margin* upgrade, not a quantum fix. Larger curves merely force a larger CRQC.
- **`bip-bk-schnorr`** — Schnorr over bk383/bk511 following BIP340, with full points+parity, full-width `expand_message_xmd` (RFC 9380) hashing to scalars, arbitrary-length messages, batch verification. Rationale explicitly caps the claim: DLP cost rises to ~2^190–2^254, but SHA-256 collision security stays at Bitcoin's existing 2^128.
- **`bip-bk-tapscript`** — reuses existing `OP_CHECKSIG*` opcodes in tapscript leaf 0xc0: 48-byte keys = bk383 (key_version 0x01, weight **147**), 64-byte keys = bk511 (0x02, weight **195**), vs 50 for BIP340. No new opcodes/leaf versions/output types. Works in P2TR script paths and P2MR leaves. Validation-weight goals: (1) worst-case block validation time must not rise; (2) n-of-n scripts must not exhaust budget — weights are set *at the ceiling* allowed by (2) (195 = 128B sig + length byte + 66B key push/opcode).
- **`bip-checkshrincs`** — adds `OP_CHECKSHRINCS*` (0xd2–0xd4, redefining OP_SUCCESS210–212) for **SHRINCS** in tapscript. Note the spelling: the scheme is **SHRINCS** (Shrunken SPHINCS, draft BIP in `SHRINCS/bips`, submitted as bitcoin/bips#2407 per the draft text — **that PR number did not resolve via the GitHub API in this session; treat the PR link as unverified, the SHRINCS spec fetch as verified**). SHRINCS: SHA-256-only hash-based signatures, NIST category 1 target (128-bit classical / 64-bit quantum), 48-byte keys (+1 version byte = 49 in tapscript), signatures 548–5,778 B (stateful FXMSS small path + stateless SLH-DSA-like fallback at 5,777 B). Provisional validation weight 500/check. Known sharp edge, stated in both drafts: a *raw* 48-byte SHRINCS key fed to `OP_CHECKSIG` is read as bk383 — wallets must only use the 49-byte form.
- **`bip-tripwire`** — `OP_TRIPWIRE` (0xd5), opt-in per-key disabling: if a key length (32/48/49/64) has "tripped" (a consensus-fixed P2MR NUMS output for that length was spent in an ancestor block), the key is replaced by dead key `0xdead`, failing like a missing signature (thresholds degrade instead of locking). Explicitly *not* a security mechanism — only a benign breaker trips it; it encodes the expectation of future disabling so a later soft fork "isn't confiscatory" for opt-ins. Scripts without `OP_TRIPWIRE` are unaffected.

### A2. Independent parameter check (this lab, pure Python, 2026-12-11)

Recomputed from the draft's own numbers (Miller–Rabin primality, order/twist checks, `n·G = ∞` via Jacobian arithmetic):

| Check | bk383 | bk511 |
|---|---|---|
| `p = 2^k − c` as stated | ✓ | ✓ |
| `p ≡ 7 (mod 12)` | ✓ | ✓ |
| `p`, `n` prime (MR), `n < p` | ✓ | ✓ |
| Smallest valid generator x | 3 ✓ matches | 1 ✓ matches |
| Twist order divisible by 3, `q` prime (MR) | ✓ | ✓ |
| `n·G = ∞` | ✓ | ✓ |

So the *parameters as published* are internally consistent. That verifies arithmetic, not deployment readiness: the draft's own known limitations stand (other sextic twists not fully factored → mandatory point validation; no Montgomery/Edwards form; limb headroom tight; **full-width key derivation required** — padding a 256-bit BIP32 secret into a 511-bit group would lie in a known 2^256 interval and forfeit the gain).

### A3. Local benchmark test (this lab, `libbkcurves` @ `068619a`, Apple M4, clang, -O2, tests passed)

Ran upstream's own `bk/bench.sh` on this machine (2026-12-11). Schnorr parse+verify, µs/signature (best of 7×40×64):

| Curve/backend | µs | Ratio vs secp256k1 | Implied weight (50×ratio) | Draft weight |
|---|---|---|---|---|
| secp256k1 (BIP340) | 13.84 | 1.00× | 50 | 50 |
| bk383 (portable C) | 35.81 | **2.59×** | 129 | 147 ✓ under |
| bk511 9x57 C (portable default) | 63.88 | **4.62×** | 231 | 195 ✗ over |
| bk511 8x64 C (reference) | 116.53 | **8.42×** | 421 | 195 ✗✗ over |
| bk511 8x64 asm | 60.80 | **4.39×** | 220 | 195 ✗ over (this machine) |

**Verdict on the “fits without raising worst-case validation” claim: conditionally true, not universally true.** The draft itself says this — bk511 meets goal (1) only with assembly on x86-64 (BMI2/ADX) / ARM64 gcc·clang, exactly at weight on Neoverse-N2/gcc, and at 4.4–5.1× portable (≈30% longer worst-case blocks). My M4 run lands in that portable-C band (4.39× asm here, weight 220 > 195): on this machine bk511 would need either assembly tuning, a higher weight (which then breaks the n-of-n ceiling), or acceptance of ~10–30% worse worst-case validation. bk383 clears its weight everywhere measured including here. **The claim must always be quoted with its machine/backend conditions attached.**

**P-521 comparison (draft's estimate, not measured here):** ~5–7× absolute, no GLV, 66-byte encodings, twist rho only ~2^230 vs its own 2^260.3. The chat claim “P-521 raises worst-case validation ~75%” does **not** match the draft's own estimate band once signature-byte funding is counted the way bip-bk-tapscript counts it — and no P-521 benchmark was run in this lab. Treat “~75%” as **unverified social arithmetic** until someone benchmarks P-521 Schnorr under the same harness and weight rules. Do not cite it as fact.

### A4. Delving Bitcoin topic 3338 (fetched, 186 posts; key posts #1 AntoineP, #3/#5/#186 sipa/Pieter Wuille)

The mainline proposal the rbtc pack responds to / diverges from:

- AntoineP (#1): P2MR-like Merkle tree, **SHRINCS as cornerstone**, **P-521 (secp521r1) option** to ease adoption; ECC leaves (P-521) “may be disabled in a later soft fork”; **Tripwire enshrines the expectation** so disabling “without confiscation” is pre-agreed. “It is not a security mechanism as it can only be triggered by a benign ECDLP breaker.” Wallets must provide SHRINCS backup path. Explicitly does **not** take a stance on freezing/burning existing-output coins.
- sipa (#3): Tripwire is “not intended as a security feature, but to set an unambiguous expectation… It isn’t expected to trigger; the disabling should be done by the future ecosystem when they judge the threat to be too severe.”
- sipa (#5): “you have 0 or more ECC leaves, and (at least) 1 PQC leaf as an emergency backup” — backup path is convention/expectation (+tripwire incentive), not consensus-enforced wallet behaviour (#186: “Question 1… Convention”).
- Discussion objections (verified in-thread): RobinLinus demands a zero-knowledge proof of any claimed secp256k1 break and warns unverified emergency claims are social-layer attacks; roasbeef flags P-521 nonce-bias/PuTTY-CVE-class pitfalls and hash-width awkwardness (521-bit order vs SHA-512); benthecarman/cmd/calle/Specter1 argue secp512k1-style familiarity + user choice vs mandatory tripwire/confiscation optics; rijndael asks how much independent cryptanalysis SHRINCS has had and whether shipping HSMs can sign its stateless path today (non-standard parameter set). AntoineP (#65) later adds P-521+secp256k1 hybrid options after pushback.

So the social summary you pasted (“Wuille: not a security mechanism… not confiscatory… backup path ready”) is **substantially accurate to #1/#3/#5/#186** — with two corrections: (i) in the Delving design the Tripwire is on the **P-521 leaf type of a new output type**, not a general secp256k1 kill-switch for existing outputs; (ii) the rbtc `OP_TRIPWIRE` draft makes it **opt-in per key**, directly answering the mandatory-tripwire objection. “Existential threat” phrasing and the Jan-2027 BIP/code target were **not** found in the fetched Delving posts — treat those as social-summary framing, unverified here.

### A5. The claimed classical break itself

Delving #1 calls it “the recently claimed cryptanalysis breakthrough.” No primary break paper was fetched or verified in this session, and no demonstration exists in the materials above. **Lab status: CLAIMED, UNDEMONSTRATED.** Any proposal premised on it (all of the above) is insurance pricing, not response to a proven break. This distinction must survive every summary.

### A6. BN254 vs secp256k1 social post (EV_Trapper, images fetched and read)

Tier: **social post with infographic images — claims unverified except where noted.**

- **True core:** BN254 is pairing-friendly with embedding degree k=12, so its ECDLP transfers to a ~12×254 ≈ **3,048-bit** extension field where tower-NFS (STNFS/exTNFS) applies; published estimates put BN254 at roughly ~100-bit classical security (the image says “~100-bit”; the post text says 88–90 bits — literature varies by cost model; **neither figure is lab-verified here**). secp256k1 has no efficient pairing and an astronomically large embedding degree, so no comparable transfer exists; generic classical cost remains Pollard-rho ~2^127. That qualitative contrast is correct.
- **Updated arithmetic check:** MORFMOD’s later [full report](https://evtrapper.com/pairbasedcurves) supplies the exact factorization, Lucas certificates and modular tests. The lab’s [`verify-pairing-claims.py`](../research/verify-pairing-claims.py) reproduces the exact secp256k1 embedding degree and BN254 k=12. One omitted `3^1` factor in the report’s certificate for q=1,627,771 is recorded and corrected; the complete certificate then passes.
- **Updated cost assessment:** the old $635B / 24 GW / 207 TWh infographic figures remain unattributed social arithmetic. The later report instead constructs a conditional $783.67B / 30.81 GW / 269.87 TWh server scenario, whose displayed arithmetic the script reproduces; this is not a physical-feasibility result or lower bound. The separate $20B / 1 GW / 1.5M-ASIC case remains unverified, and the ~2^90.4 instruction-equivalent figure remains a conditional benchmark normalization—not a demonstrated attack. Full assessment and caveats: [Pairings, Not Panic](pairings-not-panic.md).
- **Threat-class warning (the important part):** BN254 tower-NFS is a **classical** attack. It says nothing about quantum exposure. secp256k1's lack of a pairing bridge does **not** protect it from Shor — see [threat model](threat-model.md). Quoting the BN254 post in quantum discussions without that sentence is misinformation by omission.

### A7. DocumentingBTC “first quantum resistant Lightning transaction” image

Image shows a P2MR script tree (leaf version c2, “PQC”), a V2_P2MR output, and a large witness — consistent with a *testnet/regtest-style demonstration screenshot* (amounts shown in sBTC, addresses truncated). **No verifiable claim about mainnet, Lightning integration, or scheme can be extracted from the image alone.** Filed as unverified social claim. If a primary (txid, network, code) is supplied, it can be checked; until then it proves only that a screenshot exists.

## B. How the pieces fit together (lab synthesis — labelled opinion, grounded in A)

| Layer | Proposal | Threat it answers | Threat it does NOT answer | Size cost |
|---|---|---|---|---|
| Envelope | P2MR (BIP360): no key path, Merkle-root only | Long exposure of new outputs | Short-exposure mempool race (needs PQ behaviour at spend) | ~same as P2TR leaves |
| Classical bump | bk383 / bk511 Schnorr (rbtc drafts) | Classical ECDLP advances; small CRQCs | Large CRQC (Shor polynomials in n) | 96/128 B sigs |
| Classical bump (mainline) | P-521 Schnorr (Delving 3338) | Same as above | Same as above | 66-byte keys/sigs components |
| PQ signatures | SHRINCS `OP_CHECKSHRINCS*` (rbtc) / SLH-DSA / ML-DSA | CRQC forgery (hash/lattice assumptions) | Implementation/state risks (SHRINCS stateful path!) | 548 B–50 KB |
| Expectation layer | Tripwire (Delving mandatory-original vs rbtc opt-in `OP_TRIPWIRE`) | Governance: pre-agreeing disablement isn't confiscation | Attackers don't trip it; no security by itself | 1 opcode + backup leaf discipline |

**The “masses want secp256k1 / extend it to 512-bit” argument** (your chat paste) is a real adoption argument — libsecp256k1 reuse, MuSig2/FROST/BIP32 familiarity, no NIST-provenance suspicion. The bk drafts are literally built on that premise (same equation shape, GLV, libsecp port). Its limits are equally concrete: (i) it is still ECDLP — a demonstrated classical break of *structure* shared by a=0/Koblitz-family curves could transfer; (ii) full-width derivation must be rebuilt (BIP32/descriptors/PSBT/hardware assume 32-byte scalars — the draft says so itself); (iii) bk511's validation budget only closes with assembly on suitable hardware (A3 above). Familiarity lowers migration friction; it does not lower quantum risk to zero — the draft says this too.

## C. Verdicts, claim by claim

| Claim (as received) | Verdict |
|---|---|
| “bk383/bk511 are Koblitz-style, parity-bit encodings for future forks” | **Verified** (draft BIP + independent parameter check A2). |
| “libsecp256k1 port exists and was verified/budget-checked” | **Exists + tests pass locally; budget claim conditional** (A3: M4 bk511 = 4.39×, over its 195 weight; bk383 fine). |
| “P-521 would raise worst-case validation ~75%” | **Unverified** — no same-harness P-521 benchmark in lab; draft estimates differ by accounting method. |
| “Tripwire on P-521 leaf; not a security mechanism; backup SHRINCS path; disabling expected ≠ confiscation” | **Verified in substance** (Delving #1/#3/#5/#186 + rbtc opt-in variant). Jan-2027/existential phrasing unverified. |
| “BN254 ~88–100-bit via tower NFS; secp256k1 has no feasible bridge (~10^76 embedding degree)” | Qualitative contrast **correct**; k=12→3,048-bit arithmetic **verified**; exact bits/$/power figures **unverified advocacy**; classical ≠ quantum. |
| “First quantum-resistant Lightning tx” (DocumentingBTC image) | **Unverified** — screenshot only, no checkable primary supplied. |
| “Vitalik wants Taproot-without-key-path + SPHINCS opcode, no paternalism” (X summary) | **Unverified** — no primary Vitalik Bitcoin post located (see `research/community-discussion.md`). The rbtc pack independently proposes similar shapes; do not attribute without a post. |
| “A claimed classical secp256k1 break exists” | **Claimed by Delving #1; undemonstrated in all materials fetched.** Treat every premise built on it as conditional insurance, priced accordingly. |

## D. What this lab recommends tracking next

1. The Delving authors' promised BIP drafts + code (target stated socially as end-Jan 2027 — unverified date; watch the topic, don't quote the date as commitment).
2. SHRINCS independent cryptanalysis + the bitcoin/bips#2407 pin (resolve that PR; currently 404 via API here — possibly wrong repo/number in draft text).
3. bk511 validation weight on more machines/backends — especially portable-C-only nodes, where the draft concedes ~30% worst-case inflation. That concession, not the headline, is the adoption-critical number.
4. Whether `OP_TRIPWIRE` opt-in survives review vs Delving's mandatory version — the difference is the whole confiscation argument.
5. Any primary demonstration (or refutation) of the claimed classical ECDLP breakthrough. Until then, label every “break” premise conditional.

Sources fetched this session: `rbitcoin-org/bips` (bk-tapscript + rbtc/pq-outline drafts), `rbitcoin-org/libbkcurves` (+ local bench), `SHRINCS/bips` bip-XXXX v0.2.0, Delving Bitcoin topic 3338 (186 posts), X og/metadata + images for EV_Trapper 2131132416475770918 and DocumentingBTC 2131000796820935134. Full pointers in `docs/sources.md` (to be updated alongside).
