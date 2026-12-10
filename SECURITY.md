# Security policy

## Scope

This repository is research material and prototypes that are explicitly **not production-ready**. There is no live service, wallet, or network to secure here.

That said, this project discusses cryptographic migration, so errors matter. Report anything that could mislead a reader into an unsafe action, and anything that would be unsafe if copied into real software.

## What to report

- An incorrect cryptographic claim presented as fact (wrong key size, wrong security level, wrong assumption).
- A prototype bug that produces invalid signatures, leaks key material, or fails open.
- Instructions in the docs that, if followed, would put funds at risk.

## How to report

Do **not** open a public issue for a not-yet-public vulnerability in a prototype. Use GitHub's private vulnerability reporting (**Security → Report a vulnerability**) on this repository, or contact the maintainer at `djescaba@icloud.com`.

Please include: the file and line, the claim or code at fault, a source or reproduction, and the impact if a reader relied on it.

## What this policy does not cover

Vulnerabilities in Bitcoin Core, in the underlying libraries, or in any third-party wallet belong to those projects. This lab will happily link to their advisories but cannot fix them.
