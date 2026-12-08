// Tests for the kit's configurable parts and tools: switch, ready task list, parallel watch, local main
// fast-forward after merge, git guard prefix, dead helper mark, evidence collection, small tools.
// Called from run-tests.js with its helpers; everything runs on temporary directories.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function run(ctx) {
  const { HOOKS, TMP, ENV, BASE_RULES, check, expect, runH, decision } = ctx;
  const base = () => JSON.parse(fs.readFileSync(BASE_RULES, 'utf8'));
  const writeRules = (name, rules) => { const p = path.join(TMP, name); fs.writeFileSync(p, JSON.stringify(rules)); return p; };
  const node = (file, args, env, opts = {}) => spawnSync(process.execPath, [path.join(HOOKS, file), ...args], { env, encoding: 'utf8', timeout: 30000, ...opts });

  // ---------- Kit defaults: every project list starts empty, helper mode and parallel tasks are off ----------
  {
    const r = base();
    check('kit: helperMode kapali ve proje listesi bos', r.helperMode.enabled === false && r.helperMode.projects.length === 0 && r.helperMode.repos.length === 0);
    check('kit: parallelTasks kapali ve bos', r.parallelTasks.enabled === false && r.parallelTasks.projects.length === 0 && !r.parallelTasks.repoDir && !r.parallelTasks.repo);
    check('kit: crGuardProjects bos', Array.isArray(r.crGuardProjects) && r.crGuardProjects.length === 0);
    check('kit: playbookCandidate bos', r.playbookCandidate.watch.length === 0 && !r.playbookCandidate.candidateFile);
    check('kit: her etiketin model/effort tanimi var', Object.values(r.tags).every(t => Array.isArray(t.models) && Array.isArray(t.efforts) && typeof t.description === 'string'));
  }

  // ---------- Git guard prefix is configurable ----------
  {
    const C = 'command-guard.js';
    const B = command => ({ session_id: 's1', cwd: TMP, tool_name: 'Bash', tool_input: { command } });
    const envX = { ...ENV, AGENT_RULES_PATH: writeRules('rules-prefix.json', { ...base(), gitGuardEnvPrefix: 'XY_' }) };
    const o1 = JSON.parse(node(C, [], envX, { input: JSON.stringify(B('XY_ALLOW_PUSH=1 git push')) }).stdout || 'null');
    check('git onek: XY_ ayariyla XY_ engellenir', decision(o1) === 'deny');
    const o2 = node(C, [], envX, { input: JSON.stringify(B('PB_ALLOW_PUSH=1 git push')) }).stdout.trim();
    check('git onek: XY_ ayariyla PB_ serbest', !o2);
    const envNone = { ...ENV, AGENT_RULES_PATH: writeRules('rules-prefix-none.json', { ...base(), gitGuardEnvPrefix: '' }) };
    const o3 = JSON.parse(node(C, [], envNone, { input: JSON.stringify(B('git push --no-verify origin x')) }).stdout || 'null');
    check('git onek: bos onekte --no-verify yine engellenir', decision(o3) === 'deny');
    expect('git onek: varsayilan PB_ engellenir', C, B('PB_ALLOW_DIRECT_PUSH=1 git push origin main'), 'deny', 'atlama');
  }

  // ---------- switch.js (single switch) ----------
  {
    const RS = path.join(TMP, 'rules-switch.json'); fs.copyFileSync(BASE_RULES, RS);
    const SS = path.join(TMP, 'settings-switch.json'); fs.writeFileSync(SS, '{"hooks":{}}');
    const BK = path.join(TMP, 'switch-backup');
    const env = { ...ENV, AGENT_RULES_PATH: RS, CLAUDE_SETTINGS_PATH: SS, KIT_BACKUP_DIR: BK };
    const on = node(path.join('tools', 'switch.js'), ['on', '--state', path.join(TMP, 'st-switch')], env);
    const r1 = JSON.parse(fs.readFileSync(RS, 'utf8'));
    check('switch: on acar ve durum dizinini yazar', on.status === 0 && r1.helperMode.enabled === true && r1.helperMode.stateDir === path.join(TMP, 'st-switch'), on.stdout + on.stderr);
    check('switch: bos proje listesinde uyarir', on.stdout.includes('helperMode.projects bos'));
    const bks = fs.existsSync(BK) ? fs.readdirSync(BK) : [];
    check('switch: once yedek alir (kural + ayar)', bks.length === 1 && fs.existsSync(path.join(BK, bks[0], 'agent-rules.json')) && fs.existsSync(path.join(BK, bks[0], 'settings.json')));
    check('switch: status', node(path.join('tools', 'switch.js'), ['status'], env).stdout.includes('ACIK'));
    node(path.join('tools', 'switch.js'), ['off'], env);
    check('switch: off kapatir', JSON.parse(fs.readFileSync(RS, 'utf8')).helperMode.enabled === false);
    check('switch: bilinmeyen komut exit 1', node(path.join('tools', 'switch.js'), ['ac'], env).status === 1);
  }

  // ---------- ready-tasks.js ----------
  {
    const SP = path.join(TMP, 'state-ready'); fs.mkdirSync(SP, { recursive: true });
    fs.writeFileSync(path.join(SP, 'is-listesi.json'), JSON.stringify({ kimlik: 'impl-F0', adimlar: [] }));
    const PLAN = path.join(TMP, 'plan-ready.md'), TRK = path.join(TMP, 'tracker-ready.md');
    fs.writeFileSync(PLAN, ['### F0 — Iskelet', '#### T01: A', '- **Bağımlılık:** —', '#### T02: B', '- **Bağımlılık:** T01', '#### T03: C', '- **Bağımlılık:** —'].join('\n'));
    fs.writeFileSync(TRK, ['| F0 | Iskelet | x | ⬚ | — | |', '| T01 | a | ⬚ | — | — | — |', '| T02 | b | ⬚ | — | — | — |', '| T03 | c | ⬚ | — | — | — |'].join('\n'));
    const r = base();
    r.helperMode = { ...r.helperMode, enabled: true, projects: ['test-proj'], stateDir: SP };
    r.parallelTasks = { ...r.parallelTasks, enabled: true, projects: ['test-proj'], cap: 1 };
    const env = { ...ENV, AGENT_RULES_PATH: writeRules('rules-ready.json', r), HELPER_PROJECT: 'test-proj', PARALLEL_PLAN: PLAN, PARALLEL_TRACKER: TRK };
    const out = node(path.join('tools', 'ready-tasks.js'), ['--json'], env, { cwd: TMP });
    let j = null; try { j = JSON.parse(out.stdout); } catch (_) { /* fails below */ }
    check('ready-tasks: hazir ve baslatilacaklar (cap 1)', j && j.phase === 'F0' && j.ready.join() === 'T01,T03' && j.start.join() === 'T01' && j.free === 1, out.stdout + out.stderr);
    const off = node(path.join('tools', 'ready-tasks.js'), [], { ...env, AGENT_RULES_PATH: BASE_RULES }, { cwd: TMP });
    check('ready-tasks: kit varsayilaninda kapali', off.status === 0 && off.stdout.includes('kapali'));
  }

  // ---------- parallel-watch check() with stubbed git/gh ----------
  {
    const { check: watch } = require(path.join(HOOKS, 'parallel-watch.js'));
    const SW = path.join(TMP, 'sub-watch'); fs.mkdirSync(SW, { recursive: true });
    const old = new Date(Date.now() - 30 * 60000).toISOString();
    const prs = [
      { number: 5, headRefName: 'task/T05-x', headRefOid: 'aaa', mergeable: 'CONFLICTING', statusCheckRollup: [{ status: 'COMPLETED', conclusion: 'SUCCESS', completedAt: old }] },
      { number: 6, headRefName: 'task/T06-y', headRefOid: 'bbb', mergeable: 'MERGEABLE', statusCheckRollup: [] },
    ];
    const stub = (opts = {}) => (cmd, args) => {
      const a = cmd + ' ' + args.join(' ');
      if (a.startsWith('gh pr list')) return JSON.stringify(prs);
      if (a.startsWith('git ls-remote')) return (a.includes('T05') ? 'aaa' : 'ccc') + '\trefs/heads/x\n';
      if (a.startsWith('git diff')) return '+| D-7 | yeni |\n';
      if (a.startsWith('git show')) return '| D-1 | eski |\n';
      if (a.startsWith('gh run list')) return JSON.stringify([{ databaseId: 99, status: 'completed', conclusion: opts.mainRed ? 'failure' : 'success', headSha: 'abcdef1234' }]);
      return '';
    };
    const rules = { ...base(), parallelTasks: { ...base().parallelTasks, repoDir: TMP, repo: 'o/r' } };
    const input = { session_id: 's', transcript_path: path.join(TMP, 'w', 's.jsonl'), agent_id: 'helper' };
    const env0 = process.env.AGENT_SUBAGENTS_DIR;
    process.env.AGENT_SUBAGENTS_DIR = SW;
    try {
      const out = watch(input, rules, stub({ mainRed: true }));
      const has = s => out.some(l => l.includes(s));
      check('parallel-watch: cakisma', has('#5 T05: main ile cakisiyor'), out.join(' | '));
      check('parallel-watch: CI bitti, ajan yok', has('#5 T05: CI yesil'), out.join(' | '));
      check('parallel-watch: PR head dal ucunu gostermiyor', has('#6 T06: PR head'), out.join(' | '));
      check('parallel-watch: backlog numarasi iki PR\'da', has('backlog D-7 birden cok'), out.join(' | '));
      check('parallel-watch: main CI kirmizi', has('main CI KIRMIZI'), out.join(' | '));
      fs.writeFileSync(path.join(SW, 'agent-w1.meta.json'), JSON.stringify({ description: '[yapim] T05 duzeltme', finished: false }));
      fs.writeFileSync(path.join(SW, 'agent-w1.jsonl'), '{}\n');
      const out2 = watch(input, rules, stub());
      check('parallel-watch: uzerinde ajan olan PR sessiz', !out2.some(l => l.startsWith('#5')) && !out2.some(l => l.includes('main CI')), out2.join(' | '));
      check('parallel-watch: repo ayari yoksa bos', watch(input, base(), stub()).length === 0);
    } finally {
      if (env0 === undefined) delete process.env.AGENT_SUBAGENTS_DIR; else process.env.AGENT_SUBAGENTS_DIR = env0;
    }
  }

  // ---------- merge-audit: local main is fast-forwarded after a successful merge ----------
  {
    const git = (cwd, ...a) => spawnSync('git', ['-C', cwd, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { encoding: 'utf8', env: ENV });
    const G = path.join(TMP, 'git-fwd'); fs.mkdirSync(G, { recursive: true });
    const ORIGIN = path.join(G, 'origin.git'), A = path.join(G, 'a'), B2 = path.join(G, 'b'), C2 = path.join(G, 'c');
    const ok = spawnSync('git', ['init', '-q', '--bare', '-b', 'main', ORIGIN], { encoding: 'utf8', env: ENV }).status === 0;
    if (!ok) check('merge-audit ileri alma: git kurulamadi', false, 'git init --bare basarisiz');
    else {
      spawnSync('git', ['clone', '-q', ORIGIN, B2], { env: ENV });
      git(B2, 'checkout', '-q', '-b', 'main');
      fs.writeFileSync(path.join(B2, 'a.txt'), '1\n'); git(B2, 'add', '.'); git(B2, 'commit', '-q', '-m', 'ilk'); git(B2, 'push', '-q', 'origin', 'main');
      spawnSync('git', ['clone', '-q', ORIGIN, A], { env: ENV });
      spawnSync('git', ['clone', '-q', ORIGIN, C2], { env: ENV });
      git(C2, 'checkout', '-q', '-b', 'task/x');
      fs.writeFileSync(path.join(B2, 'a.txt'), '2\n'); git(B2, 'commit', '-q', '-am', 'ikinci'); git(B2, 'push', '-q', 'origin', 'main');
      const head = git(B2, 'rev-parse', 'HEAD').stdout.trim();
      const mk = (name, repoDir) => {
        const r = base();
        r.helperMode = { ...r.helperMode, enabled: true, projects: ['test-proj'], stateDir: path.join(TMP, 'st-fwd') };
        r.parallelTasks = { ...r.parallelTasks, repoDir };
        return { ...ENV, AGENT_RULES_PATH: writeRules(name, r), HELPER_PROJECT: 'test-proj', AGENT_SUBAGENTS_DIR: path.join(TMP, 'sub-fwd') };
      };
      const tp = path.join(TMP, 'fwd.jsonl'); fs.writeFileSync(tp, '');
      const M = (env, extra = {}) => runH('merge-audit.js', { session_id: 'f1', transcript_path: tp, tool_name: 'Bash', tool_input: { command: 'gh pr merge 3 --squash --repo o/r' }, ...extra }, env);
      M(mk('rules-fwd-a.json', A));
      check('merge-audit ileri alma: main cikarilmis -> fetch + ff-only', git(A, 'rev-parse', 'main').stdout.trim() === head);
      M(mk('rules-fwd-c.json', C2));
      check('merge-audit ileri alma: main cikarilmamis -> fetch main:main', git(C2, 'rev-parse', 'main').stdout.trim() === head);
      fs.writeFileSync(path.join(B2, 'a.txt'), '3\n'); git(B2, 'commit', '-q', '-am', 'ucuncu'); git(B2, 'push', '-q', 'origin', 'main');
      M(mk('rules-fwd-a2.json', A), { hook_event_name: 'PostToolUseFailure' });
      check('merge-audit ileri alma: basarisiz merge sonrasi ileri almaz', git(A, 'rev-parse', 'main').stdout.trim() === head);
    }
  }

  // ---------- helper-dead.js and collect-evidence.js ----------
  {
    const PROJ = path.join(TMP, 'projects-dead'), SID = 'd1';
    const PD = path.join(PROJ, 'test-proj'), DS = path.join(PD, SID, 'subagents');
    fs.mkdirSync(DS, { recursive: true });
    const ST = path.join(TMP, 'st-dead');
    const r = base(); r.helperMode = { ...r.helperMode, enabled: true, projects: ['test-proj'], stateDir: ST };
    const env = { ...ENV, AGENT_RULES_PATH: writeRules('rules-dead.json', r), HELPER_PROJECTS_DIR: PROJ };
    const id = 'ad000000000000001';
    fs.writeFileSync(path.join(DS, 'agent-' + id + '.meta.json'), JSON.stringify({ description: '[yonetici] yardimci', spawnDepth: 1, finished: false }));
    const jl = path.join(DS, 'agent-' + id + '.jsonl');
    fs.writeFileSync(jl, JSON.stringify({ type: 'user', timestamp: new Date(Date.now() - 5 * 60000).toISOString() }) + '\n');
    const t = new Date(Date.now() - 5 * 60000); fs.utimesSync(jl, t, t);
    fs.writeFileSync(path.join(PD, SID + '.jsonl'), '{"x":1}\n');
    const d1 = node(path.join('tools', 'helper-dead.js'), [id, '--session', SID], env);
    check('helper-dead: TaskStop yoksa isaretlemez', d1.status === 2 && !fs.existsSync(path.join(ST, 'olu-yardimcilar.json')), d1.stdout);
    fs.writeFileSync(path.join(PD, SID + '.jsonl'), '{"message":{"content":[{"type":"tool_use","name":"TaskStop","input":{"task_id":"' + id + '"}}]}}\n');
    const d2 = node(path.join('tools', 'helper-dead.js'), [id, '--session', SID], env);
    check('helper-dead: TaskStop sonrasi olu isaretler', d2.status === 0 && JSON.parse(fs.readFileSync(path.join(ST, 'olu-yardimcilar.json'), 'utf8')).includes(id), d2.stdout + d2.stderr);
    fs.utimesSync(jl, new Date(), new Date());
    const id2 = 'ad000000000000002';
    fs.writeFileSync(path.join(DS, 'agent-' + id2 + '.meta.json'), JSON.stringify({ description: '[yonetici] yardimci 2', spawnDepth: 1, finished: false }));
    fs.writeFileSync(path.join(DS, 'agent-' + id2 + '.jsonl'), '{}\n');
    check('helper-dead: son 60 sn yazan yardimciyi isaretlemez', node(path.join('tools', 'helper-dead.js'), [id2, '--session', SID], env).status === 2);
    check('helper-dead: proje yoksa exit 1', node(path.join('tools', 'helper-dead.js'), [id], { ...env, AGENT_RULES_PATH: BASE_RULES }).status === 1);
    const ev = node(path.join('tools', 'collect-evidence.js'), ['deneme1', '--session', SID], env);
    const outDir = path.join(ST, 'kanit', 'deneme1');
    let rows = null; try { rows = JSON.parse(fs.readFileSync(path.join(outDir, 'subagents.json'), 'utf8')); } catch (_) { /* fails below */ }
    check('collect-evidence: alt ajanlar ve bekci kayitlari yazilir, depo yoksa gh cagrilmaz', ev.status === 0 && rows && rows.subagents.length === 2 &&
      fs.existsSync(path.join(outDir, 'guard-records.tsv')) && !fs.existsSync(path.join(outDir, 'github-pr.json')), ev.stdout + ev.stderr);
  }

  // ---------- Small tools ----------
  {
    const good = path.join(TMP, 'ok.json'), bad = path.join(TMP, 'bad.json');
    fs.writeFileSync(good, '{"a":1}'); fs.writeFileSync(bad, '{a');
    const j = node(path.join('tools', 'json-check.js'), [good, bad], ENV);
    check('json-check: bozuk dosya exit 1', j.status === 1 && j.stdout.includes('BOZUK') && j.stdout.includes('ok '));
    const tr = path.join(TMP, 'agent-cmd.jsonl');
    fs.writeFileSync(tr, JSON.stringify({ timestamp: '2026-01-01T00:00:00Z', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'git status' } }] } }) + '\n');
    const c = node(path.join('tools', 'commands.js'), [tr, 'status'], ENV);
    check('commands: komut listesi', c.status === 0 && c.stdout.includes('Bash: git status'));
    const w = node(path.join('tools', 'wait.js'), ['1', 'x'], ENV);
    check('wait: basladi/bitti', w.status === 0 && w.stdout.includes('x basladi') && w.stdout.includes('x bitti'));
    const cw = node(path.join('tools', 'ci-wait.js'), [], ENV);
    check('ci-wait: argumansiz exit 4', cw.status === 4 && cw.stdout.includes('kullanim'));
  }
}

module.exports = { run };
