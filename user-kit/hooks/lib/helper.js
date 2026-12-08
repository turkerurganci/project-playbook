// Helper mode shared helpers. Single switch: agent-rules.json > helperMode.enabled.
// While the switch is off, or the session's project is not in helperMode.projects, no rule applies.
//
// State directory contract (helperMode.stateDir). STATE_FILES below is the single source of the file
// names; the file names, JSON fields and values are shared with the helper mode instructions
// (user-kit/helper/) and the kit README, and change together with them only:
//   work-list.json    { list_id, steps: [{ id, name, status: waiting|running|done, pr, repo, merge_sha, task_file }] }
//   stop-record.json  { reason: full|question|review|done, time, last_merge_sha, unfinished_work, next_step,
//                       task_file, question, summary }
//   progress.md       progress log written by the helper
//   dead-helpers.json helpers marked dead by the main session (tools/helper-dead.js)
//   parallel/<list_id>/<task>.json|.money|.waiting  started / money / waiting task markers
//   auto-merge/<pr>.json  marker written by an automatic merger, if one is used
//   .helper-lock, .stop-blocks.json, .check-since, .parallel-fetch, .parallel-watch  guard internals
const fs = require('fs');
const path = require('path');
const os = require('os');
const { fold, LOG } = require('./rules');

const STATE_FILES = {
  workList: 'work-list.json',
  stopRecord: 'stop-record.json',
  progressLog: 'progress.md',
  deadHelpers: 'dead-helpers.json',
  helperLock: '.helper-lock',
  stopBlocks: '.stop-blocks.json',
  checkSince: '.check-since',
  parallelFetch: '.parallel-fetch',
  parallelWatch: '.parallel-watch',
  parallelDir: 'parallel',
  moneyExt: '.money',
  waitingExt: '.waiting',
  autoMergeDir: 'auto-merge',
};

// Work list step status values and stop record reasons (agent-rules.json > helperMode.stopReasons
// defaults to STOP_REASONS).
const STEP_STATUS = { waiting: 'waiting', running: 'running', done: 'done' };
const STOP_REASONS = ['full', 'question', 'review', 'done'];

function subagentsDir(input) {
  if (process.env.AGENT_SUBAGENTS_DIR) return process.env.AGENT_SUBAGENTS_DIR;
  if (!input.transcript_path || !input.session_id) return null;
  return path.join(path.dirname(input.transcript_path), input.session_id, 'subagents');
}

// The session's project folder name under ~/.claude/projects; tests pass it as HELPER_PROJECT.
function projectKey(input) {
  if (process.env.HELPER_PROJECT) return process.env.HELPER_PROJECT;
  if (!input.transcript_path) return '';
  return path.basename(path.dirname(input.transcript_path));
}

// Switch on and this session's project in the list?
function helperModeOn(rules, input) {
  const h = rules && rules.helperMode;
  if (!h || h.enabled !== true) return false;
  const key = fold(projectKey(input));
  return (h.projects || []).some(p => fold(p) === key);
}

function helperTag(rules) { return fold((rules.helperMode && rules.helperMode.helperTag) || 'yonetici'); }

function stateDir(rules) {
  const d = (rules.helperMode && rules.helperMode.stateDir) || '~/.claude/helper-state/default';
  return d.replace(/^~(?=[\/\\])/, os.homedir());
}

function readMeta(dir, id) {
  if (!dir || !id) return null;
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'agent-' + id + '.meta.json'), 'utf8')); } catch (_) { return null; }
}

function tagOf(meta) {
  const m = /^\s*\[([^\]]+)\]/.exec(String((meta && meta.description) || ''));
  return m ? fold(m[1]).trim() : '';
}

function allMetas(dir) {
  const out = {};
  try {
    for (const n of fs.readdirSync(dir)) {
      if (!n.endsWith('.meta.json')) continue;
      const id = n.replace(/^agent-/, '').replace(/\.meta\.json$/, '');
      const m = readMeta(dir, id);
      if (m) out[id] = m;
    }
  } catch (_) { /* no directory */ }
  return out;
}

function mtimeMs(p) { try { return fs.statSync(p).mtimeMs; } catch (_) { return 0; } }

