// AI-agent features built on the guarded MCP primitives.
// 1) Agent-to-agent invoice negotiation: offer/counter/accept state machine
//    over signed messages (no payment until accept, caps still enforced by send).
// 2) Watch-address alerts: baseline diffing on confirmed UTXO sets.
// 3) Fee-aware auto-pay: pay only if fee <= policy max AND amount <= cap AND
//    invoice not expired AND (optional) counterparty signed the invoice memo.
// All state is in-memory per process (demo-grade); persistence is a later step.
import { nodeFor } from "./rpc.mjs";
import { resolveNetwork } from "./networks.mjs";
import { guardedSend, buildInvoice, checkInvoice, watchAddress, signMessageTool, verifyMessageTool, sendCapFor } from "./agentTools.mjs";
import { createHash, randomUUID } from "node:crypto";

// ---------- 1. Negotiation ----------
const negotiations = new Map();

function canonicalOffer(o) {
  return JSON.stringify({ id: o.id, net: o.net, amount_tbtc: o.amount_tbtc, address: o.address, memo: o.memo, expires_at: o.expires_at, from: o.from });
}
function signPayload(payload, signatureAddress, net) {
  return signMessageTool({ net, address: signatureAddress, message: payload }).then((r) => r.signature);
}

export async function negotiateOffer({ net, amount, memo = "", from, expiryMinutes = 60 }) {
  const cfg = resolveNetwork(net);
  const inv = await buildInvoice({ net: cfg.network, amount, memo, expiryMinutes });
  const offer = {
    id: randomUUID(), net: cfg.network, amount_tbtc: inv.amount_tbtc,
    address: inv.address, memo: inv.memo, expires_at: inv.expires_at,
    fee_estimate_sat_vb: inv.fee_estimate_sat_vb, from: from || null,
    status: "open", created_at: new Date().toISOString(), signature: null,
  };
  negotiations.set(offer.id, offer);
  return { ...offer, note: "Counter-offer by calling negotiateCounter with this id; accept with negotiateAccept (payment still goes through guarded bitcoin_send caps)." };
}

export async function negotiateCounter({ id, amount, memo, from }) {
  const o = negotiations.get(id);
  if (!o) throw new Error(`Unknown negotiation ${id}`);
  if (o.status !== "open") throw new Error(`Negotiation ${id} is ${o.status}, cannot counter`);
  if (new Date(o.expires_at) < new Date()) { o.status = "expired"; throw new Error(`Offer ${id} expired at ${o.expires_at}`); }
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error(`Invalid counter amount: ${amount}`);
  o.amount_tbtc = amt;
  if (memo != null) o.memo = String(memo).slice(0, 140);
  if (from) o.from = from;
  o.status = "countered";
  o.updated_at = new Date().toISOString();
  return { ...o };
}

export async function negotiateAccept({ id, signerAddress, net }) {
  const o = negotiations.get(id);
  if (!o) throw new Error(`Unknown negotiation ${id}`);
  if (!["open", "countered"].includes(o.status)) throw new Error(`Negotiation ${id} is ${o.status}, cannot accept`);
  if (new Date(o.expires_at) < new Date()) { o.status = "expired"; throw new Error(`Offer ${id} expired at ${o.expires_at}`); }
  const cfg = resolveNetwork(net || o.net);
  o.status = "accepted";
  o.accepted_at = new Date().toISOString();
  if (signerAddress) {
    try { o.signature = await signPayload(canonicalOffer(o), signerAddress, cfg.network); o.signed_by = signerAddress; }
    catch (e) { o.signature = null; o.signature_error = e.message; }
  }
  return { ...o, next: "Pay via bitcoin_send (guarded caps apply) or bitcoin_auto_pay with a policy." };
}

export async function negotiateVerify({ id, address, signature, net }) {
  const o = negotiations.get(id);
  if (!o) throw new Error(`Unknown negotiation ${id}`);
  const v = await verifyMessageTool({ net: net || o.net, address: address || o.signed_by, signature: signature || o.signature, message: canonicalOffer(o) });
  return { id, valid: v.valid, network: v.network };
}

