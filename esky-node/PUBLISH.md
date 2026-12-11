# Publishing pack — esky-bitcoin (prepared 2026-12-11, submit pending Esky)

## 1. ClawHub skill card (copy-paste ready)
- **name:** esky-bitcoin
- **display:** Esky Bitcoin Node (local testnet/regtest + MCP)
- **summary:** Give your AI agent its own verified Bitcoin node: chain status, wallet, fees, PQC exposure analysis, guarded test payments, watch alerts and agent invoices — 100% local, testnet/regtest only, zero hosting cost.
- **tags:** bitcoin, testnet, mcp, wallet, pqc, local-first
- **source:** skills/esky-bitcoin/SKILL.md in Eskyee/bitcoin-pqc-lab (esky-node/)
- **install:** `openclaw mcp set esky-bitcoin '{"command":"node","args":["<path>/src/mcp.mjs"]}'` then load skill esky-bitcoin

## 2. Awesome-MCP listing entry (bitcoin category)
- **esky-bitcoin** — Local Bitcoin Core (testnet4/regtest) MCP server: status, wallet, fees, PQC exposure analyser, guarded sends (capped, off by default), invoices, PSBT basics. Stdio, zero dependencies, localhost only.
- Repo: https://github.com/Eskyee/bitcoin-pqc-lab/tree/main/esky-node

## 3. Demo script (2 min, regtest)
1. `bitcoin_analyse` → "ACTION: 2 outputs exposed now (21.85%)"
2. `bitcoin_negotiate` offer → counter → accept (signed)
3. `bitcoin_auto_pay` within policy → paid; over-policy → refused
4. `bitcoin_watch_alert` baseline → funded → alert with delta

## Submit checklist (Esky-only clicks — need your platform accounts)
- [ ] ClawHub: publish skill `esky-bitcoin` (clawhub CLI not installed here; web UI or `npm i -g clawhub`)
- [ ] Awesome-MCP: PR to the bitcoin section with entry above
- [ ] (Optional) MCP registry entries (Glama / Smithery) with same text
Status: READY TO SUBMIT — nothing published yet, by design.
