// Agent-control tool logic for the MCP server (pure-ish, testable).
// Guardrails for bitcoin_send:
//   - OFF unless BITCOIN_ALLOW_SEND=1 (kill-switch, default deny)
//   - hard caps: env BITCOIN_SEND_MAX (default 0.1 regtest / 0.01 testnet BTC)
//   - testnet3 refused outright (legacy syncing node, do not spend from it)
//   - amount must be a finite positive number; destination must validate
import { nodeFor } from "./rpc.mjs";
import { resolveNetwork } from "./networks.mjs";
import { scriptType, pubkeyExposed } from "./scriptTypes.mjs";
import { analyseUtxos } from "./analyser.mjs";

export const SEND_CAPS = { regtest: 0.1, testnet4: 0.01, testnet3: 0 };

export function sendAllowed(netKey) {
  return process.env.BITCOIN_ALLOW_SEND === "1" && (SEND_CAPS[netKey] ?? 0) > 0;
}

export function sendCapFor(netKey) {
  const envCap = Number(process.env.BITCOIN_SEND_MAX);
  const base = SEND_CAPS[netKey] ?? 0;
  return Number.isFinite(envCap) && envCap > 0 ? Math.min(envCap, base || envCap) : base;
}

export async function guardedSend({ net, address, amount, comment = "esky-agent" }) {
  const cfg = resolveNetwork(net);
  const key = cfg.network;
  if (process.env.BITCOIN_ALLOW_SEND !== "1") {
    throw new Error("Sending disabled: set BITCOIN_ALLOW_SEND=1 on the MCP server to enable guarded sends (default deny).");
  }
  if (key === "testnet3") throw new Error("Refusing to send on testnet3 (legacy syncing node). Use regtest or testnet4.");
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error(`Invalid amount: ${amount}`);
  const cap = sendCapFor(key);
  if (amt > cap) throw new Error(`Amount ${amt} exceeds cap ${cap} BTC for ${key}. Raise BITCOIN_SEND_MAX (and never above the network cap) deliberately.`);
  const N = nodeFor(cfg);
  const v = await N.validateAddress(address);
  if (!v || v.isvalid !== true) throw new Error(`Destination address does not validate on ${key}: ${address}`);
  const txid = await N.sendToAddress(address, amt, String(comment).slice(0, 64));
  return { sent: true, network: key, txid, amount: amt, destination: address, cap };
}

export async function watchAddress({ net, address }) {
  if (!address || typeof address !== "string") throw new Error("address is required");
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  const v = await N.validateAddress(address);
  if (!v || v.isvalid !== true) throw new Error(`Address does not validate on ${cfg.network}: ${address}`);
  // scantxoutset returns {success, txouts, height, unspents:[{txid,vout,scriptPubKey,amount,...}]}
  const res = await N.scanTxOutSet("start", [{ desc: `addr(${address})` }]);
  const unspents = (res?.unspents || []).map((u) => ({
    txid: u.txid, vout: u.vout, amount: u.amount,
    script_type: scriptType(u.scriptPubKey),
    pubkey_exposed: pubkeyExposed(u.scriptPubKey),
  }));
  const total = unspents.reduce((s2, u) => s2 + Number(u.amount || 0), 0);
  return {
    network: cfg.network, address, valid: true,
    script_type: scriptType(v.scriptPubKey),
    total_tbtc: Number(total.toFixed(8)), utxo_count: unspents.length,
    unspents: unspents.slice(0, 50),
    note: unspents.length ? "UTXO-set scan (prune-safe, confirmed outputs only)." : "UTXO-set scan found no CONFIRMED unspents. Unconfirmed (0-conf) outputs are invisible to scantxoutset — mine/wait for 1 confirmation, or use bitcoin_utxos for wallet coins.",
  };
}

export async function buildInvoice({ net, amount, memo = "", expiryMinutes = 60 }) {
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error(`Invalid invoice amount: ${amount}`);
  const address = await N.newAddress("esky-invoice");
  let fee = null;
  try { const e = await N.feeEstimate(6); fee = e.feerate ? Number((e.feerate * 1e8).toFixed(2)) : null; } catch { fee = null; }
  const expiresAt = new Date(Date.now() + expiryMinutes * 60000).toISOString();
  return {
    network: cfg.network, address, amount_tbtc: amt, memo: String(memo).slice(0, 140),
    fee_estimate_sat_vb: fee, expires_at: expiresAt,
    instructions: `Pay ${amt} tBTC to ${address} before ${expiresAt}. Verify with bitcoin_transaction after broadcast.`,
  };
}

export async function checkInvoice({ net, txid, expectedAmount, minConfs = 1 }) {
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  if (!txid) throw new Error("txid is required");
  let tx = null; let source = "wallet";
  try { tx = await N.getTransaction(txid); }
  catch {
    try { const raw = await N.getRawMempool(false); if (!raw.includes(txid)) throw new Error("not in wallet or mempool"); source = "mempool"; }
    catch (e) { throw new Error(`Cannot verify txid ${txid}: not in wallet/mempool (${e.message})`); }
    return { network: cfg.network, txid, status: "mempool", confirmations: 0, paid: false, source };
  }
  const confs = tx.confirmations ?? 0;
  const received = (tx.details || []).filter((d) => d.category === "receive").reduce((s, d) => s + d.amount, 0);
  const paid = confs >= minConfs && (expectedAmount == null || received >= Number(expectedAmount) - 1e-8);
  return { network: cfg.network, txid, status: paid ? "paid" : confs > 0 ? "confirming" : "seen", confirmations: confs, received_tbtc: received, expected_tbtc: expectedAmount ?? null, paid };
}

export async function signMessageTool({ net, address, message }) {
  if (!address || !message) throw new Error("address and message are required");
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  let signature;
  try { signature = await N.signMessage(address, String(message)); }
  catch (e) {
    throw new Error(`Cannot sign with ${address} (${cfg.network}): ${e.message}. signmessage requires an address whose key is in the loaded wallet (legacy/base58 in Core 28; segwit addresses often fail with 'does not refer to key'). Try a legacy address from this wallet.`);
  }
  return { network: cfg.network, address, message: String(message), signature };
}

export async function verifyMessageTool({ net, address, signature, message }) {
  if (!address || !signature || !message) throw new Error("address, signature and message are required");
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  const ok = await N.verifyMessage(address, signature, String(message));
  return { network: cfg.network, address, valid: ok === true };
}

export async function psbtCreate({ net, inputs, outputs }) {
  if (!Array.isArray(inputs) || !outputs || typeof outputs !== "object" || Array.isArray(outputs)) throw new Error("inputs must be an array and outputs an object {address: amount}");
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  const res = await N.createPsbt(inputs, outputs);
  return { network: cfg.network, psbt: res.psbt, estimated_fee_sat: res.estimated_fee_sat ?? res.estimated_fee ?? null };
}

export async function psbtAnalyze({ net, psbt }) {
  if (!psbt) throw new Error("psbt is required");
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  return { network: cfg.network, ...(await N.analyzePsbt(psbt)) };
}
