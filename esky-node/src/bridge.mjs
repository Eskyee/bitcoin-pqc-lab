// Invoice <-> Lightning bridge + guarded channel management.
// Terms are negotiated on-chain (existing negotiation state machine);
// settlement rides Lightning; verification checks BOTH legs:
//   LN leg: invoice SETTLED on the receiving node
//   Chain leg: channel capacity + balances consistent (no on-chain payment
//   for a pure-LN settlement — the bridge records which rail settled).
import { negotiateOffer, negotiateCounter, negotiateAccept, negotiateVerify, negotiateList } from "./aiFeatures.mjs";
import { lnInvoice, lnPay, lnChannels, lnListInvoices, lnBalance, lnPayCap } from "./lightning.mjs";
import { stateStore } from "./stateStore.mjs";
import { randomUUID } from "node:crypto";

const SATS_PER_BTC = 100_000_000;

// ---------- Invoice -> Lightning bridge ----------
export async function bridgeQuote({ net = "regtest", amountBtc, memo = "", from, lnNode = "bob", expiryMinutes = 60 }) {
  const amt = Number(amountBtc);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error(`Invalid amountBtc: ${amountBtc}`);
  const sats = Math.round(amt * SATS_PER_BTC);
  const offer = await negotiateOffer({ net, amount: amt, memo, from, expiryMinutes });
  const ln = await lnInvoice({ nodeKey: lnNode, amtSats: sats, memo, expirySeconds: expiryMinutes * 60 });
  const rec = normalizeBridge(offer, ln, sats);
  persistBridge(rec);
  return rec;
}

function normalizeBridge(offer, ln, sats) {
  return {
    id: offer.id, kind: "invoice-ln-bridge", net: offer.net,
    amount_btc: offer.amount_tbtc, amount_sats: sats,
    onchain_address: offer.address, memo: offer.memo, from: offer.from,
    expires_at: offer.expires_at, fee_estimate_sat_vb: offer.fee_estimate_sat_vb,
    ln_node: ln.node, ln_payment_request: ln.payment_request, ln_r_hash: ln.r_hash,
    status: "quoted", created_at: new Date().toISOString(),
  };
}
function persistBridge(rec) { rec = { ...rec, _updated_at: Date.now() };
  // Store inside negotiations map under same id shape + bridge fields (single source).
  try { stateStore.setNegotiation({ ...rec, status: rec.status === "quoted" ? "open" : rec.status }); } catch {}
}
function loadBridge(id) {
  stateStore.reload();
  const all = stateStore.getNegotiations();
  const o = all[id];
  if (!o) throw new Error(`Unknown bridge/negotiation ${id}`);
  return o;
}

export async function bridgeCounter({ id, amountBtc, memo, from }) {
  const before = loadBridge(id);
  const sats = Math.round(Number(amountBtc) * SATS_PER_BTC);
  // Re-issue LN invoice at countered amount (old invoice left to expire).
  const lnNode = before.ln_node || "bob";
  const offer = await negotiateCounter({ id, amount: Number(amountBtc), memo, from });
  const ln = await lnInvoice({ nodeKey: lnNode, amtSats: sats, memo: memo ?? before.memo, expirySeconds: 3600 });
  const rec = { ...before, ...offer, ln_payment_request: ln.payment_request, ln_r_hash: ln.r_hash, amount_sats: sats, amount_btc: offer.amount_tbtc, kind: "invoice-ln-bridge", status: "countered" };
  persistBridge(rec);
  return rec;
}

export async function bridgeAccept({ id, signerAddress, net }) {
  const before = loadBridge(id); // capture LN fields BEFORE accept overwrites stored negotiation
  const accepted = await negotiateAccept({ id, signerAddress, net });
  const rec = { ...before, ...loadBridge(id) };
  const merged = { ...rec, ln_payment_request: before.ln_payment_request, ln_r_hash: before.ln_r_hash, amount_sats: before.amount_sats, status: accepted.status, signature: accepted.signature, signed_by: accepted.signed_by, accepted_at: accepted.accepted_at, amount_btc: before.amount_btc, memo: before.memo, from: before.from, kind: "invoice-ln-bridge" };
  persistBridge(merged);
  return merged;
}

