---
name: esky-bitcoin
description: Operate Esky Studio's local Bitcoin testnet node via the esky-node API and MCP server. Use for chain status, blocks, fees, wallet balance/addresses, UTXO/PQC exposure questions, or starting/stopping the node. TESTNET + localhost only — never mainnet, never expose RPC.
---

# Esky Bitcoin Node

Own-node Bitcoin layer for Esky Studio. Testnet3 only, pruned 2 GB, runs on
this Mac at zero hosting cost. Code: `bitcoin-pqc-lab/esky-node/` (GitHub:
Eskyee/bitcoin-pqc-lab). Binaries+data: `~/esky-bitcoin/` (never committed).

## Hard rules (non-negotiable)

1. **Testnet only.** Mainnet needs Esky's explicit yes, a separate node, separate everything.
2. **Localhost only.** RPC `127.0.0.1:18332`, app `127.0.0.1:8787`. Never bind `0.0.0.0`, never port-forward.
3. **No secrets in chat/repo.** RPC password lives in `~/esky-bitcoin/data/bitcoin.conf` (0600). Code reads it; agents never print it.
4. **Prune stays 2048.** Never raise it casually; never switch to archive without Esky's decision.
5. **Honest states.** While syncing, `blocks=0` with headers climbing is the truth. Never claim "synced" until `initialblockdownload=false`.

## Layout (verified 2026-12-11)

| Path | What |
|---|---|
| `~/esky-bitcoin/node/bin/bitcoind` | Bitcoin Core 28.1.0 arm64 (SHA256 `abf4d2f7…`, ad-hoc codesigned — tarball ships unsigned; `codesign -s - --force` fixes Gatekeeper kill) |
| `~/esky-bitcoin/data/bitcoin.conf` | `testnet=1 prune=2048 server=1 txindex=0 blockfilterindex=1 peerblockfilters=1 dbcache=450`; `[test]` section holds `rpcbind/rpcallowip/rpcport=18332` |
| `~/esky-bitcoin/bin/bitcoin-testnet.sh` | `start stop status sync log balance address` |
| `bitcoin-pqc-lab/esky-node/src/` | `rpc.mjs` (client) · `server.mjs` (API+dashboard) · `dashboard.mjs` (site design tokens) · `insights.mjs` (health) · `mcp.mjs` (MCP server) |
| Existing mainnet Knots dir | `~/Library/Application Support/Bitcoin` (prune=1000, Sept 2026) — separate, untouched |

## Gotchas learned the hard way

