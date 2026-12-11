#!/usr/bin/env bash
# Refresh lab-site node snapshots from the local testnet4 node and redeploy.
# Run when testnet4 sync completes (or manually anytime). Localhost only.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
SITE="/Users/raveculture/Documents/Apps im building/bitcoin-pqc-lab-site"
export BITCOIN_NETWORK=testnet4
cd "$HERE"
node src/server.mjs & SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 2
curl -s -m 20 "http://127.0.0.1:8787/api/public?net=testnet4" > "$SITE/static/node-stats.json"
curl -s -m 20 "http://127.0.0.1:8787/api/fees?net=testnet4" > "$SITE/static/node-fees.json"
cd "$SITE" && git add static/node-stats.json static/node-fees.json && \
  (git commit -m "chore(site): refresh node snapshot" -m "Co-Authored-By: Muse Spark <noreply@muse.dev>" || echo "no snapshot changes") && \
  git push origin main && bash deploy.sh
echo "snapshot refreshed + deployed"
