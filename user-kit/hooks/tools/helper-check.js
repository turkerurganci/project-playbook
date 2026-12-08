// Check the main session runs at every helper handover.
// Usage: node helper-check.js --session <session-id> [--since <ISO>] [--project <project folder name>]
// The only file it writes: on the first run it stores the audit start in the state directory as
// `.check-since` (fixed for the period; later runs use it even without --since). To write nothing,
// set HELPER_CHECK_NO_STORE=1 (independent validators run it this way).
// Looks at: is the stop record complete · work list vs GitHub (done = MERGED) · open PRs (unfinished work)
// · guard refusals and warnings · context cap overruns · second line of defence: does every PR merged
// since --since (repo + number) have a successful MERGE record of the helper or the main session with a
// matching time, across all sessions of the project (works in a new main session too).
// The last line is a one-line summary; on SORUN no new helper is opened and the owner is told.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');
const HOOKS = path.join(__dirname, '..');
const { loadRules, LOG } = require(path.join(HOOKS, 'lib', 'rules.js'));
const H = require(path.join(HOOKS, 'lib', 'helper.js'));
const { check } = require(path.join(HOOKS, 'helper-stop-guard.js'));
const { usageOf } = require(path.join(HOOKS, 'merge-audit.js'));

const args = process.argv.slice(2);
const arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const rules = loadRules();
const project = arg('--project') || ((rules.helperMode && rules.helperMode.projects) || [])[0];
if (!project) { console.log('proje yok: --project ver ya da agent-rules.json > helperMode.projects doldur'); process.exit(1); }
const pdir = path.join(process.env.HELPER_PROJECTS_DIR || path.join(os.homedir(), '.claude', 'projects'), project);
let sid = arg('--session');
if (!sid) {
  sid = fs.readdirSync(pdir).filter(n => n.endsWith('.jsonl'))
    .map(n => ({ n, t: fs.statSync(path.join(pdir, n)).mtimeMs })).sort((a, b) => b.t - a.t)[0].n.replace(/\.jsonl$/, '');
  console.log('UYARI: --session verilmedi, en son oturum secildi (' + sid + ')');
}
const dir = path.join(pdir, sid, 'subagents');
const metas = H.allMetas(dir);
const htag = H.helperTag(rules);
const live = H.liveHelpers(dir, rules);
const dead = H.deadHelpers(rules);
const helpers = Object.entries(metas).filter(([, m]) => H.tagOf(m) === htag)
  .map(([id, m]) => ({ id, m, start: H.startedAt(dir, id) })).sort((a, b) => a.start - b.start);
const stateOf = h => h.m.finished ? 'bitti' : dead.includes(h.id) ? 'olu (isaretli)' : live.includes(h.id) ? 'calisiyor' : 'sessiz/bayat';
const problems = [];
const out = [];
out.push('Oturum ' + sid + ' · durum dizini ' + H.stateDir(rules) + ' · dugme ' + (rules.helperMode && rules.helperMode.enabled ? 'ACIK' : 'KAPALI'));
out.push('Yardimcilar (' + helpers.length + '): ' + helpers.map(h => h.m.description + ' [' + stateOf(h) + ']').join(' | '));
const last = helpers[helpers.length - 1];
// The stop record is always checked; without a helper the "written after this helper" check is skipped.
// When the last helper is marked dead (session closed / killed) it could not write the record: the
// record is checked against the last helper that is not dead.
const ref = last && dead.includes(last.id) ? [...helpers].reverse().find(h => !dead.includes(h.id)) : last;
if (ref !== last) out.push('UYARI: son yardimci olu isaretli; durma kaydi ondan onceki yardimcinin. Yeni yardimci olu yardimcinin baslattigi isleri ilerleme notundan ve acik ajan/PR durumundan toplamali.');
const r = check(rules, dir, ref ? ref.id : '__none__');
if (r.errors.length) problems.push('durma kaydi/is listesi: ' + r.errors.join('; '));
for (const w of r.warnings) out.push('UYARI: ' + w);
let rec = null; try { rec = JSON.parse(fs.readFileSync(path.join(H.stateDir(rules), H.STATE_FILES.stopRecord), 'utf8')); } catch (_) { /* none */ }
if (rec) out.push('Durma kaydi: reason=' + rec.reason + ' · next_step=' + (rec.next_step || '-') + ' · last_merge_sha=' + (rec.last_merge_sha || '-') + (rec.question ? ' · SORU: ' + rec.question : ''));
if (live.length) problems.push('calisan yardimci var: ' + live.join(', '));

