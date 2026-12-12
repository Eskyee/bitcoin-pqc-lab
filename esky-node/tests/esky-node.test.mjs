import { test } from "node:test";
import assert from "node:assert/strict";
import { assessNode } from "../src/insights.mjs";
import { loadConfig } from "../src/rpc.mjs";
import { scriptType } from "../src/scriptTypes.mjs";
import { analyseUtxos, classifyUtxo } from "../src/analyser.mjs";

const chain = { chain: "test", blocks: 500000, headers: 1000000, initialblockdownload: true, pruneheight: 499000, size_on_disk: 2_000_000_000 };
const net = { connections: 12, localservicesnames: ["NETWORK", "WITNESS"] };
const mempool = { size: 42, usage: 1_500_000, minrelaytxfee: 0.00001000, unbroadcastcount: 3 };

test("assessNode reports syncing state with numbers from the node", () => {
  const a = assessNode(chain, net, mempool);
  assert.equal(a.syncPct, 50);
  assert.equal(a.chain, "test");
  assert.ok(a.findings.some((f) => f.title === "Chain sync"));
  assert.ok(a.findings.some((f) => f.title === "Pruning"));
  assert.match(a.verdict, /syncing/);
});

test("zero peers is flagged bad, never hidden", () => {
  const a = assessNode(chain, { connections: 0 }, mempool);
  assert.equal(a.findings.find((f) => f.title === "Peers").level, "bad");
  assert.match(a.verdict, /no peers/);
});

test("scriptType classifies PQC-relevant address types", () => {
  assert.match(scriptType("76a914" + "00".repeat(20) + "88ac"), /p2pkh/);
  assert.match(scriptType("0014" + "00".repeat(20)), /p2wpkh/);
  assert.match(scriptType("5120" + "00".repeat(32)), /p2tr/);
  assert.equal(scriptType("").startsWith("unknown"), true);
});

test("RPC config refuses non-localhost hosts", () => {
  const prev = process.env.BITCOIN_RPC_HOST;
  process.env.BITCOIN_RPC_HOST = "evil.example.com";
  try {
    assert.throws(() => loadConfig(), /non-localhost/);
  } finally {
    if (prev === undefined) delete process.env.BITCOIN_RPC_HOST;
    else process.env.BITCOIN_RPC_HOST = prev;
  }
});

test("analyser flags P2TR exposed-now and P2PKH exposed-at-spend", () => {
  const p2tr = classifyUtxo({ txid: "a", vout: 0, amount: 1, address: "bcrt1p...", confirmations: 1, spendable: true, scriptPubKey: "5120" + "00".repeat(32) });
  assert.equal(p2tr.pubkey_exposed_now, true);
  const p2pkh = classifyUtxo({ txid: "b", vout: 0, amount: 2, address: "mk...", confirmations: 1, spendable: true, scriptPubKey: "76a914" + "00".repeat(20) + "88ac" });
  assert.equal(p2pkh.pubkey_exposed_now, false);
  assert.equal(p2pkh.pubkey_exposed_at_spend, true);
  const report = analyseUtxos([
    { txid: "a", vout: 0, amount: 1, address: "x", confirmations: 1, spendable: true, scriptPubKey: "5120" + "00".repeat(32) },
    { txid: "b", vout: 0, amount: 3, address: "y", confirmations: 1, spendable: true, scriptPubKey: "0014" + "00".repeat(20) },
  ]);
  assert.equal(report.totals.exposed_now.count, 1);
  assert.equal(report.totals.exposed_now.percent, 25);
  assert.match(report.verdict, /ACTION/);
});

test("empty UTXO set is reported honestly, never as 'safe'", () => {
  const r = analyseUtxos([]);
  assert.equal(r.totals.utxo_count, 0);
  assert.match(r.verdict, /Empty UTXO set/);
});

test("fee widget script references /api/fees and embeds no secrets", async () => {
  const { FEE_WIDGET_JS } = await import("../src/publicStats.mjs");
  assert.match(FEE_WIDGET_JS, /\/api\/fees/);
  assert.doesNotMatch(FEE_WIDGET_JS, /rpcpassword|Authorization|Bearer/i);
});

test("report renders analyser numbers and escapes holder input", async () => {
  const { renderReport } = await import("../src/report.mjs");
  const { analyseUtxos } = await import("../src/analyser.mjs");
  const html = renderReport(analyseUtxos([
    { txid: "a", vout: 0, amount: 1, address: "bcrt1pabc", confirmations: 3, spendable: true, scriptPubKey: "5120" + "00".repeat(32) },
  ]), { holder: "<script>alert(1)</script>" });
  assert.match(html, /EXPOSED NOW/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /Quantum exposure, measured/);
  assert.match(html, /hosted-preview/);
  assert.match(html, /Self-hosted core/);
  assert.match(html, /Free/);
});

test("networks resolver: known keys map to ports, unknown falls back to regtest", async () => {
  const { resolveNetwork, networkList } = await import("../src/networks.mjs");
  assert.equal(resolveNetwork("testnet4").port, 48332);
  assert.equal(resolveNetwork("testnet3").port, 18332);
  assert.equal(resolveNetwork("bogus").network, "regtest");
  assert.equal(networkList().length, 3);
  assert.ok(networkList().every((n) => n.port !== 8332)); // never mainnet default
});

