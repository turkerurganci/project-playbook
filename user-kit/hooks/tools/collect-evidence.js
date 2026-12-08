// Collects the evidence of a helper mode trial (for independent validation).
// Usage: node collect-evidence.js <label> [--session <id>] [--project <project folder name>] [--repo <owner/repo>]
// Writes under <stateDir>/kanit/<label>/: sub-agent meta data (depth, parent, model, finish), a copy of the
// state files, this session's guard records (DENY/UYARI), the PR list and main history of the trial
// repository (when --repo or helperMode.repos is given), each sub-agent's largest context and timing.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');
const HOOKS = path.join(__dirname, '..');
const { loadRules, LOG } = require(path.join(HOOKS, 'lib', 'rules.js'));
const H = require(path.join(HOOKS, 'lib', 'helper.js'));
const { usageOf } = require(path.join(HOOKS, 'merge-audit.js'));

const args = process.argv.slice(2);
const arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const label = args[0];
if (!label || label.startsWith('--')) { console.log('kullanim: node collect-evidence.js <etiket> [--session <id>] [--project <proje klasoru>] [--repo <owner/repo>]'); process.exit(1); }
const rules = loadRules();
const sd = H.stateDir(rules);
const project = arg('--project') || ((rules.helperMode && rules.helperMode.projects) || [])[0];
if (!project) { console.log('proje yok: --project ver ya da agent-rules.json > helperMode.projects doldur'); process.exit(1); }
const pdir = path.join(process.env.HELPER_PROJECTS_DIR || path.join(os.homedir(), '.claude', 'projects'), project);
const sid = arg('--session') || fs.readdirSync(pdir).filter(n => n.endsWith('.jsonl'))
  .map(n => ({ n, t: fs.statSync(path.join(pdir, n)).mtimeMs })).sort((a, b) => b.t - a.t)[0].n.replace(/\.jsonl$/, '');
const dir = path.join(pdir, sid, 'subagents');
const out = path.join(sd, 'kanit', label);
fs.mkdirSync(out, { recursive: true });

const metas = H.allMetas(dir);
const rows = Object.entries(metas).map(([id, m]) => {
  const jl = path.join(dir, 'agent-' + id + '.jsonl');
  let first = '', lastT = '';
  try {
    const t = fs.readFileSync(jl, 'utf8');
    const ts = [...t.matchAll(/"timestamp":"([^"]+)"/g)].map(x => x[1]);
    first = ts[0] || ''; lastT = ts[ts.length - 1] || '';
  } catch (_) { /* none */ }
  return { id, description: m.description, spawnDepth: m.spawnDepth, parentAgentId: m.parentAgentId || null,
    requestShape: m.requestShape, model: m.model, effort: m.effort, finished: m.finished === true,
    startedAt: first, lastRecordAt: lastT, maxContext: usageOf(jl).maxCtx };
}).sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)));
fs.writeFileSync(path.join(out, 'subagents.json'), JSON.stringify({ session: sid, subagents: rows }, null, 2));

for (const f of [H.STATE_FILES.workList, H.STATE_FILES.progressLog, H.STATE_FILES.stopRecord, H.STATE_FILES.stopBlocks]) {
  const p = path.join(sd, f);
  if (fs.existsSync(p)) fs.copyFileSync(p, path.join(out, f.replace(/^\./, '')));
}
let lines = [];
try { lines = fs.readFileSync(LOG, 'utf8').split(/\r?\n/).filter(Boolean); } catch (_) { /* none */ }
fs.writeFileSync(path.join(out, 'guard-records.tsv'), lines.filter(l => l.split('\t')[2] === sid).join('\n') + '\n');

const repo = arg('--repo') || ((rules.helperMode && rules.helperMode.repos) || [])[0];
if (repo) {
  const pr = spawnSync('gh', ['pr', 'list', '--repo', repo, '--state', 'all', '--limit', '50', '--json', 'number,title,state,headRefName,mergedAt,mergeCommit,createdAt'], { encoding: 'utf8', timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
  fs.writeFileSync(path.join(out, 'github-pr.json'), pr.stdout || ('HATA ' + pr.stderr));
  const log = spawnSync('gh', ['api', 'repos/' + repo + '/commits?sha=main&per_page=30', '--jq', '.[] | .sha + " " + .commit.committer.date + " " + (.commit.message | split("\n")[0])'], { encoding: 'utf8', timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
  fs.writeFileSync(path.join(out, 'github-main.txt'), log.stdout || ('HATA ' + log.stderr));
}
console.log('kanit yazildi: ' + out + ' (' + rows.length + ' alt ajan' + (repo ? ', depo ' + repo : ', depo verilmedi') + ')');
