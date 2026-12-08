// SubagentStop: the helper cannot finish without a stop record.
// Runs only while helperMode is on and the finishing agent is the helper. Checks:
// 1) <stateDir>/durma-kaydi.json was written after the helper started and is complete (neden,
//    son_merge_sha, yarim_is, siradaki_adim, gorev_dosyasi; the question text when neden is "soru").
// 2) <stateDir>/is-listesi.json exists; the PR of every step marked "bitti" is MERGED on GitHub.
// When something is missing the finish is blocked (decision: block) and the agent continues to write the
// record. After stopBlockMax (default 2) blocks of the same agent it is released and a WARNING is logged
// (no endless loop). When GitHub cannot be reached the MERGED check is skipped and a WARNING is logged.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { loadRules, log, readInput } = require('./lib/rules');
const H = require('./lib/helper');

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

const GH_BUFFER = 64 * 1024 * 1024;

// repo -> merged PR numbers; null = unreachable. Tests use HELPER_GH_STUB (a JSON file).
function mergedPrs(repo) {
  if (process.env.HELPER_GH_STUB) {
    try { const s = readJson(process.env.HELPER_GH_STUB); return s[repo] === undefined ? null : new Set(s[repo]); } catch (_) { return null; }
  }
  const r = spawnSync('gh', ['pr', 'list', '--repo', repo, '--state', 'merged', '--limit', '1000', '--json', 'number'],
    { encoding: 'utf8', timeout: 25000, maxBuffer: GH_BUFFER });
  if (r.status !== 0) return null;
  try { return new Set(JSON.parse(r.stdout).map(p => Number(p.number))); } catch (_) { return null; }
}

// Looks one PR up when it is missing from the list (list limit exceeded). null = unreachable.
function prMerged(repo, pr) {
  if (process.env.HELPER_GH_STUB) return false;
  const r = spawnSync('gh', ['pr', 'view', String(pr), '--repo', repo, '--json', 'state'], { encoding: 'utf8', timeout: 10000, maxBuffer: GH_BUFFER });
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout).state === 'MERGED'; } catch (_) { return null; }
}

function check(rules, dir, agentId) {
  const errors = [], warnings = [];
  const sd = H.stateDir(rules);
  const rec = path.join(sd, H.STATE_FILES.stopRecord);
  const reasons = (rules.helperMode && rules.helperMode.stopReasons) || ['dolu', 'soru', 'inceleme', 'bitti'];
  const started = H.startedAt(dir, agentId);
  let d = null;
  if (!fs.existsSync(rec)) errors.push('durma kaydi yok: ' + rec);
  else if (started && fs.statSync(rec).mtimeMs < started - 1000) errors.push('durma kaydi bu yardimci baslamadan once yazilmis (eski kayit): yeniden yaz');
  else {
    try { d = readJson(rec); } catch (e) { errors.push('durma kaydi JSON degil: ' + e.message); }
  }
  if (d) {
    if (!reasons.includes(d.neden)) errors.push('neden su degerlerden biri olmali: ' + reasons.join('/'));
    if (typeof d.son_merge_sha !== 'string') errors.push('son_merge_sha alani yok (merge yoksa "")');
    if (!('yarim_is' in d)) errors.push('yarim_is alani yok (dal/PR/CI; yarim is yoksa null)');
    if (d.neden !== 'bitti' && !String(d.siradaki_adim || '').trim()) errors.push('siradaki_adim bos');
    if (d.neden === 'soru' && !String(d.soru || '').trim()) errors.push('neden "soru" ama soru metni yok');
    if (d.neden !== 'bitti' && !String(d.gorev_dosyasi || '').trim()) errors.push('gorev_dosyasi bos (sonraki yardimci hangi gorevle devam edecek)');
  }
  const list = path.join(sd, H.STATE_FILES.workList);
  let steps = null;
  if (!fs.existsSync(list)) errors.push('is listesi yok: ' + list);
  else {
    try { steps = readJson(list).adimlar; } catch (e) { errors.push('is listesi JSON degil: ' + e.message); }
    if (steps && !Array.isArray(steps)) { errors.push('is listesinde "adimlar" dizisi yok'); steps = null; }
  }
  if (steps) {
    const cache = {};
    for (const s of steps.filter(x => x && x.durum === 'bitti')) {
      if (!s.pr || !s.repo) { errors.push('"bitti" adim ' + (s.id || '?') + ' PR numarasi ve repo tasimali'); continue; }
      if (!(s.repo in cache)) cache[s.repo] = mergedPrs(s.repo);
      if (cache[s.repo] === null) { warnings.push('GitHub\'a ulasilamadi, MERGED denetimi atlandi: ' + s.repo); continue; }
      if (!cache[s.repo].has(Number(s.pr)) && prMerged(s.repo, s.pr) !== true) errors.push('"bitti" adim ' + (s.id || '?') + ' icin PR #' + s.pr + ' MERGED degil — adim ancak merge edilince bitti');
    }
  }
  return { errors, warnings: [...new Set(warnings)] };
}

function bumpBlocks(rules, agentId) {
  const p = path.join(H.stateDir(rules), H.STATE_FILES.stopBlocks);
  let s = {};
  try { s = readJson(p); } catch (_) { /* none */ }
  s[agentId] = (s[agentId] || 0) + 1;
  try { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(s)); } catch (_) { /* not written */ }
  return s[agentId];
}

function evaluate(input, rules) {
  if (!H.helperModeOn(rules, input) || !input.agent_id) return { action: 'allow' };
  const dir = H.subagentsDir(input);
  if (H.tagOf(H.readMeta(dir, input.agent_id)) !== H.helperTag(rules)) return { action: 'allow' };
  const r = check(rules, dir, input.agent_id);
  if (!r.errors.length) return { action: 'allow', warnings: r.warnings };
  const max = Number(rules.helperMode.stopBlockMax) || 2;
  const n = bumpBlocks(rules, input.agent_id);
  if (n > max) return { action: 'release', errors: r.errors, warnings: r.warnings };
  return { action: 'block', errors: r.errors, warnings: r.warnings, n, max };
}

if (require.main === module) {
  readInput(input => {
    let r, rules;
    try { rules = loadRules(); r = evaluate(input, rules); } catch (e) {
      log([new Date().toISOString(), 'UYARI', input.session_id, input.cwd, 'SubagentStop', '-', '-', '-', 'helper-stop-guard', input.agent_id ? 'agent=' + input.agent_id : '', 'bekci hatasi: ' + e.message]);
      process.exit(0);
    }
    const base = [new Date().toISOString()];
    const tail = [input.session_id, input.cwd, 'SubagentStop', '-', '-', '-', 'yardimci bitisi', 'agent=' + input.agent_id];
    for (const w of r.warnings || []) log([...base, 'UYARI', ...tail, w]);
    if (r.action === 'block') {
      log([...base, 'DENY', ...tail, 'durma kaydi/is listesi eksik (' + r.n + '/' + r.max + '): ' + r.errors.join('; ')]);
      process.stdout.write(JSON.stringify({ decision: 'block', reason:
        'Yardimci duzeni: bitmeden once durma kaydini ve is listesini tamamla (' + H.stateDir(rules) + '): ' + r.errors.join('; ') +
        '. Sonra bitir. (Engel ' + r.n + '/' + r.max + ')' }));
    } else if (r.action === 'release') {
      log([...base, 'UYARI', ...tail, 'durma kaydi eksikken birakildi (engel siniri doldu): ' + r.errors.join('; ')]);
    }
    process.exit(0);
  }, () => process.exit(0));
}

module.exports = { evaluate, check };
