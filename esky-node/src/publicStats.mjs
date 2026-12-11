// Public-safe node stats for the lab site (idea 4) + fee widget (idea 5).
// STRICTLY public values only: height, headers, peers, mempool size, disk.
// NEVER wallet balances, addresses, UTXOs or fees-from-wallet here.
// Served at /api/public (JSON) and /widget/fees.js (embeddable script).
import { node, nodeFor } from "./rpc.mjs";
import { resolveNetwork } from "./networks.mjs";

export async function publicStats(cfg = resolveNetwork()) {
  const N = nodeFor(cfg);
  const [chain, network, mempool] = await Promise.all([
    N.blockchainInfo(), N.networkInfo(), N.mempoolInfo(),
  ]);
  return {
    network: chain.chain, // node-reported name (testnet4/regtest/test)
    profile: cfg.network,
    generatedAt: new Date().toISOString(),
    height: chain.blocks,
    headers: chain.headers,
    syncing: chain.initialblockdownload,
    peers: network.connections,
    mempoolTx: mempool.size,
    diskGB: Number((chain.size_on_disk / 1e9).toFixed(2)),
    pruneTargetGB: (chain.prune_target_size ?? 2147483648) / 1e9,
    tipTime: new Date(chain.time * 1000).toISOString(),
    source: "Esky Studio node (self-verified)",
  };
}

export async function feeWidgetData(cfg = resolveNetwork()) {
  const N = nodeFor(cfg);
  const out = {};
  for (const [k, n] of [["next", 1], ["hour", 6], ["day", 25]]) {
    try {
      const e = await N.feeEstimate(n);
      out[k] = e.feerate ? Number((e.feerate * 1e8).toFixed(2)) : null;
    } catch { out[k] = null; }
  }
  return { unit: "sat/vB", ...out, generatedAt: new Date().toISOString(), source: "your own node — estimatesmartfee" };
}

export const FEE_WIDGET_JS = `/* Esky Studio fee widget — embeds live-ish estimates from your node stats.
   Usage: <script src="https://YOUR-HOST/widget/fees.js" data-target="#fees"></script> */
(function(){
  var el = document.querySelector(document.currentScript.dataset.target || "#fees");
  if(!el) return;
  el.style.cssText = "font-family:ui-monospace,monospace;font-size:13px;line-height:1.6";
  el.textContent = "Loading fees from Esky Studio node…";
  fetch(new URL("/api/fees", document.currentScript.src))
    .then(function(r){ return r.json(); })
    .then(function(f){
      function fmt(v){ if(v && typeof v==="object"){ v = v.sat_per_vbyte ?? null; } return v == null ? "n/a" : v + " sat/vB"; }
      el.innerHTML = "Next block: <b>"+fmt(f.next_block)+"</b> · ~1h: <b>"+fmt(f.six_block)+"</b> · ~1d: <b>"+fmt(f["25_block"])+"</b><br><span style='opacity:.6'>"+f.source+"</span>";
    })
    .catch(function(){ el.textContent = "Fee estimates unavailable (node syncing)."; });
})();`;
