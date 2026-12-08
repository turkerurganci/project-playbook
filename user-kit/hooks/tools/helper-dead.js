// Marks a helper that the main session stopped (TaskStop) or that was reported killed/failed/stopped as
// dead; helper-guard then allows a new helper without waiting for the stale period.
// Usage: node helper-dead.js <agent-id> [--session <session-id>] [--project <project folder name>]
// Safety: does not mark when the helper's or a descendant's transcript was written in the last 60 s
// (it may still be running).
const fs = require('fs');
const path = require('path');
const os = require('os');
const HOOKS = path.join(__dirname, '..');
const { loadRules } = require(path.join(HOOKS, 'lib', 'rules.js'));
const H = require(path.join(HOOKS, 'lib', 'helper.js'));

const args = process.argv.slice(2);
const arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const id = args[0];
if (!id || id.startsWith('--')) { console.log('kullanim: node helper-dead.js <agent-id> [--session <id>] [--project <proje klasoru>]'); process.exit(1); }
const rules = loadRules();
const project = arg('--project') || ((rules.helperMode && rules.helperMode.projects) || [])[0];
if (!project) { console.log('proje yok: --project ver ya da agent-rules.json > helperMode.projects doldur'); process.exit(1); }
const pdir = path.join(process.env.HELPER_PROJECTS_DIR || path.join(os.homedir(), '.claude', 'projects'), project);
const sid = arg('--session') || fs.readdirSync(pdir).filter(n => n.endsWith('.jsonl'))
  .map(n => ({ n, t: fs.statSync(path.join(pdir, n)).mtimeMs })).sort((a, b) => b.t - a.t)[0].n.replace(/\.jsonl$/, '');
const dir = path.join(pdir, sid, 'subagents');
const metas = H.allMetas(dir);
if (!metas[id] || H.tagOf(metas[id]) !== H.helperTag(rules)) { console.log('bu oturumda boyle bir yardimci yok: ' + id); process.exit(1); }
const family = new Set([id]);
for (let grew = true; grew;) { grew = false; for (const [k, m] of Object.entries(metas)) if (!family.has(k) && family.has(m.parentAgentId)) { family.add(k); grew = true; } }
const last = Math.max(...[...family].map(k => { try { return fs.statSync(path.join(dir, 'agent-' + k + '.jsonl')).mtimeMs; } catch (_) { return 0; } }));
if (Date.now() - last < 60000) { console.log('isaretlenmedi: yardimci ya da torunu son 60 sn icinde yazmis (hala calisiyor olabilir)'); process.exit(2); }
// The main session transcript must carry a TaskStop or a killed/failed/stopped notice for this agent: a
// live helper may not write for ~2 minutes during one ci-wait call, and up to 10 minutes while it waits
// for a worker. ('stopped': a helper running when the session closed arrives with that notice in the new
// session.)
let mainText = '';
try { mainText = fs.readFileSync(path.join(pdir, sid + '.jsonl'), 'utf8'); } catch (_) { /* none */ }
const esc = id.replace(/[^a-z0-9]/gi, '');
const stopped = new RegExp('"name":"TaskStop","input":\\{[^}]*"(?:task_id|shell_id)":"' + esc + '"').test(mainText) ||
  new RegExp('<task-id>' + esc + '</task-id>[\\s\\S]{0,600}?<status>(?:killed|failed|stopped)</status>').test(mainText);
if (!stopped) { console.log('isaretlenmedi: ana oturum kaydinda bu yardimci icin TaskStop ya da killed/failed bildirimi yok'); process.exit(2); }
const p = path.join(H.stateDir(rules), H.STATE_FILES.deadHelpers);
const list = H.deadHelpers(rules);
if (!list.includes(id)) list.push(id);
fs.mkdirSync(path.dirname(p), { recursive: true });
fs.writeFileSync(p, JSON.stringify(list));
console.log('olu isaretlendi: ' + id + ' (son kayit ' + new Date(last).toISOString() + ')');
