#!/usr/bin/env node
// Esky Studio Bitcoin Node — MCP server (stdio, zero dependencies)
// Any MCP client (OpenClaw, Claude, Cursor…) can query YOUR node through this.
// Run: node src/mcp.mjs   |   OpenClaw: openclaw mcp set esky-bitcoin '{"command":"node","args":["<abs>/src/mcp.mjs"]}'
// TESTNET/REGTEST ONLY. Read tools + new_address by default; bitcoin_send is guarded (BITCOIN_ALLOW_SEND=1, caps).
import { node, rpc } from "./rpc.mjs";
import { assessNode } from "./insights.mjs";
import { scriptType, pubkeyExposed } from "./scriptTypes.mjs";
import { analyseUtxos } from "./analyser.mjs";
import { resolveNetwork } from "./networks.mjs";
import { nodeFor } from "./rpc.mjs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { guardedSend, watchAddress, buildInvoice, checkInvoice, signMessageTool, verifyMessageTool, psbtCreate, psbtAnalyze } from "./agentTools.mjs";
import { negotiateOffer, negotiateCounter, negotiateAccept, negotiateVerify, negotiateList, watchAlert, autoPay } from "./aiFeatures.mjs";
import { diagnoseWalletTrap, feeTimingAdvice, diagnoseStuckTx, auditAddressPrivacy, explorerVerify, LIGHTNING_GUIDANCE, PRIVACY_GUIDANCE, SCAM_GUIDANCE } from "./knowledge.mjs";
import { lnInfo, lnBalance, lnChannels, lnInvoice, lnPay, lnListInvoices } from "./lightning.mjs";
import { bridgeQuote, bridgeCounter, bridgeAccept, bridgePay, verifyBridgeLegs, bridgeList, channelOpen, channelClose, channelCloseCheck, channelOpenCapSats } from "./bridge.mjs";
const execFileP = promisify(execFile);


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
  { name: "bitcoin_send", description: "GUARDED send from the local testnet/regtest wallet. OFF unless server env BITCOIN_ALLOW_SEND=1. Caps: regtest 0.1 BTC, testnet4 0.01 BTC per tx; testnet3 refused. Enabled agents: Claude/OpenClaw can pay invoices autonomously within caps.", inputSchema: { type: "object", properties: { address: { type: "string" }, amount: { type: "number" }, net: { type: "string" }, comment: { type: "string" } }, required: ["address", "amount"] } },
  { name: "bitcoin_watch", description: "Scan ANY address (not just wallet) via UTXO set: balance + unspents. Prune-safe. Optional net regtest|testnet4|testnet3.", inputSchema: { type: "object", properties: { address: { type: "string" }, net: { type: "string" } }, required: ["address"] } },
  { name: "bitcoin_invoice", description: "Create a fee-aware invoice: fresh address, amount, live fee estimate, expiry. Pair with bitcoin_check_invoice to verify payment.", inputSchema: { type: "object", properties: { amount: { type: "number" }, memo: { type: "string" }, net: { type: "string" }, expiryMinutes: { type: "number" } }, required: ["amount"] } },
  { name: "bitcoin_check_invoice", description: "Verify a txid paid an invoice: wallet/mempool status, confirmations, received amount vs expected.", inputSchema: { type: "object", properties: { txid: { type: "string" }, expectedAmount: { type: "number" }, minConfs: { type: "number" }, net: { type: "string" } }, required: ["txid"] } },
  { name: "bitcoin_node_control", description: "Start/stop/query the local node for a network via controller scripts (regtest/testnet4/testnet3). action: start|stop|status|sync. Localhost only.", inputSchema: { type: "object", properties: { action: { type: "string", enum: ["start", "stop", "status", "sync"] }, net: { type: "string" } }, required: ["action"] } },
  { name: "bitcoin_sign", description: "Sign a message with a wallet address (proof of ownership / invoice signature). Address must belong to the loaded wallet on that network.", inputSchema: { type: "object", properties: { address: { type: "string" }, message: { type: "string" }, net: { type: "string" } }, required: ["address", "message"] } },
  { name: "bitcoin_verify_signature", description: "Verify a signed message against an address. Works for any address, no keys needed.", inputSchema: { type: "object", properties: { address: { type: "string" }, signature: { type: "string" }, message: { type: "string" }, net: { type: "string" } }, required: ["address", "signature", "message"] } },
  { name: "bitcoin_psbt_create", description: "Create an unsigned PSBT from inputs [{txid,vout}] and outputs {address:amount}. Unsigned only — signing stays offline/human.", inputSchema: { type: "object", properties: { inputs: { type: "array" }, outputs: { type: "object" }, net: { type: "string" } }, required: ["inputs", "outputs"] } },
  { name: "bitcoin_psbt_analyse", description: "Analyse a PSBT: inputs, missing signatures, estimated fee. Read-only.", inputSchema: { type: "object", properties: { psbt: { type: "string" }, net: { type: "string" } }, required: ["psbt"] } },
  { name: "bitcoin_negotiate", description: "AI feature: open an agent-to-agent invoice negotiation (offer). Returns id + fresh address + fee estimate + expiry. Counter with action=counter, accept with action=accept (+optional signerAddress to sign the canonical offer).", inputSchema: { type: "object", properties: { action: { type: "string", enum: ["offer","counter","accept","list"] }, id: { type: "string" }, amount: { type: "number" }, memo: { type: "string" }, from: { type: "string" }, signerAddress: { type: "string" }, net: { type: "string" }, expiryMinutes: { type: "number" } } } },
  { name: "bitcoin_verify_offer", description: "Verify a negotiation signature over the canonical offer payload (proof the counterparty agreed to these exact terms).", inputSchema: { type: "object", properties: { id: { type: "string" }, address: { type: "string" }, signature: { type: "string" }, net: { type: "string" } }, required: ["id"] } },
  { name: "bitcoin_watch_alert", description: "AI feature: diff an address's confirmed UTXO set against the stored baseline. First call establishes baseline; later calls alert on added/removed outputs with BTC delta.", inputSchema: { type: "object", properties: { address: { type: "string" }, net: { type: "string" }, baseline: { type: "array", items: { type: "string" } } }, required: ["address"] } },
  { name: "bitcoin_auto_pay", description: "AI feature: fee-aware auto-pay under policy. Pays ONLY if amount<=policy max (default network cap), live fee<=maxFeeSatVb (refuses blind when estimate unavailable), invoice unexpired, and (if requireSignedMemo given) counterparty signature verifies. Sends via guarded bitcoin_send caps.", inputSchema: { type: "object", properties: { address: { type: "string" }, amount: { type: "number" }, maxFeeSatVb: { type: "number" }, maxAmount: { type: "number" }, net: { type: "string" }, invoiceExpiresAt: { type: "string" }, expectedSigner: { type: "string" }, requireSignedMemo: { type: "object", properties: { signature: { type: "string" }, message: { type: "string" } } } }, required: ["address", "amount"] } },
  { name: "bitcoin_wallet_trap", description: "Diagnose 'missing funds' after seed import: derivation-path mismatch (BIP44 legacy / BIP49 p2sh / BIP84 bech32 / BIP86 taproot), watch-only default traps, Taproot withdrawal rejection warning.", inputSchema: { type: "object", properties: { walletType: { type: "string" }, expectedType: { type: "string" }, address: { type: "string" } } } },
  { name: "bitcoin_fee_timing", description: "When to broadcast: weekend + 00:00-06:00 UTC windows run 50-80% cheaper; stale wallet estimates and 1 sat/vB congestion traps explained.", inputSchema: { type: "object", properties: {} } },
  { name: "bitcoin_stuck_tx", description: "Diagnose a stuck/unconfirmed tx: RBF available? CPFP viable (and for whom)? fee sat/vB, confirmations, mempool-drop warning. Prune-honest errors.", inputSchema: { type: "object", properties: { txid: { type: "string" }, net: { type: "string" } }, required: ["txid"] } },
  { name: "bitcoin_address_audit", description: "Privacy audit for any address: dust outputs (dust-attack warning), reuse/linkage risk, script type. Confirmed UTXOs only (scantxoutset).", inputSchema: { type: "object", properties: { address: { type: "string" }, net: { type: "string" } }, required: ["address"] } },
  { name: "bitcoin_explorer_verify", description: "Cross-check tx/address on mempool.space (testnet4/testnet3 API). Convenience check only — your own node remains ground truth.", inputSchema: { type: "object", properties: { txid: { type: "string" }, address: { type: "string" }, net: { type: "string" } } } },
  { name: "bitcoin_safety_guide", description: "Lightning gotchas (invoice expiry, inbound liquidity, force-close cost, no auto-retry), privacy patterns (dust, reuse, clipboard, verify-on-device) and scam recognition. Static guidance, no node call.", inputSchema: { type: "object", properties: { topic: { type: "string", enum: ["lightning", "privacy", "scams", "all"] } } } },
  { name: "bitcoin_ln_info", description: "Lightning node info (local LND regtest spike): identity, sync, active channels. node=alice|bob.", inputSchema: { type: "object", properties: { node: { type: "string" } } } },
  { name: "bitcoin_ln_balance", description: "Lightning balances: on-chain confirmed + channel local/remote sats. node=alice|bob.", inputSchema: { type: "object", properties: { node: { type: "string" } } } },
  { name: "bitcoin_ln_channels", description: "List Lightning channels for a local node (capacity, balances, active). node=alice|bob.", inputSchema: { type: "object", properties: { node: { type: "string" } } } },
  { name: "bitcoin_ln_invoice", description: "Create a Lightning invoice on a local node (default bob). amtSats fixed amount required.", inputSchema: { type: "object", properties: { amtSats: { type: "number" }, node: { type: "string" }, memo: { type: "string" }, expirySeconds: { type: "number" } }, required: ["amtSats"] } },
  { name: "bitcoin_ln_pay", description: "GUARDED Lightning payment. OFF unless BITCOIN_ALLOW_SEND=1. Cap BITCOIN_LN_MAX_SATS (default 100000). Amountless invoices refused. node=alice pays bob by default.", inputSchema: { type: "object", properties: { paymentRequest: { type: "string" }, node: { type: "string" } }, required: ["paymentRequest"] } },
  { name: "bitcoin_ln_invoices", description: "List recent invoices + settlement state for a local node. node=alice|bob.", inputSchema: { type: "object", properties: { node: { type: "string" } } } },
  { name: "bitcoin_bridge", description: "Invoice<->Lightning bridge: quote (on-chain terms + LN invoice), counter, accept (signed), pay (LN settlement, guarded caps), verify legs, list. action: quote|counter|accept|pay|verify|list.", inputSchema: { type: "object", properties: { action: { type: "string", enum: ["quote","counter","accept","pay","verify","list"] }, id: { type: "string" }, amountBtc: { type: "number" }, amount: { type: "number" }, memo: { type: "string" }, from: { type: "string" }, signerAddress: { type: "string" }, payerNode: { type: "string" }, lnNode: { type: "string" }, maxAmountBtc: { type: "number" }, maxFeeSatVb: { type: "number" }, net: { type: "string" }, expiryMinutes: { type: "number" } } } },
  { name: "bitcoin_ln_channel", description: "GUARDED channel management. action=open (cap BITCOIN_LN_CHANNEL_MAX_SATS, default 10M sats; needs BITCOIN_ALLOW_SEND=1) | close-check (fee-cost estimate + warnings, read-only) | close (coop default; force needs confirmForce=true after close-check).", inputSchema: { type: "object", properties: { action: { type: "string", enum: ["open","close","close-check"] }, node: { type: "string" }, peerPubkey: { type: "string" }, peerHost: { type: "string" }, localAmtSats: { type: "number" }, chanId: { type: "string" }, force: { type: "boolean" }, confirmForce: { type: "boolean" }, privateChannel: { type: "boolean" } } } },
];


