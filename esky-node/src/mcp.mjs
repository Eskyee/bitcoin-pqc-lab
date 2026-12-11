#!/usr/bin/env node
// Esky Studio Bitcoin Node — MCP server (stdio, zero dependencies)
// Any MCP client (OpenClaw, Claude, Cursor…) can query YOUR node through this.
// Run: node src/mcp.mjs   |   OpenClaw: openclaw mcp set esky-bitcoin '{"command":"node","args":["<abs>/src/mcp.mjs"]}'
// TESTNET ONLY. Every tool is read-only except bitcoin_new_address (testnet wallet).
import { node, rpc } from "./rpc.mjs";
import { assessNode } from "./insights.mjs";
import { scriptType, pubkeyExposed } from "./scriptTypes.mjs";
import { analyseUtxos } from "./analyser.mjs";
import { resolveNetwork } from "./networks.mjs";
import { nodeFor } from "./rpc.mjs";


const TOOLS = [
  { name: "bitcoin_status", description: "Chain height, sync %, peers, mempool, disk and node-health findings. Optional net: regtest|testnet4|testnet3 (default regtest).", inputSchema: { type: "object", properties: { net: { type: "string" } } } },
  { name: "bitcoin_tip", description: "Current best block height and hash on testnet.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_block", description: "Block summary by height or hash (testnet). Tx count, size, weight, difficulty, timestamps. Fails honestly if the block is pruned.", inputSchema: { type: "object", properties: { height: { type: "number" }, hash: { type: "string" } } } },
  { name: "bitcoin_fees", description: "Smart fee estimates (sat/vB) for next-block / 6-block / 25-block targets from your own node.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_balance", description: "Testnet wallet balance (trusted + untrusted) and spendable UTXO count.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_utxos", description: "Wallet UTXOs with address-type classification and pubkey-exposure flag (PQC lab analysis). Testnet only.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_transaction", description: "Raw transaction lookup by txid: decoded inputs/outputs, fees, confirmations (if not pruned).", inputSchema: { type: "object", properties: { txid: { type: "string" }, required: ["txid"] } } },
  { name: "bitcoin_mempool", description: "Mempool summary: tx count, bytes, min relay fee, unbroadcast count.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_peers", description: "Connected testnet peers: subversion, sync state, direction.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_analyse", description: "PQC exposure analysis of wallet UTXOs: script-type breakdown, pubkey-exposed-now/at-spend/sealed totals, migration verdict. Optional net (regtest|testnet4|testnet3) and wallet.", inputSchema: { type: "object", properties: { net: { type: "string" }, wallet: { type: "string" } } } },
  { name: "bitcoin_new_address", description: "New bech32 testnet address from the local wallet. tBTC only — no mainnet, ever.", inputSchema: { type: "object", properties: { label: { type: "string" } } } },
];

async function callTool(name, args = {}) {
  switch (name) {
    case "bitcoin_status": {
      const N = args.net ? nodeFor(resolveNetwork(args.net)) : node;
      const [chain, network, mempool] = await Promise.all([N.blockchainInfo(), N.networkInfo(), N.mempoolInfo()]);
      return { chain, connections: network.connections, mempoolSize: mempool.size, assessment: assessNode(chain, network, mempool) };
    }
    case "bitcoin_tip": return node.tip();
    case "bitcoin_block": {
      const blk = args.hash ? await node.block(args.hash) : await node.blockByHeight(Number(args.height ?? 0));
      return { hash: blk.hash, height: blk.height, time: new Date(blk.time * 1000).toISOString(), txcount: blk.tx.length, size: blk.size, weight: blk.weight, difficulty: blk.difficulty };
    }
    case "bitcoin_fees": {
      const out = {};
      for (const [k, n] of [["next_block", 1], ["six_block", 6], ["25_block", 25]]) {
        try { const e = await rpc("estimatesmartfee", [n, "ECONOMICAL"]); out[k] = { sat_per_vbyte: (e.feerate ?? 0) * 1e8, blocks: e.blocks ?? null }; }
        catch (err) { out[k] = { error: String(err.message || err) }; }
      }
      return out;
    }
    case "bitcoin_balance": {
      const [bal, utxos] = await Promise.all([rpc("getbalances"), rpc("listunspent", [0, 9999999])]);
      return { trusted: bal.mine.trusted, untrusted_pending: bal.mine.untrusted_pending, spendable_utxos: utxos.filter((u) => u.spendable).length, total_utxos: utxos.length };
    }
    case "bitcoin_utxos": {
      const utxos = await rpc("listunspent", [0, 9999999]);
      return utxos.map((u) => ({ txid: u.txid, vout: u.vout, amount_tbtc: u.amount, address: u.address, confirmations: u.confirmations, spendable: u.spendable, script_type: scriptType(u.scriptPubKey), pubkey_exposed: pubkeyExposed(u.scriptPubKey) }));
    }
    case "bitcoin_transaction": {
      if (!args.txid) throw new Error("txid is required");
      const raw = await rpc("getrawtransaction", [args.txid, true]);
      return { txid: raw.txid, size: raw.size, vsize: raw.vsize, fee_tbtc: raw.fee ?? null, confirmations: raw.confirmations ?? 0, inputs: raw.vin.length, outputs: raw.vout.map((v) => ({ n: v.n, value: v.value, type: v.scriptPubKey?.type, script_type: scriptType(v.scriptPubKey?.hex) })) };
    }
    case "bitcoin_mempool": return node.mempoolInfo();
    case "bitcoin_peers": {
      const peers = await node.peerInfo();
      return peers.map((p) => ({ addr: p.addr, subver: p.subver, inbound: p.inbound, synced_headers: p.synced_headers, startingheight: p.startingheight }));
    }
    case "bitcoin_analyse": {
      const N = args.net ? nodeFor(resolveNetwork(args.net)) : node;
      const utxos = await N.utxos(args.wallet || "");
      return analyseUtxos(utxos);
    }
    case "bitcoin_new_address": return { address: await node.newAddress(args.label || "esky-mcp"), network: "testnet3" };
    default: throw new Error(`unknown tool ${name}`);
  }
}

let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", async (chunk) => {
  buf += chunk;
  let nl;
  while ((nl = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
    if (!line) continue;
    let msg; try { msg = JSON.parse(line); } catch { continue; }
    const reply = (result) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result }) + "\n");
    const fail = (code, message) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, error: { code, message } }) + "\n");
    try {
      if (msg.method === "initialize") reply({ protocolVersion: "2024-11-05", serverInfo: { name: "esky-bitcoin-node", version: "1.1.0" }, capabilities: { tools: {} } });
      else if (msg.method === "tools/list") reply({ tools: TOOLS });
      else if (msg.method === "tools/call") {
        const out = await callTool(msg.params?.name, msg.params?.arguments || {});
        reply({ content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
      } else if (msg.id != null) fail(-32601, `method not found: ${msg.method}`);
    } catch (e) { fail(-32000, String(e.message || e)); }
  }
});
