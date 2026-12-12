#!/usr/bin/env python3
"""Esky Studio Bitcoin L1 explorer helper — our updated version of the
mempool.space skill. Stdlib only (urllib/json/argparse). No API key.

Design difference vs the original: this node is GROUND TRUTH. mempool.space
is a cross-check + pricing layer only, and mainnet USD prices are always
labelled as mainnet-referenced (testnet/regtest coins have no market price).

Commands (mirror the upstream skill):
  address <addr> [--limit N] [--net regtest|testnet4|testnet3]
  tx <txid> [--net ...]
  fees [--net ...]
  mempool [--net ...]
  blocks [--limit N] [--net ...]
  stats [--net ...]
  price [--currency USD|EUR|GBP|JPY|CHF|CAD|AUD|SGD|INR|HKD]

Env: BITCOIN_API_URL overrides the mempool.space base (default mainnet
https://mempool.space/api; testnet4/testnet3 swap in automatically).
Rate limit ~30-50 req/min on the free tier — 7 commands ≈ 7 requests.
"""
import argparse, json, os, subprocess, sys
from datetime import datetime, timezone

BASES = {
    "main": "https://mempool.space/api",
    "testnet4": "https://mempool.space/testnet4/api",
    "testnet3": "https://mempool.space/testnet/api",
}

def base_url(net):
    override = os.environ.get("BITCOIN_API_URL")
    if override and net == "main":
        return override.rstrip("/")
    return BASES.get(net, BASES["main"])

def get(path, net="main"):
    # curl transport: this Mac's Python ssl store fails cert verification
    # (proven 2026-12-12); curl uses the system store and works.
    url = base_url(net) + path
    last = None
    for _ in range(2):
        r = subprocess.run(["curl", "-fsSL", "-m", "15", "-A", "esky-node/1.0 (mempool cross-check)", url],
                           capture_output=True, text=True)
        if r.returncode == 0:
            try: return json.loads(r.stdout)
            except Exception as e: last = e; continue
        last = RuntimeError(f"curl {r.returncode}: {r.stderr.strip()[:160]}")
    raise RuntimeError(f"GET {url} failed: {last}")

def addr_type(addr):
    if addr.startswith(("bc1p", "tb1p")): return "P2TR (Taproot)"
    if addr.startswith(("bc1q", "tb1q")): return "P2WPKH (native SegWit)"
    if addr.startswith(("bc1q", "tb1q")): return "P2WPKH"
    if addr.startswith(("3", "2")): return "P2SH (incl. P2SH-SegWit)"
    if addr.startswith(("1", "m", "n")): return "P2PKH (legacy)"
    return "unknown/format-specific"

def price_map():
    try: return get("/v1/prices", "main")
    except Exception: return {}

def btc_usd(prices, cur="USD"):
    v = prices.get(cur)
    return f"{v:,.2f} {cur}" if isinstance(v, (int, float)) else "n/a"

def cmd_address(a):
    d = get(f"/address/{a.address}", a.net)
    cs, ms = d.get("chain_stats", {}), d.get("mempool_stats", {})
    utxos = get(f"/address/{a.address}/utxo", a.net)
    prices = price_map()
    bal = cs.get("funded_txo_sum", 0) / 1e8
    pend = ms.get("funded_txo_sum", 0) / 1e8
    print(f"Address: {a.address}")
    print(f"Type: {addr_type(a.address)}  Network: {a.net}")
    print(f"Confirmed balance: {bal:.8f} BTC" + (f"  (~{bal * prices.get('USD', 0):,.2f} USD @ mainnet price — reference only)" if prices.get("USD") and a.net == "main" else ""))
    print(f"Pending balance:   {pend:.8f} BTC")
    print(f"Total received: {cs.get('funded_txo_sum',0)/1e8:.8f} BTC ({cs.get('funded_txo_count',0)} outputs)")
    print(f"Total spent:    {cs.get('spent_txo_sum',0)/1e8:.8f} BTC ({cs.get('spent_txo_count',0)} outputs)")
    print(f"Transactions: chain {cs.get('tx_count',0)} + mempool {ms.get('tx_count',0)} | UTXOs listed: {len(utxos)}")
    for u in sorted(utxos, key=lambda x: -x["value"])[: a.limit]:
        print(f"  {u['value']/1e8:.8f} BTC  tx {u['txid'][:12]}…:{u['vout']}  status={u['status'].get('status')} conf={u['status'].get('confirmations')}")

def cmd_tx(a):
    try: d = get(f"/tx/{a.txid}", a.net)
    except Exception as e: print(f"tx lookup failed on {a.net} (404 if unknown/pruned there): {e}"); return
    prices = price_map()
    fee = d.get("fee", 0); vsize = d.get("weight", 0) // 4 or 1
    st = d.get("status", {})
    print(f"TXID: {d.get('txid')}")
    print(f"Status: {st.get('status')}  block={st.get('block_height')}  confs={st.get('confirmations')}")
    print(f"Size: {d.get('size')} B  vSize: {vsize} vB  fee: {fee} sat ({fee/vsize:.2f} sat/vB)" + (f"  (~{fee/1e8*prices.get('USD',0):.4f} USD @ mainnet price)" if prices.get("USD") else ""))
    print(f"Inputs: {len(d.get('vin',[]))}  Outputs: {len(d.get('vout',[]))}")
    for v in d.get("vin", [])[:10]:
        print(f"  IN  {v.get('prevout',{}).get('scriptpubkey_address','?')}  {v.get('prevout',{}).get('value',0)/1e8:.8f} BTC")
    for v in d.get("vout", [])[:10]:
        print(f"  OUT {v.get('scriptpubkey_address','?')}  {v.get('value',0)/1e8:.8f} BTC  ({v.get('scriptpubkey_type','?')})")