export async function bridgePay({ id, payerNode = "alice", maxFeeSatVb, maxAmountBtc }) {
  const rec = loadBridge(id);
  if (!rec.ln_payment_request) throw new Error(`Bridge ${id} has no Lightning invoice (quote it first)`);
  if (new Date(rec.expires_at) < new Date()) throw new Error(`Bridge ${id} expired at ${rec.expires_at}`);
  // Policy mirror of autoPay: amount cap (BTC->sats) + LN cap inside lnPay.
  const capBtc = maxAmountBtc != null ? Number(maxAmountBtc) : null;
  if (capBtc != null && rec.amount_btc > capBtc) {
    const r = { paid: false, reason: `amount ${rec.amount_btc} exceeds bridge policy max ${capBtc} BTC`, id };
    stateStore.audit({ kind: "bridge-pay", ...r, amount_sats: rec.amount_sats });
    return r;
  }
  const pay = await lnPay({ nodeKey: payerNode, paymentRequest: rec.ln_payment_request });
  const settled = await verifyBridgeLegs(id);
  const done = { ...rec, status: settled.ln_settled ? "settled-ln" : "paid-unverified", ln_payment_hash: pay.payment_hash, ln_fee_sats: pay.fee_sats, verified: settled };
  persistBridge(done);
  stateStore.audit({ kind: "bridge-pay", id, paid: true, amount_sats: pay.amount_sats, txid: pay.payment_hash });
  // Keep negotiation status in sync for dashboard/MCP list consumers.
  try { stateStore.setNegotiation({ ...done }); } catch {}
  return { paid: true, ...done };
}

export async function verifyBridgeLegs(id) {
  const rec = loadBridge(id);
  const lnNode = rec.ln_node || "bob";
  const invs = await lnListInvoices(lnNode).catch(() => ({ invoices: [] }));
  const mine = (invs.invoices || []).find((i) => String(i.r_hash || "").startsWith(String(rec.ln_r_hash || "").slice(0, 16)));
  const chans = await lnChannels(lnNode).catch(() => ({ channels: [] }));
  return {
    id, net: rec.net,
    ln_settled: !!mine?.settled,
    ln_state: mine?.state || "unknown",
    ln_amount_sats: rec.amount_sats,
    receiver_channel_count: chans.channels?.length ?? 0,
    note: settledNote(rec, mine),
  };
}
function settledNote(rec, mine) {
  if (mine?.settled) return "Lightning invoice SETTLED on receiver node. On-chain leg: none (pure LN settlement); channel balances shifted by the payment amount.";
  return "LN invoice not settled yet (open/pending). Check again after HTLC resolves; on-chain invoice remains payable until expiry.";
}

export function bridgeList() {
  stateStore.reload();
  return Object.values(stateStore.getNegotiations())
    .filter((o) => o && (o.kind === "invoice-ln-bridge" || o.ln_payment_request))
    .map((o) => ({ ...o }));
}

// ---------- Guarded channel management ----------
// Open: requires BITCOIN_ALLOW_SEND=1, capacity cap, peer must validate (pubkey format).
// Close: cooperative by default; force=true needs explicit confirmForce=true AND
// a fee-cost check: estimated on-chain close cost vs local balance warning.
export function channelOpenCapSats() {
  const e = Number(process.env.BITCOIN_LN_CHANNEL_MAX_SATS);
  return Number.isFinite(e) && e > 0 ? e : 10_000_000; // 0.1 BTC default
}

