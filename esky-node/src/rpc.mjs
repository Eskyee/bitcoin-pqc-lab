// Esky Studio Bitcoin Node — RPC client (localhost only, testnet)
// Reads credentials from env or ~/esky-bitcoin/data/bitcoin.conf (0600, never committed).
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const CONF = join(homedir(), "esky-bitcoin", "data", "bitcoin.conf");

export function loadConfig() {
  const cfg = {
    host: process.env.BITCOIN_RPC_HOST || "127.0.0.1",
    port: Number(process.env.BITCOIN_RPC_PORT || 18332),
    user: process.env.BITCOIN_RPC_USER || "esky",
    password: process.env.BITCOIN_RPC_PASSWORD || "",
    wallet: process.env.BITCOIN_WALLET || "",
  };
  const envHost = process.env.BITCOIN_RPC_HOST;
  if (!cfg.password && existsSync(CONF)) {
    for (const line of readFileSync(CONF, "utf8").split(/\r?\n/)) {
      const m = line.match(/^(rpcuser|rpcpassword|rpcport|rpcbind)=(.+)$/);
      if (!m) continue;
      if (m[1] === "rpcuser" && !process.env.BITCOIN_RPC_USER) cfg.user = m[2].trim();
      if (m[1] === "rpcpassword") cfg.password = m[2].trim();
      if (m[1] === "rpcport" && !process.env.BITCOIN_RPC_PORT) cfg.port = Number(m[2].trim());
      if (m[1] === "rpcbind" && !envHost) cfg.host = m[2].trim().replace(/^\[/, "").replace(/\]$/, "");
    }
  }
  if (cfg.host !== "127.0.0.1" && cfg.host !== "localhost" && cfg.host !== "::1") {
    throw new Error(`Refusing non-localhost RPC host: ${cfg.host} (esky-node is local-only)`);
  }
  return cfg;
}

// NOTE: Core 28 rejects a trailing slash after /wallet/<name> ("wallet does not exist").
let seq = 1;
export async function rpc(method, params = [], cfg = loadConfig(), walletPath = "") {
  if (!walletPath && cfg.wallet) walletPath = `/wallet/${encodeURIComponent(cfg.wallet)}`;
  const auth = Buffer.from(`${cfg.user}:${cfg.password}`).toString("base64");
  const res = await fetch(`http://${cfg.host}:${cfg.port}${walletPath}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
    body: JSON.stringify({ jsonrpc: "1.0", id: seq++, method, params }),
  });
  const body = await res.json().catch(() => ({}));
  if (body.error) throw new Error(`${method}: ${body.error.message} (code ${body.error.code})`);
  return body.result;
}

export function nodeFor(cfg) {
  const R = (method, params = [], walletPath = "") => rpc(method, params, cfg, walletPath);
  const wp = (wallet) => (wallet ? `/wallet/${encodeURIComponent(wallet)}` : (cfg.wallet ? `/wallet/${encodeURIComponent(cfg.wallet)}` : ""));
  const S = (method, params = [], path = "") => rpc(method, params, cfg, path); // system (non-wallet) calls
  return {
    // --- agent control surface (added 2026-12-11) ---
    stop: () => S("stop"),
    getMempoolEntry: (txid) => S("getmempoolentry", [txid]),
    getRawMempool: (verbose = false) => S("getrawmempool", [verbose]),
    scanTxOutSet: (action, scanobjects) => S("scantxoutset", [action, scanobjects]),
    validateAddress: (addr) => S("validateaddress", [addr]),
    decodeAddress: (addr) => S("decodeaddress", [addr]),
    sendToAddress: (address, amount, comment = "") => R("sendtoaddress", [address, amount, comment, comment, false], wp("")),
    getTransaction: (txid) => R("gettransaction", [txid], wp("")),
    signMessage: (address, message) => R("signmessage", [address, message], wp("")),
    verifyMessage: (address, signature, message) => S("verifymessage", [address, signature, message]),
    createPsbt: async (inputs, outputs) => { const psbt = await R("createpsbt", [inputs, outputs], wp("")); return { psbt: String(psbt), estimated_fee_sat: null }; },
    analyzePsbt: (psbt) => R("analyzepsbt", [psbt], wp("")),
    blockchainInfo: () => R("getblockchaininfo"),
    networkInfo: () => R("getnetworkinfo"),
    peerInfo: () => R("getpeerinfo"),
    mempoolInfo: () => R("getmempoolinfo"),
    block: (hash) => R("getblock", [hash, 2]),
    blockByHeight: async (height) => { const h = await R("getblockhash", [height]); return R("getblock", [h, 2]); },
    tip: async () => { const info = await R("getblockchaininfo"); return { height: info.blocks, hash: info.bestblockhash }; },
    walletBalance: (wallet = "") => R("getbalance", [], wp(wallet)),
    balances: (wallet = "") => R("getbalances", [], wp(wallet)),
    utxos: (wallet = "") => R("listunspent", [0, 9999999], wp(wallet)),
    newAddress: (label = "esky", type = "bech32") => R("getnewaddress", [label, type], wp("")),
    rawTransaction: (txid) => R("getrawtransaction", [txid, true]),
    feeEstimate: (blocks = 6) => R("estimatesmartfee", [blocks, "ECONOMICAL"]),
  };
}

export const node = {
  blockchainInfo: () => rpc("getblockchaininfo"),
  networkInfo: () => rpc("getnetworkinfo"),
  peerInfo: () => rpc("getpeerinfo"),
  mempoolInfo: () => rpc("getmempoolinfo"),
  miningInfo: () => rpc("getmininginfo"),
  block: (hash) => rpc("getblock", [hash, 2]),
  blockByHeight: async (height) => {
    const hash = await rpc("getblockhash", [height]);
    return node.block(hash);
  },
  tip: async () => {
    const info = await node.blockchainInfo();
    return { height: info.blocks, hash: info.bestblockhash };
  },
  walletBalance: (wallet = "") => rpc("getbalance", [], loadConfig(), wallet ? `/wallet/${encodeURIComponent(wallet)}` : ""),
  newAddress: (label = "esky-testnet") => rpc("getnewaddress", [label, "bech32"]),
  balances: (wallet = "") => rpc("getbalances", [], loadConfig(), wallet ? `/wallet/${encodeURIComponent(wallet)}` : ""),
  utxos: (wallet = "") => rpc("listunspent", [0, 9999999], loadConfig(), wallet ? `/wallet/${encodeURIComponent(wallet)}` : ""),
  rawTransaction: (txid) => rpc("getrawtransaction", [txid, true]),
  feeEstimate: (blocks = 6) => rpc("estimatesmartfee", [blocks, "ECONOMICAL"]),
};
