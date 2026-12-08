// Waits for a PR's CI result IN THE FOREGROUND (the helper cannot use background tools).
// Usage: node ci-wait.js <pr> <owner/repo>
// One call lasts at most ~150 s: the harness moves a background agent's foreground command that runs
// longer than ~180 s to the background by itself. For a long CI the command is run again.
// Exit: 0 = every check-run finished and all are success/skipped/neutral (at least one check exists)
//           AND every workflow run of the head commit is completed + success (dependent jobs included)
//       1 = at least one check failed (failure/cancelled/timed_out/action_required); an external outage
//           (network/service error in the failed job log) is reported separately
//       2 = time is up, still running (run the command again)
//       3 = no check-run at all (zero checks is not green; not triggered)
//       4 = GitHub unreachable
//       5 = PR already MERGED (not by the helper): do NOT merge, stop and hand over for review
//       6 = PR merged by an automatic merger (marker <stateDir>/otomatik-merge/<pr>.json): record it, go on
// An empty or null conclusion does not count as finished.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const [pr, repo] = process.argv.slice(2);
const BUDGET_MS = 125000;          // waiting budget; worst case ~150 s including the last poll
const GH_TIMEOUT_MS = 12000;
const GH_BUFFER = 64 * 1024 * 1024;
const OK = new Set(['SUCCESS', 'SKIPPED', 'NEUTRAL']);
const BAD = new Set(['FAILURE', 'CANCELLED', 'TIMED_OUT', 'ACTION_REQUIRED', 'STARTUP_FAILURE', 'STALE', 'ERROR']);

// External outage class: a red run whose failed job log shows a network/service error is reported apart;
// no code fix is opened, only the failed jobs are re-run once the outage is over.
const EXTERNAL = /HTTP\/[\d.]+ 5\d\d|Gateway Time-?out|Bad Gateway|Service Unavailable|toomanyrequests|rate limit exceeded|Could not resolve host|Temporary failure in name resolution|TLS handshake timeout|i\/o timeout|ECONNRESET|ETIMEDOUT|Connection timed out|connection reset by peer|unknown blob|blob upload unknown|received unexpected HTTP status: 5\d\d/i;
if (process.env.CI_WAIT_TEST_CLASSIFY) { console.log(EXTERNAL.test(process.env.CI_WAIT_TEST_CLASSIFY) ? 'DIS' : 'KOD'); process.exit(0); }
if (!pr || !repo) { console.log('kullanim: node ci-wait.js <pr> <owner/repo>'); process.exit(4); }
const start = Date.now();
const until = start + BUDGET_MS;

function wait(ms) { if (ms > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function poll() {
  const r = spawnSync('gh', ['pr', 'view', String(pr), '--repo', repo, '--json', 'statusCheckRollup,headRefOid,state,mergedAt'],
    { encoding: 'utf8', timeout: GH_TIMEOUT_MS, maxBuffer: GH_BUFFER });
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout); } catch (_) { return null; }
}

// Workflow runs of the head commit (the latest run of each workflow). A dependent job has no check-run
// until it starts; finished green checks are not green while the run is still going.
function runs(sha) {
  const r = spawnSync('gh', ['run', 'list', '--repo', repo, '--commit', sha, '--json', 'databaseId,name,status,conclusion'],
    { encoding: 'utf8', timeout: GH_TIMEOUT_MS, maxBuffer: GH_BUFFER });
  if (r.status !== 0) return null;
  let list; try { list = JSON.parse(r.stdout); } catch (_) { return null; }
  const last = {};
  for (const x of list) if (!last[x.name] || x.databaseId > last[x.name].databaseId) last[x.name] = x;
  return Object.values(last);
}

