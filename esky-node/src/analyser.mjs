// PQC Exposure Analyser — deterministic, no network beyond your own node.
// Classifies each UTXO by script type and quantum pubkey exposure.
// Evidence rules come from docs/address-types.md in this repo:
//   P2PKH/P2PK  -> pubkey exposed only AFTER spend (hash -> pubkey revealed)
//   P2WPKH/P2SH -> sealed until spend, BUT pubkey revealed at spend
//   P2TR        -> output key Q IS exposed now (see taproot-p2mr-deep-dive.md)
// Never invents numbers: every count/amount below is computed from node data.
import { scriptType, pubkeyExposed } from "./scriptTypes.mjs";

const EXPOSED_NOW_PREFIXES = ["5120"]; // P2TR: tweaked key in the output itself

export function classifyUtxo(u) {
  const spk = (u.scriptPubKey || "").toLowerCase();
  const type = scriptType(spk);
  const exposedAtSpend = pubkeyExposed(spk); // P2PKH classic
  const exposedNow = EXPOSED_NOW_PREFIXES.some((p) => spk.startsWith(p));
  // SegWit UTXOs are sealed unspent, but spending reveals the pubkey → "exposed at spend" for migration planning.
  const segwitSealed = spk.startsWith("0014") || spk.startsWith("0020") || (spk.startsWith("a914") && spk.endsWith("87"));
  return {
    txid: u.txid, vout: u.vout,
    amount_tbtc: u.amount,
    address: u.address,
    confirmations: u.confirmations,
    spendable: u.spendable,
    script_type: type,
    pubkey_exposed_now: exposedNow,
    pubkey_exposed_at_spend: exposedAtSpend || segwitSealed,
    quantum_note: exposedNow
      ? "Output key exposed now — highest migration priority (see docs/address-types.md)."
      : exposedAtSpend
        ? "Pubkey revealed when spent — exposed from first spend onward."
        : segwitSealed
          ? "Sealed while unspent; pubkey revealed at spend. Migrate before spending."
          : "No coins at risk (unrecognised/op-return script).",
  };
}

export function analyseUtxos(utxos) {
  const classified = utxos.map(classifyUtxo);
  const total = classified.reduce((s, u) => s + u.amount_tbtc, 0);
  const now = classified.filter((u) => u.pubkey_exposed_now);
  const atSpend = classified.filter((u) => u.pubkey_exposed_at_spend && !u.pubkey_exposed_now);
  const sum = (xs) => xs.reduce((s, u) => s + u.amount_tbtc, 0);
  const pct = (n) => (total > 0 ? Number(((n / total) * 100).toFixed(2)) : 0);

  const byType = {};
  for (const u of classified) byType[u.script_type] = (byType[u.script_type] || 0) + 1;

  const verdict =
    now.length > 0
      ? `ACTION: ${now.length} output(s) (${sum(now).toFixed(8)} BTC, ${pct(sum(now))}%) already expose a pubkey — migrate these first.`
      : atSpend.length > 0
        ? `CAUTION: nothing exposed yet, but ${atSpend.length} output(s) (${pct(sum(atSpend))}%) will reveal pubkeys when spent. Plan migration before spending.`
        : total > 0
          ? "No pubkey exposure found in this UTXO set."
          : "Empty UTXO set — nothing to analyse. Fund the wallet (faucet on testnet, mining on regtest) and re-run.";

  return {
    generatedAt: new Date().toISOString(),
    network: "testnet/regtest (local node)",
    totals: {
      utxo_count: classified.length,
      total_tbtc: Number(total.toFixed(8)),
      exposed_now: { count: now.length, tbtc: Number(sum(now).toFixed(8)), percent: pct(sum(now)) },
      exposed_at_spend: { count: atSpend.length, tbtc: Number(sum(atSpend).toFixed(8)), percent: pct(sum(atSpend)) },
      sealed: { count: classified.length - now.length - atSpend.length, tbtc: Number((total - sum(now) - sum(atSpend)).toFixed(8)) },
    },
    by_script_type: byType,
    verdict,
    utxos: classified,
    sources: ["docs/address-types.md", "docs/taproot-p2mr-deep-dive.md", "docs/threat-model.md"],
  };
}
