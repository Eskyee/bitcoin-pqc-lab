#!/usr/bin/env node
// Agent invoice demo (regtest): quote → receive → verify confirmations → receipt.
// Proves the MCP wallet flow an autonomous agent would use, with invented coins.
// Run: BITCOIN_RPC_PORT=18443 BITCOIN_RPC_PASSWORD=$(cat ~/esky-bitcoin/regtest-rpc-password.txt) \
//      BITCOIN_WALLET=esky-regtest node demo/agent-invoice.mjs
import { node, rpc } from "../src/rpc.mjs";
import { analyseUtxos } from "../src/analyser.mjs";

const AMOUNT = 0.05; // regtest BTC
const CONFIRMATIONS_REQUIRED = 1;

async function mineTo(addr, n = 1) {
  return rpc("generatetoaddress", [n, addr]);
}

const agentAddr = await node.newAddress("agent-invoice-demo");
console.log(`[agent] invoice address: ${agentAddr}`);
console.log(`[agent] amount due: ${AMOUNT} regtest BTC`);

// "Customer" pays from the same wallet (regtest stand-in for a real payer).
const txid = await rpc("sendtoaddress", [agentAddr, AMOUNT, "demo-customer"]);
console.log(`[customer] paid, txid: ${txid}`);

// Wait for confirmation by mining (regtest only — on testnet you'd wait for the network).
await mineTo(agentAddr, 1);
const tx = await rpc("gettransaction", [txid]);
const confs = tx.confirmations ?? 0;
console.log(`[agent] confirmations: ${confs} (required ${CONFIRMATIONS_REQUIRED})`);

if (confs >= CONFIRMATIONS_REQUIRED) {
  const report = analyseUtxos(await node.utxos(""));
  console.log(`[agent] RECEIPT: ${AMOUNT} BTC received ✓ — wallet now ${report.totals.utxo_count} UTXOs, ${report.totals.total_tbtc} tBTC`);
  console.log(`[agent] PQC verdict: ${report.verdict}`);
} else {
  console.log("[agent] payment seen but unconfirmed — receipt pending.");
}

// Wallet selection: rpc.mjs routes via BITCOIN_WALLET env (Core 28 /wallet/<name> path).