let steps = [];
try { steps = H.readWorkList(rules).steps || []; } catch (_) { /* none */ }
out.push('Is listesi: ' + steps.map(s => s.id + '=' + s.status + (s.pr ? '#' + s.pr : '')).join(', '));
// Repositories from the rule file (helperMode.repos) and the work list; when both are empty the merge
// audit cannot run, which is a problem.
const repos = [...new Set([...((rules.helperMode && rules.helperMode.repos) || []), ...steps.map(s => s.repo).filter(Boolean)])];
if (!repos.length) problems.push('denetlenecek depo yok (helperMode.repos ve is listesi bos): merge denetimi yapilamadi');
// Tests use HELPER_GH_LIST_STUB: {"<repo>|open": [...], "<repo>|merged": [...]} (gh pr list output).
const gh = a => {
  if (process.env.HELPER_GH_LIST_STUB) {
    const s = JSON.parse(fs.readFileSync(process.env.HELPER_GH_LIST_STUB, 'utf8'));
    const key = a[a.indexOf('--repo') + 1] + '|' + a[a.indexOf('--state') + 1];
    return { status: 0, stdout: JSON.stringify(s[key] || []) };
  }
  return spawnSync('gh', a, { encoding: 'utf8', timeout: 20000, maxBuffer: 64 * 1024 * 1024 });
};
for (const repo of repos) {
  const g = gh(['pr', 'list', '--repo', repo, '--state', 'open', '--json', 'number,headRefName']);
  let open = null; try { open = JSON.parse(g.stdout).map(p => '#' + p.number + ' ' + p.headRefName); } catch (_) { /* unreadable */ }
  out.push('Acik PR (' + repo + '): ' + (open === null ? 'okunamadi' : open.length ? open.join(', ') + ' (yarim is: yeni yardimci bunlari kaldigi yer olarak ele almali)' : 'yok'));
}