// Is the helper still running: not finished and its own transcript or a descendant's was written
// within staleMinutes. A helper that dies without a record (TaskStop, session closed) counts as dead
// after that time.
function liveHelpers(dir, rules, now = Date.now()) {
  const metas = allMetas(dir);
  const tag = helperTag(rules);
  const stale = (Number(rules.helperMode && rules.helperMode.staleMinutes) || 15) * 60000;
  const children = {};
  for (const [id, m] of Object.entries(metas)) {
    if (m.parentAgentId) (children[m.parentAgentId] = children[m.parentAgentId] || []).push(id);
  }
  const lastWrite = id => {
    let t = mtimeMs(path.join(dir, 'agent-' + id + '.jsonl'));
    for (const c of children[id] || []) t = Math.max(t, lastWrite(c));
    return t;
  };
  const dead = deadHelpers(rules);
  return Object.entries(metas)
    .filter(([id, m]) => tagOf(m) === tag && m.finished !== true && !dead.includes(id) && now - lastWrite(id) < stale)
    .map(([id]) => id);
}

// Helpers the main session stopped (TaskStop); written by tools/helper-dead.js so that a new helper
// can start without waiting for the stale period.
function deadHelpers(rules) {
  try { return JSON.parse(fs.readFileSync(path.join(stateDir(rules), STATE_FILES.deadHelpers), 'utf8')); } catch (_) { return []; }
}

// Lock for two [helper] calls in the same message: the meta file appears only after the hook runs.
const LOCK_MS = 30000;
function lockFresh(rules, now = Date.now()) {
  try { return now - Number(fs.readFileSync(path.join(stateDir(rules), STATE_FILES.helperLock), 'utf8')) < LOCK_MS; } catch (_) { return false; }
}
// Taken atomically (wx): false when a fresh lock exists; a stale lock is removed and retried.
function takeLock(rules, now = Date.now()) {
  const p = path.join(stateDir(rules), STATE_FILES.helperLock);
  try { fs.mkdirSync(stateDir(rules), { recursive: true }); } catch (_) { /* exists */ }
  for (let i = 0; i < 2; i++) {
    try { const fd = fs.openSync(p, 'wx'); fs.writeSync(fd, String(now)); fs.closeSync(fd); return true; } catch (e) {
      if (e.code !== 'EEXIST') return true; // lock cannot be written (permissions etc.): do not stop the work
      if (lockFresh(rules, now)) return false;
      try { fs.unlinkSync(p); } catch (_) { /* removed by someone else */ }
    }
  }
  return false;
}

// Time of the first line of the transcript (agent start); falls back to the file's creation time.
function startedAt(dir, id) {
  const p = path.join(dir, 'agent-' + id + '.jsonl');
  try {
    const fd = fs.openSync(p, 'r');
    const buf = Buffer.alloc(65536);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    fs.closeSync(fd);
    for (const line of buf.slice(0, n).toString('utf8').split('\n')) {
      const m = /"timestamp":"([^"]+)"/.exec(line);
      if (m) return Date.parse(m[1]);
    }
  } catch (_) { /* none */ }
  try { const st = fs.statSync(p); return st.birthtimeMs || st.mtimeMs; } catch (_) { return 0; }
}

// Per-step verifier cap. A warning after the fact did not stop a step from opening several times the
// cap, so the call itself is refused. Step: the open step of the helper work list (running, else the
// first waiting) so that a worker taking over after a context cap keeps the same counter. When the
// caller is not under a helper or no step is open, the counter belongs to the top-level agent (the
// worker, under a helper). The main session is not counted.
function ancestors(dir, id) {
  const chain = [];
  const seen = new Set();
  for (let cur = id; cur && !seen.has(cur);) {
    seen.add(cur);
    const m = readMeta(dir, cur);
    if (!m) break;
    chain.push({ id: cur, meta: m });
    cur = m.parentAgentId;
  }
  return chain;
}

function readWorkList(rules) {
  return JSON.parse(fs.readFileSync(path.join(stateDir(rules), STATE_FILES.workList), 'utf8'));
}

// Work list id ("list_id", e.g. a period or phase id) keeps equally named steps of different periods
// from sharing a counter.
function openStepInfo(rules) {
  try {
    const doc = readWorkList(rules);
    const list = doc.steps || [];
    const s = list.find(a => a.status === STEP_STATUS.running) || list.find(a => a.status === STEP_STATUS.waiting);
    const listId = typeof doc.list_id === 'string' ? doc.list_id.trim() : '';
    return s ? { id: String(s.id), listId } : { id: '', listId };
  } catch (_) { return { id: '', listId: '' }; }
}
function openStep(rules) { return openStepInfo(rules).id; }

