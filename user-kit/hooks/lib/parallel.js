// Parallel tasks within a phase (agent-rules.json > parallelTasks; only for the projects listed).
// Ready task = in the open phase (the first phase whose gate is not ✓), status not ✓, not started and
// every dependency ✓. Plan and tracker are read from origin/main (what has really been merged).
// Tasks touching a shared file are chained by dependency in the plan, so tasks with disjoint
// dependencies can start together.
//
// Plan format (Docs/11): "### F<n>" phase headings, "#### T<nn>:" task headings, a
// "- **Bağımlılık:**" line per task and an optional "**Yürütme sırası:**" line per phase.
// Tracker format: table rows "| F<n> | ... | ... | <gate> |" and "| T<nn> | ... | <status> |".
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { fold } = require('./rules');
const H = require('./helper');

const TASK_ID = /\bT\d{2,3}[a-z]?\b/g;
const DEPENDENCY_PREFIX = '- **Bağımlılık:**';
const ORDER_PREFIX = '**Yürütme sırası:**';

function config(rules, input) {
  const p = rules && rules.parallelTasks;
  if (!p || p.enabled !== true) return null;
  const key = fold(H.projectKey(input));
  if (!(p.projects || []).some(x => fold(x) === key)) return null;
  return {
    cap: Number(p.cap) || 4,
    plan: p.plan || 'Docs/11_IMPLEMENTATION_PLAN.md',
    tracker: p.tracker || 'Docs/IMPLEMENTATION_STATUS.md',
    workerTags: (p.workerTags || ['yapim']).map(fold),
    requiredPrompt: (p.requiredPrompt || []).map(fold),
    lightValidationTags: (p.lightValidationTags || []).map(fold),
    listIdPrefix: p.listIdPrefix || 'impl',
    fetchEverySec: p.fetchEverySec === undefined ? 60 : Number(p.fetchEverySec),
  };
}

