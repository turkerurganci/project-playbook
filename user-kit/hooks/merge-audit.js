// PostToolUse / PostToolUseFailure (Bash | PowerShell): when `gh pr merge` runs, this session's sub-agent
// calls are summarised from ~/.claude/logs/subagent-calls.log and put into the context: tag, model,
// effort, refused (DENY) calls and sub-agent transcript sizes. The manager writes the summary into the
// cost log.
// Token use is measured from the transcript files, not from what agents report: at every merge the
// session's real consumption (per model and per step) is measured, appended to
// ~/.claude/logs/token-usage.log, and cap overruns (verifiers per step, sub-agent context cap) are reported
// as warnings.
// In helper mode it also writes MERGE records (helper-check.js compares them with GitHub) and, after a
// successful merge, fast-forwards the local main of parallelTasks.repoDir.
const fs = require('fs');
const path = require('path');
const { addContext, readInput, loadRules, fold, log, LOG } = require('./lib/rules');
const { helperModeOn } = require('./lib/helper');
const { mergeHit, parseMerge, parseMerges } = require('./lib/merge-detect');

const USAGE_LOG = process.env.TOKEN_USAGE_LOG || path.join(path.dirname(LOG), 'token-usage.log');
const M = n => (n / 1e6).toFixed(1);

// Usage of one transcript: model -> {calls, read, write, out, input}, largest context.
function usageOf(file) {
  const byModel = {};
  const seen = new Set();
  let maxCtx = 0;
  let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch (_) { return { byModel, maxCtx }; }
  for (const line of text.split('\n')) {
    if (!line.includes('"usage"')) continue;
    let o; try { o = JSON.parse(line); } catch (_) { continue; }
    const m = o.message;
    if (!m || !m.usage || !m.model || m.model === '<synthetic>') continue;
    const key = (m.id || '') + '|' + (o.requestId || '');
    if (m.id && seen.has(key)) continue;
    seen.add(key);
    const u = m.usage;
    const a = byModel[m.model] || (byModel[m.model] = { calls: 0, read: 0, write: 0, out: 0, input: 0 });
    a.calls++; a.read += u.cache_read_input_tokens || 0; a.write += u.cache_creation_input_tokens || 0;
    a.out += u.output_tokens || 0; a.input += u.input_tokens || 0;
    const ctx = (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.input_tokens || 0);
    if (ctx > maxCtx) maxCtx = ctx;
  }
  return { byModel, maxCtx };
}
const sumAll = byModel => Object.values(byModel).reduce((t, a) => {
  t.calls += a.calls; t.read += a.read; t.write += a.write; t.out += a.out; t.input += a.input; return t;
}, { calls: 0, read: 0, write: 0, out: 0, input: 0 });
const fresh = a => a.write + a.out + a.input;
const processed = a => a.read + a.write + a.out + a.input;

