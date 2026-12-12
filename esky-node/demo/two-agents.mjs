#!/usr/bin/env node
// Two-agent demo (regtest): Agent A offers, Agent B counters + signs,
// A auto-pays under policy, B verifies via watch. Fresh MCP processes.
import { spawn } from "node:child_process";

function mcpClient(label, envExtra = {}) {
  const child = spawn("node", ["src/mcp.mjs"], { env: { ...process.env, ...envExtra }, stdio: ["pipe", "pipe", "inherit"] });
  let buf = ""; const pending = new Map(); let id = 0;
  child.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue; try { const m = JSON.parse(line); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } catch {} } });
  const call = (method, params) => new Promise((res) => { const my = ++id; pending.set(my, res); child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: my, method, params }) + "\n"); });
  const tool = async (name, args) => { const r = await call("tools/call", { name, arguments: args }); if (r.error) return { error: r.error.message }; const t = r.result?.content?.[0]?.text; return t ? JSON.parse(t) : { error: "no content" }; };
  return { call, tool, kill: () => child.kill(), label };
}

const A = mcpClient("A", { BITCOIN_ALLOW_SEND: "1" }); // A can pay (guarded caps on)
const B = mcpClient("B", { BITCOIN_ALLOW_SEND: "1" }); // B signs + verifies
await A.call("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "agent-A", version: "1.0" } });
await B.call("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "agent-B", version: "1.0" } });

const signer = await B.tool("bitcoin_new_address", { label: "agent-b-signer", net: "regtest", addressType: "legacy" });
console.log(`[B] signer (legacy): ${signer.address}`);

const offer = await A.tool("bitcoin_negotiate", { action: "offer", amount: 0.02, memo: "dataset-access-1h", from: "agent-A", net: "regtest" });
console.log(`[A] offer ${offer.id.slice(0, 8)} ${offer.amount_tbtc} tBTC -> ${offer.address.slice(0, 18)}… [${offer.status}]`);

const counter = await B.tool("bitcoin_negotiate", { action: "counter", id: offer.id, amount: 0.015, memo: "dataset-access-1h (counter)", from: "agent-B", net: "regtest" });
console.log(`[B] counter ${counter.amount_tbtc} tBTC [${counter.status}]${counter.error ? " ERROR: " + counter.error : ""}`);

const accepted = await A.tool("bitcoin_negotiate", { action: "accept", id: offer.id, signerAddress: signer.address, net: "regtest" });
console.log(`[A] accepted+signed: ${accepted.status} signed=${!!accepted.signature}`);

const verified = await B.tool("bitcoin_verify_offer", { id: offer.id, address: signer.address, signature: accepted.signature, net: "regtest" });
console.log(`[B] verify_offer: valid=${verified.valid}${verified.error ? " ERROR: " + verified.error : ""}`);

const canonical = JSON.stringify({ id: accepted.id, net: accepted.net, amount_tbtc: accepted.amount_tbtc, address: accepted.address, memo: accepted.memo, expires_at: accepted.expires_at, from: accepted.from });
const pay = await A.tool("bitcoin_auto_pay", {
  address: accepted.address, amount: accepted.amount_tbtc, maxAmount: 0.05, net: "regtest",
  expectedSigner: signer.address, requireSignedMemo: { signature: accepted.signature, message: canonical },
});
console.log(`[A] auto_pay: paid=${pay.paid} txid=${String(pay.txid || "").slice(0, 12)}… reason=${pay.reason || ""}`);

const refused = await A.tool("bitcoin_auto_pay", { address: accepted.address, amount: 0.09, maxAmount: 0.05, net: "regtest" });
console.log(`[A] over-policy refused: paid=${refused.paid} (${refused.reason})`);

const w0 = await B.tool("bitcoin_watch_alert", { address: accepted.address, net: "regtest" });
console.log(`[B] watch baseline: established=${w0.baseline_established} total=${w0.total_tbtc} (0-conf payment invisible until mined)`);
const chk = pay.txid ? await B.tool("bitcoin_check_invoice", { txid: pay.txid, expectedAmount: accepted.amount_tbtc, minConfs: 0, net: "regtest" }) : null;
console.log(`[B] check_invoice: status=${chk?.status} paid=${chk?.paid} received=${chk?.received_tbtc}`);

A.kill(); B.kill();
console.log("two-agent demo complete.");