// Plan: phase order, each phase's tasks, their dependencies and the execution order.
function parsePlan(text) {
  const phases = [];
  let ph = null, task = null;
  for (const line of String(text).split('\n')) {
    let m;
    if ((m = /^### (F\d+)\b/.exec(line))) { ph = { id: m[1], tasks: {}, order: [] }; phases.push(ph); task = null; }
    else if (ph && (m = /^#### (T\d{2,3}[a-z]?):/.exec(line))) { task = m[1]; ph.tasks[task] = []; }
    else if (ph && task && line.startsWith(DEPENDENCY_PREFIX)) { ph.tasks[task] = line.slice(DEPENDENCY_PREFIX.length).match(TASK_ID) || []; }
    else if (ph && line.startsWith(ORDER_PREFIX)) { ph.order = line.match(TASK_ID) || []; }
  }
  return phases;
}

// Tracker: phase gate (4th column) and task status (3rd column).
function parseTracker(text) {
  const gates = {}, status = {};
  for (const line of String(text).split('\n')) {
    const c = line.split('|').map(s => s.trim());
    if (c.length < 5) continue;
    if (/^F\d+$/.test(c[1])) gates[c[1]] = c[4];
    else if (/^T\d{2,3}[a-z]?$/.test(c[1])) status[c[1]] = c[3];
  }
  return { gates, status };
}

// started: ids of started tasks (possibly not merged yet).
function compute(planText, trackerText, started = []) {
  const phases = parsePlan(planText);
  const { gates, status } = parseTracker(trackerText);
  const done = t => status[t] === '✓';
  // Gate cell "✓" or "✓ PASS" (the gate-check skill writes "✓ PASS").
  const ph = phases.find(p => !/^✓/.test(gates[p.id] || ''));
  if (!ph) return { phase: null, ready: [], running: [] };
  const ids = ph.order.length ? ph.order.filter(t => t in ph.tasks) : Object.keys(ph.tasks);
  for (const t of Object.keys(ph.tasks)) if (!ids.includes(t)) ids.push(t);
  const startedSet = new Set(started);
  const running = ids.filter(t => startedSet.has(t) && !done(t));
  // A ⛔ BLOCKED task is not ready (its owner resolves it); otherwise "start the ready task first" would lock.
  const ready = ids.filter(t => !done(t) && !String(status[t] || '').startsWith('⛔') && !startedSet.has(t) && ph.tasks[t].every(done));
  return { phase: ph.id, ready, running, tasks: ph.tasks };
}

function git(cwd, args, timeout = 15000) {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error('git ' + args.join(' ') + ': ' + (r.stderr || r.error || '').toString().trim());
  return r.stdout;
}

// Plan and tracker on origin/main; fetched at most every fetchEverySec (on error the local origin/main).
function readMain(cwd, cfg, stamp) {
  if (process.env.PARALLEL_PLAN && process.env.PARALLEL_TRACKER) {
    return { plan: fs.readFileSync(process.env.PARALLEL_PLAN, 'utf8'), tracker: fs.readFileSync(process.env.PARALLEL_TRACKER, 'utf8') };
  }
  let last = 0;
  try { last = Number(fs.readFileSync(stamp, 'utf8')) || 0; } catch (_) { /* first run */ }
  if (Date.now() - last > cfg.fetchEverySec * 1000) {
    try { git(cwd, ['fetch', '-q', 'origin', 'main']); fs.writeFileSync(stamp, String(Date.now())); } catch (_) { /* offline */ }
  }
  return { plan: git(cwd, ['show', 'origin/main:' + cfg.plan]), tracker: git(cwd, ['show', 'origin/main:' + cfg.tracker]) };
}

// The helper work list id; the parallel rules apply only while it starts with listIdPrefix.
function listId(rules) {
  try { return String(H.readWorkList(rules).list_id || ''); } catch (_) { return ''; }
}

function startedDir(rules, k) { return path.join(H.stateDir(rules), H.STATE_FILES.parallelDir, k.replace(/[^\w.-]/g, '_')); }

function listStarted(rules, k) {
  try { return fs.readdirSync(startedDir(rules, k)).filter(n => /\.json$/.test(n)).map(n => n.replace(/\.json$/, '')); } catch (_) { return []; }
}

function markStarted(rules, k, task, info) {
  const d = startedDir(rules, k);
  fs.mkdirSync(d, { recursive: true });
  try { fs.writeFileSync(path.join(d, task + '.json'), JSON.stringify({ at: new Date().toISOString(), ...info }), { flag: 'wx' }); } catch (_) { /* exists */ }
  try { fs.unlinkSync(path.join(d, task + H.STATE_FILES.waitingExt)); } catch (_) { /* none */ }
}

// Money task marker: a task opened with a [yapim-para] worker (continuation and fix workers included)
// gets <task>.money.
function markMoney(rules, k, task) {
  const d = startedDir(rules, k);
  fs.mkdirSync(d, { recursive: true });
  try { fs.writeFileSync(path.join(d, task + H.STATE_FILES.moneyExt), new Date().toISOString()); } catch (_) { /* silent */ }
}

function isMoney(rules, k, task) { return fs.existsSync(path.join(startedDir(rules, k), task + H.STATE_FILES.moneyExt)); }

function listWaiting(rules, k) {
  try { return fs.readdirSync(startedDir(rules, k)).filter(n => n.endsWith(H.STATE_FILES.waitingExt)).map(n => n.slice(0, -H.STATE_FILES.waitingExt.length)); } catch (_) { return []; }
}

// Open phase state: { k, phase, ready, running, waiting, free } or null (rule does not apply).
function state(rules, input, cfg) {
  const k = listId(rules);
  if (!k.startsWith(cfg.listIdPrefix)) return null;
  const { plan, tracker } = readMain(input.cwd || process.cwd(), cfg, path.join(H.stateDir(rules), H.STATE_FILES.parallelFetch));
  const r = compute(plan, tracker, listStarted(rules, k));
  // A waiting task (<task>.waiting: waits for another PR's merge) is not ready and holds no slot. The
  // marker is removed when the task starts, and drops by itself once the awaited task (the first other
  // task id inside the marker) is ✓ in the tracker.
  const status = parseTracker(tracker).status;
  const waiting = listWaiting(rules, k).filter(t => {
    let body = ''; try { body = fs.readFileSync(path.join(startedDir(rules, k), t + H.STATE_FILES.waitingExt), 'utf8'); } catch (_) { }
    const awaited = (body.match(TASK_ID) || []).find(x => x !== t);
    if (awaited && String(status[awaited] || '').includes('✓')) { try { fs.unlinkSync(path.join(startedDir(rules, k), t + H.STATE_FILES.waitingExt)); } catch (_) { } return false; }
    return true;
  });
  r.ready = r.ready.filter(t => !waiting.includes(t));
  return { k, ...r, waiting, free: Math.max(0, cfg.cap - r.running.length) };
}

module.exports = { config, parsePlan, parseTracker, compute, state, listId, listStarted, listWaiting, markStarted, markMoney, isMoney, startedDir, TASK_ID };