function tokenReport(input, rules) {
  if (!input.transcript_path) return '';
  const sid = input.session_id;
  const dir = process.env.AGENT_SUBAGENTS_DIR || path.join(path.dirname(input.transcript_path), sid, 'subagents');
  const r = rules || {};
  const cap = Number(r.subagentContextCapTokens) || 400000;
  const verifierWarn = Number(r.verifierWarnPerStep) || 20;
  const validationTags = (r.validationTags || ['dogrulama', 'yeniden-dogrulama']).map(fold);

  const models = {};
  const addTo = (byModel) => { for (const [k, a] of Object.entries(byModel)) {
    const t = models[k] || (models[k] = { calls: 0, read: 0, write: 0, out: 0, input: 0 });
    t.calls += a.calls; t.read += a.read; t.write += a.write; t.out += a.out; t.input += a.input; } };
  addTo(usageOf(input.transcript_path).byModel);

  const agents = {};
  try {
    for (const n of fs.readdirSync(dir)) {
      if (!n.endsWith('.meta.json')) continue;
      const id = n.replace(/^agent-/, '').replace(/\.meta\.json$/, '');
      let meta = {}; try { meta = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch (_) { /* none */ }
      agents[id] = { meta, u: usageOf(path.join(dir, 'agent-' + id + '.jsonl')) };
      addTo(agents[id].u.byModel);
    }
  } catch (_) { /* no sub-agents */ }

  // Step = the top-level agent; in helper mode the worker under the helper (otherwise everything under
  // the helper looks like a single step and the verifier warning is always on).
  const htag = (r.helperMode && r.helperMode.helperTag) || 'yonetici';
  const tagOf = id => { const m = /^\s*\[([^\]]+)\]/.exec(String((agents[id] && agents[id].meta.description) || '')); return m ? fold(m[1]).trim() : ''; };
  const rootOf = id => {
    const chain = [id];
    for (let i = 0; i < 10 && agents[chain[chain.length - 1]] && agents[agents[chain[chain.length - 1]].meta.parentAgentId]; i++) chain.push(agents[chain[chain.length - 1]].meta.parentAgentId);
    const top = chain[chain.length - 1];
    return chain.length >= 2 && tagOf(top) === fold(htag) ? chain[chain.length - 2] : top;
  };
  const steps = {};
  const warnings = [];
  for (const [id, a] of Object.entries(agents)) {
    const root = rootOf(id);
    const s = steps[root] || (steps[root] = { tot: { calls: 0, read: 0, write: 0, out: 0, input: 0 }, verifiers: 0 });
    const t = sumAll(a.u.byModel);
    for (const k of Object.keys(s.tot)) s.tot[k] += t[k];
    if (id !== root && validationTags.includes(tagOf(id))) s.verifiers++;
    // Per-tag cap (tagContextCaps).
    const capOf = Number(((r.tagContextCaps || {})[tagOf(id)])) || cap;
    if (a.u.maxCtx > capOf * 1.1) warnings.push('baglam siniri asildi: ' + (a.meta.description || id) + ' (' + Math.round(a.u.maxCtx / 1000) + 'k)');
  }
  for (const [id, s] of Object.entries(steps)) {
    if (s.verifiers > verifierWarn) warnings.push('adimda ' + s.verifiers + ' dogrulayici (> ' + verifierWarn + '; toplu dogrulama kurali?): ' + (agents[id].meta.description || id));
  }

  const total = sumAll(models);
  const modelLine = Object.entries(models).map(([k, a]) => k.replace(/^claude-/, '') + ' ' + M(processed(a)) + 'M islenen / ' + M(fresh(a)) + 'M yeni').join(', ');
  const top = Object.entries(steps).sort((x, y) => processed(y[1].tot) - processed(x[1].tot)).slice(0, 5)
    .map(([id, s]) => '  ' + (agents[id].meta.description || id) + ' — ' + M(processed(s.tot)) + 'M islenen, ' + M(fresh(s.tot)) + 'M yeni' + (s.verifiers ? ', ' + s.verifiers + ' dogrulayici' : ''));

  try {
    fs.mkdirSync(path.dirname(USAGE_LOG), { recursive: true });
    fs.appendFileSync(USAGE_LOG, [new Date().toISOString(), sid, input.cwd || '', M(processed(total)), M(fresh(total)), total.calls, modelLine, warnings.length].join('\t') + '\n', 'utf8');
  } catch (_) { /* the summary is given even when the log cannot be written */ }

  return 'BELIRTEC OLCUMU (kayit dosyalarindan; oturum toplami): islenen ' + M(processed(total)) + 'M (yeniden okuma ' + M(total.read) + 'M), yeni ' + M(fresh(total)) + 'M, ' + total.calls + ' cagri.\n' +
    'Model: ' + (modelLine || '-') + '\n' +
    (top.length ? 'En cok tuketen adimlar:\n' + top.join('\n') + '\n' : '') +
    (warnings.length ? 'UYARI (sahibe bildir):\n' + warnings.map(w => '  ' + w).join('\n') + '\n' : 'Sinir asimi yok.\n');
}

function summarize(input, rules) {
  const sid = input.session_id;
  let lines = [];
  try { lines = fs.readFileSync(LOG, 'utf8').split(/\r?\n/).filter(Boolean); } catch (_) { /* none */ }
  const mine = lines.map(l => l.split('\t')).filter(f => f[2] === sid);
  const agents = mine.filter(f => f[4] !== 'SendMessage' && f[4] !== 'Bash' && f[4] !== 'PowerShell' && f[4] !== 'Read' && !/^mcp__/.test(f[4] || ''));
  const denies = mine.filter(f => f[1] === 'DENY');
  const guardWarns = mine.filter(f => f[1] === 'UYARI');
  // A call the model guard allowed but another guard (helper-guard) refused does not count as allowed.
  const allowed = agents.filter(f => f[1] === 'ALLOW' && !denies.some(d => d[4] === 'Agent' && d[8] === f[8] && Math.abs(Date.parse(d[0]) - Date.parse(f[0])) < 5000));
  const byTag = {};
  for (const f of allowed) {
    const k = (f[7] || '-') + ' ' + f[5] + '/' + f[6];
    byTag[k] = (byTag[k] || 0) + 1;
  }
  let tokens = '';
  try { tokens = tokenReport(input, rules); } catch (e) { tokens = 'BELIRTEC OLCUMU yapilamadi: ' + e.message + '\n'; }
  return 'MERGE DENETIMI (bu oturum): izinli alt ajan ' + allowed.length + ', engellenen cagri ' + denies.length + '.\n' +
    'Etiket model/effort dagilimi: ' + (Object.entries(byTag).map(([k, v]) => k + ' x' + v).join(', ') || '-') + '\n' +
    (denies.length ? 'Engellenenler:\n' + denies.slice(-10).map(f => '  ' + f[0] + ' ' + f[4] + ' ' + (f[8] || '') + ' — ' + (f[10] || '')).join('\n') + '\n' : '') +
    (guardWarns.length ? 'UYARI (bekci; sahibe bildir):\n' + guardWarns.slice(-10).map(f => '  ' + f[0] + ' ' + f[4] + ' ' + (f[9] || '') + ' — ' + (f[10] || '')).join('\n') + '\n' : '') +
    tokens +
    'Bu ozeti maliyet gunlugune isle; UYARI ya da kural disi bir sey varsa sahibe bildir.';
}