function externalCause(sha) {
  try {
    const rs = runs(sha) || [];
    const bad = rs.filter(x => x.status === 'completed' && BAD.has(String(x.conclusion || '').toUpperCase()));
    for (const x of bad) {
      const r = spawnSync('gh', ['run', 'view', String(x.databaseId), '--repo', repo, '--log-failed'], { encoding: 'utf8', timeout: 20000, maxBuffer: GH_BUFFER });
      const hit = String(r.stdout || '').split('\n').find(l => EXTERNAL.test(l));
      if (hit) return { id: x.databaseId, line: hit.replace(/\s+/g, ' ').slice(0, 220) };
    }
  } catch (_) { /* not classified */ }
  return null;
}
function red(prefix, line, sha) {
  const ext = externalCause(sha);
  if (ext) console.log('CI KIRMIZI — DIS KESINTI (kod hatasi degil; kod duzeltmesi ACMA): kosu ' + ext.id + ': ' + ext.line + ' — kesinti gecince `gh run rerun ' + ext.id + ' --failed`; ' + line);
  else console.log(prefix + line);
  process.exit(1);
}

// Marker of an automatic merger, if one is used: <stateDir>/otomatik-merge/<pr>.json.
function autoMerged() {
  try {
    const { loadRules } = require('../lib/rules');
    const H = require('../lib/helper');
    return fs.existsSync(path.join(H.stateDir(loadRules()), H.STATE_FILES.autoMergeDir, String(pr) + '.json'));
  } catch (_) { return false; }
}

let fails = 0;
for (;;) {
  const d = poll();
  if (!d) {
    if (++fails >= 3) { console.log('CI: GitHub\'a ulasilamadi (3 deneme)'); process.exit(4); }
  } else {
    fails = 0;
    if (d.state === 'MERGED' && autoMerged()) { console.log('PR OTOMATIK BIRLESTIRICI TARAFINDAN MERGE EDILDI (' + d.mergedAt + '): merge etme, kayitlara "otomatik birlestirici" diye isle ve DEVAM ET (durma yok)'); process.exit(6); }
    if (d.state === 'MERGED') { console.log('PR ZATEN MERGED (' + d.mergedAt + '): merge etme; durma kaydini neden "inceleme" ile yaz'); process.exit(5); }
    const checks = (d.statusCheckRollup || []).filter(c => c.__typename === 'CheckRun' || c.status || c.state);
    const line = checks.map(c => (c.name || c.context) + '=' + (c.conclusion || c.state || c.status || '?')).join(', ');
    const concl = c => String(c.conclusion || c.state || '').toUpperCase();
    if (checks.length) {
      if (checks.some(c => BAD.has(concl(c)))) red('CI KIRMIZI: ', line, d.headRefOid);
      const done = checks.every(c => c.status === 'COMPLETED' || (c.state && c.state !== 'PENDING'));
      if (done && checks.every(c => OK.has(concl(c)))) {
        const rs = runs(d.headRefOid);
        if (rs === null) { if (++fails >= 3) { console.log('CI: kosu listesi alinamadi (3 deneme)'); process.exit(4); } }
        else {
          const rline = rs.map(x => x.name + '#' + x.databaseId + '=' + (x.conclusion || x.status)).join(', ');
          if (rs.some(x => x.status === 'completed' && BAD.has(String(x.conclusion || '').toUpperCase()))) red('CI KIRMIZI (kosu): ', rline, d.headRefOid);
          if (rs.length && rs.every(x => x.status === 'completed' && OK.has(String(x.conclusion || '').toUpperCase()))) {
            console.log('CI YESIL (' + checks.length + ' check, kosular: ' + rline + ', sha ' + d.headRefOid + '): ' + line); process.exit(0);
          }
        }
      }
    }
    if (Date.now() >= until) {
      if (!checks.length) { console.log('CI: check-run yok (sha ' + d.headRefOid + ') — sifir check yesil degildir; yeniden calistir, yine 3 donerse push ve workflow tetikleyicisini denetle'); process.exit(3); }
      console.log('CI KOSUYOR (sure doldu, yeniden calistir): ' + line);
      process.exit(2);
    }
  }
  wait(Math.min(20000, until - Date.now()));
}