export function negotiateList() {
  return [...negotiations.values()].map((o) => ({ ...o }));
}

// ---------- 2. Watch alerts ----------
const watchBaselines = new Map(); // key -> {net,address,total_tbtc,utxos:Set,checked_at}

export async function watchAlert({ net, address, baseline }) {
  const cfg = resolveNetwork(net);
  const key = `${cfg.network}:${address}`;
  const current = await watchAddress({ net: cfg.network, address });
  const curSet = new Set((current.unspents || []).map((u) => `${u.txid}:${u.vout}`));
  const base = baseline ? new Set(baseline) : (watchBaselines.get(key)?.utxos || null);
  let alert = null;
  if (base) {
    const added = [...curSet].filter((x) => !base.has(x));
    const removed = [...base].filter((x) => !curSet.has(x));
    if (added.length || removed.length) alert = { added, removed, delta_tbtc: Number((current.total_tbtc - (watchBaselines.get(key)?.total_tbtc ?? 0)).toFixed(8)) };
  }
  watchBaselines.set(key, { net: cfg.network, address, total_tbtc: current.total_tbtc, utxos: curSet, checked_at: new Date().toISOString() });
  return {
    network: cfg.network, address,
    total_tbtc: current.total_tbtc, utxo_count: current.utxo_count,
    alert, baseline_established: !base,
    note: alert ? "Change detected vs baseline (confirmed UTXOs only)." : base ? "No change vs baseline." : "Baseline established — call again to detect changes.",
  };
}

// ---------- 3. Fee-aware auto-pay ----------
export async function autoPay({ net, address, amount, maxFeeSatVb, maxAmount, requireSignedMemo, expectedSigner, invoiceExpiresAt, comment = "esky-autopay" }) {
  const cfg = resolveNetwork(net);
  const key = cfg.network;
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error(`Invalid amount: ${amount}`);
  const policyMax = maxAmount != null ? Number(maxAmount) : sendCapFor(key);
  if (!Number.isFinite(policyMax) || policyMax <= 0) throw new Error("Invalid policy maxAmount");
  if (amt > policyMax) return { paid: false, reason: `amount ${amt} exceeds policy max ${policyMax} (${key})`, network: key };
  if (invoiceExpiresAt && new Date(invoiceExpiresAt) < new Date()) return { paid: false, reason: `invoice expired at ${invoiceExpiresAt}`, network: key };
  const N = nodeFor(cfg);
  let fee = null;
  try { const e = await N.feeEstimate(6); fee = e?.feerate ? Number((e.feerate * 1e8).toFixed(2)) : null; } catch { fee = null; }
  if (maxFeeSatVb != null) {
    if (fee == null) return { paid: false, reason: "fee estimate unavailable — refusing to pay blind", network: key, fee_estimate_sat_vb: fee };
    if (fee > Number(maxFeeSatVb)) return { paid: false, reason: `fee ${fee} sat/vB exceeds policy max ${maxFeeSatVb}`, network: key, fee_estimate_sat_vb: fee };
  }
  if (requireSignedMemo) {
    if (!expectedSigner || !requireSignedMemo.signature || !requireSignedMemo.message) {
      return { paid: false, reason: "requireSignedMemo set but signature/message/signer missing", network: key };
    }
    const v = await verifyMessageTool({ net: key, address: expectedSigner, signature: requireSignedMemo.signature, message: requireSignedMemo.message });
    if (!v.valid) return { paid: false, reason: "counterparty signature over memo did not verify", network: key };
  }
  const sent = await guardedSend({ net: key, address, amount: amt, comment });
  const check = sent.txid ? await checkInvoice({ net: key, txid: sent.txid, expectedAmount: amt, minConfs: 0 }).catch(() => null) : null;
  return { paid: true, network: key, txid: sent.txid, amount: amt, fee_estimate_sat_vb: fee, cap: sent.cap, check_status: check?.status ?? null };
}

export function _resetAiStateForTests() { negotiations.clear(); watchBaselines.clear(); }
export const _aiInternals = { negotiations, watchBaselines, canonicalOffer, createHash, randomUUID };