const NODE_SCRIPTS = {
  regtest: ["$HOME/esky-bitcoin/bin/bitcoin-regtest.sh", ["start","stop","status"]],
  testnet4: ["$HOME/esky-bitcoin/bin/bitcoin-testnet4.sh", ["start","stop","status","sync"]],
  testnet3: ["$HOME/esky-bitcoin/bin/bitcoin-testnet.sh", ["start","stop","status","sync"]],
};
async function nodeControl({ action, net }) {
  const key = (net || "regtest").toLowerCase();
  const entry = NODE_SCRIPTS[key] || NODE_SCRIPTS.regtest;
  const script = entry[0].replace("$HOME", process.env.HOME || "~");
  if (!entry[1].includes(action)) throw new Error(`action ${action} not supported for ${key} (allowed: ${entry[1].join(", ")})`);
  const { stdout, stderr } = await execFileP(script, [action], { timeout: 30000, maxBuffer: 1024 * 256 });
  return { network: key, action, output: (stdout + stderr).slice(0, 4000) };
}

function NFor(args) { return args?.net ? nodeFor(resolveNetwork(args.net)) : node; }

async function callTool(name, args = {}) {
  switch (name) {
    case "bitcoin_status": {
      const N = args.net ? nodeFor(resolveNetwork(args.net)) : node;
      const [chain, network, mempool] = await Promise.all([N.blockchainInfo(), N.networkInfo(), N.mempoolInfo()]);
      return { chain, connections: network.connections, mempoolSize: mempool.size, assessment: assessNode(chain, network, mempool) };
    }
    case "bitcoin_tip": return NFor(args).tip();
    case "bitcoin_block": {
      const N = NFor(args); const blk = args.hash ? await N.block(args.hash) : await N.blockByHeight(Number(args.height ?? 0));
      return { hash: blk.hash, height: blk.height, time: new Date(blk.time * 1000).toISOString(), txcount: blk.tx.length, size: blk.size, weight: blk.weight, difficulty: blk.difficulty };
    }
    case "bitcoin_fees": {
      const out = {};
      for (const [k, n] of [["next_block", 1], ["six_block", 6], ["25_block", 25]]) {
        try { const e = await NFor(args).feeEstimate(n); out[k] = { sat_per_vbyte: (e?.feerate ?? 0) * 1e8, blocks: e?.blocks ?? null }; }
        catch (err) { out[k] = { error: String(err.message || err) }; }
      }
      return out;
    }
    case "bitcoin_balance": {
      const N = NFor(args); const [bal, utxos] = await Promise.all([N.balances(), N.utxos()]);
      return { trusted: bal.mine.trusted, untrusted_pending: bal.mine.untrusted_pending, spendable_utxos: utxos.filter((u) => u.spendable).length, total_utxos: utxos.length };
    }
    case "bitcoin_utxos": {
      const utxos = await NFor(args).utxos();
      return utxos.map((u) => ({ txid: u.txid, vout: u.vout, amount_tbtc: u.amount, address: u.address, confirmations: u.confirmations, spendable: u.spendable, script_type: scriptType(u.scriptPubKey), pubkey_exposed: pubkeyExposed(u.scriptPubKey) }));
    }
    case "bitcoin_transaction": {
      if (!args.txid) throw new Error("txid is required");
      const raw = await NFor(args).rawTransaction(args.txid);
      return { txid: raw.txid, size: raw.size, vsize: raw.vsize, fee_tbtc: raw.fee ?? null, confirmations: raw.confirmations ?? 0, inputs: raw.vin.length, outputs: raw.vout.map((v) => ({ n: v.n, value: v.value, type: v.scriptPubKey?.type, script_type: scriptType(v.scriptPubKey?.hex) })) };
    }
    case "bitcoin_mempool": return NFor(args).mempoolInfo();
    case "bitcoin_peers": {
      const peers = await NFor(args).peerInfo();
      return peers.map((p) => ({ addr: p.addr, subver: p.subver, inbound: p.inbound, synced_headers: p.synced_headers, startingheight: p.startingheight }));
    }
    case "bitcoin_analyse": {
      const N = args.net ? nodeFor(resolveNetwork(args.net)) : node;
      const utxos = await N.utxos(args.wallet || "");
      return analyseUtxos(utxos);
    }
    case "bitcoin_new_address": {
      const N = args.net ? nodeFor(resolveNetwork(args.net)) : node;
      const cfg = resolveNetwork(args.net);
      return { address: await N.newAddress(args.label || "esky-mcp", args.addressType || "bech32"), network: cfg.network };
    }
    case "bitcoin_send": return guardedSend({ net: args.net, address: args.address, amount: args.amount, comment: args.comment || "esky-agent" });
    case "bitcoin_watch": return watchAddress({ net: args.net, address: args.address });
    case "bitcoin_invoice": return buildInvoice({ net: args.net, amount: args.amount, memo: args.memo || "", expiryMinutes: args.expiryMinutes || 60 });
    case "bitcoin_check_invoice": return checkInvoice({ net: args.net, txid: args.txid, expectedAmount: args.expectedAmount, minConfs: args.minConfs ?? 1 });
    case "bitcoin_node_control": return nodeControl({ action: args.action, net: args.net });
    case "bitcoin_sign": return signMessageTool({ net: args.net, address: args.address, message: args.message });
    case "bitcoin_verify_signature": return verifyMessageTool({ net: args.net, address: args.address, signature: args.signature, message: args.message });
    case "bitcoin_psbt_create": return psbtCreate({ net: args.net, inputs: args.inputs, outputs: args.outputs });
    case "bitcoin_psbt_analyse": return psbtAnalyze({ net: args.net, psbt: args.psbt });
    case "bitcoin_negotiate": {
      const a = args.action || "offer";
      if (a === "offer") return negotiateOffer({ net: args.net, amount: args.amount, memo: args.memo || "", from: args.from, expiryMinutes: args.expiryMinutes || 60 });
      if (a === "counter") return negotiateCounter({ id: args.id, amount: args.amount, memo: args.memo, from: args.from });
      if (a === "accept") return negotiateAccept({ id: args.id, signerAddress: args.signerAddress, net: args.net });
      if (a === "list") return { negotiations: negotiateList() };
      throw new Error(`unknown negotiate action ${a}`);
    }
    case "bitcoin_verify_offer": return negotiateVerify({ id: args.id, address: args.address, signature: args.signature, net: args.net });
    case "bitcoin_watch_alert": return watchAlert({ net: args.net, address: args.address, baseline: args.baseline });
    case "bitcoin_auto_pay": return autoPay({ net: args.net, address: args.address, amount: args.amount, maxFeeSatVb: args.maxFeeSatVb, maxAmount: args.maxAmount, requireSignedMemo: args.requireSignedMemo, expectedSigner: args.expectedSigner, invoiceExpiresAt: args.invoiceExpiresAt });
    case "bitcoin_wallet_trap": return diagnoseWalletTrap({ walletType: args.walletType, expectedType: args.expectedType, address: args.address });
    case "bitcoin_fee_timing": return feeTimingAdvice();
    case "bitcoin_stuck_tx": return diagnoseStuckTx({ net: args.net, txid: args.txid });
    case "bitcoin_address_audit": return auditAddressPrivacy({ net: args.net, address: args.address });
    case "bitcoin_explorer_verify": return explorerVerify({ net: args.net, txid: args.txid, address: args.address });
    case "bitcoin_safety_guide": {
      const t = args.topic || "all";
      const out = {};
      if (t === "lightning" || t === "all") out.lightning = LIGHTNING_GUIDANCE;
      if (t === "privacy" || t === "all") out.privacy = PRIVACY_GUIDANCE;
      if (t === "scams" || t === "all") out.scams = SCAM_GUIDANCE;
      return out;
    }
    case "bitcoin_ln_info": return lnInfo(args.node || "alice");
    case "bitcoin_ln_balance": return lnBalance(args.node || "alice");
    case "bitcoin_ln_channels": return lnChannels(args.node || "alice");
    case "bitcoin_ln_invoice": return lnInvoice({ nodeKey: args.node || "bob", amtSats: args.amtSats, memo: args.memo || "", expirySeconds: args.expirySeconds || 3600 });
    case "bitcoin_ln_pay": return lnPay({ nodeKey: args.node || "alice", paymentRequest: args.paymentRequest });
    case "bitcoin_ln_invoices": return lnListInvoices(args.node || "alice");
    case "bitcoin_bridge": {
      const a = args.action || "quote";
      const amt = args.amountBtc ?? args.amount;
      if (a === "quote") return bridgeQuote({ net: args.net, amountBtc: amt, memo: args.memo || "", from: args.from, lnNode: args.lnNode, expiryMinutes: args.expiryMinutes || 60 });
      if (a === "counter") return bridgeCounter({ id: args.id, amountBtc: amt, memo: args.memo, from: args.from });
      if (a === "accept") return bridgeAccept({ id: args.id, signerAddress: args.signerAddress, net: args.net });
      if (a === "pay") return bridgePay({ id: args.id, payerNode: args.payerNode || "alice", maxFeeSatVb: args.maxFeeSatVb, maxAmountBtc: args.maxAmountBtc });
      if (a === "verify") return verifyBridgeLegs(args.id);
      if (a === "list") return { bridges: bridgeList() };
      throw new Error(`unknown bridge action ${a}`);
    }
    case "bitcoin_ln_channel": {
      const a = args.action;
      if (a === "open") return channelOpen({ nodeKey: args.node || "alice", peerPubkey: args.peerPubkey, peerHost: args.peerHost, localAmtSats: args.localAmtSats, privateChannel: args.privateChannel || false });
      if (a === "close-check") return channelCloseCheck({ nodeKey: args.node || "alice", chanId: args.chanId, force: args.force || false });
      if (a === "close") return channelClose({ nodeKey: args.node || "alice", chanId: args.chanId, force: args.force || false, confirmForce: args.confirmForce || false });
      throw new Error(`unknown channel action ${a} (use open|close-check|close)`);
    }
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
      if (msg.method === "initialize") reply({ protocolVersion: "2024-11-05", serverInfo: { name: "esky-studio-bitcoin-lab", version: "1.6.0" }, capabilities: { tools: {} } });
      else if (msg.method === "tools/list") reply({ tools: TOOLS });
      else if (msg.method === "tools/call") {
        const out = await callTool(msg.params?.name, msg.params?.arguments || {});
        reply({ content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
      } else if (msg.id != null) fail(-32601, `method not found: ${msg.method}`);
    } catch (e) { fail(-32000, String(e.message || e)); }
  }
});
