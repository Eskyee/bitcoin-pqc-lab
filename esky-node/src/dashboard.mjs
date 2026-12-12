// Dashboard HTML — styled with the Esky Studio design system tokens.
// Tokens copied verbatim from eskystudio.space global CSS (verified 2026-12-11):
//   --bg:#10110f --panel:#171915 --panel2:#1e211b --text:#f1f2eb --muted:#a3a89b
//   --line:#34382f --lime:#c8f169 | Space Grotesk / DM Sans / DM Mono
//   .shell{max-width:1440px;margin:auto;padding:0 6.2vw}  (ONE shell — never nested)
//   .page-hero{max-width:850px;padding:100px 0 85px} .section{border-top;padding:95px 0}
//   .eyebrow mono uppercase lime | .button lime, 3px radius | .cta-band gradient
// Fonts load from Google Fonts (same families the live site self-hosts via next/font).

export const DASHBOARD = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Esky Studio Bitcoin Lab — Node Dashboard</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<style>
:root{--bg:#10110f;--panel:#171915;--panel2:#1e211b;--text:#f1f2eb;--muted:#a3a89b;--line:#34382f;--lime:#c8f169;--mono:"DM Mono",ui-monospace,monospace;--sans:"DM Sans",ui-sans-serif,system-ui,sans-serif;--display:"Space Grotesk",sans-serif}
*{box-sizing:border-box} body{background:var(--bg);color:var(--text);font-family:var(--sans);margin:0;font-size:16px;line-height:1.65}
.shell{max-width:1440px;margin:auto;padding:0 6.2vw}
.page-hero{max-width:850px;padding:100px 0 85px}
.eyebrow{font:11px var(--mono);letter-spacing:1.7px;color:var(--lime);text-transform:uppercase}
h1{font:600 clamp(54px,7vw,94px)/.98 var(--display);letter-spacing:-5px;margin:28px 0}
h2{font:600 clamp(36px,4.5vw,58px)/1.05 var(--display);letter-spacing:-2.4px;margin:18px 0}
h3{font:600 22px var(--display);margin:0 0 9px}
.section{border-top:1px solid var(--line);padding:95px 0}
.lede{color:var(--muted);max-width:640px;font-size:18px}
.cards{gap:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr))}
.stat{background:var(--panel);border:1px solid var(--line);padding:22px}
.stat .l{font:11px var(--mono);letter-spacing:1.7px;color:var(--muted);text-transform:uppercase}
.stat .n{font:600 34px var(--display);letter-spacing:-1.5px;margin-top:6px}
.stat .s{color:var(--muted);font-size:13px}
.nets{display:flex;gap:10px;flex-wrap:wrap;margin-top:26px}
.net{font:11px var(--mono);letter-spacing:1.7px;text-transform:uppercase;padding:10px 16px;border:1px solid var(--line);border-radius:3px;background:transparent;color:var(--muted);cursor:pointer}
.net:hover{border-color:var(--lime);color:var(--lime)}
.net.on{background:var(--lime);color:#171a12;border-color:var(--lime);font-weight:700}
.bar{height:8px;background:var(--panel2);border:1px solid var(--line);margin:14px 0 6px}
.bar i{display:block;height:100%;background:var(--lime);transition:width .6s}
.finding{border-top:1px solid var(--line);padding:16px 0}
.finding .t{font-weight:700}.ok{color:var(--lime)}.warn{color:#f5c542}.bad{color:#ff7a6b}.info{color:var(--muted)}
.finding p{color:var(--muted);margin:4px 0 0;max-width:760px}
.button{background:var(--lime);color:#171a12;border:1px solid var(--lime);border-radius:3px;justify-content:center;align-items:center;padding:14px 20px;font-size:13px;font-weight:700;transition:background-color .2s,border-color .2s,color .2s,transform .2s;display:inline-flex;cursor:pointer;font-family:var(--sans)}
.button:hover{background:transparent;color:var(--lime)}
.button.secondary{background:transparent;color:var(--text);border-color:var(--line)}
.button.secondary:hover{border-color:var(--lime);color:var(--lime)}
.cta-band{background:linear-gradient(110deg,#1c2415,#141710);border:1px solid #53643b;justify-content:space-between;align-items:center;gap:30px;margin:20px 0 90px;padding:45px 50px;display:flex;flex-wrap:wrap}
code{font-family:var(--mono);font-size:.92em;background:var(--panel2);padding:1px 6px;border-radius:3px}
.verdict{font-size:18px;max-width:760px}
footer{border-top:1px solid var(--line);padding:36px 0 50px;color:var(--muted);font-size:14px}
@media(max-width:640px){.page-hero{padding:60px 0 50px}.section{padding:60px 0}.cta-band{padding:30px 22px}h1{letter-spacing:-3px}}
</style></head><body>
<div class="shell">
  <div class="page-hero">
    <div class="eyebrow">Esky Studio Bitcoin Lab · Local node</div>
    <h1>Your own verified view of Bitcoin.</h1>
    <p class="lede">A pruned testnet node on this Mac, read through a local API — no explorer trusted, no hosting bill. Testnet coins are worthless by design; that's what makes it a free sandbox.</p>
    <div class="nets" id="nets" role="tablist" aria-label="Network"></div>
    <p style="color:var(--muted);font-family:var(--mono);font-size:13px">LAST UPDATED <span id="when">—</span></p>
  </div>

  <div class="section" style="padding-top:0;border-top:0">
    <div class="cards">
      <div class="stat"><div class="l">Block height</div><div class="n" id="h">…</div><div class="s" id="hlab">best block</div></div>
      <div class="stat"><div class="l">Headers</div><div class="n" id="hd">…</div><div class="s">fully verified, always kept</div></div>
      <div class="stat"><div class="l">Peers</div><div class="n" id="p">…</div><div class="s">testnet network</div></div>
      <div class="stat"><div class="l">Mempool</div><div class="n" id="m">…</div><div class="s">pending transactions</div></div>
      <div class="stat"><div class="l">Disk on node</div><div class="n" id="d">…</div><div class="s">prune target 2 GB</div></div>
      <div class="stat"><div class="l">Wallet (tBTC)</div><div class="n" id="b" style="font-size:22px">…</div><div class="s">worthless by design</div></div>
    </div>
    <div style="margin-top:34px">
      <div class="eyebrow">Sync progress · <span id="pct">…</span></div>
      <div class="bar"><i id="bar" style="width:0%"></i></div>
      <p style="color:var(--muted);margin:0" id="syncnote"></p>
    </div>
  </div>

  <div class="section">
    <div class="eyebrow">Node health</div>
    <h2>What your node is telling you.</h2>
    <p class="verdict" id="v">…</p>
    <div id="f"></div>
  </div>


  <div class="section">
    <div class="eyebrow">PQC exposure analyser</div>
    <h2>What spends reveal.</h2>
    <p class="lede">Every UTXO in your wallet, classified by script type: exposed now, exposed when spent, or sealed. Deterministic — computed from your node, never guessed.</p>
    <div class="cards" style="margin-top:26px">
      <div class="stat"><div class="l">Exposed now</div><div class="n" id="exn" style="color:#ff7a6b">…</div><div class="s" id="exns"></div></div>
      <div class="stat"><div class="l">Exposed at spend</div><div class="n" id="exa" style="color:#f5c542">…</div><div class="s" id="exas"></div></div>
      <div class="stat"><div class="l">Sealed</div><div class="n" id="sex" style="color:var(--lime)">…</div><div class="s" id="sexs"></div></div>
    </div>
    <p class="verdict" id="anv" style="margin-top:22px"></p>
    <button class="button secondary" onclick="analyse()">Re-run analysis</button>
    <p id="anote" style="color:var(--muted);font-family:var(--mono);font-size:13px;margin-top:14px"></p>
  </div>


  <div class="section">
    <div class="eyebrow">Agent activity</div>
    <h2>Negotiations, watches, payments.</h2>
    <p class="lede">Everything your agents did through the MCP tools — offers, counters, signed accepts, watch baselines and auto-pay decisions (paid and refused). Persisted locally; read-only here. Mutations stay behind the MCP guardrails.</p>
    <div id="activity"><p style="color:var(--muted)">Loading activity…</p></div>
    <h3 style="margin-top:26px">Watch alerts</h3>
    <div id="alerts"><p style="color:var(--muted)">Loading alerts…</p></div>
    <button class="button secondary" onclick="loadActivity()" style="margin-top:18px">Refresh activity</button>
  </div>

  <div class="cta-band">
    <div><h3 style="margin-bottom:6px">Query it like an agent.</h3>
    <p style="color:var(--muted);margin:0;max-width:520px">OpenClaw, Claude and any MCP client can ask this node directly — <code>bitcoin_status</code>, <code>bitcoin_block</code>, <code>bitcoin_tip</code>. Ground truth, no guessing.</p></div>
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <button class="button" onclick="load()">Refresh status</button>
      <button class="button secondary" onclick="newAddr(this)">New testnet address</button>
    </div>
  </div>
  <p id="addrnote" style="color:var(--muted);font-family:var(--mono);font-size:13px;word-break:break-all"></p>

  <footer>Esky Studio · local only (regtest/testnet4/testnet3) · API <code>/api/status</code> <code>/api/block?height=N</code> <code>/api/address</code></footer>
</div>
<script>
let NET=new URLSearchParams(location.search).get('net')||localStorage.getItem('esky-net')||'regtest';
function q(u){return u+(u.includes('?')?'&':'?')+'net='+encodeURIComponent(NET)}
async function load(){
  try{
    const r=await (await fetch(q('/api/status'))).json();
    h.textContent=r.chain.blocks.toLocaleString(); hd.textContent=r.chain.headers.toLocaleString();
    p.textContent=(r.networkInfo||r.network).connections; m.textContent=r.mempool.size.toLocaleString();
    d.textContent=(r.chain.size_on_disk/1e9).toFixed(2)+' GB';
    b.textContent=(r.balance==null?'—':r.balance)+' tBTC';
    pct.textContent=r.assessment.syncPct+'%'; bar.style.width=Math.min(100,r.assessment.syncPct)+'%';
    syncnote.textContent=r.chain.initialblockdownload
      ? 'Initial block download — headers verify fast, blocks follow. Honest numbers: no fake 100%.'
      : 'Fully synced ('+r.network+'). This is your own verified tip.';
    f.innerHTML=r.assessment.findings.map(x=>'<div class="finding"><span class="t '+x.level+'">● '+x.title+'</span><p>'+x.detail+'</p></div>').join('');
    v.textContent=r.assessment.verdict+(r.llmSummary?' '+r.llmSummary:'');
    when.textContent=new Date().toLocaleString();
  }catch(e){ f.innerHTML='<div class="finding"><span class="t bad">● Node unreachable</span><p>Start it locally: ~/esky-bitcoin/bin/bitcoin-testnet.sh start</p></div>'; }
}
async function newAddr(btn){
  btn.textContent='Generating…';
  try{ const r=await (await fetch('/api/address')).json(); addrnote.textContent=r.address; }
  catch(e){ addrnote.textContent='Node unreachable — start the testnet node first.'; }
  btn.textContent='New testnet address';
}
async function analyse(){
  try{
    const r=await (await fetch(q('/api/analyse'))).json();
    if(r.error){ anote.textContent=r.error; return; }
    exn.textContent=r.totals.exposed_now.count+' UTXO'; exns.textContent=r.totals.exposed_now.tbtc+' tBTC ('+r.totals.exposed_now.percent+'%)';
    exa.textContent=r.totals.exposed_at_spend.count+' UTXO'; exas.textContent=r.totals.exposed_at_spend.tbtc+' tBTC ('+r.totals.exposed_at_spend.percent+'%)';
    sex.textContent=r.totals.sealed.count+' UTXO'; sexs.textContent=r.totals.sealed.tbtc+' tBTC';
    anv.textContent=r.verdict;
    anote.textContent=Object.entries(r.by_script_type).map(([k,v])=>v+'× '+k).join(' · ');
  }catch(e){ anote.textContent='Analyser needs the node + a loaded wallet.'; }
}
async function initNets(){
  try{
    const d=await (await fetch('/api/networks')).json();
    nets.innerHTML=d.networks.map(n=>'<button class="net'+(n.key===NET?' on':'')+'" data-k="'+n.key+'" role="tab">'+n.label+'</button>').join('');
    nets.querySelectorAll('.net').forEach(b=>b.onclick=()=>{NET=b.dataset.k;localStorage.setItem('esky-net',NET);nets.querySelectorAll('.net').forEach(x=>x.classList.toggle('on',x===b));load();analyse();loadActivity();});
    if(!NET) NET=d.default;
  }catch(e){}
}

function esc(x){const d=document.createElement('div');d.textContent=String(x??'');return d.innerHTML}

async function loadAlerts(){
  try{
    const r=await (await fetch(q('/api/alerts?limit=20'))).json();
    const el=document.getElementById('alerts');
    if(!el) return;
    el.innerHTML = r.alerts.length ? r.alerts.slice().reverse().map(a=>'<div class="finding"><span class="t warn">● watch</span> <code>'+esc(a.address?.slice(0,18))+'…</code> '+esc(a.net)+' <p>added '+(a.alert?.added?.length||0)+' · removed '+(a.alert?.removed?.length||0)+' · Δ '+esc(a.alert?.delta_tbtc)+' tBTC · '+esc(a.at||'')+'</p></div>').join('') : '<p style="color:var(--muted)">No alerts yet. bitcoin_watch_alert records diffs here when confirmed UTXOs change.</p>';
  }catch(e){}
}

async function loadActivity(){
  try{
    const r=await (await fetch(q('/api/activity'))).json();
    let html='';
    html+='<h3>Negotiations ('+r.negotiations.length+')</h3>';
    html+= r.negotiations.length ? r.negotiations.slice().reverse().map(o=>'<div class="finding"><span class="t '+(o.status==='accepted'?'ok':o.status==='expired'?'bad':'info')+'">● '+esc(o.status)+'</span> <code>'+esc(String(o.id).slice(0,8))+'</code> '+esc(o.amount_tbtc)+' tBTC · '+esc(o.net)+' · '+esc(o.memo||'')+(o.signed_by?'<p>Signed by '+esc(o.signed_by)+'</p>':'')+'</div>').join('') : '<p style="color:var(--muted)">No negotiations yet. Agents create them via bitcoin_negotiate.</p>';
    html+='<h3 style="margin-top:26px">Invoice-Lightning bridges ('+(r.bridges?r.bridges.length:0)+')</h3>';
    html+= (r.bridges&&r.bridges.length) ? r.bridges.slice().reverse().map(b=>'<div class="finding"><span class="t info">● '+esc(b.status)+'</span> '+esc(b.amount_btc)+' BTC ('+esc(b.amount_sats)+' sats) · '+esc(b.net)+' · LN '+esc(b.ln_node||'')+'<p>'+esc(b.memo||'')+'</p></div>').join('') : '<p style="color:var(--muted)">No bridges yet. bitcoin_bridge_quote opens one.</p>';
    html+='<h3 style="margin-top:26px">Watched addresses ('+r.watches.length+')</h3>';
    html+= r.watches.length ? r.watches.map(w=>'<div class="finding"><span class="t info">● '+esc(w.net)+'</span> <code>'+esc(w.address.slice(0,18))+'…</code> '+esc(w.total_tbtc)+' tBTC · '+esc(w.utxo_count)+' UTXO</div>').join('') : '<p style="color:var(--muted)">No watch baselines yet. bitcoin_watch_alert establishes one on first call.</p>';
    html+='<h3 style="margin-top:26px">Auto-pay audit ('+r.autopay_audit.length+')</h3>';
    html+= r.autopay_audit.length ? r.autopay_audit.slice().reverse().map(a=>'<div class="finding"><span class="t '+(a.paid?'ok':'warn')+'">● '+(a.paid?'paid':'refused')+'</span> '+esc(a.amount)+' tBTC · '+esc(a.network||'')+(a.reason?'<p>'+esc(a.reason)+'</p>':'')+(a.txid?'<p><code>'+esc(String(a.txid).slice(0,16))+'…</code></p>':'')+'</div>').join('') : '<p style="color:var(--muted)">No auto-pay decisions yet.</p>';
    activity.innerHTML=html;
  }catch(e){ activity.innerHTML='<p style="color:var(--muted)">Activity unavailable — is the dashboard server running?</p>'; }
}

initNets(); load(); analyse(); loadActivity(); loadAlerts(); setInterval(load,15000);
</script></body></html>`;