// In the parallel task mode (parallelTasks.projects + list id with listIdPrefix) the single task id of
// the verifier description; otherwise ''. Loaded lazily because parallel.js requires this file.
function parallelTaskOf(input, rules, listId) {
  try {
    const P = require('./parallel');
    const cfg = P.config(rules, input);
    if (!cfg || !listId || !listId.startsWith(cfg.listIdPrefix)) return '';
    const ids = String((input.tool_input || {}).description || '').match(P.TASK_ID) || [];
    return new Set(ids).size === 1 ? ids[0] : '';
  } catch (_) { return ''; }
}

function verifierStepKey(input, rules) {
  const chain = ancestors(subagentsDir(input), input.agent_id);
  if (helperModeOn(rules, input)) {
    const hi = chain.findIndex(c => tagOf(c.meta) === helperTag(rules));
    if (hi >= 0) {
      // Key: 'step:<project>:<listId>:<step>' when the list has an id; without one the shorter form
      // 'step:<project>:<step>' (kept for lists without an id).
      const { id: step, listId } = openStepInfo(rules);
      // Parallel task mode: step = the verified task. A single open-step counter would collect every
      // task's verifiers and stop all verification before any task used its own share.
      const task = parallelTaskOf(input, rules, listId);
      if (task) return { key: 'step:' + projectKey(input) + ':' + listId + ':task:' + task, label: 'task ' + listId + '/' + task };
      if (step) return { key: 'step:' + projectKey(input) + ':' + (listId ? listId + ':' : '') + step, label: 'adim ' + (listId ? listId + '/' : '') + step };
      const worker = chain[Math.max(hi - 1, 0)].id;
      return { key: 'worker:' + input.session_id + ':' + worker, label: 'isci ' + worker };
    }
  }
  const top = chain.length ? chain[chain.length - 1].id : input.agent_id;
  return { key: 'root:' + input.session_id + ':' + top, label: 'ajan ' + top };
}

function verifierCounterPath() {
  return process.env.VERIFIER_COUNT_PATH || path.join(path.dirname(LOG), 'verifier-counter.json');
}

// Reads the counter under a lock; below the cap it increments and returns ok. Calls of the same message
// arrive before their meta files exist, so counting is done from the counter, not from meta files.
function takeVerifierSlot(key, max, now = Date.now()) {
  const p = verifierCounterPath();
  const lock = p + '.lock';
  try { fs.mkdirSync(path.dirname(p), { recursive: true }); } catch (_) { /* exists */ }
  let fd = null;
  for (let i = 0; i < 60 && fd === null; i++) {
    try { fd = fs.openSync(lock, 'wx'); } catch (e) {
      if (e.code !== 'EEXIST') break;
      try { if (now - fs.statSync(lock).mtimeMs > 10000) fs.unlinkSync(lock); } catch (_) { /* removed */ }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  try {
    let data = {};
    try { data = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (_) { /* none */ }
    const e = data[key] || { n: 0 };
    if (e.n >= max) return { ok: false, n: e.n };
    data[key] = { n: e.n + 1, t: new Date(now).toISOString() };
    for (const [k, v] of Object.entries(data)) if (now - Date.parse(v.t || 0) > 14 * 86400000) delete data[k];
    fs.writeFileSync(p, JSON.stringify(data, null, 1));
    return { ok: true, n: e.n + 1 };
  } catch (_) {
    return { ok: true, n: 0 }; // counter cannot be written: do not stop the work (merge-audit warns)
  } finally {
    if (fd !== null) { try { fs.closeSync(fd); fs.unlinkSync(lock); } catch (_) { /* none */ } }
  }
}

module.exports = { STATE_FILES, STEP_STATUS, STOP_REASONS, subagentsDir, projectKey, helperModeOn, helperTag, stateDir, readMeta, tagOf, allMetas, liveHelpers, startedAt, deadHelpers, lockFresh, takeLock, readWorkList, openStep, openStepInfo, verifierStepKey, takeVerifierSlot };
