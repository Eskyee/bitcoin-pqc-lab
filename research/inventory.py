#!/usr/bin/env python3
"""
Coin inventory by exposure class (issue #4) — parser + classifier.

RESEARCH CODE ONLY. Counts only; publishes no addresses.

Input: a UTXO-set dump at a stated block height, e.g. produced by
Bitcoin Core:
    bitcoind -txindex=0 -stopafterblockimport ... (or loadtxoutset dumps)
A practical source is a `dumptxoutset`-style text/binary dump, or any
parser emitting rows: txid, vout, script_type, satoshis, script_hex.

This script reads JSON-lines rows:
    {"txid": "...", "vout": 0, "script_type": "p2pkh|p2sh|p2wpkh|p2wsh|p2tr|p2pk|p2ms|other",
     "satoshis": 12345, "key_id": "<hash160(pubkey) or script hash, if known>"}

Reuse detection needs a "revealed keys" set: key_ids seen in any
historical spend. Supply it as a second JSON-lines file of key_ids:
    --revealed revealed_keys.jsonl   (one {"key_id": "..."} per line)

Classes (BIP 360 long-exposure classification, extended):
    A  long-exposure vulnerable: p2pk, p2ms, p2tr (any), or any output
       whose key_id is in the revealed set (reuse)
    B  hash-protected, never revealed: p2pkh/p2sh/p2wpkh/p2wsh and
       key_id not revealed
    (p2tr counts as A from creation — see docs/address-types.md)

Output: per-class UTXO counts and BTC totals. No addresses emitted.

Run:
    python3 research/inventory.py utxos.jsonl --revealed revealed.jsonl --height 900000
"""

import argparse
import json
import sys
from collections import defaultdict

EXPOSED_TYPES = {"p2pk", "p2ms", "p2tr"}
HASH_TYPES = {"p2pkh", "p2sh", "p2wpkh", "p2wsh"}


def classify(row: dict, revealed: set[str]) -> str:
    stype = row.get("script_type", "other")
    key_id = row.get("key_id")
    if stype in EXPOSED_TYPES:
        return "A_long_exposure"
    if key_id is not None and key_id in revealed:
        return "A_long_exposure_reused"
    if stype in HASH_TYPES:
        return "B_hash_protected"
    return "other"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("utxos", help="UTXO JSON-lines dump")
    ap.add_argument("--revealed", help="JSON-lines file of {\"key_id\": ...} seen in spends")
    ap.add_argument("--height", type=int, help="Block height of the UTXO snapshot")
    args = ap.parse_args()

    revealed: set[str] = set()
    if args.revealed:
        with open(args.revealed) as f:
            for line in f:
                line = line.strip()
                if line:
                    revealed.add(json.loads(line)["key_id"])

    counts: dict[str, int] = defaultdict(int)
    sats: dict[str, int] = defaultdict(int)
    total_sats = 0
    with open(args.utxos) as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            row = json.loads(line)
            cls = classify(row, revealed)
            counts[cls] += 1
            sats[cls] += int(row["satoshis"])
            total_sats += int(row["satoshis"])

    print(f"# bitcoin-pqc-lab inventory (issue #4)")
    if args.height is not None:
        print(f"# snapshot height: {args.height}")
    print(f"# revealed-key set size: {len(revealed)}")
    for cls in sorted(counts):
        btc = sats[cls] / 100_000_000
        pct = (sats[cls] / total_sats * 100) if total_sats else 0
        print(f"{cls}: utxos={counts[cls]} btc={btc:.8f} share={pct:.4f}%")
    print(f"TOTAL: utxos={sum(counts.values())} btc={total_sats / 100_000_000:.8f}")
    print("# sanity: total BTC should be <= height*50 subsidy schedule at snapshot height.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
