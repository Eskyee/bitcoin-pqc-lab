// Multi-network profiles — one dashboard, three local nodes.
// Each profile reads its OWN password file (0600, outside git), localhost only.
// Selection: ?net=regtest|testnet4|testnet3 on API routes, BITCOIN_NETWORK env default.
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const HOME = homedir();

export const NETWORKS = {
  regtest: {
    label: "Regtest (sandbox)",
    port: 18443,
    passwordFile: join(HOME, "esky-bitcoin", "regtest-rpc-password.txt"),
    wallet: "esky-regtest",
  },
  testnet4: {
    label: "Testnet4 (public)",
    port: 48332,
    passwordFile: join(HOME, "esky-bitcoin", "testnet4-rpc-password.txt"),
    wallet: "esky-testnet4",
  },
  testnet3: {
    label: "Testnet3 (legacy sync)",
    port: 18332,
    passwordFile: null, // read from data/bitcoin.conf like before
    confFile: join(HOME, "esky-bitcoin", "data", "bitcoin.conf"),
    wallet: "esky-testnet",
  },
};

export function resolveNetwork(name) {
  const key = (name || process.env.BITCOIN_NETWORK || "regtest").toLowerCase();
  const profile = NETWORKS[key] || NETWORKS.regtest;
  const cfg = {
    host: "127.0.0.1",
    port: Number(process.env.BITCOIN_RPC_PORT || profile.port),
    user: process.env.BITCOIN_RPC_USER || "esky",
    password: process.env.BITCOIN_RPC_PASSWORD || "",
    wallet: process.env.BITCOIN_WALLET || profile.wallet,
    network: key in NETWORKS ? key : "regtest",
  };
  if (!cfg.password && profile.passwordFile && existsSync(profile.passwordFile)) {
    cfg.password = readFileSync(profile.passwordFile, "utf8").trim();
  }
  if (!cfg.password && profile.confFile && existsSync(profile.confFile)) {
    for (const line of readFileSync(profile.confFile, "utf8").split(/\r?\n/)) {
      const m = line.match(/^rpcpassword=(.+)$/);
      if (m) { cfg.password = m[1].trim(); break; }
    }
  }
  return cfg;
}

export function networkList() {
  return Object.entries(NETWORKS).map(([key, p]) => ({ key, label: p.label, port: p.port, wallet: p.wallet }));
}
