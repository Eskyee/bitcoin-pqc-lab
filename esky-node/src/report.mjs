// Custodian migration report (idea 7) — renders the analyser output as a
// print-ready HTML document in the Esky Studio design system.
// Inputs are ONLY the deterministic analyseUtxos() result: no invented numbers.
// Usage: GET /api/report?wallet=<name>  → application/pdf-ready HTML (print to PDF).
import { escapeHtml } from "./escape.mjs";

export function renderReport(analysis, { holder = "Wallet holder", network = "testnet/regtest" } = {}) {
  const t = analysis.totals;
  const rows = analysis.utxos.map((u) => `
    <tr>
      <td><code>${escapeHtml(u.address.slice(0, 22))}…</code></td>
      <td>${u.amount_tbtc}</td>
      <td>${escapeHtml(u.script_type)}</td>
      <td>${u.pubkey_exposed_now ? '<span class="bad">EXPOSED NOW</span>' : u.pubkey_exposed_at_spend ? '<span class="warn">exposed at spend</span>' : '<span class="ok">sealed</span>'}</td>
      <td>${u.confirmations}</td>
    </tr>`).join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>PQC Migration Report — ${escapeHtml(holder)}</title>
<style>
:root{--bg:#10110f;--panel:#171915;--text:#f1f2eb;--muted:#a3a89b;--line:#34382f;--lime:#c8f169;--mono:"DM Mono",ui-monospace,monospace;--sans:"DM Sans",ui-sans-serif,system-ui,sans-serif;--display:"Space Grotesk",sans-serif}
body{background:var(--bg);color:var(--text);font-family:var(--sans);margin:0;line-height:1.6}
.shell{max-width:1440px;margin:auto;padding:0 6.2vw}
.hero{max-width:850px;padding:80px 0 50px}
.eyebrow{font:11px var(--mono);letter-spacing:1.7px;color:var(--lime);text-transform:uppercase}
h1{font:600 clamp(40px,6vw,72px)/1 var(--display);letter-spacing:-4px;margin:24px 0}
h2{font:600 clamp(28px,4vw,44px)/1.05 var(--display);letter-spacing:-2px;margin:14px 0}
.section{border-top:1px solid var(--line);padding:60px 0}
.cards{gap:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin:24px 0}
.stat{background:var(--panel);border:1px solid var(--line);padding:20px}
.stat .l{font:11px var(--mono);letter-spacing:1.7px;color:var(--muted);text-transform:uppercase}
.stat .n{font:600 30px var(--display);letter-spacing:-1.5px;margin-top:6px}
table{width:100%;border-collapse:collapse;font-size:14px}
td,th{padding:10px 8px;border-bottom:1px solid var(--line);text-align:left}
.bad{color:#ff7a6b;font-weight:700}.warn{color:#f5c542}.ok{color:var(--lime)}
code{font-family:var(--mono);font-size:.9em}
p.lede{color:var(--muted);max-width:680px}
footer{border-top:1px solid var(--line);padding:30px 0 50px;color:var(--muted);font-size:13px}
@media print{body{background:#fff;color:#111}.stat{background:#fff;border-color:#ccc}td,th{border-color:#ddd}}
</style></head><body><div class="shell">
<div class="hero">
  <div class="eyebrow">Esky Studio · PQC Migration Report</div>
  <h1>Quantum exposure, measured.</h1>
  <p class="lede">Holder: <b>${escapeHtml(holder)}</b> · Network: ${escapeHtml(network)} · Generated ${escapeHtml(analysis.generatedAt)} · Source: your own Bitcoin node (self-verified), classified by the Esky Studio analyser.</p>
</div>
<div class="section">
  <h2>${escapeHtml(analysis.verdict)}</h2>
  <div class="cards">
    <div class="stat"><div class="l">Total UTXOs</div><div class="n">${t.utxo_count}</div></div>
    <div class="stat"><div class="l">Exposed now</div><div class="n" style="color:#ff7a6b">${t.exposed_now.count} (${t.exposed_now.percent}%)</div></div>
    <div class="stat"><div class="l">Exposed at spend</div><div class="n" style="color:#f5c542">${t.exposed_at_spend.count} (${t.exposed_at_spend.percent}%)</div></div>
    <div class="stat"><div class="l">Sealed</div><div class="n" style="color:var(--lime)">${t.sealed.count}</div></div>
  </div>
  <p class="lede">Script-type breakdown: ${Object.entries(analysis.by_script_type).map(([k,v]) => `${v}× ${escapeHtml(k)}`).join(" · ") || "—"}</p>
</div>
<div class="section">
  <h2>UTXO inventory</h2>
  <table><thead><tr><th>Address</th><th>Amount (BTC)</th><th>Script type</th><th>Exposure</th><th>Confs</th></tr></thead>
  <tbody>${rows || '<tr><td colspan="5">No UTXOs in this wallet.</td></tr>'}</tbody></table>
</div>
<div class="section">
  <h2>Method &amp; sources</h2>
  <p class="lede">Classification follows the lab's evidence base: <code>docs/address-types.md</code> (which outputs expose a pubkey), <code>docs/taproot-p2mr-deep-dive.md</code> (Taproot output-key exposure), <code>docs/threat-model.md</code> (exposure windows). Every number above is computed from node RPC output at generation time — no third-party explorer is trusted. This report is educational analysis, not financial advice.</p>
</div>
<div class="section" id="hosted-preview">
  <div class="eyebrow">Esky Studio Bitcoin Lab · Hosted reports (preview)</div>
  <h2>Your node stays yours. We check the sums.</h2>
  <p class="lede">This report was generated locally by the free self-hosted core — no keys, no wallet files, no balances ever left this machine. The optional paid tier (coming later, only if you choose it) adds: hosted monitoring of watched addresses, scheduled re-analysis with change alerts, and custodian-ready PDF reports with methodology annexes. Self-running stays free forever; you only ever pay for convenience.</p>
  <div class="cards">
    <div class="stat"><div class="l">Self-hosted core</div><div class="n" style="color:var(--lime)">Free</div><div class="s">Node + MCP + analyser, your machine</div></div>
    <div class="stat"><div class="l">Hosted monitoring</div><div class="n">Soon</div><div class="s">Watch alerts + scheduled reports</div></div>
    <div class="stat"><div class="l">Custodian reports</div><div class="n">Soon</div><div class="s">Branded PQC migrations, methodology annex</div></div>
  </div>
  <p class="lede" style="margin-top:18px">Preview only — no checkout, no data collection. Interest: esky@eskystudio.space</p>
</div>
<footer>Esky Studio Bitcoin Lab · Generated locally · No keys leave your machine</footer>
</div></body></html>`;
}
