// AI-agent features built on the guarded MCP primitives.
// 1) Agent-to-agent invoice negotiation: offer/counter/accept state machine
//    over signed messages (no payment until accept, caps still enforced by send).
// 2) Watch-address alerts: baseline diffing on confirmed UTXO sets.
// 3) Fee-aware auto-pay: pay only if fee <= policy max AND amount <= cap AND
//    invoice not expired AND (optional) counterparty signed the invoice memo.
// State persists locally via stateStore (negotiations, watch baselines,
// auto-pay audit) under ~/.esky-bitcoin/state/ unless ESKY_NODE_STATE_DIR=:memory:.
import { nodeFor } from "./rpc.mjs";
import { resolveNetwork } from "./networks.mjs";
import { guardedSend, buildInvoice, checkInvoice, watchAddress, signMessageTool, verifyMessageTool, sendCapFor } from "./agentTools.mjs";
import { createHash, randomUUID } from "node:crypto";
import { stateStore, serializeWatch, deserializeWatch } from "./stateStore.mjs";

// ---------- 1. Negotiation ----------
const negotiations = new Map();
for (const o of Object.values(stateStore.getNegotiations())) negotiations.set(o.id, o);
function persistNegotiation(o) { try { stateStore.setNegotiation({ ...o }); } catch {} }
// Cross-process sync: another MCP process may have written since we loaded.
// Persisted store wins for ids it knows (mutations always persist first).
function syncNegotiationsFromStore() {
  try { stateStore.reload(); } catch {}
  try {
    for (const o of Object.values(stateStore.getNegotiations())) {
      if (o && o.id) negotiations.set(o.id, o);
    }
  } catch {}
}
function syncWatchesFromStore() {
  try { stateStore.reload(); } catch {}
  try {
    const snap = stateStore.snapshot();
    for (const [k, v] of Object.entries(snap.watchBaselines || {})) {
      // Only fill gaps: a live in-process baseline is at least as fresh.
      if (!watchBaselines.has(k)) { const d = deserializeWatch(v); if (d) watchBaselines.set(k, d); }
    }
  } catch {}
}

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
  negotiations.set(offer.id, offer); persistNegotiation(offer);
  return { ...offer, note: "Counter-offer by calling negotiateCounter with this id; accept with negotiateAccept (payment still goes through guarded bitcoin_send caps)." };
}

export async function negotiateCounter({ id, amount, memo, from }) {
  syncNegotiationsFromStore();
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
  persistNegotiation(o);
  return { ...o };
}

export async function negotiateAccept({ id, signerAddress, net }) {
  syncNegotiationsFromStore();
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
  persistNegotiation(o);
  return { ...o, next: "Pay via bitcoin_send (guarded caps apply) or bitcoin_auto_pay with a policy." };
}

export async function negotiateVerify({ id, address, signature, net }) {
  syncNegotiationsFromStore();
  const o = negotiations.get(id);
  if (!o) throw new Error(`Unknown negotiation ${id}`);
  const v = await verifyMessageTool({ net: net || o.net, address: address || o.signed_by, signature: signature || o.signature, message: canonicalOffer(o) });
  return { id, valid: v.valid, network: v.network };
}

export function negotiateList() {
  syncNegotiationsFromStore();
  return [...negotiations.values()].map((o) => ({ ...o }));
}

// ---------- 2. Watch alerts ----------
const watchBaselines = new Map(); // key -> {net,address,total_tbtc,utxos:Set,checked_at}
for (const [k, v] of Object.entries(stateStore.snapshot().watchBaselines || {})) {
  const d = deserializeWatch(v); if (d) watchBaselines.set(k, d);
}

export async function watchAlert({ net, address, baseline }) {
  syncWatchesFromStore();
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
  if (alert) { try { stateStore.addAlert({ kind: "watch", net: cfg.network, address, alert }); } catch {} }
  const entry = { net: cfg.network, address, total_tbtc: current.total_tbtc, utxos: curSet, checked_at: new Date().toISOString() };
  watchBaselines.set(key, entry);
  try { stateStore.setWatch(key, serializeWatch(entry)); } catch {}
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
  if (amt > policyMax) { const r = { paid: false, reason: `amount ${amt} exceeds policy max ${policyMax} (${key})`, network: key }; stateStore.audit({ kind: "autopay", ...r, amount: amt, address }); return r; }
  if (invoiceExpiresAt && new Date(invoiceExpiresAt) < new Date()) { const r = { paid: false, reason: `invoice expired at ${invoiceExpiresAt}`, network: key }; stateStore.audit({ kind: "autopay", ...r, amount: amt, address }); return r; }
  const N = nodeFor(cfg);
  let fee = null;
  try { const e = await N.feeEstimate(6); fee = e?.feerate ? Number((e.feerate * 1e8).toFixed(2)) : null; } catch { fee = null; }
  if (maxFeeSatVb != null) {
    if (fee == null) { const r = { paid: false, reason: "fee estimate unavailable — refusing to pay blind", network: key, fee_estimate_sat_vb: fee }; stateStore.audit({ kind: "autopay", ...r, amount: amt, address }); return r; }
    if (fee > Number(maxFeeSatVb)) { const r = { paid: false, reason: `fee ${fee} sat/vB exceeds policy max ${maxFeeSatVb}`, network: key, fee_estimate_sat_vb: fee }; stateStore.audit({ kind: "autopay", ...r, amount: amt, address }); return r; }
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
  const done = { paid: true, network: key, txid: sent.txid, amount: amt, fee_estimate_sat_vb: fee, cap: sent.cap, check_status: check?.status ?? null };
  stateStore.audit({ kind: "autopay", ...done, address });
  return done;
}

export function _resetAiStateForTests() { negotiations.clear(); watchBaselines.clear(); try { stateStore._resetForTests(); } catch {} }
export const _aiInternals = { negotiations, watchBaselines, canonicalOffer, createHash, randomUUID };
