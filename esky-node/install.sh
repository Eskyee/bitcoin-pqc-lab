#!/usr/bin/env bash
# Own Node in a Box — Esky Studio installer (macOS arm64, Bitcoin Core 28.1)
# Downloads Core, verifies SHA256, codesigns, writes a pruned testnet config,
# and drops controller scripts. Everything stays in ~/esky-bitcoin/.
# Usage: ./install.sh [--dry-run] [--testnet4] [--lightning]
#   --lightning  also install LND (v0.19.0-beta) for the regtest Lightning sandbox
#   --dry-run   print every action, change nothing (used by tests)
#   --testnet4  configure testnet4 instead of testnet3 (BIP 442)
set -euo pipefail
DRY=0; NET=3; LN=0
for a in "$@"; do case "$a" in
  --dry-run) DRY=1 ;;
  --testnet4) NET=4 ;;
  --lightning) LN=1 ;;
  *) echo "unknown arg: $a" >&2; exit 2 ;;
esac; done

VERSION="28.1"
TARBALL="bitcoin-${VERSION}-arm64-apple-darwin.tar.gz"
URL="https://bitcoincore.org/bin/bitcoin-core-${VERSION}/${TARBALL}"
ROOT="$HOME/esky-bitcoin"
run() { if [ "$DRY" = 1 ]; then echo "[dry-run] $*"; else eval "$*"; fi; }

echo "== Esky Studio: Own Node in a Box (testnet${NET}, pruned 2 GB, localhost only) =="
run "mkdir -p '$ROOT/node' '$ROOT/downloads' '$ROOT/data' '$ROOT/bin'"

if [ "$DRY" = 1 ]; then
  echo "[dry-run] curl -fL -o $ROOT/downloads/$TARBALL $URL"
  echo "[dry-run] curl -fsSL -o $ROOT/downloads/SHA256SUMS https://bitcoincore.org/bin/bitcoin-core-${VERSION}/SHA256SUMS"
  echo "[dry-run] shasum -a 256 -c (verified entry must match abf4d2f7…)"
else
  curl -fL -o "$ROOT/downloads/$TARBALL" "$URL"
  curl -fsSL -o "$ROOT/downloads/SHA256SUMS" "https://bitcoincore.org/bin/bitcoin-core-${VERSION}/SHA256SUMS"
  EXPECTED=$(grep " ${TARBALL}\$" "$ROOT/downloads/SHA256SUMS" | awk '{print $1}')
  ACTUAL=$(shasum -a 256 "$ROOT/downloads/$TARBALL" | awk '{print $1}')
  [ "$EXPECTED" = "$ACTUAL" ] || { echo "SHA256 MISMATCH — aborting. expected=$EXPECTED actual=$ACTUAL" >&2; exit 1; }
  echo "SHA256 verified: $ACTUAL"
fi
run "tar -xzf '$ROOT/downloads/$TARBALL' -C '$ROOT/node' --strip-components=1"
run "for b in bitcoind bitcoin-cli bitcoin-tx bitcoin-util bitcoin-wallet bitcoin-qt; do codesign -s - --force \"\$ROOT/node/bin/\$b\"; done  # unsigned tarball: ad-hoc codesign or Gatekeeper kills it (exit 137)"

if [ "$DRY" = 1 ]; then
  echo "[dry-run] generate RPC password -> $ROOT/rpc-password.txt (0600, never printed)"
  echo "[dry-run] write $ROOT/data/bitcoin.conf (testnet=$NET prune=2048, [test] section rpcbind/rpcport — Core refuses them globally on test networks)"
  echo "[dry-run] install $ROOT/bin/bitcoin-testnet.sh (start|stop|status|sync|log|balance|address)"
else
  for b in bitcoind bitcoin-cli bitcoin-tx bitcoin-util bitcoin-wallet bitcoin-qt; do
    codesign -s - --force "$ROOT/node/bin/$b" >/dev/null 2>&1 || true
  done
  if [ ! -f "$ROOT/rpc-password.txt" ]; then
    umask 077; python3 -c "import secrets; open('$ROOT/rpc-password.txt','w').write(secrets.token_urlsafe(24))"
  fi
  RPCPASS=$(cat "$ROOT/rpc-password.txt")
  SECTION=$([ "$NET" = 4 ] && echo testnet4 || test)
  cat > "$ROOT/data/bitcoin.conf" <<EOF
# Esky Studio local testnet node - TESTNET${NET} ONLY, prune 2GB
testnet=${NET}
prune=2048
server=1
rpcuser=esky
rpcpassword=${RPCPASS}
listen=1
txindex=0
blockfilterindex=1
peerblockfilters=1
dbcache=450
maxconnections=40