let lines = [];
try { lines = fs.readFileSync(LOG, 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split('\t')); } catch (_) { /* none */ }
// Second line of defence: MERGE records of the project's sessions. The caller's role comes from its own
// session's meta files. The audit start is stored in the state directory: the first --since is written and
// later runs (a new chat included) audit from the same point without --since.
const sinceFile = path.join(H.stateDir(rules), H.STATE_FILES.checkSince);
let stored = 0; try { stored = Date.parse(fs.readFileSync(sinceFile, 'utf8').trim()) || 0; } catch (_) { /* none */ }
const since = arg('--since') ? Date.parse(arg('--since')) : (stored || (helpers[0] ? helpers[0].start : 0));
if (since && !stored && !process.env.HELPER_CHECK_NO_STORE) {
  try { fs.mkdirSync(path.dirname(sinceFile), { recursive: true }); fs.writeFileSync(sinceFile, new Date(since).toISOString()); } catch (_) { /* not written */ }
}
if (!since) problems.push('merge denetimi yapilmadi: --since yok ve durum dizininde kayitli baslangic yok');
if (since) {
  const projSessions = new Set(fs.readdirSync(pdir).filter(n => n.endsWith('.jsonl')).map(n => n.replace(/\.jsonl$/, '')));
  const metaCache = {};
  const roleOf = f => {
    if (f[9] === 'main') return 'main';
    const id = String(f[9] || '').replace(/^agent=/, '');
    const md = metaCache[f[2]] || (metaCache[f[2]] = H.allMetas(path.join(pdir, f[2], 'subagents')));
    return H.tagOf(md[id]) === htag ? 'helper' : 'worker';
  };
  const merges = lines.filter(f => /^MERGE/.test(f[1] || '') && projSessions.has(f[2]) && Date.parse(f[0]) >= since - 1000);
  for (const f of merges.filter(x => x[1] === 'MERGE' && roleOf(x) === 'worker')) problems.push('yardimci olmayan ajan merge calistirdi: ' + f[9] + ' — ' + f[8]);
  // A late merge command on a PR an automatic merger already merged is a harmless race when its marker exists.
  const autoMerged = pr => { try { return fs.existsSync(path.join(H.stateDir(rules), H.STATE_FILES.autoMergeDir, pr + '.json')); } catch (_) { return false; } };
  for (const f of merges.filter(x => x[1] === 'MERGE-ALREADY')) {
    const pr = (String(f[10]).match(/pr=(\d+)/) || [])[1];
    if (pr && autoMerged(pr)) out.push('Bilgi: #' + pr + ' otomatik birlestiricinin merge ettigi PR; ' + f[9] + ' gec kalan merge komutu (yaris, zararsiz).');
    else problems.push('zaten merge edilmis PR\'a merge komutu (' + f[9] + ', ' + f[10] + '): PR\'i kim merge etti?');
  }
  const recOf = f => ({ who: f[9], pr: (/pr=(\d+)/.exec(f[10] || '') || [])[1], repo: (/repo=(\S+)/.exec(f[10] || '') || [])[1] || '', t: Date.parse(f[0]) });
  const starts = merges.filter(f => f[1] === 'MERGE-START' && roleOf(f) !== 'worker').map(recOf);
  const ends = merges.filter(f => f[1] === 'MERGE' && roleOf(f) !== 'worker').map(recOf);
  // Record: a START and a successful MERGE record of the same caller for the same PR, with GitHub's mergedAt
  // between them (15 s clock skew allowance). A merge command run later cannot cover a merge made earlier.
  const SKEW = 15000; // clock skew allowance; workers run in the foreground, so no covering risk
  const ok = ends.map(e => {
    const s = starts.filter(x => x.who === e.who && x.pr === e.pr && x.t <= e.t + SKEW).sort((a, b) => b.t - a.t)[0];
    return s ? { pr: e.pr, repo: e.repo || s.repo, from: s.t - SKEW, to: e.t + SKEW } : null;
  }).filter(Boolean);
  for (const repo of repos) {
    const g = gh(['pr', 'list', '--repo', repo, '--state', 'merged', '--limit', '200', '--json', 'number,mergedAt']);
    let merged = null; try { merged = JSON.parse(g.stdout).filter(p => Date.parse(p.mergedAt) >= since); } catch (_) { /* unreadable */ }
    if (merged === null) { out.push('UYARI: merge listesi okunamadi (' + repo + ')'); continue; }
    const missing = merged.filter(p => !ok.some(k => k.pr === String(p.number) && (!k.repo || k.repo.toLowerCase() === repo.toLowerCase()) &&
      Date.parse(p.mergedAt) >= k.from && Date.parse(p.mergedAt) <= k.to));
    if (missing.length) problems.push('yardimci/ana oturum kaydi olmayan merge (' + repo + '): ' + missing.map(p => '#' + p.number).join(', '));
    out.push('Merge kaydi ↔ GitHub (' + repo + ', ' + new Date(since).toISOString() + "'den beri): " + merged.length + ' merge, ' + (merged.length - missing.length) + ' kayitli');
  }
}

const mine = lines.filter(f => f[2] === sid && Date.parse(f[0]) >= (since || 0) - 1000);
const ev = mine.filter(f => f[1] === 'DENY' || f[1] === 'UYARI');
out.push('Bekci kayitlari (' + (since ? new Date(since).toISOString() : 'oturum basi') + "'den beri): " + ev.length + (ev.length ? '' : ' (yok)'));
for (const f of ev.slice(-15)) out.push('  ' + f[0] + ' ' + f[1] + ' ' + f[4] + ' ' + (f[9] || '') + ' — ' + String(f[10] || '').slice(0, 200));
const caps = rules.tagContextCaps || {};
for (const [id, m] of Object.entries(metas)) {
  const cap = Number(caps[H.tagOf(m)]) || Number(rules.subagentContextCapTokens) || 400000;
  const u = usageOf(path.join(dir, 'agent-' + id + '.jsonl'));
  if (u.maxCtx > cap * 1.1) problems.push('baglam siniri asildi: ' + m.description + ' (' + Math.round(u.maxCtx / 1000) + 'k > ' + Math.round(cap / 1000) + 'k)');
}
console.log(out.join('\n'));
console.log(problems.length ? 'DEVIR KONTROLU: SORUN — ' + problems.join(' | ') : 'DEVIR KONTROLU: TAMAM' + (helpers.length ? '' : ' (bu oturumda yardimci yok; durma kaydi ve merge kayitlari yine denetlendi)'));
process.exit(problems.length ? 1 : 0);
