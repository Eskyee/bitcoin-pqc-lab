// Deterministic "AI-ready" insights from your own node data.
// No external AI call by default (no cost, works offline while syncing).
// Optional: set AI_API_URL + AI_API_KEY (OpenAI-compatible chat endpoint) for LLM prose.
// Numbers always come from the node — the model only ever rephrases them.

export function assessNode(chain, network, mempool) {
  const findings = [];
  const syncPct = chain.headers ? (chain.blocks / chain.headers) * 100 : 100;

  findings.push({
    level: chain.initialblockdownload ? "info" : "ok",
    title: "Chain sync",
    detail: chain.initialblockdownload
      ? `Initial block download in progress: block ${chain.blocks.toLocaleString()} of ${chain.headers.toLocaleString()} headers (${syncPct.toFixed(2)}%). Pruned node — only the last 2 GB of blocks are kept, headers are verified in full.`
      : `Fully synced at block ${chain.blocks.toLocaleString()} (testnet${chain.chain === "test" ? "3" : ""}).`,
  });

  const peers = network?.connections ?? 0;
  findings.push({
    level: peers >= 8 ? "ok" : peers >= 1 ? "warn" : "bad",
    title: "Peers",
    detail: `${peers} connections (${network?.localservicesnames?.slice(0, 3).join(", ") || "services n/a"}). More peers = harder to eclipse, faster sync.`,
  });

  if (mempool) {
    const mb = (mempool.usage / 1e6).toFixed(2);
    findings.push({
      level: mempool.unbroadcastcount > 50 ? "warn" : "ok",
      title: "Mempool",
      detail: `${mempool.size} txs, ${mb} MB, min relay fee ${(mempool.minrelaytxfee * 1e8).toFixed(2)} sat/vB, ${mempool.unbroadcastcount} unbroadcast.`,
    });
  }

  if (chain.pruneheight != null) {
    findings.push({
      level: "ok",
      title: "Pruning",
      detail: `Pruned at height ${chain.pruneheight.toLocaleString()}; on-disk ${(chain.size_on_disk / 1e9).toFixed(2)} GB (target ≤ 2 GB + chainstate). Old block bodies are discarded after verification — this is why the node fits on a laptop.`,
    });
  }

  findings.push({
    level: "info",
    title: "Quantum note (this lab)",
    detail: "Every output you create here is testnet-only and worthless by design — the perfect sandbox to experiment with address types (legacy/P2PKH exposes its pubkey; bech32 P2WPKH and Taproot P2TR behave differently) before any mainnet decision. See docs/address-types.md.",
  });

  return {
    generatedAt: new Date().toISOString(),
    chain: chain.chain,
    height: chain.blocks,
    headers: chain.headers,
    syncPct: Number(syncPct.toFixed(4)),
    findings,
    verdict:
      peers === 0
        ? "Node has no peers yet — sync cannot progress until DNS seeds connect."
        : chain.initialblockdownload
          ? "Healthy and syncing. Leave it running; testnet IBD on a pruned node typically finishes in tens of minutes."
          : "Synced and healthy. Your own verified view of the chain — no third-party explorer trusted.",
  };
}

export async function maybeLlmSummary(assessment) {
  const url = process.env.AI_API_URL;
  if (!url) return null; // deterministic mode — zero cost
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.AI_API_KEY ? { Authorization: `Bearer ${process.env.AI_API_KEY}` } : {}),
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: "Summarise these Bitcoin testnet node facts in 3 short sentences. Invent no numbers." },
          { role: "user", content: JSON.stringify(assessment) },
        ],
        temperature: 0.2,
      }),
    });
    const body = await res.json();
    return body?.choices?.[0]?.message?.content ?? null;
  } catch {
    return null; // AI is garnish, never a dependency
  }
}