def cmd_fees(a):
    f = get("/v1/fees/recommended", a.net)
    prices = price_map()
    print(f"Network: {a.net}  (fee estimates update ~every 10 min; probabilistic)")
    for k in ("fastestFee", "halfHourFee", "hourFee", "economyFee", "minimumFee"):
        print(f"  {k}: {f.get(k)} sat/vB")
    print(f"~10-block (medium) reference: {f.get('hourFee')} sat/vB")
    if prices.get("USD"): print(f"BTC/USD (mainnet ref): {btc_usd(prices)}")

def cmd_mempool(a):
    try:
        blocks = get("/v1/fees/mempool-blocks", a.net)
        f = get("/v1/fees/recommended", a.net)
    except Exception as e:
        print(f"mempool projection unavailable on {a.net}: {e}"); return
    total_tx = sum(b.get("nTx", 0) for b in blocks)
    total_vsize = sum(b.get("blockVSize", 0) for b in blocks)
    print(f"Network: {a.net}  (projected mempool blocks, mempool.space model)")
    print(f"Pending txs (projected): {total_tx}  | mempool size: {total_vsize/1e6:.2f} MB (vBytes)")
    print(f"Fees sat/vB — fastest {f.get('fastestFee')} | half-hour {f.get('halfHourFee')} | hour {f.get('hourFee')} | economy {f.get('economyFee')} | minimum {f.get('minimumFee')}")
    for b in blocks[:6]:
        print(f"  block ~{b.get('blockSize',0)/1e6:.1f}MB  txs={b.get('nTx')}  medianFee={b.get('medianFee')} sat/vB  range={b.get('feeRange')}")
    print("Note: /v1/mempool/stats 404s on testnet instances (verified 2026-12-12) — projection blocks are the portable source.")

def cmd_blocks(a):
    try:
        tip = int(get("/blocks/tip/height", a.net))
        blocks = get(f"/blocks/{tip}", a.net)
    except Exception:
        blocks = get("/blocks/" + str(a.limit), a.net)
    blocks = sorted(blocks, key=lambda b: b.get("height", 0), reverse=True)[: a.limit]
    now = datetime.now(timezone.utc).timestamp()
    for b in blocks:
        ts = b.get("timestamp", 0)
        ago = f"{int((now-ts)//3600)}h ago" if ts and now > ts else "?"
        mf = b.get("medianFee")
        print(f"#{b.get('height')}  {b.get('id','')[:8]}…{b.get('id','')[-8:]}  {ago}  txs={b.get('tx_count')}  size={b.get('size')} B  medianFee={mf if mf is not None else 'n/a'} sat/vB")

def cmd_stats(a):
    tip = get("/blocks/tip/height", a.net)
    try:
        _mb = get("/v1/fees/mempool-blocks", a.net)
        m = {"count": sum(b.get("nTx", 0) for b in _mb)}
    except Exception as e: m = {"count": f"unavailable ({e})"}
    f = get("/v1/fees/recommended", a.net)
    prices = price_map()
    print(f"Latest block ({a.net}): #{tip}")
    print(f"Mempool: {m.get('count')} txs")
    print(f"Fees sat/vB — fastest {f.get('fastestFee')} | half-hour {f.get('halfHourFee')} | hour {f.get('hourFee')} | economy {f.get('economyFee')} | min {f.get('minimumFee')}")
    if prices.get("USD"): print(f"BTC/USD (mainnet ref): {btc_usd(prices)}")
    print("Cross-check critical values against your own node — explorer is convenience, node is truth.")

def cmd_price(a):
    try: p = get("/v1/prices", "main")
    except Exception as e: print(f"price unavailable: {e}"); return
    print(f"BTC ({a.currency}, mainnet reference): {btc_usd(p, a.currency)}  at {datetime.fromtimestamp(p.get('time',0), timezone.utc).isoformat() if p.get('time') else 'n/a'}")
    print("Note: testnet/regtest coins have no market price — this is the mainnet reference rate only.")

def main():
    ap = argparse.ArgumentParser(description="Esky Studio Bitcoin L1 helper (mempool.space cross-check; local node is truth)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    def nets(p): p.add_argument("--net", choices=["main", "testnet4", "testnet3", "regtest"], default="main")
    p = sub.add_parser("address"); p.add_argument("address"); p.add_argument("--limit", type=int, default=20); nets(p); p.set_defaults(fn=cmd_address)
    p = sub.add_parser("tx"); p.add_argument("txid"); nets(p); p.set_defaults(fn=cmd_tx)
    p = sub.add_parser("fees"); nets(p); p.set_defaults(fn=cmd_fees)
    p = sub.add_parser("mempool"); nets(p); p.set_defaults(fn=cmd_mempool)
    p = sub.add_parser("blocks"); p.add_argument("--limit", type=int, default=10); nets(p); p.set_defaults(fn=cmd_blocks)
    p = sub.add_parser("stats"); nets(p); p.set_defaults(fn=cmd_stats)
    p = sub.add_parser("price"); p.add_argument("--currency", default="USD"); nets(p); p.set_defaults(fn=cmd_price)
    a = ap.parse_args()
    if getattr(a, "net", "main") == "regtest":
        print("regtest has no public explorer — use your local node (bitcoin_utxos / bitcoin_watch via MCP).", file=sys.stderr); return 2
    a.fn(a)

if __name__ == "__main__":
    main()