// After a successful merge the local main of repoDir is fast-forwarded (done by hand it was forgotten and
// later pushes hit the git guard on a stale main). When main is checked out in repoDir, `fetch main:main`
// is refused, so fetch + `merge --ff-only` is used; otherwise `fetch origin main:main`. Both only
// fast-forward; git refuses anything else (safe, silent).
function forwardMain(repoDir) {
  try {
    const cp = require('child_process');
    const cur = String(cp.spawnSync('git', ['-C', repoDir, 'branch', '--show-current'], { encoding: 'utf8', timeout: 4000 }).stdout || '').trim();
    if (cur === 'main') {
      const f = cp.spawnSync('git', ['-C', repoDir, 'fetch', '-q', 'origin', 'main'], { timeout: 8000 });
      if (f.status === 0) cp.spawnSync('git', ['-C', repoDir, 'merge', '--ff-only', '-q', 'origin/main'], { timeout: 6000 });
    } else {
      cp.spawnSync('git', ['-C', repoDir, 'fetch', '-q', 'origin', 'main:main'], { timeout: 8000 });
    }
  } catch (_) { /* silent */ }
}

if (require.main === module) {
  readInput(input => {
    const tool = input.tool_name || '';
    const cmd = String((input.tool_input || {}).command || '');
    let rules = null;
    try { rules = loadRules(); } catch (_) { /* defaults */ }
    // Helper mode: a sub-agent command the harness moved to the background is logged as UYARI, every merge
    // command as MERGE with its caller; tools/helper-check.js audits both at handover.
    try {
      if (rules && helperModeOn(rules, input)) {
        // Only the harness's own notice line (at line start) or the structured field; text appearing in the
        // output (a grep result) does not count.
        const resp = input.tool_response || {};
        const respText = typeof resp === 'string' ? resp : [resp.stdout, resp.output, resp.content, resp.result].filter(x => typeof x === 'string').join('\n');
        if (input.agent_id && (resp.backgroundTaskId || /(?:^|\n)Command was moved to the background \(ID: [A-Za-z0-9_-]+\) after running for \d+s/.test(respText))) {
          log([new Date().toISOString(), 'UYARI', input.session_id, input.cwd, tool, '-', '-', '-', cmd.slice(0, 160), 'agent=' + input.agent_id, 'komut harness tarafindan arka plana alindi (on plan beklemesi bozuldu)']);
        }
        // The MERGE record follows the guard's detection (quoted text, grep, commit message do not count);
        // a failed command is recorded as MERGE-FAILED. On an already merged PR gh may warn and exit 0:
        // MERGE-ALREADY is not a record.
        if ((tool === 'Bash' || tool === 'PowerShell') && mergeHit(cmd, input.cwd)) {
          let pms = parseMerges(cmd);
          if (!pms.length) pms = parseMerges(cmd, true);
          if (!pms.length) pms = [{ pr: (/\/pulls\/(\d+)\/merge\b/.exec(cmd) || [])[1] || '', repo: '' }];
          const failed = input.hook_event_name === 'PostToolUseFailure';
          const already = /already merged|was already merged|is already merged/i.test(respText + JSON.stringify(resp));
          const kind = already ? 'MERGE-ALREADY' : failed ? 'MERGE-FAILED' : 'MERGE';
          for (const pm of pms) {
            log([new Date().toISOString(), kind, input.session_id, input.cwd, tool, '-', '-', '-', cmd.slice(0, 160), input.agent_id ? 'agent=' + input.agent_id : 'main', 'pr=' + pm.pr + (pm.repo ? ' repo=' + pm.repo : '')]);
          }
          const repoDir = rules.parallelTasks && rules.parallelTasks.repoDir;
          if (kind === 'MERGE' && repoDir) forwardMain(repoDir);
        }
      }
    } catch (_) { /* the audit goes on even when the log cannot be written */ }
    if ((tool === 'Bash' || tool === 'PowerShell') && parseMerge(cmd)) {
      // When the end of the command line fails, PostToolUseFailure arrives instead of PostToolUse; measure in both.
      addContext(input.hook_event_name === 'PostToolUseFailure' ? 'PostToolUseFailure' : 'PostToolUse', summarize(input, rules));
    }
    process.exit(0);
  }, () => process.exit(0));
}

module.exports = { summarize, tokenReport, usageOf, forwardMain };
