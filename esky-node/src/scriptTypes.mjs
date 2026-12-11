// Pure script-type classifier (no I/O, no stdio) — shared by MCP server,
// HTTP API and tests. Kept separate from mcp.mjs so importing it never
// starts the MCP stdio listener.
export function scriptType(scriptPubKey) {
  if (!scriptPubKey) return "unknown";
  const s = String(scriptPubKey).toLowerCase();
  if (s.startsWith("76a914") && s.endsWith("88ac")) return "p2pkh (pubkey exposed at spend)";
  if (s.startsWith("0014")) return "p2wpkh (sealed until spend)";
  if (s.startsWith("0020")) return "p2wsh (sealed until spend)";
  if (s.startsWith("a914") && s.endsWith("87")) return "p2sh (depends on redeem script)";
  if (s.startsWith("5120")) return "p2tr/taproot (key exposed — see docs/address-types.md)";
  if (s.startsWith("6a")) return "op_return (no coins)";
  return "other";
}

export function pubkeyExposed(scriptPubKey) {
  return typeof scriptPubKey === "string" && scriptPubKey.toLowerCase().startsWith("76a914");
}
