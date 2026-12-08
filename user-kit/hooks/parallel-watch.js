// Parallel task watch (PostToolUse Agent). A cheap, sparse check instead of the helper polling by hand.
// Runs only when the helper's Agent call returns, at most every 10 minutes. No problem: SILENT (costs no
// tokens); problems: exit 2 with a short list for the helper. On any error silent.
// Looks for: a PR whose CI finished but no agent works on it, a PR conflicting with main, a PR head not
// pointing at its branch tip, a backlog item number added by two open PRs or already on main, a red main
// CI (external outage vs code error), a free slot with a ready task.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { loadRules, fold } = require('./lib/rules');
const H = require('./lib/helper');

const THROTTLE_MS = 10 * 60000;
const IDLE_MIN = 15;

function readInput(cb) {
  let s = ''; process.stdin.on('data', d => { s += d; }); process.stdin.on('end', () => { try { cb(JSON.parse(s || '{}')); } catch (_) { process.exit(0); } });
}

// run(cmd, args, cwd) -> stdout or null; injected so tests can stub git and gh.
function check(input, rules, run) {
  const p = rules.parallelTasks || {};
  const repo = p.repoDir, gh = p.repo;
  if (!repo || !gh) return [];
  const backlog = p.backlog || 'Docs/DEFERRED_BACKLOG.md';
  const backlogDir = backlog.replace(/\.md$/i, '') + '.d';
  const dir = H.subagentsDir(input);
  const now = Date.now(), mins = t => Math.round((now - t) / 60000);
  const live = [];
  for (const [id, m] of Object.entries(H.allMetas(dir))) {
    let mt = 0; try { mt = fs.statSync(path.join(dir, 'agent-' + id + '.jsonl')).mtimeMs; } catch (_) { }
    if (!m.finished && mins(mt) <= IDLE_MIN && id !== input.agent_id) live.push(String(m.description || ''));
  }
  const out = [];
  run('git', ['fetch', '-q', 'origin'], repo);
  let prs = [];
  try { prs = JSON.parse(run('gh', ['pr', 'list', '--repo', gh, '--json', 'number,headRefName,headRefOid,mergeable,statusCheckRollup'], repo) || '[]'); } catch (_) { return []; }
  const itemAdds = {};
  for (const pr of prs) {
    const task = (pr.headRefName.match(/T\d{2,3}[a-z]?/) || [''])[0];
    const working = task && live.some(d => d.includes(task));
    const checks = pr.statusCheckRollup || [];
    const done = checks.length && checks.every(c => c.status === 'COMPLETED');
    const bad = checks.some(c => /FAILURE|CANCELLED|TIMED_OUT/.test(String(c.conclusion)));
    const last = Math.max(0, ...checks.map(c => Date.parse(c.completedAt || 0) || 0));
    const label = '#' + pr.number + ' ' + task;
    if (!working && pr.mergeable === 'CONFLICTING') out.push(label + ': main ile cakisiyor, birlestirme iscisi yok');
    if (!working && done && last && mins(last) > IDLE_MIN) out.push(label + ': CI ' + (bad ? 'KIRMIZI' : 'yesil') + ' ' + mins(last) + ' dk once bitti, uzerinde ajan yok (' + (bad ? 'duzeltme iscisi' : 'dogrulama/merge') + ' bekliyor)');
    const ls = String(run('git', ['ls-remote', 'origin', 'refs/heads/' + pr.headRefName], repo) || '').split('\t')[0];
    if (ls && ls !== pr.headRefOid) out.push(label + ': PR head dal ucunu gostermiyor (kapat-ac)');
    // Backlog part files (<backlog>.d/) included; the item id is in the 1st or 2nd column.
    // A row changed in place (closing: - and + with the same id) is not a new addition.
    const diff = run('git', ['diff', 'origin/main...origin/' + pr.headRefName, '--', backlog, backlogDir], repo) || '';
    const plus = new Set(), minus = new Set();
    for (const m of diff.matchAll(/^([+-])\|(?:[^|\n]*\|)?\s*(D-\d+)\s*\|/gm)) (m[1] === '+' ? plus : minus).add(m[2]);
    for (const d of plus) if (!minus.has(d)) (itemAdds[d] = itemAdds[d] || []).push('#' + pr.number);
  }
  const main = (run('git', ['show', 'origin/main:' + backlog], repo) || '') + '\n' +
    (run('git', ['grep', '-h', '-e', 'D-', 'origin/main', '--', backlogDir], repo) || '');
  for (const [d, list] of Object.entries(itemAdds)) {
    if (list.length > 1) out.push('backlog ' + d + ' birden cok PR\'da (' + list.join(', ') + ')');
    else if (new RegExp('^\\|(?:[^|\\n]*\\|)?\\s*' + d + '\\s*\\|', 'm').test(main)) out.push('backlog ' + d + ' main\'de zaten var (' + list[0] + ')');
  }
  // Is main CI red? An external outage turning main and every PR red went unnoticed until the owner saw it.
  try {
    const r = JSON.parse(run('gh', ['run', 'list', '--repo', gh, '--branch', 'main', '--limit', '1', '--json', 'databaseId,status,conclusion,headSha'], repo) || '[]')[0];
    if (r && r.status === 'completed' && /failure|cancelled|timed_out/i.test(String(r.conclusion))) {
      out.push('main CI KIRMIZI (kosu ' + r.databaseId + ', ' + String(r.headSha).slice(0, 7) + '): `gh run view ' + r.databaseId + ' --log-failed` ile bak; ag/servis hatasiysa (5xx, zaman asimi) kod duzeltmesi acma, `gh run rerun ' + r.databaseId + ' --failed`; kod hatasiysa duzeltme iscisi');
    }
  } catch (_) { }
  try {
    const P = require('./lib/parallel');
    const cfg = P.config(rules, input), st = cfg && P.state(rules, input, cfg);
    if (st && st.free > 0 && st.ready.length) out.push('bos yer ' + st.free + ', hazir task baslatilmamis: ' + st.ready.slice(0, 4).join(', '));
  } catch (_) { }
  return out;
}

if (require.main === module) {
  readInput(input => {
    try {
      if (input.tool_name !== 'Agent' || !input.agent_id) process.exit(0);
      const rules = loadRules();
      if (!H.helperModeOn(rules, input)) process.exit(0);
      const p = rules.parallelTasks || {};
      if (!p.enabled || !(p.projects || []).some(x => fold(x) === fold(H.projectKey(input)))) process.exit(0);
      if (H.tagOf(H.readMeta(H.subagentsDir(input), input.agent_id)) !== H.helperTag(rules)) process.exit(0);
      const stamp = path.join(H.stateDir(rules), H.STATE_FILES.parallelWatch);
      let lastRun = 0; try { lastRun = fs.statSync(stamp).mtimeMs; } catch (_) { }
      if (Date.now() - lastRun < THROTTLE_MS) process.exit(0);
      fs.mkdirSync(path.dirname(stamp), { recursive: true });
      fs.writeFileSync(stamp, new Date().toISOString());
      const run = (cmd, args, cwd) => { const r = spawnSync(cmd, args, { encoding: 'utf8', cwd, timeout: 20000, maxBuffer: 5e7 }); return r.status === 0 ? r.stdout : null; };
      const out = check(input, rules, run);
      if (out.length) { process.stderr.write('PARALEL IZLEME — bu turda gider (~/.claude/helper/operating-rules.md > 4. Paralel task ve ajan gruplari):\n- ' + out.join('\n- ') + '\n'); process.exit(2); }
    } catch (_) { }
    process.exit(0);
  });
}

module.exports = { check };
