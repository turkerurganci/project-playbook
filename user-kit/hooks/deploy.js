// SAFE release of the guards: never edit a live guard in place. A broken guard with onFailure=block stops
// every Bash/PowerShell call of every running agent until it is fixed.
// Usage: make the change in ~/.claude/hooks/staging/<file>, then
//   node ~/.claude/hooks/deploy.js
// Steps: live guards are copied to staging (files already in staging are kept), every staging .js is
// compiled with `node --check`, the tests run against staging (HOOKS_DIR), and only when all pass are the
// staging files copied live; the tests then run once more against the live copy. If any step fails nothing
// is written live; if the live tests fail the changed files are restored from the backup.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const LIVE = __dirname;
const STAGE = path.join(LIVE, 'staging');
const FILES = ['subagent-model-guard.js', 'sendmessage-guard.js', 'command-guard.js', 'context-guard.js',
  'session-rules-reminder.js', 'merge-audit.js', 'helper-guard.js', 'helper-stop-guard.js', 'cr-guard.js',
  'parallel-watch.js', 'playbook-candidate-guard.js',
  ...['rules.js', 'helper.js', 'merge-detect.js', 'parallel.js'].map(f => path.join('lib', f)),
  // Tools are part of the release, test and backup flow too.
  ...['wait.js', 'ci-wait.js', 'switch.js', 'ready-tasks.js', 'json-check.js', 'collect-evidence.js', 'commands.js',
    'helper-check.js', 'helper-dead.js'].map(f => path.join('tools', f))];

function fail(msg) { console.error('YAYIN DURDU: ' + msg + ' — canliya hicbir sey yazilmadi.'); process.exit(1); }

fs.mkdirSync(path.join(STAGE, 'lib'), { recursive: true });
fs.mkdirSync(path.join(STAGE, 'tools'), { recursive: true });
const changed = [];
for (const f of FILES) {
  const s = path.join(STAGE, f), l = path.join(LIVE, f);
  if (!fs.existsSync(s)) { if (fs.existsSync(l)) fs.copyFileSync(l, s); else fail(f + ' ne canlida ne staging\'de var'); }
  else if (!fs.existsSync(l)) changed.push(f); // new guard: not live yet
  else if (fs.readFileSync(s, 'utf8') !== fs.readFileSync(l, 'utf8')) changed.push(f);
}
for (const f of FILES) {
  const r = spawnSync(process.execPath, ['--check', path.join(STAGE, f)], { encoding: 'utf8' });
  if (r.status !== 0) fail(f + ' derlenmiyor:\n' + r.stderr);
}
const test = dir => spawnSync(process.execPath, [path.join(LIVE, 'test', 'run-tests.js')],
  { encoding: 'utf8', env: { ...process.env, HOOKS_DIR: dir } });
const t1 = test(STAGE);
if (t1.status !== 0) fail('staging testleri kaldi:\n' + t1.stdout + t1.stderr);
console.log('staging: ' + t1.stdout.trim().split('\n').pop());
if (!changed.length) { console.log('Degisen dosya yok.'); process.exit(0); }
const backup = path.join(LIVE, 'backup', new Date().toISOString().replace(/[:.]/g, '-'));
fs.mkdirSync(path.join(backup, 'lib'), { recursive: true });
fs.mkdirSync(path.join(backup, 'tools'), { recursive: true });
// The rule and settings files are backed up too.
for (const f of [path.join(LIVE, '..', 'rules', 'agent-rules.json'), path.join(LIVE, '..', 'settings.json')]) {
  try { fs.copyFileSync(f, path.join(backup, path.basename(f))); } catch (_) { /* none */ }
}
for (const f of changed) {
  if (fs.existsSync(path.join(LIVE, f))) fs.copyFileSync(path.join(LIVE, f), path.join(backup, f));
  fs.copyFileSync(path.join(STAGE, f), path.join(LIVE, f));
}
const t2 = test(LIVE);
if (t2.status !== 0) {
  for (const f of changed) {
    if (fs.existsSync(path.join(backup, f))) fs.copyFileSync(path.join(backup, f), path.join(LIVE, f));
    else fs.rmSync(path.join(LIVE, f), { force: true });
  }
  fail('canli testler kaldi, yedekten geri alindi:\n' + t2.stdout);
}
console.log('Yayinlandi: ' + changed.join(', ') + ' | canli: ' + t2.stdout.trim().split('\n').pop() + ' | yedek: ' + backup);