- **Testnet `[test]` section:** `rpcbind`/`rpcport`/`rpcallowip` in the global
  section make Core refuse to start ("only applied on test network when in
  [test] section"). Put them under `[test]` when `testnet=1`.
- **Unsigned macOS tarball:** `bitcoind` exits 137 silently until `codesign -s - --force` on each binary. Done once, persists.
- **Prune + txindex conflict:** `txindex=1` with `prune>0` is rejected. We use `txindex=0` + `blockfilterindex=1` (BIP158 filters enable `scanblocks` descriptor scanning without an index).
- **Pruned lookups:** `getrawtransaction`/`getblock` for pruned heights fail
  ("Block not available (pruned)"). Check `pruneheight` in `getblockchaininfo` first; answer honestly.
- **Sync phases:** pre-sync (log-only, RPC shows 0/0) → headers land
  (headers climb, blocks 0) → blocks download+validate → `ibd=false`.
- **Wallet:** descriptor wallet auto-created on first `getbalance`-family
  call via RPC? No — Core 28 needs `createwallet` if absent; `getnewaddress`
  errors until a wallet exists. Check `listwallets` before assuming.
- Dashboard logos/tokens: match eskystudio.space `.shell`/`.page-hero`/`.cta-band`,
  one `.shell` only, tokens `--bg #10110f --lime #c8f169`, Space Grotesk/DM Sans/DM Mono.

## Query paths (prefer MCP, then API, then CLI)

**MCP** (`esky-bitcoin` server, stdio `node src/mcp.mjs`): tools
`bitcoin_status`, `bitcoin_tip`, `bitcoin_block`, `bitcoin_fees`,
`bitcoin_balance`, `bitcoin_new_address`, `bitcoin_utxos`,
`bitcoin_transaction`, `bitcoin_mempool`, `bitcoin_peers`.
Wire-up: `openclaw mcp set esky-bitcoin '{"command":"node","args":["<abs path>/src/mcp.mjs"]}'`
then `openclaw mcp probe esky-bitcoin`. Also in `config/mcporter.json` for mcporter.

**HTTP API** (`npm start` in esky-node → :8787): `GET /` dashboard,
`GET /api/status`, `GET /api/block?height=N|?hash=H`, `GET /api/utxos`,
`GET /api/fees`, `GET /api/address`, `GET /api/tx?txid=…`, `GET /health`.

**CLI:** `~/esky-bitcoin/bin/bitcoin-testnet.sh start|stop|status|sync|log|balance|address`
or `bitcoin-cli -datadir=~/esky-bitcoin/data -testnet <method>`.

## RPC map (Core 28.1, grouped)

- Chain: `getblockchaininfo getblockhash getblock getblockheader getchaintxstats getdeploymentinfo verifychain`
- Mempool/fees: `getmempoolinfo getrawmempool estimatesmartfee getmempoolentry`
- Network: `getnetworkinfo getpeerinfo getconnectioncount ping`
- Wallet: `getbalance listunspent getnewaddress listtransactions listsinceblock signmessage verifymessage`
- Raw tx: `createrawtransaction fundrawtransaction signrawtransactionwithkey sendrawtransaction testmempoolaccept decoderawtransaction`
- Prune-aware scans: `scanblocks` (BIP158) preferred over `scantxoutset` on pruned nodes.

## PQC lens (why this node exists beyond data)

testnet is the sandbox for `docs/address-types.md` in bitcoin-pqc-lab:
classify UTXOs by script type — P2PKH/P2PK expose pubkeys (quantum-exposed
now), P2WPKH/P2SH-P2WPKH/P2TR do not until spent. `bitcoin_utxos` returns
`script_type` + `pubkey_exposed` per UTXO for exactly this analysis.

## Regtest sandbox (Phase 1 testing, added 2026-12-11)

Private local chain for wallet/UTXO/send tests — mine your own coins, no network.

| Thing | Value |
|---|---|
| Datadir | `~/esky-bitcoin/regtest-data` (`regtest=1`, `listen=0`, `[regtest]` rpc 18443) |
| Controller | `~/esky-bitcoin/bin/bitcoin-regtest.sh start|stop|status|mine [n]|balance|wallet` |
| Wallet | `esky-regtest` (descriptor) |
| App pointing | `BITCOIN_RPC_PORT=18443 BITCOIN_RPC_PASSWORD=$(cat ~/esky-bitcoin/regtest-rpc-password.txt) node src/server.mjs` |

Verified flow: mine 101 → 50 spendable (100-block maturity) → fund bech32/legacy/p2sh-segwit → `listunspent` shows script types with `pubkey_exposed=true` ONLY for P2PKH → send + mine → confirmations increment. Taproot: `getnewaddress` types are legacy/p2sh-segwit/bech32/bech32m (bech32m = P2TR). Descriptor import needs: BIP380 checksum (via `getdescriptorinfo`), non-hardened derivation from an xpub (`tr(tpub/0/*)` works; `/0h/` fails without private keys), no label on ranged descriptors. Verified on regtest 2026-12-11 (wallet `esky-regtest-taproot`, funded 0.75, script 5120…).

Wallet RPC in Core 28.1 MUST use `/wallet/<name>` path (no trailing slash — Core rejects `/wallet/<name>/` as "wallet does not exist"). Multi-wallet nodes: load via conf `wallet=` lines. `listunspent` has NO wallet argument.

## Testnet4 switch (pending Esky's go)

Ecosystem moved to testnet4 (BIP 442); major faucets (testnet-faucet.com)613
send testnet4 only. Switch = `testnet=4` + `[testnet4]` conf section +
fresh datadir + resync. Never auto-switch: Esky decides. Full steps in
`esky-node/PLAN.md` §10. Verify testnet4 genesis from Core source/docs
before citing — do not trust memory for hashes.

## Tier 1-3 surfaces (added 2026-12-11, commit series)

- `install.sh` — Own Node in a Box (SHA256-verify, codesign, testnet3/4 conf, dry-run mode).
- `GET /api/public` — public-safe stats ONLY (height/peers/mempool/disk). Never wallet data.
- `GET /widget/fees.js` — embeddable fee widget; points at `/api/fees`, embeds no secrets.
- `GET /api/report?wallet=&holder=` — custodian PQC report (print-ready HTML, escapes input).
- `classroom/` — regtest lesson runner; `demo/agent-invoice.mjs` — agent pay/confirm/receipt flow.
- Design: every HTML surface uses site tokens (--bg #10110f, --lime #c8f169,
  Space Grotesk/DM Sans/DM Mono, one .shell 1440px@6.2vw). Audit before shipping UI.

## Testnet4 node (added 2026-12-11)

Parallel to testnet3 (untouched, still syncing). Core 28.1 `-testnet4`:
P2P 48333, RPC 48332 under `[testnet4]` section (wallet= line also must be
in-section). Datadir `~/esky-bitcoin/data4`, password
`~/esky-bitcoin/testnet4-rpc-password.txt`, wallet `esky-testnet4`
(created; bech32m available natively). Controller:
`~/esky-bitcoin/bin/bitcoin-testnet4.sh start|stop|status|sync|log|balance|wallet`.
Sync is fast (166k headers). Faucet funding needs a human browser
(anti-bot widgets respected) — addresses: see wallet labels esky-t4-*.
App pointing: BITCOIN_RPC_PORT=48332 + testnet4 password file + BITCOIN_WALLET=esky-testnet4.

Site stats strip (bitcoin-pqc-lab-site): `/node-stats.json` + `/node-fees.json`
static snapshots in static/, refreshed by regenerating from esky-node
/api/public + /api/fees before deploy.sh. Public-safe only — never wallet data.

## Multi-network app (added 2026-12-11)

One dashboard process serves all three local nodes via `?net=`:
`src/networks.mjs` profiles (regtest 18443 / testnet4 48332 / testnet3 18332),
each with its own 0600 password file; `nodeFor(cfg)` + `/api/networks`.
Dashboard switcher pills (site tokens) persist choice in localStorage.
MCP `bitcoin_status`/`bitcoin_analyse` accept optional `net`.
Site snapshot refresh: `scripts/refresh-site-snapshot.sh` (regenerates
node-stats/node-fees from testnet4, commits, deploys via deploy.sh).
Run it when testnet4 IBD completes; watcher grand-sable also covers testnet3.


## Agent control tools (added 2026-12-11, MCP v1.2.0)

20 tools total. New: bitcoin_send (guarded), bitcoin_watch,
bitcoin_invoice, bitcoin_check_invoice, bitcoin_node_control,
bitcoin_sign, bitcoin_verify_signature, bitcoin_psbt_create,
bitcoin_psbt_analyse. All net-aware (regtest default).

Guardrails — do not weaken without Esky's explicit yes:
- bitcoin_send OFF unless server env BITCOIN_ALLOW_SEND=1 (set in
  OpenClaw MCP config for esky-bitcoin). Caps: regtest 0.1 BTC,
  testnet4 0.01 BTC per tx; BITCOIN_SEND_MAX can only lower them.
  testnet3 refused outright. Destination must validateaddress.
- scantxoutset (bitcoin_watch) finds CONFIRMED UTXOs only — 0-conf
  outputs are invisible (mine 1 block on regtest, or they confirm
  naturally). bitcoin_utxos (wallet listunspent) includes 0-conf.
- signmessage in Core 28: legacy/base58 wallet addresses only;
  bech32/bech32m fail 'does not refer to key'. Mint legacy via
  bitcoin_new_address {addressType:"legacy"} for message proofs.
- createpsbt returns a bare base64 STRING in Core RPC (wrapped in
  rpc.mjs nodeFor). analyzepsbt needs that string.
- Node control shells ~/esky-bitcoin/bin/bitcoin-{regtest,testnet4,testnet}.sh
  with fixed argv (no user shell injection). regtest script has no
  'sync' verb — status only.


## AI features (MCP v1.3.0, added 2026-12-11)

- bitcoin_negotiate: offer/counter/accept/list state machine; accept can
  sign the canonical offer (legacy signer). bitcoin_verify_offer checks it.
  In-memory only — process restart loses negotiations.
- bitcoin_watch_alert: baseline diff on confirmed UTXO set per
  net:address; first call establishes, later calls alert added/removed.
- bitcoin_auto_pay: policy gates BEFORE guardedSend — maxAmount (default
  network cap), maxFeeSatVb (refuses blind if estimate unavailable),
  invoiceExpiresAt, requireSignedMemo+expectedSigner verification.
  Never bypasses BITCOIN_ALLOW_SEND or caps.
- Publishing pack: esky-node/PUBLISH.md (ClawHub card + listings copy).
  Submitting needs Esky's platform accounts — do not publish unasked.
- Site snapshot: scripts/refresh-site-snapshot.sh regenerates
  node-stats/node-fees from testnet4 and deploys via deploy.sh.


## Practical knowledge layer (MCP v1.4.0, added 2026-12-12)

Source: Esky-supplied curriculum, wired as tools + this section. Numbers
always from the local node; explorer is cross-check only.

- **Wallet traps** (`bitcoin_wallet_trap`): same seed, different wallet =
  different derivation (BIP44 legacy / BIP49 p2sh-segwit / BIP84 bech32 /
  BIP86 taproot) → zero balance illusions. Watch-only imports hide funds
  under the wrong default type. Some exchanges reject bc1p withdrawals —
  verify before giving a Taproot address.
- **Fee timing** (`bitcoin_fee_timing`): weekends + 00:00–06:00 UTC run
  50–80% cheaper. Wallet estimates go stale 12–24h; prefer node/mempool.space.
  1 sat/vB in congestion can sit 2+ weeks then DROP from mempool (not fail).
- **Stuck tx** (`bitcoin_stuck_tx`): RBF only if sequence < 0xfffffffe
  (default wallet sends now signal). CPFP: receiver spends the unconfirmed
  output at high fee; useless if stuck tx has no output to you — then wait
  or ask sender to RBF.
- **Lightning** (`bitcoin_safety_guide lightning`): invoices expire (~1h),
  inbound liquidity gates receiving, force-close in high fees can cost
  more than the balance, failed routes are NOT auto-retried.
- **Privacy** (`bitcoin_address_audit` + safety guide): dust linking
  attacks (don't consolidate dust), address reuse exposes history,
  clipboard malware — verify first/last 6 chars, hardware verify-on-device.
- **Scams** (`bitcoin_safety_guide scams`): 2X-back = always scam; recovery
  services never need your seed (never share it); fake wallet apps
  (check publisher/downloads); support never DMs first.
- **Verification** (`bitcoin_explorer_verify`): mempool.space is standard
  (blockchain.info outdated for fees). 1 conf minimum, 6 standard for
  high value. Always cross-check critical txs against YOUR node.


## Explorer helper — scripts/mempool_client.py (added 2026-12-12)

Our updated version of the upstream mempool.space L1 skill (7 commands:
address/tx/fees/mempool/blocks/stats/price). Stdlib Python + curl transport
(this Mac's Python ssl store fails cert verification — curl works; proven).

Key differences from upstream (deliberate):
- **Node-first:** mempool.space is cross-check/pricing only; local node is
  ground truth. USD prices labelled mainnet-reference (testnet coins priceless).
- **Networks:** `--net main|testnet4|testnet3|regtest` (regtest refuses
  honestly). `BITCOIN_API_URL` env overrides mainnet base.
- **Verified endpoint traps (live-probed):** `/v1/mempool/stats` 404s on
  testnet → use `/v1/fees/mempool-blocks` projection instead. `/blocks`
  without anchor returns genesis on testnet4 → use `/blocks/<tipHeight>`.
  Price/fees endpoints time out transiently → retry + honest degrade.
- Rate limit ~30–50 req/min free tier. Fee estimates refresh ~10 min and
  are probabilistic; 1 sat/vB can sit 2+ weeks then drop from mempool.


## Persistence + Lightning spike (added 2026-12-12)

- **State store** (`src/stateStore.mjs`): negotiations, watch baselines,
  auto-pay audit persist to `~/.esky-bitcoin/state/agent-state.json` (0600,
  tmp+rename). Cross-process safe: every read reload-merges from disk,
  every save merges before writing. Merge is field-wise
  last-writer-wins by _updated_at stamp (disk wins only when newer;
  a stale process must never resurrect superseded fields like a
  pre-counter LN invoice). Proven by demo/two-agents-lightning.mjs. Tests pin
  `ESKY_NODE_STATE_DIR=:memory:`.
- **Brand/pricing (Esky, 2026-12-12):** Esky Studio Bitcoin Lab. Free core
  forever for self-runners; optional paid reports/hosting later. Never
  paywall self-hosting.
- **LND regtest spike:** official darwin-arm64 v0.19.0-beta (SHA256 verified
  vs release manifest), ad-hoc codesigned. Regtest node needs
  `txindex=1` + ZMQ (28332/28333) — regtest-data conf only; testnet nodes
  untouched. LND data `~/esky-bitcoin/lnd/data`, RPC 10009 (loopback),
  macaroons under chain/bitcoin/regtest/. Wallet passphrase + seed transcript
  in `~/esky-bitcoin/lnd/*.txt` (0600, NEVER in repo/chat). Proven: synced,
  funded 5 BTC regtest, invoice generated. Closing force-close warnings:
  see Safety Guide (force-close in high fees can exceed channel balance).


## Lightning tools (MCP v1.5.0, added 2026-12-12)

Local LND regtest spike: Alice (10009) + Bob (10010), channel open,
payments settled (proven). Tools: bitcoin_ln_info/balance/channels/
invoice/pay/invoices. node=alice|bob.

Guardrails: ln_pay OFF unless BITCOIN_ALLOW_SEND=1; cap
BITCOIN_LN_MAX_SATS (default 100000 sats); amountless invoices refused;
invoice decoded via payer node before sending. Channel open/close are
deliberately CLI-only (lncli), not agent tools.

Setup traps (all hit live): LND 0.19 rejects unknown conf keys; TLS cert
in datadir root, macaroons under chain/bitcoin/regtest/; lncli needs
--rpcserver for Bob (10010) + --network=regtest; create needs a TTY;
payinvoice needs --json (table output otherwise); regtest Core needs
txindex=1 + ZMQ for LND. Wallet seed/passphrase: 0600 files only.


## Bridge + channels + hosted preview (added 2026-12-12)

- `bitcoin_bridge` (quote/counter/accept/pay/verify/list): on-chain terms,
  LN settlement, both legs verified. Counter RE-ISSUES the LN invoice;
  accept must preserve the countered invoice (merge order matters).
- `bitcoin_ln_channel`: open (cap BITCOIN_LN_CHANNEL_MAX_SATS default 10M,
  kill-switch), close-check (fee-cost warnings), close (coop default;
  force needs confirmForce=true). lncli closechannel takes POSITIONAL
  funding_txid + output_index from channel_point — NOT --chan_id.
- Report preview tier strip (`/api/report#hosted-preview`): staged only,
  no checkout/data collection. Self-hosted core stays free forever.
- Installer v2: `./install.sh --lightning` (LND + regtest txindex/ZMQ notes,
  dry-run covered). Seed creation stays manual/TTY by design.
