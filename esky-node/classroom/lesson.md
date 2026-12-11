# Lesson: Mine a block, fund every address type, see what's exposed

Zero cost, zero risk: a private regtest chain on your own Mac. Coins are
invented by you and worthless to everyone. ~60 seconds per run.

## 0. Setup (once)

```bash
cd esky-node && ./install.sh          # Core 28.1, SHA256-verified, pruned testnet
# regtest sandbox (mine your own chain):
mkdir -p ~/esky-bitcoin/regtest-data  # then create bitcoin.conf with regtest=1,
                                      # [regtest] rpcbind/rpcport 18443, wallet= lines
~/esky-bitcoin/node/bin/bitcoind -datadir=~/esky-bitcoin/regtest-data -regtest -daemon
bitcoin-cli -datadir=~/esky-bitcoin/regtest-data -regtest createwallet esky-regtest true
bitcoin-cli -datadir=~/esky-bitcoin/regtest-data -regtest generatetoaddress 101 "$(bitcoin-cli -datadir=~/esky-bitcoin/regtest-data -regtest getnewaddress mining bech32)"
```

## 1. Run the lesson

```bash
./run-lesson.sh
```

It mines a block, funds bech32 / legacy / p2sh-segwit / Taproot outputs,
confirms them, and runs the PQC analyser.

## 2. What to notice

- **Legacy (P2PKH)** outputs reveal their pubkey *when spent*.
- **SegWit (P2WPKH/P2SH)** outputs stay sealed until spent — then the pubkey appears.
- **Taproot (P2TR)** outputs expose their output key *immediately* — the quantum-migration priority.
- The analyser counts every UTXO and tells you which bucket each coin is in.

## 3. Go deeper (in the parent repo)

- `docs/address-types.md` — which outputs expose a public key, and why
- `docs/threat-model.md` — long/short exposure and the mempool race
- `docs/taproot-p2mr-deep-dive.md` — Taproot's Q vs BIP 360's P2MR

## Safety

Private chain (`listen=0`), localhost RPC only, invented coins. Nothing to
steal, nowhere to leak. Passwords stay in `~/esky-bitcoin/` (0600).
