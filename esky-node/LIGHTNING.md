# Lightning spike (regtest) — Esky Studio Bitcoin Lab

Status: PROVEN 2026-12-12 (local regtest only, invented coins).

## What runs
- LND v0.19.0-beta (official darwin-arm64, SHA256-verified vs release manifest, ad-hoc codesigned) in `~/esky-bitcoin/lnd/`
- Connects to the regtest Core node (txindex=1 + ZMQ 28332/28333, regtest conf only)
- RPC loopback 127.0.0.1:10009, P2P loopback 9735; macaroons under `data/chain/bitcoin/regtest/`
- Wallet passphrase + seed transcript: `~/esky-bitcoin/lnd/*.txt` (0600 — NEVER commit, NEVER share)

## Proven
- `getinfo`: synced_to_chain=true, regtest block height tracked
- Funded 5 BTC regtest from the esky-regtest wallet → `walletbalance` confirmed 500,000,000 sats
- `addinvoice --amt 10000` → payment request generated

## Gotchas learned (live)
- LND 0.19 rejects unknown conf keys (`maxcodesizeok`) — config must be exact
- TLS cert generated into datadir root; macaroons live under `chain/bitcoin/regtest/` (not `regtest/`)
- `lncli create` needs a TTY (pty) — password prompt + seed + optional passphrase prompts
- Regtest Core needs txindex=1 for LND (testnet pruned nodes keep txindex=0 — separate nodes, no conflict)

## Safety (from the knowledge layer)
Invoices expire (~1h default). Inbound liquidity gates receiving. Force-closing
in high fees can cost more than the channel balance. Failed routes are not retried.
This is a regtest sandbox — no mainnet Lightning without Esky's explicit decision.


## MCP tools (v1.5.0)
`bitcoin_ln_info`, `bitcoin_ln_balance`, `bitcoin_ln_channels`,
`bitcoin_ln_invoice`, `bitcoin_ln_pay`, `bitcoin_ln_invoices`.
Pay is guarded (BITCOIN_ALLOW_SEND=1 + BITCOIN_LN_MAX_SATS cap,
default 100k sats; amountless refused). Proven: Alice→Bob payments
settled via MCP probe; over-cap invoice refused by name.