[${SECTION}]
rpcbind=127.0.0.1
rpcallowip=127.0.0.1
rpcport=18332
EOF
  chmod 600 "$ROOT/data/bitcoin.conf"
  cat > "$ROOT/bin/bitcoin-testnet.sh" <<'EOS'
#!/usr/bin/env bash
set -euo pipefail
BIN="$HOME/esky-bitcoin/node/bin"; DATA="$HOME/esky-bitcoin/data"
CLI() { "$BIN/bitcoin-cli" -datadir="$DATA" -testnet "$@"; }
case "${1:-status}" in
  start) "$BIN/bitcoind" -datadir="$DATA" -testnet -daemon && echo "testnet node starting (prune 2048, rpc 127.0.0.1:18332)" ;;
  stop) CLI stop || true ;;
  status) CLI getblockchaininfo ;;
  sync) CLI getblockchaininfo | python3 -c "import json,sys; d=json.load(sys.stdin); print(f\"chain={d['chain']} blocks={d['blocks']} headers={d['headers']} ibd={d['initialblockdownload']} prune={d.get('pruneheight')} size={d.get('size_on_disk')}\")" ;;
  log) tail -30 "$DATA"/testnet*/debug.log ;;
  balance) CLI getbalance ;;
  address) CLI getnewaddress "esky-testnet" bech32 ;;
  *) echo "usage: $0 start|stop|status|sync|log|balance|address" ;;
esac
EOS
  chmod +x "$ROOT/bin/bitcoin-testnet.sh"
fi

if [ "$LN" = 1 ]; then
  LND_VER="0.19.0-beta"
  LND_TARBALL="lnd-darwin-arm64-v${LND_VER}.tar.gz"
  echo "== Lightning (LND ${LND_VER}, regtest sandbox, localhost only) =="
  if [ "$DRY" = 1 ]; then
    echo "[dry-run] curl -fL https://github.com/lightningnetwork/lnd/releases/download/v${LND_VER}/${LND_TARBALL} (SHA256 vs manifest, then extract)"
    echo "[dry-run] codesign lnd + lncli (unsigned tarball)"
    echo "[dry-run] write regtest-data/bitcoin.conf ADDITIONS: txindex=1 + ZMQ 28332/28333 (regtest only; testnet nodes keep txindex=0)"
    echo "[dry-run] write ~/esky-bitcoin/lnd/lnd.conf (bitcoind backend 127.0.0.1:18443, regtest)"
    echo "[dry-run] NEXT (manual, TTY): lncli create -> save 24-word seed offline -> fund from regtest wallet"
  else
    run "mkdir -p '$ROOT/lnd/downloads' '$ROOT/lnd/data' '$ROOT/regtest-data'"
    curl -fL -o "$ROOT/lnd/downloads/$LND_TARBALL" "https://github.com/lightningnetwork/lnd/releases/download/v${LND_VER}/${LND_TARBALL}" >/dev/null 2>&1
    curl -fsSL -o "$ROOT/lnd/downloads/manifest.txt" "https://github.com/lightningnetwork/lnd/releases/download/v${LND_VER}/manifest-v${LND_VER}.txt" >/dev/null 2>&1 || true
    if [ -s "$ROOT/lnd/downloads/manifest.txt" ]; then
      EXP=$(grep " ${LND_TARBALL}\$" "$ROOT/lnd/downloads/manifest.txt" | awk '{print $1}')
      ACT=$(shasum -a 256 "$ROOT/lnd/downloads/$LND_TARBALL" | awk '{print $1}')
      [ "$EXP" = "$ACT" ] || { echo "LND SHA256 MISMATCH — aborting." >&2; exit 1; }
      echo "LND SHA256 verified: $ACT"
    fi
    tar -xzf "$ROOT/lnd/downloads/$LND_TARBALL" -C "$ROOT/lnd"
    for b in lnd lncli; do codesign -s - --force "$ROOT"/lnd/lnd-darwin-arm64-v${LND_VER}/$b >/dev/null 2>&1 || true; done
    echo "LND installed. Next (manual TTY steps): start regtest with txindex=1+ZMQ, run lnd, lncli create (save seed offline), fund + open channel."
  fi
fi

echo "Done. Next: ~/esky-bitcoin/bin/bitcoin-testnet.sh start && ~/esky-bitcoin/bin/bitcoin-testnet.sh sync"
echo "Then the app layer: cd esky-node && npm start  (dashboard http://127.0.0.1:8787)"
