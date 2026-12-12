// Bitcoin practical-knowledge layer (user-supplied curriculum, wired as tools).
// Every claim here is guidance for agents/users — numbers always come from
// the local node (feeEstimate, gettransaction, listunspent), never invented.
import { nodeFor } from "./rpc.mjs";
import { resolveNetwork } from "./networks.mjs";
import { scriptType } from "./scriptTypes.mjs";

export const DERIVATION_PATHS = {
  legacy: { bip: "BIP44", path: "m/44'/0'/0'", note: "P2PKH — pubkey exposed at spend. Oldest default." },
  "p2sh-segwit": { bip: "BIP49", path: "m/49'/0'/0'", note: "P2SH-P2WPKH — hardware-wallet era default." },
  bech32: { bip: "BIP84", path: "m/84'/0'/0'", note: "Native SegWit P2WPKH — modern default, cheapest common type." },
  bech32m: { bip: "BIP86", path: "m/86'/0'/0'", note: "Taproot P2TR — output key exposed now (see analyser)." },
};

export function diagnoseWalletTrap({ walletType, expectedType, address } = {}) {
  const findings = [];
  if (address) {
    const t = address.startsWith("1") ? "legacy" : address.startsWith("3") || address.startsWith("2") ? "p2sh-segwit" : address.startsWith("tb1p") || address.startsWith("bc1p") ? "bech32m" : address.startsWith("tb1q") || address.startsWith("bc1q") ? "bech32" : null;
    if (t && expectedType && DERRIATION_MISMATCH(t, expectedType)) {
      findings.push({ level: "warn", code: "TYPE_MISMATCH", message: `Address type is ${t} (${DERIVATION_PATHS[t]?.bip}) but expected ${expectedType}. Same seed + different wallet defaults (BIP44/49/84/86) shows different — possibly zero — balance. Ask which wallet created the seed before troubleshooting "missing funds".` });
    }
  }
  if (walletType && expectedType && walletType !== expectedType) {
    findings.push({ level: "warn", code: "WALLET_DEFAULT_MISMATCH", message: `Wallet defaults to ${walletType}; seed originated in ${expectedType}. Re-import with the matching derivation (watch-only wallets hide funds under the wrong default type).` });
  }
  if (!findings.length) findings.push({ level: "ok", code: "NO_TRAP_DETECTED", message: "Address/wallet types align. If balance still shows zero, check the derivation path explicitly (BIP44 legacy vs BIP84 native segwit vs BIP86 taproot) and the gap limit." });
  return { derivation_paths: DERIVATION_PATHS, findings,
    taprootWithdrawalWarning: "Some exchanges still reject bc1p (Taproot) withdrawal addresses — verify with the exchange before giving a Taproot address for withdrawals." };
}
function DERRIATION_MISMATCH(a, b) { return a !== b; }

export function feeTimingAdvice(now = new Date()) {
  const utcHour = now.getUTCHours();
  const day = now.getUTCDay(); // 0 Sun
  const weekend = day === 0 || day === 6;
  const nightUtc = utcHour < 6;
  const cheapWindow = weekend || nightUtc;
  return {
    utc: now.toISOString(), utc_hour: utcHour, is_weekend_utc: weekend, is_night_utc_00_06: nightUtc,
    guidance: cheapWindow
      ? "Cheaper window: fees are typically 50–80% lower on weekends and 00:00–06:00 UTC than weekday peaks. Good time to broadcast non-urgent txs."
      : "Peak window (weekday daytime UTC): fees typically run 2–5× the night/weekend rate. Wait for the 00:00–06:00 UTC window or weekend if the tx is not urgent.",
    caveats: [
      "1 sat/vB during congestion can stay unconfirmed for 2+ weeks, then drop from mempools (disappears — does not 'fail').",
      "Wallet built-in estimates are often 12–24h stale; prefer this node's estimatesmartfee or mempool.space/api/v1/fees/recommended.",
    ],
  };
}

