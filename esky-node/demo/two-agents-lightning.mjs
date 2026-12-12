#!/usr/bin/env node
// Two-agent Lightning demo (regtest): A quotes an invoice-Lightning bridge,
// B counters + signs, A accepts, A pays via Lightning, B verifies legs.
// Replayable: node demo/two-agents-lightning.mjs (needs Alice+Bob LND, channel open)
import { spawn } from "node:child_process";

function mcpClient(label, envExtra = {}) {
  const child = spawn("node", ["src/mcp.mjs"], { env: { ...process.env, ...envExtra }, stdio: ["pipe", "pipe", "inherit"] });
  let buf = ""; const pending = new Map(); let id = 0;
  child.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue; try { const m = JSON.parse(line); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } catch {} } });
  const call = (method, params) => new Promise((res) => { const my = ++id; pending.set(my, res); child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: my, method, params }) + "\n"); });
  const tool = async (name, args) => { const r = await call("tools/call", { name, arguments: args }); if (r.error) return { error: r.error.message }; const t = r.result?.content?.[0]?.text; return t ? JSON.parse(t) : { error: "no content" }; };
  return { call, tool, kill: () => child.kill(), label };
}

const A = mcpClient("A", { BITCOIN_ALLOW_SEND: "1", BITCOIN_LN_MAX_SATS: "200000" });
const B = mcpClient("B", { BITCOIN_ALLOW_SEND: "1", BITCOIN_LN_MAX_SATS: "200000" });
await A.call("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "agent-A-ln", version: "1.0" } });
await B.call("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "agent-B-ln", version: "1.0" } });

const signer = await B.tool("bitcoin_new_address", { label: "agent-b-ln-signer", net: "regtest", addressType: "legacy" });
console.log(`[B] signer: ${signer.address}`);
const chans = await A.tool("bitcoin_ln_channels", { node: "alice" });
console.log(`[A] channel: ${chans.channels?.[0]?.chan_id?.slice(0, 12)} active=${chans.channels?.[0]?.active} local=${chans.channels?.[0]?.local_sats}`);

const q = await A.tool("bitcoin_bridge", { action: "quote", amountBtc: 0.0005, memo: "ln-bridge-demo", from: "agent-A", net: "regtest", lnNode: "bob" });
console.log(`[A] bridge quote ${String(q.id).slice(0, 8)} ${q.amount_sats} sats [${q.status}]${q.error ? " ERROR " + q.error : ""}`);
const c = await B.tool("bitcoin_bridge", { action: "counter", id: q.id, amountBtc: 0.0004, memo: "ln-bridge-demo (counter)", from: "agent-B" });
console.log(`[B] counter ${c.amount_btc} BTC (${c.amount_sats} sats) [${c.status}]${c.error ? " ERROR " + c.error : ""}`);
const a = await A.tool("bitcoin_bridge", { action: "accept", id: q.id, signerAddress: signer.address, net: "regtest" });
console.log(`[A] accept: ${a.status} signed=${!!a.signature}`);
const v = await B.tool("bitcoin_verify_offer", { id: q.id, address: signer.address, signature: a.signature, net: "regtest" });
console.log(`[B] verify_offer: valid=${v.valid}`);
const pay = await A.tool("bitcoin_bridge", { action: "pay", id: q.id, payerNode: "alice", maxAmountBtc: 0.01 });
console.log(`[A] bridge pay: paid=${pay.paid} status=${pay.status} sats=${pay.amount_sats} err=${pay.error || pay.reason || ""}`);
const legs = await B.tool("bitcoin_bridge", { action: "verify", id: q.id });
console.log(`[B] verify legs: ln_settled=${legs.ln_settled} state=${legs.ln_state}`);
const bal = await B.tool("bitcoin_ln_balance", { node: "bob" });
console.log(`[B] balance: channel local=${bal.local_channel_sats} remote=${bal.remote_channel_sats}`);
A.kill(); B.kill();
console.log("two-agent Lightning demo complete.");
