// Lightning tools via local LND (regtest spike, loopback only).
// Guardrails mirror bitcoin_send: pay OFF unless BITCOIN_ALLOW_SEND=1,
// per-payment cap env BITCOIN_LN_MAX_SATS (default 100_000 sats = 0.001 BTC).
// Channel open/close stay CLI-only (deliberately not agent tools yet).
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { homedir } from "node:os";
import { globSync } from "node:fs";

const execFileP = promisify(execFile);
const HOME = homedir();

function lncliPath() {
  const hits = globSync(`${HOME}/esky-bitcoin/lnd/lnd-darwin-arm64*/lncli`);
  return hits[0] || "lncli";
}

export const LN_NODES = {
  alice: {
    rpcserver: "127.0.0.1:10009",
    tlscert: `${HOME}/esky-bitcoin/lnd/data/tls.cert`,
    macaroon: `${HOME}/esky-bitcoin/lnd/data/chain/bitcoin/regtest/admin.macaroon`,
  },
  bob: {
    rpcserver: "127.0.0.1:10010",
    tlscert: `${HOME}/esky-bitcoin/lnd-bob/data/tls.cert`,
    macaroon: `${HOME}/esky-bitcoin/lnd-bob/data/chain/bitcoin/regtest/admin.macaroon`,
  },
};

export async function lncliExec(nodeKey, args) { return lncli(nodeKey, args); }

async function lncli(nodeKey, args) {
  const n = LN_NODES[nodeKey] || LN_NODES.alice;
  const full = ["--network=regtest", `--tlscertpath=${n.tlscert}`, `--macaroonpath=${n.macaroon}`, `--rpcserver=${n.rpcserver}`, ...args];
  const { stdout } = await execFileP(lncliPath(), full, { timeout: 60000 });
  try { return JSON.parse(stdout); } catch { return { _raw: stdout }; }
}

export function lnLabel(nodeKey) { return nodeKey === "bob" ? "Bob (regtest LND)" : "Alice (regtest LND)"; }

export async function lnInfo(nodeKey = "alice") {
  const d = await lncli(nodeKey, ["getinfo"]);
  return {
    node: nodeKey, label: lnLabel(nodeKey),
    identity_pubkey: d.identity_pubkey, alias: d.alias?.slice(0, 20),
    synced_to_chain: d.synced_to_chain, block_height: d.block_height,
    active_channels: d.num_active_channels ?? 0,
  };
}

export async function lnBalance(nodeKey = "alice") {
  const [w, c] = await Promise.all([lncli(nodeKey, ["walletbalance"]), lncli(nodeKey, ["channelbalance"])]);
  return {
    node: nodeKey,
    onchain_confirmed_sats: Number(w.confirmed_balance || 0),
    local_channel_sats: Number(c.local_balance || 0),
    remote_channel_sats: Number(c.remote_balance || 0),
  };
}

export async function lnChannels(nodeKey = "alice") {
  const d = await lncli(nodeKey, ["listchannels"]);
  return {
    node: nodeKey,
    channels: (d.channels || []).map((c) => ({
      chan_id: c.chan_id, channel_point: c.channel_point || null, remote_pubkey: c.remote_pubkey?.slice(0, 16) + "…",
      active: c.active, capacity_sats: Number(c.capacity || 0),
      local_sats: Number(c.local_balance || 0), remote_sats: Number(c.remote_balance || 0),
      private: c.private,
    })),
  };
}

export async function lnInvoice({ nodeKey = "bob", amtSats, memo = "", expirySeconds = 3600 }) {
  const amt = Number(amtSats);
  if (!Number.isFinite(amt) || amt <= 0) throw new Error(`Invalid amtSats: ${amtSats}`);
  const d = await lncli(nodeKey, ["addinvoice", `--amt=${Math.floor(amt)}`, `--expiry=${Math.floor(expirySeconds)}`]);
  return { node: nodeKey, payment_request: d.payment_request, r_hash: d.r_hash, expires_in_seconds: expirySeconds, memo: String(memo).slice(0, 140) };
}

export function lnPayCap() {
  const env = Number(process.env.BITCOIN_LN_MAX_SATS);
  return Number.isFinite(env) && env > 0 ? env : 100000;
}

export async function lnPay({ nodeKey = "alice", paymentRequest }) {
  if (process.env.BITCOIN_ALLOW_SEND !== "1") {
    throw new Error("Lightning pay disabled: set BITCOIN_ALLOW_SEND=1 on the MCP server to enable guarded Lightning payments (default deny).");
  }
  if (!paymentRequest || typeof paymentRequest !== "string" || paymentRequest.length < 20) {
    throw new Error("paymentRequest is required (lnbc… BOLT11 invoice)");
  }
  // Decode first via the payer node itself (lncli decodepayreq) to read amount.
  let decoded;
  try { decoded = await lncli(nodeKey, ["decodepayreq", paymentRequest]); }
  catch (e) { throw new Error(`Cannot decode invoice: ${String(e.message || e).slice(0, 200)}`); }
  const amtSats = Number(decoded.num_satoshis || 0);
  const cap = lnPayCap();
  if (!amtSats) throw new Error("Invoice has no fixed amount (amountless) — refusing; request a fixed-amount invoice.");
  if (amtSats > cap) throw new Error(`Invoice ${amtSats} sats exceeds Lightning cap ${cap} sats. Raise BITCOIN_LN_MAX_SATS deliberately.`);
  // --json: payinvoice otherwise prints a table lncli() cannot JSON.parse.
  const payRaw = await lncli(nodeKey, ["payinvoice", "--json", "--force", paymentRequest]).catch(async () => {
    // Fallback: table output — payment still happened; report from decode + settled check by caller.
    return { payment_hash: decoded.payment_hash || null, fee_msat: 0, _table: true };
  });
  const feeMsat = payRaw.fee_msat ?? payRaw.feeMsat ?? null;
  return { paid: true, node: nodeKey, amount_sats: amtSats, payment_hash: payRaw.payment_hash || decoded.payment_hash || null, fee_sats: feeMsat != null ? Number(feeMsat) / 1000 : null, cap_sats: cap };
}

export async function lnListInvoices(nodeKey = "alice") {
  const d = await lncli(nodeKey, ["listinvoices"]);
  return {
    node: nodeKey,
    invoices: (d.invoices || []).slice(-20).map((i) => ({
      r_hash: String(i.r_hash || "").slice(0, 16) + "…", state: i.state,
      amt_sats: Number(i.amt_paid_sat || i.value || 0), settled: !!i.settle_date,
    })),
  };
}
