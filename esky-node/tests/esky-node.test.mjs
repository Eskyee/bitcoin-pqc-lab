import { test } from "node:test";
import assert from "node:assert/strict";
import { assessNode } from "../src/insights.mjs";
import { loadConfig } from "../src/rpc.mjs";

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
