// Esky Studio Bitcoin Node — local API + dashboard (zero dependencies, Node >=20)
// Run: node src/server.mjs  →  http://127.0.0.1:8787
// TESTNET ONLY. Localhost only. No keys leave this Mac.
import { createServer } from "node:http";
import { node, rpc } from "./rpc.mjs";
import { assessNode, maybeLlmSummary } from "./insights.mjs";
import { DASHBOARD } from "./dashboard.mjs";
import { scriptType, pubkeyExposed } from "./scriptTypes.mjs";
import { analyseUtxos } from "./analyser.mjs";
import { publicStats, feeWidgetData, FEE_WIDGET_JS } from "./publicStats.mjs";
import { resolveNetwork, networkList } from "./networks.mjs";
import { nodeFor } from "./rpc.mjs";
import { renderReport } from "./report.mjs";
import { negotiateList } from "./aiFeatures.mjs";
import { bridgeList } from "./bridge.mjs";
import { stateStore } from "./stateStore.mjs";

const PORT = Number(process.env.PORT || 8787);

const json = (res, code, obj) => {
  res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "http://127.0.0.1" });
  res.end(JSON.stringify(obj, null, 2));
};

// Dashboard HTML lives in ./dashboard.mjs (Esky Studio design-system styling).

const routes = {
  "GET /": async (req, res) => { res.writeHead(200, { "Content-Type": "text/html" }); res.end(DASHBOARD); },
  "GET /api/status": async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const cfg = resolveNetwork(url.searchParams.get("net"));
    const N = nodeFor(cfg);
    const [chain, network, mempool] = await Promise.all([N.blockchainInfo(), N.networkInfo(), N.mempoolInfo()]);
    const assessment = assessNode(chain, network, mempool);
    let balance = null; try { balance = await N.walletBalance(); } catch {}
    return json(res, 200, { network: cfg.network, chain, networkInfo: { connections: network.connections, version: network.version, subversion: network.subversion, localservicesnames: network.localservicesnames }, mempool, balance, assessment, llmSummary: await maybeLlmSummary(assessment) });
  },
  "GET /api/block": async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const height = url.searchParams.get("height");
    const hash = url.searchParams.get("hash");
    if (!height && !hash) return json(res, 400, { error: "Pass ?height=N or ?hash=…" });
    const blk = hash ? await node.block(hash) : await node.blockByHeight(Number(height));
    return json(res, 200, { hash: blk.hash, height: blk.height, time: new Date(blk.time * 1000).toISOString(), txcount: blk.tx.length, size: blk.size, weight: blk.weight, difficulty: blk.difficulty, txs: blk.tx.slice(0, 25) });
  },
  "GET /api/utxos": async (req, res) => {
    const utxos = await node.utxos();
    return json(res, 200, { count: utxos.length, utxos: utxos.map((u) => ({ txid: u.txid, vout: u.vout, amount_tbtc: u.amount, address: u.address, confirmations: u.confirmations, script_type: scriptType(u.scriptPubKey), pubkey_exposed: pubkeyExposed(u.scriptPubKey) })) });
  },
  "GET /api/fees": async (req, res) => {
    // Flat scalars (sat/vB) — the shape the site strip + widget consume.
    // 0/null means "no estimate yet" (node still syncing), shown honestly.
    const out = { unit: "sat/vB", source: "your own node — estimatesmartfee", generatedAt: new Date().toISOString() };
    for (const [k, n] of [["next_block", 1], ["six_block", 6], ["25_block", 25]]) {
      try { const e = await nodeFor(resolveNetwork(new URL(req.url, "http://127.0.0.1").searchParams.get("net"))).feeEstimate(n); out[k] = e.feerate ? Number((e.feerate * 1e8).toFixed(2)) : null; } catch { out[k] = null; }
    }
    return json(res, 200, out);
  },
  "GET /api/analyse": async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const wallet = url.searchParams.get("wallet") || "";
    const utxos = await nodeFor(resolveNetwork(url.searchParams.get("net"))).utxos(wallet || undefined);
    return json(res, 200, analyseUtxos(utxos));
  },
  "GET /api/address": async (req, res) => {
    const address = await node.newAddress("esky-studio-testnet");
    return json(res, 200, { address, note: "Testnet bech32 address from YOUR wallet. tBTC has no value — use a public testnet faucet." });
  },
  "GET /api/report": async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const wallet = url.searchParams.get("wallet") || "";
    const holder = url.searchParams.get("holder") || "Wallet holder";
    const analysis = analyseUtxos(await nodeFor(resolveNetwork(url.searchParams.get("net"))).utxos(wallet || undefined));
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(renderReport(analysis, { holder }));
  },
  "GET /api/networks": async (req, res) => json(res, 200, { networks: networkList(), default: process.env.BITCOIN_NETWORK || "regtest" }),
  "GET /api/activity": async (req, res) => {
    const snap = stateStore.snapshot();
    const watches = Object.values(snap.watchBaselines || {}).map((w) => ({
      net: w.net, address: w.address, total_tbtc: w.total_tbtc,
      utxo_count: Array.isArray(w.utxos) ? w.utxos.length : 0, checked_at: w.checked_at,
    }));
    let bridges = [];
    try { bridges = bridgeList(); } catch {}
    return json(res, 200, {
      negotiations: negotiateList(),
      bridges,
      watches,
      alerts: stateStore.alertList(50),
      autopay_audit: stateStore.auditList(50),
      persisted: !!stateStore.dir,
      note: "Local agent activity. Read-only view; mutations happen via MCP tools with guardrails.",
    });
  },
  "GET /api/alerts": async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const limit = Math.min(Number(url.searchParams.get("limit") || 50), 200);
    return json(res, 200, { alerts: stateStore.alertList(limit), note: "Persisted watch-diff alerts (confirmed UTXOs). Newest last." });
  },
  "GET /api/public": async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    return json(res, 200, await publicStats(resolveNetwork(url.searchParams.get("net"))));
  },
  "GET /widget/fees.js": async (req, res) => { res.writeHead(200, { "Content-Type": "application/javascript" }); res.end(FEE_WIDGET_JS); },
  "GET /health": async (req, res) => json(res, 200, { ok: true, service: "esky-node", network: "testnet3 (local only)" }),
};

createServer(async (req, res) => {
  const key = `${req.method} ${req.url.split("?")[0]}`;
  const handler = routes[key];
  if (!handler) return json(res, 404, { error: "not found", routes: Object.keys(routes) });
  try { await handler(req, res); }
  catch (e) { json(res, 502, { error: String(e.message || e), hint: "Is the node running? ~/esky-bitcoin/bin/bitcoin-testnet.sh start" }); }
}).listen(PORT, "127.0.0.1", () => console.log(`Esky Studio Bitcoin Lab (esky-node) http://127.0.0.1:${PORT} (localhost only)`));