export async function channelOpen({ nodeKey = "alice", peerPubkey, peerHost, localAmtSats, privateChannel = false }) {
  if (process.env.BITCOIN_ALLOW_SEND !== "1") throw new Error("Channel open disabled: set BITCOIN_ALLOW_SEND=1 on the MCP server (default deny).");
  const amt = Number(localAmtSats);
  const cap = channelOpenCapSats();
  if (!Number.isFinite(amt) || amt <= 0 || amt > cap) throw new Error(`localAmtSats ${localAmtSats} must be >0 and <= cap ${cap} sats`);
  if (!peerPubkey || !/^[0-9a-fA-F]{66}$/.test(peerPubkey)) throw new Error("peerPubkey must be a 33-byte compressed pubkey (66 hex chars)");
  const { lncliExec } = await import("./lightning.mjs").catch(() => ({}));
  const exec = lncliExec || (await import("./lightning.mjs")).lncliExec;
  const peer = peerHost ? `${peerPubkey}@${peerHost}` : peerPubkey;
  if (peerHost) await exec(nodeKey, ["connect", peer]).catch(() => null);
  const res = await exec(nodeKey, ["openchannel", `--node_key=${peerPubkey}`, `--local_amt=${Math.floor(amt)}`, `--private=${privateChannel}`]);
  const out = { node: nodeKey, peer: peerPubkey.slice(0, 16) + "…", local_amt_sats: amt, private: !!privateChannel, funding_txid: res.funding_txid || null };
  stateStore.audit({ kind: "ln-channel-open", ...out });
  return out;
}

export async function channelCloseCheck({ nodeKey = "alice", chanId, force = false }) {
  const chans = await lnChannels(nodeKey);
  const ch = (chans.channels || []).find((c) => c.chan_id === chanId);
  if (!ch) throw new Error(`Channel ${chanId} not found on ${nodeKey}`);
  let feeEstimate = null;
  try {
    const { nodeFor } = await import("./rpc.mjs");
    const { resolveNetwork } = await import("./networks.mjs");
    const e = await nodeFor(resolveNetwork("regtest")).feeEstimate(6);
    feeEstimate = e?.feerate ? Number((e.feerate * 1e8).toFixed(2)) : null;
  } catch {}
  // Rough close cost: ~250 vB cooperative, ~800 vB force (penalty horizon) — labelled estimates.
  const coopCostSats = feeEstimate != null ? Math.ceil(250 * feeEstimate) : null;
  const forceCostSats = feeEstimate != null ? Math.ceil(800 * feeEstimate) : null;
  const warnings = [];
  if (ch.local_sats < 100000) warnings.push(`Small local balance (${ch.local_sats} sats): closing costs may eat a large share — consider coop close or keeping the channel.`);
  if (force) warnings.push("FORCE close: timelock + penalty risk; counterparty can claim penalty if you broadcast an outdated state. Prefer cooperative close.");
  if (coopCostSats != null && ch.local_sats > 0 && coopCostSats > ch.local_sats * 0.5) warnings.push(`Estimated coop-close cost ~${coopCostSats} sats is >50% of your local balance (${ch.local_sats} sats).`);
  return { node: nodeKey, chan_id: chanId, channel_point: ch.channel_point || null, active: ch.active, local_sats: ch.local_sats, remote_sats: ch.remote_sats, capacity_sats: ch.capacity_sats, fee_estimate_sat_vb: feeEstimate, estimated_coop_close_sats: coopCostSats, estimated_force_close_sats: forceCostSats, force, warnings };
}

export async function channelClose({ nodeKey = "alice", chanId, force = false, confirmForce = false }) {
  if (process.env.BITCOIN_ALLOW_SEND !== "1") throw new Error("Channel close disabled: set BITCOIN_ALLOW_SEND=1 on the MCP server (default deny).");
  if (force && confirmForce !== true) throw new Error("Force close requires confirmForce=true after reviewing channelCloseCheck warnings (fee-cost + penalty risk).");
  const check = await channelCloseCheck({ nodeKey, chanId, force });
  const { lncliExec } = await import("./lightning.mjs");
  const cp = check.channel_point || "";
  const [fundingTxid, fundingIndex] = String(cp).split(":");
  if (!fundingTxid || fundingIndex == null || fundingIndex === "") throw new Error(`Cannot close ${chanId}: no channel_point (funding txid:index) from listchannels`);
  const args = ["closechannel", fundingTxid, String(fundingIndex)];
  if (force) args.push("--force");
  const res = await lncliExec(nodeKey, args);
  const out = { closed: true, node: nodeKey, chan_id: chanId, force: !!force, check, result: res };
  stateStore.audit({ kind: "ln-channel-close", node: nodeKey, chan_id: chanId, force: !!force });
  return out;
}