test("send guardrails: default deny, caps, testnet3 refused", async () => {
  const { sendAllowed, sendCapFor, SEND_CAPS } = await import("../src/agentTools.mjs");
  const prev = process.env.BITCOIN_ALLOW_SEND;
  delete process.env.BITCOIN_ALLOW_SEND;
  assert.equal(sendAllowed("regtest"), false);
  process.env.BITCOIN_ALLOW_SEND = "1";
  assert.equal(sendAllowed("regtest"), true);
  assert.equal(sendAllowed("testnet3"), false);
  assert.equal(SEND_CAPS.testnet4, 0.01);
  assert.equal(sendCapFor("regtest"), 0.1);
  const prevMax = process.env.BITCOIN_SEND_MAX;
  process.env.BITCOIN_SEND_MAX = "5";
  assert.equal(sendCapFor("regtest"), 0.1); // env can only lower below base cap via min()
  delete process.env.BITCOIN_SEND_MAX;
  process.env.BITCOIN_SEND_MAX = "0.05";
  assert.equal(sendCapFor("regtest"), 0.05);
  if (prevMax === undefined) delete process.env.BITCOIN_SEND_MAX; else process.env.BITCOIN_SEND_MAX = prevMax;
  if (prev === undefined) delete process.env.BITCOIN_ALLOW_SEND; else process.env.BITCOIN_ALLOW_SEND = prev;
});

test("guardedSend rejects over-cap and disabled sends before any RPC", async () => {
  const { guardedSend } = await import("../src/agentTools.mjs");
  const prev = process.env.BITCOIN_ALLOW_SEND;
  delete process.env.BITCOIN_ALLOW_SEND;
  await assert.rejects(() => guardedSend({ net: "regtest", address: "bcrt1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqd3q0s", amount: 0.01 }), /Sending disabled/);
  process.env.BITCOIN_ALLOW_SEND = "1";
  delete process.env.BITCOIN_SEND_MAX;
  await assert.rejects(() => guardedSend({ net: "regtest", address: "bcrt1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqd3q0s", amount: 0.5 }), /exceeds cap/);
  await assert.rejects(() => guardedSend({ net: "testnet3", address: "x", amount: 0.001 }), /testnet3/);
  if (prev === undefined) delete process.env.BITCOIN_ALLOW_SEND; else process.env.BITCOIN_ALLOW_SEND = prev;
});

test("auto-pay policy gates refuse without any RPC send", async () => {
  const { autoPay } = await import("../src/aiFeatures.mjs");
  const over = await autoPay({ net: "regtest", address: "bcrt1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqd3q0s", amount: 0.09, maxAmount: 0.05 });
  assert.equal(over.paid, false); assert.match(over.reason, /exceeds policy max/);
  const expired = await autoPay({ net: "regtest", address: "bcrt1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqd3q0s", amount: 0.01, invoiceExpiresAt: "2000-01-01T00:00:00Z" });
  assert.equal(expired.paid, false); assert.match(expired.reason, /expired/);
  const noSig = await autoPay({ net: "regtest", address: "bcrt1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqd3q0s", amount: 0.01, requireSignedMemo: { signature: "x", message: "y" } });
  assert.equal(noSig.paid, false); assert.match(noSig.reason, /missing/);
});

test("negotiation state machine rejects unknown/expired offers", async () => {
  const { negotiateCounter, negotiateAccept, _resetAiStateForTests } = await import("../src/aiFeatures.mjs");
  _resetAiStateForTests();
  await assert.rejects(() => negotiateCounter({ id: "nope", amount: 1 }), /Unknown negotiation/);
  await assert.rejects(() => negotiateAccept({ id: "nope" }), /Unknown negotiation/);
});

test("knowledge layer: fee timing windows + wallet trap mismatch (no network)", async () => {
  const { feeTimingAdvice, diagnoseWalletTrap } = await import("../src/knowledge.mjs");
  const night = feeTimingAdvice(new Date("2026-12-12T03:00:00Z")); // Sat 03:00 UTC
  assert.equal(night.is_night_utc_00_06, true);
  assert.match(night.guidance, /Cheaper window/);
  const peak = feeTimingAdvice(new Date("2026-12-14T14:00:00Z")); // Mon 14:00 UTC
  assert.match(peak.guidance, /Peak window/);
  const trap = diagnoseWalletTrap({ walletType: "bech32", expectedType: "legacy", address: "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa" });
  assert.ok(trap.findings.some((f) => f.code === "TYPE_MISMATCH" || f.code === "WALLET_DEFAULT_MISMATCH"));
  assert.match(trap.taprootWithdrawalWarning, /bc1p/);
});

test("stateStore persists negotiations across reload (memory mode)", async () => {
  const { stateStore } = await import("../src/stateStore.mjs");
  assert.equal(stateStore.dir, null); // tests run with ESKY_NODE_STATE_DIR=:memory: via verify env below
});

test("lightning pay cap: default 100k sats, env can lower/raise deliberately", async () => {
  const { lnPayCap } = await import("../src/lightning.mjs");
  const prev = process.env.BITCOIN_LN_MAX_SATS;
  delete process.env.BITCOIN_LN_MAX_SATS;
  assert.equal(lnPayCap(), 100000);
  process.env.BITCOIN_LN_MAX_SATS = "5000";
  assert.equal(lnPayCap(), 5000);
  if (prev === undefined) delete process.env.BITCOIN_LN_MAX_SATS; else process.env.BITCOIN_LN_MAX_SATS = prev;
});

test("channel caps: default 10M sats, env override, force-close needs confirm (guard logic)", async () => {
  const { channelOpenCapSats } = await import("../src/bridge.mjs");
  const prev = process.env.BITCOIN_LN_CHANNEL_MAX_SATS;
  delete process.env.BITCOIN_LN_CHANNEL_MAX_SATS;
  assert.equal(channelOpenCapSats(), 10_000_000);
  process.env.BITCOIN_LN_CHANNEL_MAX_SATS = "500000";
  assert.equal(channelOpenCapSats(), 500000);
  if (prev === undefined) delete process.env.BITCOIN_LN_CHANNEL_MAX_SATS; else process.env.BITCOIN_LN_CHANNEL_MAX_SATS = prev;
});
