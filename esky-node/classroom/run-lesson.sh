#!/usr/bin/env bash
# Classroom regtest lesson: mine a block in 60 seconds, fund all address
# types, run the PQC analyser. Safe: private chain, worthless coins, localhost.
# Setup first (once): ../install.sh, then start regtest (see lesson.md §0).
set -euo pipefail
REG="$HOME/esky-bitcoin/regtest-data"
CLI() { "$HOME/esky-bitcoin/node/bin/bitcoin-cli" -datadir="$REG" -regtest -rpcwallet=esky-regtest "$@"; }

echo "== Lesson: your first block =="
CLI getblockchaininfo | python3 -c "import json,sys; d=json.load(sys.stdin); print('chain:',d['chain'],'| blocks:',d['blocks'])"
ADDR=$(CLI -rpcwallet=esky-regtest getnewaddress lesson bech32)
echo "Mining address: $ADDR"
CLI generatetoaddress 1 "$ADDR" >/dev/null && echo "Block mined. ✓"
CLI getbalance

echo
echo "== Fund every address type =="
for t in bech32 legacy p2sh-segwit bech32m; do
  if [ "$t" = bech32m ]; then
    A=$(CLI -rpcwallet=esky-regtest-taproot getnewaddress lesson-taproot bech32m 2>/dev/null || echo "")
  else
    A=$(CLI -rpcwallet=esky-regtest getnewaddress "lesson-$t" "$t" 2>/dev/null || echo "")
  fi
  [ -n "$A" ] && CLI -rpcwallet=esky-regtest sendtoaddress "$A" 0.1 >/dev/null && echo "funded $t: $A"
done
CLI generatetoaddress 1 "$(CLI -rpcwallet=esky-regtest getnewaddress lesson bech32)" >/dev/null && echo "confirmed ✓"

echo
echo "== Run the PQC analyser =="
cd "$(dirname "$0")/.."
BITCOIN_RPC_PORT=18443 BITCOIN_RPC_USER=esky \
BITCOIN_RPC_PASSWORD=$(cat "$HOME/esky-bitcoin/regtest-rpc-password.txt") \
BITCOIN_RPC_HOST=127.0.0.1 BITCOIN_WALLET=esky-regtest \
node -e 'import("./src/rpc.mjs").then(async m=>{ const {analyseUtxos}=await import("./src/analyser.mjs"); const r=analyseUtxos(await m.node.utxos("")); console.log(r.verdict); console.log(JSON.stringify(r.totals,null,1)); });'
echo "Lesson complete. Discussion: docs/address-types.md in bitcoin-pqc-lab."
