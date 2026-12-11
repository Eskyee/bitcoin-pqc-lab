// Esky Studio Bitcoin Node — local API + dashboard (zero dependencies, Node >=20)
// Run: node src/server.mjs  →  http://127.0.0.1:8787
// TESTNET ONLY. Localhost only. No keys leave this Mac.
import { createServer } from "node:http";
import { node } from "./rpc.mjs";
import { assessNode, maybeLlmSummary } from "./insights.mjs";

const PORT = Number(process.env.PORT || 8787);

const json = (res, code, obj) => {
  res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "http://127.0.0.1" });
  res.end(JSON.stringify(obj, null, 2));
};

const DASHBOARD = `<!doctype html>
<meta charset="utf-8"><title>Esky Studio — Bitcoin Testnet Node</title>
<style>
  body{font:15px/1.5 system-ui;margin:0;background:#0b0e13;color:#e8ecf3}
  header{padding:20px 24px;border-bottom:1px solid #222a38} h1{margin:0;font-size:20px}
  .sub{color:#8b96ab} main{padding:20px 24px;max-width:980px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:16px 0}
  .card{background:#121826;border:1px solid #222a38;border-radius:12px;padding:14px}
  .n{font-size:26px;font-weight:700}.l{color:#8b96ab;font-size:12px;text-transform:uppercase;letter-spacing:.06em}
  .bar{height:10px;background:#1b2334;border-radius:6px;overflow:hidden;margin:8px 0 16px}
  .bar i{display:block;height:100%;background:#f7931a}
  li{margin:8px 0}.ok{color:#4ade80}.warn{color:#fbbf24}.bad{color:#f87171}.info{color:#60a5fa}
  code{background:#121826;padding:1px 6px;border-radius:6px} button{background:#f7931a;border:0;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
</style>
<header><h1>🟧 Esky Studio Bitcoin Node</h1><div class="sub">Local testnet3 · pruned 2 GB · your own verified chain view · <span id="when"></span></div></header>
<main>
  <div class="grid">
    <div class="card"><div class="l">Block height</div><div class="n" id="h">…</div></div>
    <div class="card"><div class="l">Headers</div><div class="n" id="hd">…</div></div>
    <div class="card"><div class="l">Peers</div><div class="n" id="p">…</div></div>
    <div class="card"><div class="l">Mempool txs</div><div class="n" id="m">…</div></div>
    <div class="card"><div class="l">Disk</div><div class="n" id="d">…</div></div>
    <div class="card"><div class="l">Wallet (testnet)</div><div class="n" id="b" style="font-size:18px">…</div></div>
  </div>
  <div class="l">Sync progress <span id="pct"></span></div><div class="bar"><i id="bar" style="width:0%"></i></div>
  <h3>Node health</h3><ul id="f"></ul>
  <p id="v" style="color:#cbd5e1"></p>
  <button onclick="load()">Refresh</button>
  <p class="sub">API: <code>/api/status</code> <code>/api/block/&lt;height&gt;</code> <code>/api/address</code> · MCP server: <code>node src/mcp.mjs</code></p>
</main>
<script>
async function load(){
  try{
    const r=await (await fetch('/api/status')).json();
    h.textContent=r.chain.blocks.toLocaleString(); hd.textContent=r.chain.headers.toLocaleString();
    p.textContent=r.network.connections; m.textContent=r.mempool.size.toLocaleString();
    d.textContent=(r.chain.size_on_disk/1e9).toFixed(2)+' GB';
    b.textContent=(r.balance??'—')+' tBTC';
    pct.textContent=r.assessment.syncPct+'%'; bar.style.width=Math.min(100,r.assessment.syncPct)+'%';
    f.innerHTML=r.assessment.findings.map(x=>'<li><b class="'+x.level+'">● '+x.title+':</b> '+x.detail+'</li>').join('');
    v.textContent=r.assessment.verdict + (r.llmSummary?' '+r.llmSummary:'');
    when.textContent=new Date().toLocaleString();
  }catch(e){ f.innerHTML='<li class="bad">Node unreachable — start it: ~/esky-bitcoin/bin/bitcoin-testnet.sh start</li>'; }
}
load(); setInterval(load,15000);
</script>`;

const routes = {
  "GET /": async (req, res) => { res.writeHead(200, { "Content-Type": "text/html" }); res.end(DASHBOARD); },
  "GET /api/status": async (req, res) => {
    const [chain, network, mempool] = await Promise.all([node.blockchainInfo(), node.networkInfo(), node.mempoolInfo()]);
    const assessment = assessNode(chain, network, mempool);
    let balance = null; try { balance = await node.walletBalance(); } catch {}
    return json(res, 200, { chain, network: { connections: network.connections, version: network.version, subversion: network.subversion, localservicesnames: network.localservicesnames }, mempool, balance, assessment, llmSummary: await maybeLlmSummary(assessment) });
  },
  "GET /api/block": async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const height = url.searchParams.get("height");
    const hash = url.searchParams.get("hash");
    if (!height && !hash) return json(res, 400, { error: "Pass ?height=N or ?hash=…" });
    const blk = hash ? await node.block(hash) : await node.blockByHeight(Number(height));
    return json(res, 200, { hash: blk.hash, height: blk.height, time: new Date(blk.time * 1000).toISOString(), txcount: blk.tx.length, size: blk.size, weight: blk.weight, difficulty: blk.difficulty, txs: blk.tx.slice(0, 25) });
  },
  "GET /api/address": async (req, res) => {
    const address = await node.newAddress("esky-studio-testnet");
    return json(res, 200, { address, note: "Testnet bech32 address from YOUR wallet. tBTC has no value — use a public testnet faucet." });
  },
  "GET /health": async (req, res) => json(res, 200, { ok: true, service: "esky-node", network: "testnet3 (local only)" }),
};

createServer(async (req, res) => {
  const key = `${req.method} ${req.url.split("?")[0]}`;
  const handler = routes[key];
  if (!handler) return json(res, 404, { error: "not found", routes: Object.keys(routes) });
  try { await handler(req, res); }
  catch (e) { json(res, 502, { error: String(e.message || e), hint: "Is the node running? ~/esky-bitcoin/bin/bitcoin-testnet.sh start" }); }
}).listen(PORT, "127.0.0.1", () => console.log(`esky-node http://127.0.0.1:${PORT} (testnet, localhost only)`));
