// Local JSON state store for agent features (negotiations, watch baselines,
// auto-pay audit). Zero dependencies, atomic-ish writes (tmp + rename),
// localhost Mac only. Path: env ESKY_NODE_STATE_DIR or ~/.esky-bitcoin/state/
// Override with :memory: in tests via ESKY_NODE_STATE_DIR=:memory:
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const dir = process.env.ESKY_NODE_STATE_DIR || "";
export const STATE_DIR = dir === ":memory:" ? null : (dir || join(homedir(), "esky-bitcoin", "state"));
const FILE = STATE_DIR ? join(STATE_DIR, "agent-state.json") : null;

const mem = { negotiations: {}, watchBaselines: {}, autopayAudit: [], alerts: [] };
let loaded = false;

function readDisk() {
  if (!FILE || !existsSync(FILE)) return null;
  try { return JSON.parse(readFileSync(FILE, "utf8")); } catch { return null; }
}
function load() {
  if (loaded) return;
  loaded = true;
  const j = readDisk();
  if (j && typeof j === "object") {
    mem.negotiations = j.negotiations || {};
    mem.watchBaselines = j.watchBaselines || {};
    mem.autopayAudit = Array.isArray(j.autopayAudit) ? j.autopayAudit : [];
  }
}
// Re-read disk and MERGE (disk wins for keys it has; local additions kept).
// Essential for multi-process agents sharing one state file.
function reloadMerge() {
  const j = readDisk();
  if (!j || typeof j !== "object") return;
  // Field-wise last-writer-wins by _updated_at (ms). Disk wins only when
  // NEWEER than memory — a stale process must never resurrect superseded
  // fields (e.g. pre-counter LN invoice) over a newer disk record, and
  // vice versa. Missing timestamps compare as 0.
  const ts = (r) => Number(r?._updated_at || r?.updated_at_ms || 0) || (r?.updated_at ? Date.parse(r.updated_at) || 0 : 0);
  for (const [id, rec] of Object.entries(j.negotiations || {})) {
    const cur = mem.negotiations[id];
    if (!cur) { mem.negotiations[id] = rec; continue; }
    mem.negotiations[id] = ts(rec) >= ts(cur) ? { ...cur, ...rec } : { ...rec, ...cur };
  }
  mem.watchBaselines = { ...mem.watchBaselines, ...(j.watchBaselines || {}) };
  // audit: union by JSON identity, keep order, cap 500
  const seen = new Set(mem.autopayAudit.map((e) => JSON.stringify(e)));
  for (const e of (j.autopayAudit || [])) { const k = JSON.stringify(e); if (!seen.has(k)) { mem.autopayAudit.push(e); seen.add(k); } }
  if (mem.autopayAudit.length > 500) mem.autopayAudit = mem.autopayAudit.slice(-500);
  const aSeen = new Set(mem.alerts.map((e) => JSON.stringify(e)));
  for (const e of (j.alerts || [])) { const k = JSON.stringify(e); if (!aSeen.has(k)) { mem.alerts.push(e); aSeen.add(k); } }
  if (mem.alerts.length > 500) mem.alerts = mem.alerts.slice(-500);
}

function save() {
  if (!FILE) return;
  reloadMerge(); // never overwrite another process's writes with stale memory
  try {
    mkdirSync(STATE_DIR, { recursive: true, mode: 0o700 });
    const tmp = FILE + ".tmp";
    writeFileSync(tmp, JSON.stringify(mem, null, 2), { mode: 0o600 });
    renameSync(tmp, FILE);
  } catch { /* persistence is best-effort; in-memory state still works this session */ }
}

export const stateStore = {
  dir: STATE_DIR,
  reload: () => { load(); reloadMerge(); },
  getNegotiations() { load(); reloadMerge(); return mem.negotiations; },
  setNegotiation(o) { load(); const stamped = { ...o, _updated_at: Date.now() }; mem.negotiations[o.id] = stamped; save(); return stamped; },
  getWatch(key) { load(); return mem.watchBaselines[key] || null; },
  setWatch(key, v) { load(); mem.watchBaselines[key] = v; save(); },
  audit(entry) {
    load();
    mem.autopayAudit.push({ at: new Date().toISOString(), ...entry });
    if (mem.autopayAudit.length > 500) mem.autopayAudit = mem.autopayAudit.slice(-500);
    save();
  },
  auditList(limit = 50) { load(); reloadMerge(); return mem.autopayAudit.slice(-limit); },
  addAlert(entry) { load(); mem.alerts.push({ at: new Date().toISOString(), ...entry }); if (mem.alerts.length > 500) mem.alerts = mem.alerts.slice(-500); save(); },
  alertList(limit = 50) { load(); reloadMerge(); return mem.alerts.slice(-limit); },
  snapshot() { load(); reloadMerge(); return JSON.parse(JSON.stringify(mem)); },
  _resetForTests() { load(); mem.negotiations = {}; mem.watchBaselines = {}; mem.autopayAudit = []; mem.alerts = []; save(); },
};
// Serialize Sets for watch baselines at the aiFeatures boundary.
export function serializeWatch(w) {
  if (!w) return null;
  return { ...w, utxos: w.utxos instanceof Set ? [...w.utxos] : (w.utxos || []) };
}
export function deserializeWatch(w) {
  if (!w) return null;
  return { ...w, utxos: new Set(w.utxos || []) };
}
