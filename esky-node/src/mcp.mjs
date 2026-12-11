#!/usr/bin/env node
// Esky Studio Bitcoin Node — MCP server (stdio, zero dependencies)
// Any MCP client (OpenClaw, Claude, Cursor…) can query YOUR node through this.
// Run: node src/mcp.mjs   |   Test: echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node src/mcp.mjs
import { node } from "./rpc.mjs";
import { assessNode } from "./insights.mjs";

const TOOLS = [
  { name: "bitcoin_status", description: "Testnet chain height, sync %, peers, mempool, disk and node-health findings from the local Esky Studio node.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_block", description: "Block summary by height or hash (testnet). Includes tx count, size, weight, difficulty and first 25 txs.", inputSchema: { type: "object", properties: { height: { type: "number" }, hash: { type: "string" } } } },
  { name: "bitcoin_tip", description: "Current best block height and hash on testnet.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_new_address", description: "New bech32 testnet address from the local wallet. tBTC only — no mainnet, ever.", inputSchema: { type: "object", properties: { label: { type: "string" } } } },
];

async function callTool(name, args = {}) {
  switch (name) {
    case "bitcoin_status": {
      const [chain, network, mempool] = await Promise.all([node.blockchainInfo(), node.networkInfo(), node.mempoolInfo()]);
      return { chain, connections: network.connections, mempoolSize: mempool.size, assessment: assessNode(chain, network, mempool) };
    }
    case "bitcoin_block": {
      const blk = args.hash ? await node.block(args.hash) : await node.blockByHeight(Number(args.height ?? 0));
      return { hash: blk.hash, height: blk.height, time: new Date(blk.time * 1000).toISOString(), txcount: blk.tx.length, size: blk.size, weight: blk.weight, difficulty: blk.difficulty };
    }
    case "bitcoin_tip": return node.tip();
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
      if (msg.method === "initialize") reply({ protocolVersion: "2024-11-05", serverInfo: { name: "esky-bitcoin-node", version: "1.0.0" }, capabilities: { tools: {} } });
      else if (msg.method === "tools/list") reply({ tools: TOOLS });
      else if (msg.method === "tools/call") {
        const out = await callTool(msg.params?.name, msg.params?.arguments || {});
        reply({ content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
      } else if (msg.id != null) fail(-32601, `method not found: ${msg.method}`);
    } catch (e) { fail(-32000, String(e.message || e)); }
  }
});