export async function diagnoseStuckTx({ net, txid }) {
  if (!txid) throw new Error("txid is required");
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  let tx = null, source = "wallet";
  try { tx = await N.getTransaction(txid); }
  catch {
    try {
      const raw = await N.rawTransaction(txid);
      tx = { ...raw, confirmations: raw.confirmations ?? 0, details: [] };
      source = "node (not in wallet)";
    } catch (e) {
      // may be mempool-only or pruned/unknown
      try { const e2 = await N.getMempoolEntry(txid); return { network: cfg.network, txid, status: "mempool", confirmations: 0, fee_sat_vb: e2.fees?.base ? Number((e2.fees.base / (e2.vsize || 1)).toFixed(2)) : null, guidance: "In mempool with no confirmations. If replaceable (see RBF below), bump fee; else receiver can CPFP." }; }
      catch { throw new Error(`Cannot diagnose ${txid}: not in wallet, node mempool entry missing, and raw tx unavailable (${e.message}). Pruned node? Check pruneheight first.`); }
    }
  }
  const vin = tx.vin || [];
  const replaceable = vin.some((v) => (v.sequence ?? 0xffffffff) < 0xfffffffe);
  const confs = tx.confirmations ?? 0;
  const feeSatVb = tx.fee != null && tx.vsize ? Number(((tx.fee / tx.vsize) * 1e8).toFixed(2)) : null;
  const guidance = [];
  if (confs > 0) guidance.push(`Confirmed (${confs} confs) — nothing stuck. 1+ is minimum, 6 is standard for high value.`);
  else {
    guidance.push(replaceable
      ? "RBF available: original tx is replaceable (sequence < 0xfffffffe). Sender can broadcast a replacement with a higher fee."
      : "RBF NOT available: original tx does not signal replaceability. Sender cannot bump fee directly.");
    guidance.push("CPFP option: if YOU received funds from this tx and hold the output, spend it with a high fee to pull the parent in. If the stuck tx has no output to you, CPFP cannot help — wait, or ask the sender to RBF (only if replaceable).");
    guidance.push("Low-fee txs (e.g. 1 sat/vB in congestion) can sit 2+ weeks then drop from mempools — dropped ≠ failed; rebroadcast when fees fall.");
  }
  return { network: cfg.network, txid, source, confirmations: confs, replaceable, fee_sat_vb: feeSatVb, vsize: tx.vsize ?? null, guidance };
}

export const LIGHTNING_GUIDANCE = [
  "Invoices expire (commonly 1 hour) — an expired invoice cannot receive payment even if the payer tries.",
  "Inbound liquidity limits receiving: a fresh channel can send but not receive until balance shifts toward you.",
  "Force-closing during high on-chain fees can cost more than the channel balance — warn before force-closing small channels.",
  "Lightning payments are not auto-retried: a failed route means manual retry or permanent failure for that attempt.",
];
export const PRIVACY_GUIDANCE = [
  "Dust attacks: tiny unsolicited amounts try to link your addresses when you spend. Do not consolidate dust with main UTXOs.",
  "Address reuse exposes the full history of that address — use a fresh address per receive.",
  "Clipboard malware silently swaps copied addresses — verify first and last 6 characters on both devices before sending.",
  "Hardware-wallet 'verify on device' is critical: if malware changed the address, only the device screen shows the truth.",
];
export const SCAM_GUIDANCE = [
  "'Send X, receive 2X back' is ALWAYS a scam — no exceptions, even if the account looks official.",
  "'Recovery services' asking for your seed phrase steal everything — legitimate recovery never needs the seed. Never share it.",
  "Fake wallet apps mimic real names in app stores — verify publisher + download count before recommending.",
  "Support never DMs you first to 'validate' or 'sync' a wallet. Unsolicited support = scam. Never enter your seed anywhere but your own trusted wallet device.",
];

export async function auditAddressPrivacy({ net, address }) {
  const cfg = resolveNetwork(net);
  const N = nodeFor(cfg);
  if (!address) throw new Error("address is required");
  const v = await N.validateAddress(address);
  if (!v?.isvalid) throw new Error(`Address does not validate on ${cfg.network}: ${address}`);
  let utxos = [];
  try { const r = await N.scanTxOutSet("start", [{ desc: `addr(${address})` }]); utxos = r?.unspents || []; } catch { utxos = []; }
  const dust = utxos.filter((u) => Number(u.amount) < 0.0001);
  return {
    network: cfg.network, address, script_type: scriptType(v.scriptPubKey),
    confirmed_utxos: utxos.length, dust_utxos: dust.length,
    warnings: [
      ...(dust.length ? [`${dust.length} dust-sized output(s) (<0.0001 BTC). Treat as possible dust attack — do not consolidate with main funds.`] : []),
      utxos.length > 1 ? "Multiple UTXOs on one address: spending links them. Prefer fresh addresses per receive." : null,
      "Always verify first/last 6 chars after paste; verify on hardware device if used.",
    ].filter(Boolean),
  };
}

export async function explorerVerify({ net, txid, address }) {
  // mempool.space testnet API (public explorer). Testnet4 path: /testnet4/api/...
  const base = net === "testnet4" ? "https://mempool.space/testnet4/api" : net === "testnet3" ? "https://mempool.space/testnet/api" : null;
  if (!base) return { network: net || "regtest", note: "Explorer verification is testnet-only here (regtest has no public explorer). Use bitcoin_transaction/gettxout on your own node." };
  const out = { network: net };
  try {
    if (txid) { const r = await fetch(`${base}/tx/${txid}`); out.tx = r.ok ? await r.json().then((j) => ({ txid: j.txid, status: j.status, fee: j.fee, size: j.size })) : { error: `HTTP ${r.status}` }; }
    if (address) { const r = await fetch(`${base}/address/${address}`); out.address = r.ok ? await r.json() : { error: `HTTP ${r.status}` }; }
  } catch (e) { out.error = String(e.message || e); }
  out.note = "mempool.space is the current standard explorer; blockchain.info is outdated for fee data. Cross-check critical txs against YOUR node (bitcoind) — explorer is a convenience, not ground truth.";
  return out;
}
