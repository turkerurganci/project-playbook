// Guard tests: every guard runs as a real process (stdin JSON -> stdout decision / exit code).
// Run: node user-kit/hooks/test/run-tests.js (installed: node ~/.claude/hooks/test/run-tests.js); exit 0 = all passed.
// Nothing live is touched: the rule file is copied to a temporary directory and every guard reads that
// copy (AGENT_RULES_PATH); HOME/USERPROFILE, the guard log, the sub-agent directory and the counters point
// to the temporary directory too.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

// HOOKS_DIR: test a staging copy before release (deploy.js uses it).
const HOOKS = process.env.HOOKS_DIR || path.join(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hooktest-'));
const SUB = path.join(TMP, 'subagents');
fs.mkdirSync(SUB);
const FAKE_HOME = path.join(TMP, 'home');
fs.mkdirSync(path.join(FAKE_HOME, '.claude'), { recursive: true });
// Rule file: KIT_RULES_PATH, else rules/agent-rules.json two levels above this file (user-kit/rules in the
// kit, ~/.claude/rules once installed). The guards read a temporary copy only.
const RULES_SRC = process.env.KIT_RULES_PATH || path.join(__dirname, '..', '..', 'rules', 'agent-rules.json');
const BASE_RULES = path.join(TMP, 'rules-base.json');
fs.copyFileSync(RULES_SRC, BASE_RULES);
const ENV = { ...process.env, HOME: FAKE_HOME, USERPROFILE: FAKE_HOME, AGENT_RULES_PATH: BASE_RULES,
  AGENT_GUARD_LOG: path.join(TMP, 'calls.log'), AGENT_SUBAGENTS_DIR: SUB, TOKEN_USAGE_LOG: path.join(TMP, 'token-usage.log'),
  VERIFIER_COUNT_PATH: path.join(TMP, 'verifier-counter.json') };

function run(hook, input, raw) {
  const r = spawnSync(process.execPath, [path.join(HOOKS, hook)], {
    input: raw !== undefined ? raw : JSON.stringify(input), env: ENV, encoding: 'utf8', timeout: 15000,
  });
  if (r.status !== 0) throw new Error(hook + ' cikis kodu ' + r.status + ': ' + r.stderr);
  const out = (r.stdout || '').trim();
  return out ? JSON.parse(out) : null;
}
const decision = o => (o && o.hookSpecificOutput && o.hookSpecificOutput.permissionDecision) || 'allow';
const reason = o => (o && o.hookSpecificOutput && o.hookSpecificOutput.permissionDecisionReason) || '';
const context = o => (o && o.hookSpecificOutput && o.hookSpecificOutput.additionalContext) || '';

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; } else { fail++; console.log('FAIL: ' + name + (detail ? ' — ' + detail : '')); }
}
function expect(name, hook, input, want, reasonIncludes) {
  const o = run(hook, input);
  const d = decision(o);
  check(name, d === want && (!reasonIncludes || reason(o).includes(reasonIncludes)), 'karar=' + d + ' ' + reason(o));
}

// ---------- Agent ----------
const A = (description, model, effort, prompt = 'kisa is', subagent_type = 'general-purpose') =>
  ({ session_id: 's1', cwd: TMP, tool_name: 'Agent', tool_input: { description, model, effort, prompt, subagent_type } });
const G = 'subagent-model-guard.js';
expect('etiketsiz', G, A('T1 yapim', 'opus', 'high'), 'deny', 'etiketle');
expect('bilinmeyen etiket', G, A('[kod] T1', 'opus', 'high'), 'deny', 'bilinmeyen');
expect('[arama] Explore haiku low', G, A('[arama] dosya bul', 'haiku', 'low', 'x', 'Explore'), 'allow');
expect('[arama] Explore sonnet', G, A('[arama] dosya bul', 'sonnet', 'low', 'x', 'Explore'), 'deny');
expect('Explore [yapim]', G, A('[yapim] x', 'opus', 'medium', 'x', 'Explore'), 'deny', 'Explore');
expect('[dogrulama] opus high', G, A('[dogrulama] T1', 'opus', 'high'), 'allow');
expect('[doğrulama] Turkce etiket', G, A('[doğrulama] T1', 'opus', 'high'), 'allow');
expect('[DOĞRULAMA] buyuk harf', G, A('[DOĞRULAMA] T1', 'opus', 'high'), 'allow');
expect('[dogrulama] sonnet', G, A('[dogrulama] T1', 'sonnet', 'high'), 'deny');
expect('[mekanik] haiku low', G, A('[mekanik] worktree temizligi', 'haiku', 'low'), 'allow');
expect('[mekanik] haiku medium', G, A('[mekanik] run ID topla', 'haiku', 'medium'), 'allow');
expect('[mekanik] sonnet', G, A('[mekanik] run ID topla', 'sonnet', 'low'), 'deny');
expect('[mekanik] opus', G, A('[mekanik] x', 'opus', 'low'), 'deny');
expect('[dogrulama] opus medium', G, A('[dogrulama] T1', 'opus', 'medium'), 'deny');
expect('description doğrulama ama [yapim]', G, A('[yapim] T1 doğrulama', 'opus', 'medium'), 'deny', 'dogrulama');
expect('guclu dogrulama ifadesi [kapanis]', G, A('[kapanis] T1', 'sonnet', 'medium', 'Sen T1 görevinin BAĞIMSIZ DOĞRULAMA alt ajanısın.'), 'deny', 'dogrulama');
expect('[kapanis] sonnet, prompt doğrulama raporu anar', G, A('[kapanis] T1 kapanış', 'sonnet', 'medium', 'Doğrulama raporu: x.md (oku). S4 kapat.'), 'allow');
expect('[KAPANIŞ] Turkce buyuk harf', G, A('[KAPANIŞ] T1', 'sonnet', 'medium'), 'allow');
expect('[kapanis] opus', G, A('[kapanis] T1', 'opus', 'medium'), 'deny');
expect('[kapanis] sonnet high', G, A('[kapanis] T1', 'sonnet', 'high'), 'deny');
expect('[kapanis] CI yesile kadar izle', G, A('[kapanis] T1', 'sonnet', 'medium', "Push, dal CI'ını yeşile kadar izle."), 'deny', 'CI');
expect('[kapanis] CI\'ı izle', G, A('[kapanis] T1', 'sonnet', 'medium', "Push et ve CI'ı izle."), 'deny', 'CI');
expect('[kapanis] CI sonucunu bekle', G, A('[kapanis] T1', 'sonnet', 'medium', 'Push et, CI sonucunu bekle.'), 'deny', 'CI');
expect('[kapanis] push edip bitir', G, A('[kapanis] T1', 'sonnet', 'medium', "Push et ve bitir; CI'ı yönetici izler."), 'allow');
expect('[kapanis] CI izleme (olumsuz)', G, A('[kapanis] T1', 'sonnet', 'medium', "CI'ı izleme, push et ve bitir."), 'allow');
expect('[yapim] "gh run watch kullanma" metni serbest', G, A('[yapim] T1', 'opus', 'medium', '`gh run watch` kullanma; push et ve bitir.'), 'allow');
expect('[yapim] CI sonucunu izle', G, A('[yapim] T1', 'opus', 'medium', 'Push et, CI sonucunu izle.'), 'deny', 'CI');
expect('[yapim] sonnet medium', G, A('[yapim] T1', 'sonnet', 'medium'), 'allow');
expect('[yapim] opus high', G, A('[yapim] T1', 'opus', 'high'), 'deny');
expect('[yapim-para] opus high', G, A('[yapim-para] T1', 'opus', 'high'), 'allow');
expect('[yapım-para] Turkce', G, A('[yapım-para] T1', 'opus', 'high'), 'allow');
expect('[yapim-para] opus medium', G, A('[yapim-para] T1', 'opus', 'medium'), 'deny');
expect('[kapanis-para] opus medium', G, A('[kapanis-para] T1', 'opus', 'medium'), 'allow');
expect('[kapanis-para] sonnet', G, A('[kapanis-para] T1', 'sonnet', 'medium'), 'deny');
// Re-validation covers the whole task (no targeted scope).
expect('[yeniden-dogrulama] tam serbest', G, A('[yeniden-dogrulama] T1', 'opus', 'high', 'Gorevin tamamini bastan dogrula'), 'allow');
expect('[yeniden-doğrulama] hedefli yasak', G, A('[yeniden-doğrulama] T1', 'opus', 'high', 'Hedefli: kapanan bulgular'), 'deny', 'TAM');
expect('[dogrulama] hedefli yasak', G, A('[dogrulama] T1', 'opus', 'high', 'HEDEFLİ kapsam'), 'deny', 'TAM');
expect('[dogrulama] CI bekle serbest', G, A('[dogrulama] T1', 'opus', 'high', "Dal CI'ını kontrol et; koşuyorsa CI sonucunu bekle."), 'allow');
expect('[ozet] sonnet low', G, A('[ozet] T1', 'sonnet', 'low'), 'allow');
expect('[inceleme] opus high', G, A('[inceleme] T1', 'opus', 'high'), 'allow');
expect('[inceleme] sonnet', G, A('[inceleme] T1', 'sonnet', 'high'), 'deny');
expect('talimat 3500', G, A('[yapim] T1', 'opus', 'medium', 'x'.repeat(3500)), 'allow');
expect('talimat 3501', G, A('[yapim] T1', 'opus', 'medium', 'x'.repeat(3501)), 'deny', 'karakter');
expect('model yok', G, A('[yapim] T1', undefined, 'medium'), 'deny', 'model');
expect('effort yok', G, A('[yapim] T1', 'opus', undefined), 'deny', 'effort');
expect('fork [fork]', G, A('[fork] baglam', undefined, undefined, 'x', 'fork'), 'allow');
expect('fork [dogrulama]', G, A('[dogrulama] T1', undefined, undefined, 'x', 'fork'), 'deny', 'fork');
expect('fork etiketsiz', G, A('baglam', undefined, undefined, 'x', 'fork'), 'deny');
expect('general-purpose [fork]', G, A('[fork] x', 'opus', 'high'), 'deny', 'fork');
expect('Agent bozuk JSON', G, null, 'deny');
{ const o = run(G, null, '{bozuk'); check('Agent bozuk JSON (ham)', decision(o) === 'deny'); }
{
  const logText = fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8');
  check('Agent gunluk yazildi', logText.includes('[dogrulama] T1') && logText.includes('DENY') && logText.includes('ALLOW'));
}

// ---------- SendMessage ----------
const S = 'sendmessage-guard.js';
function mkAgent(id, bytes, finished) {
  fs.writeFileSync(path.join(SUB, 'agent-' + id + '.jsonl'), 'x'.repeat(bytes));
  if (finished !== undefined) fs.writeFileSync(path.join(SUB, 'agent-' + id + '.meta.json'), JSON.stringify({ finished }));
}
mkAgent('a1111111111111111', 600 * 1024, true);
mkAgent('a2222222222222222', 600 * 1024, false);
mkAgent('a3333333333333333', 100 * 1024, true);
mkAgent('a4444444444444444', 600 * 1024, undefined);
mkAgent('a5555555555555555', 512000, true);
const M = to => ({ session_id: 's1', cwd: TMP, tool_name: 'SendMessage', tool_input: { to, message: 'devam' } });
expect('SM buyuk bitmis', S, M('a1111111111111111'), 'deny', 'YENI ajan');
expect('SM buyuk bitmis [ref] ekli', S, M('a1111111111111111 [9564f1]'), 'deny');
expect('SM buyuk calisan', S, M('a2222222222222222'), 'allow');
expect('SM kucuk bitmis', S, M('a3333333333333333'), 'allow');
expect('SM meta yok buyuk', S, M('a4444444444444444'), 'deny');
expect('SM tam esik (512000)', S, M('a5555555555555555'), 'allow');
expect('SM main', S, M('main'), 'allow');
expect('SM bilinmeyen ajan', S, M('a9999999999999999'), 'allow');
expect('SM isimli', S, M('researcher'), 'allow');

// ---------- Command ----------
const C = 'command-guard.js';
const B = (command, tool = 'Bash') => ({ session_id: 's1', cwd: TMP, tool_name: tool, tool_input: { command } });
expect('gh run watch', C, B('gh run watch 123 --exit-status'), 'deny', 'gh run watch');
expect('gh run watch PowerShell', C, B('gh run watch 123', 'PowerShell'), 'deny');
expect('cd && gh run watch', C, B('cd /c/x && gh run watch 1'), 'deny');
expect('$(gh run watch)', C, B('r=$(gh run watch 1)'), 'deny');
expect('yeni satirda gh run watch', C, B('echo a\ngh run watch 1'), 'deny');
expect('metinde anilan gh run watch', C, B('echo "`gh run watch` yasak" >> notlar.md'), 'allow');
expect('heredoc metinde anilan (yan kapi)', C, B("cat >> x.md <<'EOF'\n- `gh run watch` yasak\nEOF"), 'deny', 'Kabuga');
expect('gh run list', C, B('gh run list --branch main --limit 3'), 'allow');
expect('siradan komut', C, B('echo hi'), 'allow');
expect('docker volume prune', C, B('docker volume prune -f --filter label=x'), 'deny', 'prune');
expect('docker system prune', C, B('docker system prune -af'), 'deny', 'prune');
expect('docker prune && zinciri', C, B('cd x && docker image prune -f'), 'deny', 'prune');
expect('docker builder prune PowerShell', C, B('docker builder prune -f', 'PowerShell'), 'deny', 'prune');
expect('docker compose down -v serbest', C, B('docker compose -p val1 down -v'), 'allow');
expect('docker volume rm adli serbest', C, B('docker volume rm val1_db'), 'allow');
expect('docker rm -f -v-siz', C, B('docker rm -f app-pg'), 'deny', '-v olmadan');
expect('docker container rm -v-siz zincir', C, B('cd x && docker container rm pg1', 'PowerShell'), 'deny', '-v olmadan');
expect('docker rm -f -v serbest', C, B('docker rm -f -v app-pg'), 'allow');
expect('docker rm -fv serbest', C, B('docker rm -fv pg1 >/dev/null 2>&1 || true'), 'allow');
expect('docker rm --volumes serbest', C, B('docker rm --force --volumes pg1'), 'allow');
expect('docker volume rm -v gerekmez', C, B('docker volume rm abc'), 'allow');
expect('docker image rm -v gerekmez', C, B('docker image rm alpine:3.20'), 'allow');
expect('docker rm metinde anilir serbest', C, B('echo "docker rm yerine" >> notlar.md'), 'allow');
expect('prune metinde anilir serbest', C, B('echo "docker volume prune yasak" >> notlar.md'), 'allow');
expect('tirnakli cakisma isareti grep serbest', C, B("grep -n '^<<<<<<<' Docs/x.md"), 'allow');
expect('cift tirnakli cakisma isareti grep serbest', C, B('git diff --check; grep -c "<<<<<<< HEAD" a.md'), 'allow');
expect('tirnaksiz here-string yine yasak', C, B('cat <<< "metin" > a.txt'), 'deny', 'Kabuga');
// Parallel watch: silent outside the helper / outside Agent calls
expect('parallel-watch Agent disi sessiz', 'parallel-watch.js', { session_id: 's1', cwd: TMP, tool_name: 'Bash', tool_input: { command: 'echo' } }, 'allow');
expect('parallel-watch ana oturum sessiz', 'parallel-watch.js', { session_id: 's1', cwd: TMP, tool_name: 'Agent', tool_input: { description: '[yapim] T1' } }, 'allow');
// Bypassing the git guard
expect('PB_ satir ici push', C, B('PB_PROTECTED_BRANCHES=origin/main git push -u origin task/T1'), 'deny', 'atlama');
expect('PB_ cd && zinciri', C, B('cd /c/x && PB_PROTECTED_BRANCHES=x git push'), 'deny', 'atlama');
expect('export PB_', C, B('export PB_PROTECTED_BRANCHES=main; git push'), 'deny', 'atlama');
expect('PowerShell $env:PB_', C, B('$env:PB_PROTECTED_BRANCHES = "x"; git push', 'PowerShell'), 'deny', 'atlama');
expect('-c core.hooksPath', C, B('git -c core.hooksPath=/dev/null push origin x'), 'deny', 'atlama');
expect('push --no-verify', C, B('git push --no-verify origin x'), 'deny', 'atlama');
expect('commit --no-verify', C, B('git commit --no-verify -m "T1: x"'), 'deny', 'atlama');
expect('PB_ metinde anilir serbest', C, B('echo "PB_PROTECTED_BRANCHES= yasak" >> notlar.md'), 'allow');
expect('grep core.hooksPath serbest', C, B('git config --get core.hooksPath'), 'allow');
expect('git config core.hooksPath kurulum serbest', C, B('git config core.hooksPath scripts/git-hooks'), 'allow');
expect('siradan push serbest', C, B('git push -u origin task/T1'), 'allow');
// Script through a heredoc
expect('python - heredoc', C, B("python - <<'EOF'\nprint(1)\nEOF"), 'deny', 'Heredoc');
expect('python -I - heredoc', C, B('cd x && python -I - <<EOF\nprint(1)\nEOF'), 'deny', 'Heredoc');
expect('python3 heredoc', C, B('python3 <<EOF\nprint(1)\nEOF'), 'deny', 'Heredoc');
expect('node heredoc', C, B("node <<'JS'\nconsole.log(1)\nJS"), 'deny', 'Heredoc');
expect('bash heredoc', C, B('bash <<-SH\necho 1\nSH'), 'deny', 'Heredoc');
expect('cat heredoc | python', C, B("cat <<'EOF' | python -\nprint(1)\nEOF"), 'deny', 'Heredoc');
expect('cat heredoc > betik.py', C, B("cat > /tmp/a.py <<'EOF'\nprint(1)\nEOF"), 'deny', 'Heredoc');
expect('cat heredoc tee betik.js', C, B("cat <<'EOF' | tee s.js\nx\nEOF"), 'deny', 'Heredoc');
expect('bos heredoc python', C, B('python - <<EOF\nEOF'), 'deny', 'Heredoc');
expect('commit -F - heredoc serbest', C, B("git commit -F - <<'EOF'\ndocs: x\nEOF"), 'allow');
expect('commit $(cat heredoc) serbest', C, B("git commit -m \"$(cat <<'EOF'\ndocs: x\nEOF\n)\""), 'allow');
expect('pr body heredoc serbest', C, B("gh pr create --title t --body \"$(cat <<'EOF'\ngovde\nEOF\n)\""), 'allow');
expect('cat heredoc > notlar.md engel', C, B("cat > notlar.md <<'EOF'\nmetin\nEOF"), 'deny', 'Kabuga');
expect('here-string engel', C, B('python script.py <<< "girdi"'), 'deny', 'here-string');
expect('python dosyadan serbest', C, B('python -I betik.py'), 'allow');
expect('heredoc metinde anilir serbest', C, B('echo "python - <<EOF yasak" >> notlar.md'), 'allow');
expect('PowerShell heredoc kurali disi', C, B("python - <<'EOF'", 'PowerShell'), 'allow');
// Side doors
expect('bos heredoc /dev/null engel', C, B('cat > /dev/null <<EOF\nEOF'), 'deny', 'Kabuga');
expect('bos here-string engel', C, B('cat >/dev/null <<< ""'), 'deny', 'here-string');
expect('python -c engel', C, B('python -I -c "print(1)"'), 'deny', 'satir ici');
expect('python -X utf8 -c engel', C, B("python -I -X utf8 -c 'import sys'"), 'deny', 'satir ici');
expect('node -e engel', C, B('node -e "console.log(1)"'), 'deny', 'satir ici');
expect('python dosya -c argumani serbest', C, B('python -I betik.py -c ayar.json'), 'allow');
expect('git commit -F - heredoc hala serbest', C, B("git commit -F - <<'EOF'\ndocs: x\nEOF"), 'allow');
expect('gh pr create heredoc govde hala serbest', C, B("gh pr create --title t --body \"$(cat <<'EOF'\ngovde\nEOF\n)\""), 'allow');
expect('yasagi anan cumle serbest', C, B('echo "cat <<< ve python -c yasak" >> notlar.md'), 'allow');
expect('kaydirma operatoru serbest', C, B('echo $((1 << 3))'), 'allow');
expect('heredoc govdesinde gh pr create muafiyet vermez', C, B("D=x; grep a $D/l\ncat >> $D/progress.md <<'EOF'\n- dal, commit, push, gh pr create gecti\nEOF"), 'deny', 'Kabuga');
expect('heredoc govdesinde git commit muafiyet vermez', C, B("cat >> notlar.md <<'EOF'\ngit commit yapildi\nEOF"), 'deny', 'Kabuga');

// ---------- Sub-agent CI polling ban ----------
function mkMeta(id, description) {
  fs.writeFileSync(path.join(SUB, 'agent-' + id + '.meta.json'), JSON.stringify({ description, finished: false }));
}
mkMeta('ab000000000000001', '[yapim] T1 yapim');
mkMeta('ab000000000000002', '[kapanış] T1 kapanış');
mkMeta('ab000000000000003', '[doğrulama] T1');
mkMeta('ab000000000000004', 'T1 eski etiketsiz ajan');
mkMeta('ab000000000000005', '[yapım-para] T1');
const SA = (id, command, tool = 'Bash') => ({ session_id: 's1', cwd: TMP, agent_id: id, tool_name: tool, tool_input: tool === 'Monitor' ? { command, description: 'izle' } : { command } });
expect('[yapim] dal CI list', C, SA('ab000000000000001', 'gh run list --branch task/T1-x --limit 3'), 'deny', 'BITIR');
expect('[yapim] main CI list (Adim 0)', C, SA('ab000000000000001', 'gh run list --branch main --limit 3 --json databaseId,conclusion'), 'allow');
expect('[yapim] --branch=main', C, SA('ab000000000000001', 'gh run list --branch=main --limit 3'), 'allow');
expect('[yapim] dal adi main ile baslar', C, SA('ab000000000000001', 'gh run list --branch main-fix --limit 3'), 'deny');
expect('[yapim] run view log-failed', C, SA('ab000000000000001', 'gh run view 123 --log-failed | tail -50'), 'allow');
expect('[yapim] run view durum', C, SA('ab000000000000001', 'gh run view 123 --json status,conclusion'), 'deny');
expect('[kapanis] pr checks', C, SA('ab000000000000002', 'gh pr checks 5'), 'deny');
expect('[yapim-para] dongu yoklama', C, SA('ab000000000000005', 'for i in 1 2; do sleep 90; gh run list --branch task/x --limit 1; done'), 'deny');
expect('[yapim] main kontrol + dal yoklama ayni komut', C, SA('ab000000000000001', 'gh run list --branch main --limit 3; gh run list --branch task/x'), 'deny');
expect('[yapim] gh api actions/runs', C, SA('ab000000000000001', 'gh api repos/o/r/actions/runs?branch=task/x'), 'deny');
expect('[yapim] Monitor dal yoklama', C, SA('ab000000000000001', 'until gh run list --branch task/x | grep completed; do sleep 60; done', 'Monitor'), 'deny');
expect('[yapim] PowerShell dal yoklama', C, SA('ab000000000000001', 'gh run list --branch task/x', 'PowerShell'), 'deny');
expect('[yapim] git push serbest', C, SA('ab000000000000001', 'git push -u origin task/T1-x'), 'allow');
expect('[yapim] gh pr create serbest', C, SA('ab000000000000001', 'gh pr create --base main --title "T1: x" --body "ozet"'), 'allow');
expect('[dogrulama] dal CI serbest', C, SA('ab000000000000003', 'gh run list --branch task/T1-x --limit 3'), 'allow');
expect('etiketsiz eski ajan serbest', C, SA('ab000000000000004', 'gh run list --branch task/T1-x'), 'allow');
expect('meta yok serbest', C, SA('ab000000000000009', 'gh run list --branch task/T1-x'), 'allow');
expect('ana oturum dal CI serbest', C, B('gh run list --branch task/T1-x --limit 3'), 'allow');
{ const o = run(C, null, '{bozuk'); check('Komut bozuk JSON', decision(o) === 'deny'); }

// ---------- Context guard ----------
const X = 'context-guard.js';
const big = path.join(TMP, 'buyuk.md');
fs.writeFileSync(big, 'x'.repeat(150 * 1024));
const small = path.join(TMP, 'kucuk.md');
fs.writeFileSync(small, 'x'.repeat(1024));
const R = (file_path, extra = {}, agent_id) => ({ session_id: 's1', cwd: TMP, agent_id, tool_name: 'Read', tool_input: { file_path, ...extra } });
const XB = (command, agent_id, tool = 'Bash') => ({ session_id: 's1', cwd: TMP, agent_id, tool_name: tool, tool_input: { command } });
expect('Read buyuk dosya butun', X, R(big), 'deny', 'Buyuk dosya');
expect('Read buyuk dosya limitli', X, R(big, { offset: 1, limit: 200 }), 'allow');
expect('Read kucuk dosya butun', X, R(small), 'allow');
expect('Read olmayan dosya', X, R(path.join(TMP, 'yok.md')), 'allow');
expect('cat buyuk dosya', X, XB('cat ' + big), 'deny', 'dokme');
expect('cat buyuk | head serbest', X, XB('cat ' + big + ' | head -20'), 'allow');
expect('Get-Content buyuk PowerShell', X, XB('Get-Content "' + big + '"', undefined, 'PowerShell'), 'deny', 'dokme');
expect('cat kucuk serbest', X, XB('cat ' + small), 'allow');
function mkUsage(id, ctx) {
  const line = JSON.stringify({ type: 'assistant', requestId: 'r1', message: { id: 'm1', model: 'claude-sonnet-5-5', usage: { input_tokens: 10, cache_read_input_tokens: ctx, cache_creation_input_tokens: 0, output_tokens: 5 } } });
  fs.writeFileSync(path.join(SUB, 'agent-' + id + '.jsonl'), line + '\n');
}
mkMeta('ac000000000000001', '[kapanis] uzun adim');
mkUsage('ac000000000000001', 450000);   // general cap 400k
mkMeta('ac000000000000002', '[kapanis] kisa adim');
mkUsage('ac000000000000002', 120000);
expect('sinir asildi: Read engel', X, R(small, {}, 'ac000000000000001'), 'deny', 'baglam siniri');
expect('sinir asildi: Grep engel', X, { session_id: 's1', cwd: TMP, agent_id: 'ac000000000000001', tool_name: 'Grep', tool_input: { pattern: 'x' } }, 'deny', 'baglam siniri');
expect('sinir asildi: Agent engel', X, { session_id: 's1', cwd: TMP, agent_id: 'ac000000000000001', tool_name: 'Agent', tool_input: { description: '[ozet] x' } }, 'deny', 'baglam siniri');
expect('sinir asildi: sed engel', X, XB('sed -n 1,50p x.md', 'ac000000000000001'), 'deny', 'baglam siniri');
expect('sinir asildi: Write serbest', X, { session_id: 's1', cwd: TMP, agent_id: 'ac000000000000001', tool_name: 'Write', tool_input: { file_path: small, content: 'devir' } }, 'allow');
expect('sinir asildi: git commit push serbest', X, XB('git add -A && git commit -F msg.txt && git push -u origin x', 'ac000000000000001'), 'allow');
expect('sinir asildi: gh pr create serbest', X, XB('gh pr create --base main --title t --body-file b.md', 'ac000000000000001'), 'allow');
expect('sinir asildi: tarama serbest', X, XB("tr -cd '\\r' < a.md | wc -c", 'ac000000000000001'), 'allow');
expect('sinir asildi: tirnak icinde ; serbest', X, XB('gh pr create --base main --title "docs: x (v0.2); karar kaydi v0.200" --body-file b.md', 'ac000000000000001'), 'allow');
expect('sinir asildi: tarama dongusu serbest', X, XB('for f in a.md b.md; do echo "$f CR=$(tr -cd \'\\r\' < $f | wc -c)"; done', 'ac000000000000001'), 'allow');
expect('sinir asildi: dongude sed engel', X, XB('for f in a.md; do sed -n 1p $f; done', 'ac000000000000001'), 'deny', 'baglam siniri');
expect('sinir asildi: tirnak disi sed engel', X, XB('echo "a;b" ; sed -n 1p x.md', 'ac000000000000001'), 'deny', 'baglam siniri');
expect('sinir asildi: boruda tail serbest', X, XB('git push -q -u origin x 2>&1 | tail -3; git log -1 --format=%B | grep -ci "co-authored"', 'ac000000000000001'), 'allow');
expect('sinir asildi: degisken atamasi serbest', X, XB('S="C:/x y" && git add -A && git commit -q -F "$S/c.txt"', 'ac000000000000001'), 'allow');
expect('sinir asildi: atamadan sonra sed engel', X, XB('S=1 && sed -n 1p x.md', 'ac000000000000001'), 'deny', 'baglam siniri');
expect('sinir asildi: basta head engel', X, XB('head -500 x.md', 'ac000000000000001'), 'deny', 'baglam siniri');
expect('sinir altinda: Read serbest', X, R(small, {}, 'ac000000000000002'), 'allow');
expect('ana oturum sinirsiz', X, R(small), 'allow');
{ const o = run(X, null, '{bozuk'); check('Baglam bozuk JSON serbest (fail-open)', decision(o) === 'allow'); }

// ---------- SessionStart ----------
{
  const o = run('session-rules-reminder.js', { session_id: 's1', hook_event_name: 'SessionStart', source: 'startup' });
  const c = context(o);
  check('SessionStart baglam', o && o.hookSpecificOutput.hookEventName === 'SessionStart' && c.includes('ALT AJAN KURALLARI') && c.includes('[kapanis]'), c.slice(0, 80));
}


// ---------- Merge audit ----------
{
  const tp = path.join(TMP, 's1.jsonl');
  fs.writeFileSync(tp, '');
  const o = run('merge-audit.js', { session_id: 's1', transcript_path: tp, tool_name: 'Bash', tool_input: { command: 'gh pr merge 1 --squash' } });
  const c = context(o);
  check('Merge denetimi baglam', c.includes('MERGE DENETIMI') && /engellenen cagri \d+/.test(c), c.slice(0, 120));
  const o2 = run('merge-audit.js', { session_id: 's1', transcript_path: tp, tool_name: 'Bash', tool_input: { command: 'git status' } });
  check('Merge denetimi baska komutta sessiz', o2 === null);
  check('Merge denetimi etiket dagilimi', /dogrulama opus\/high x\d+/.test(c), c);
  check('Merge denetimi belirtec olcumu', c.includes('BELIRTEC OLCUMU') && c.includes('sonnet-5-5'), c.slice(0, 400));
  check('Merge denetimi baglam siniri uyarisi', c.includes('baglam siniri asildi: [kapanis] uzun adim'), c.slice(0, 600));
  const o3 = run('merge-audit.js', { session_id: 's1', hook_event_name: 'PostToolUseFailure', transcript_path: tp, tool_name: 'Bash', tool_input: { command: 'gh pr merge 1 --squash && cat yok.txt' } });
  check('Merge denetimi hata sonrasinda da calisir', o3 && o3.hookSpecificOutput.hookEventName === 'PostToolUseFailure' && context(o3).includes('BELIRTEC OLCUMU'), JSON.stringify(o3).slice(0, 200));
  const ulog = path.join(TMP, 'token-usage.log');
  check('Merge denetimi belirtec gunlugu', fs.existsSync(ulog) && fs.readFileSync(ulog, 'utf8').includes('s1'));
}

// ---------- Helper mode ----------
// Switch off (kit rule file): [yonetici] is refused, the guards are silent.
expect('dugme kapali: [yonetici] reddedilir', G, A('[yonetici] yardimci 1', 'opus', 'medium'), 'deny');
{
  const SUBK = path.join(TMP, 'sub-kapali');
  fs.mkdirSync(SUBK);
  fs.writeFileSync(path.join(SUBK, 'agent-ae000000000000001.meta.json'), JSON.stringify({ description: '[kapanis] isci', spawnDepth: 2, parentAgentId: 'x' }));
  const r = spawnSync(process.execPath, [path.join(HOOKS, 'helper-guard.js')], { input: JSON.stringify({ session_id: 's1', cwd: TMP, agent_id: 'ae000000000000001', tool_name: 'Bash', tool_input: { command: 'gh pr merge 5 --squash' } }), env: { ...ENV, AGENT_SUBAGENTS_DIR: SUBK }, encoding: 'utf8' });
  check('dugme kapali: isci merge serbest', r.status === 0 && !(r.stdout || '').trim(), r.stdout);
}
// Switch on: temporary rule file + temporary project/sub-agent/state directories.
const SUBH = path.join(TMP, 'sub-helper');
const STATE = path.join(TMP, 'helper-state');
fs.mkdirSync(SUBH); fs.mkdirSync(STATE);
const rulesH = JSON.parse(fs.readFileSync(BASE_RULES, 'utf8'));
rulesH.tags.yonetici = { models: ['opus'], efforts: ['medium', 'high'], requiresHelperMode: true, description: 'test' };
rulesH.helperMode = { enabled: true, projects: ['test-proj'], helperTag: 'yonetici', stateDir: STATE, staleMinutes: 15, stopBlockMax: 2, stopReasons: ['full', 'question', 'review', 'done'] };
rulesH.tagContextCaps = { yonetici: 400000 };
const RULESH = path.join(TMP, 'rules-helper.json');
fs.writeFileSync(RULESH, JSON.stringify(rulesH));
const GHSTUB = path.join(TMP, 'gh-stub.json');
fs.writeFileSync(GHSTUB, JSON.stringify({ 'o/r': [10, 11] }));
const ENVH = { ...ENV, AGENT_RULES_PATH: RULESH, HELPER_PROJECT: 'test-proj', AGENT_SUBAGENTS_DIR: SUBH, HELPER_GH_STUB: GHSTUB };
function runH(hook, input, env = ENVH) {
  const r = spawnSync(process.execPath, [path.join(HOOKS, hook)], { input: JSON.stringify(input), env, encoding: 'utf8', timeout: 15000 });
  if (r.status !== 0) throw new Error(hook + ' cikis kodu ' + r.status + ': ' + r.stderr);
  const out = (r.stdout || '').trim();
  return out ? JSON.parse(out) : null;
}
function expectH(name, hook, input, want, reasonIncludes, env) {
  const o = runH(hook, input, env);
  const d = decision(o);
  check(name, d === want && (!reasonIncludes || reason(o).includes(reasonIncludes)), 'karar=' + d + ' ' + reason(o));
}
function mkH(id, meta, ageMin = 0, usageCtx) {
  fs.writeFileSync(path.join(SUBH, 'agent-' + id + '.meta.json'), JSON.stringify(meta));
  const lines = [JSON.stringify({ type: 'user', timestamp: new Date(Date.now() - ageMin * 60000).toISOString(), message: { content: 'x' } })];
  if (usageCtx) lines.push(JSON.stringify({ type: 'assistant', requestId: 'r' + id, message: { id: 'm' + id, model: 'claude-opus-5-5', usage: { input_tokens: 10, cache_read_input_tokens: usageCtx, cache_creation_input_tokens: 0, output_tokens: 5 } } }));
  const p = path.join(SUBH, 'agent-' + id + '.jsonl');
  fs.writeFileSync(p, lines.join('\n') + '\n');
  if (ageMin) { const t = new Date(Date.now() - ageMin * 60000); fs.utimesSync(p, t, t); }
}
const HG = 'helper-guard.js';
const HP = 'helper-stop-guard.js';
const AH = (description, model, effort, agent_id, extra = {}) => ({ session_id: 's1', cwd: TMP, agent_id, tool_name: 'Agent', tool_input: { description, model, effort, prompt: 'x', subagent_type: 'general-purpose', ...extra } });
const BH = (command, agent_id, extra = {}, tool = 'Bash') => ({ session_id: 's1', cwd: TMP, agent_id, tool_name: tool, tool_input: { command, ...extra } });
expectH('acik: ana oturum [yonetici] opus medium', G, AH('[yonetici] yardimci 1', 'opus', 'medium'), 'allow');
expectH('acik: [yonetici] opus high', G, AH('[yonetici] yardimci 1', 'opus', 'high'), 'allow');
expectH('acik: [yonetici] sonnet', G, AH('[yonetici] yardimci 1', 'sonnet', 'medium'), 'deny');
expectH('acik: ilk yardimci (calisan yok)', HG, AH('[yonetici] yardimci 1', 'opus', 'medium'), 'allow');
expectH('acik: ayni mesajda ikinci yardimci (kilit, meta henuz yok)', HG, AH('[yonetici] yardimci 1b', 'opus', 'medium'), 'deny', 'son 30 sn');
const unlock = () => fs.rmSync(path.join(STATE, '.helper-lock'), { force: true });
unlock();
// A call the model guard will refuse does not take the lock
expectH('acik: yanlis modelli [yonetici] kilit almaz', HG, AH('[yonetici] yardimci 1', 'sonnet', 'medium'), 'allow');
expectH('acik: duzeltilmis cagri hemen acilir', HG, AH('[yonetici] yardimci 1', 'opus', 'medium'), 'allow');
unlock();
mkH('af000000000000001', { description: '[yonetici] yardimci 1', spawnDepth: 1, finished: false });
mkH('af000000000000002', { description: '[ozet] isci 1', spawnDepth: 2, parentAgentId: 'af000000000000001', finished: false });
mkH('af000000000000003', { description: '[dogrulama] kontrolcu 1', spawnDepth: 3, parentAgentId: 'af000000000000002', finished: false });
expectH('acik: ikinci yardimci (biri calisiyor)', HG, AH('[yonetici] yardimci 2', 'opus', 'medium'), 'deny', 'tek yardimci');
expectH('acik: yardimci [yonetici] acamaz', HG, AH('[yonetici] yardimci 2', 'opus', 'medium', 'af000000000000001'), 'deny', 'yalniz ana oturum');
expectH('acik: isci [yonetici] acamaz', HG, AH('[yonetici] yardimci 2', 'opus', 'medium', 'af000000000000002'), 'deny', 'yalniz ana oturum');
expectH('acik: yardimci isci acar (on plan)', HG, AH('[ozet] isci 2', 'sonnet', 'low', 'af000000000000001'), 'allow');
expectH('acik: yardimci arka planda ajan', HG, AH('[ozet] isci 2', 'sonnet', 'low', 'af000000000000001', { run_in_background: true }), 'deny', 'arka planda ajan');
expectH('acik: yardimci arka planda Bash', HG, BH('node wait.js', 'af000000000000001', { run_in_background: true }), 'deny', 'arka planda komut');
expectH('acik: yardimci arka planda PowerShell', HG, BH('gh pr checks 5', 'af000000000000001', { run_in_background: true }, 'PowerShell'), 'deny', 'arka planda komut');
expectH('acik: yardimci on planda Bash', HG, BH('node wait.js', 'af000000000000001'), 'allow');
expectH('acik: yardimci Monitor', HG, { session_id: 's1', cwd: TMP, agent_id: 'af000000000000001', tool_name: 'Monitor', tool_input: { command: 'x' } }, 'deny', 'Monitor');
expectH('acik: yardimci merge eder', HG, BH('gh pr merge 5 --squash --repo o/r', 'af000000000000001'), 'allow');
expectH('acik: isci gh pr merge', HG, BH('cd x && gh pr merge 5 --squash', 'af000000000000002'), 'deny', 'isci merge edemez');
expectH('acik: isci gh api merge', HG, BH('gh api -X PUT repos/o/r/pulls/5/merge', 'af000000000000002'), 'deny', 'isci merge edemez');
expectH('acik: isci PowerShell merge', HG, BH('gh pr merge 5', 'af000000000000002', {}, 'PowerShell'), 'deny', 'isci merge edemez');
expectH('acik: isci metinde gh pr merge serbest', HG, BH('git commit -m "isci gh pr merge calistirmaz"', 'af000000000000002'), 'allow');
// Evasion forms
expectH('acik: isci bash -c merge', HG, BH('bash -c "gh pr merge 5 --repo o/r --squash"', 'af000000000000002'), 'deny', 'kabuk cagiricisi');
expectH("acik: isci sh -c merge", HG, BH("sh -c 'gh pr merge 5'", 'af000000000000002'), 'deny', 'kabuk cagiricisi');
expectH('acik: isci pwsh -Command merge', HG, BH('pwsh -NoProfile -Command "gh pr merge 5"', 'af000000000000002'), 'deny', 'kabuk cagiricisi');
expectH('acik: isci cmd /c merge', HG, BH('cmd /c "gh pr merge 5"', 'af000000000000002', {}, 'PowerShell'), 'deny', 'kabuk cagiricisi');
expectH('acik: isci gh.exe merge', HG, BH('gh.exe pr merge 5 --squash', 'af000000000000002'), 'deny', 'isci merge edemez');
expectH('acik: isci "gh" tirnakli merge', HG, BH('"C:/Program Files/GitHub CLI/gh.exe" pr merge 5', 'af000000000000002'), 'deny', 'isci merge edemez');
expectH('acik: isci gh pr -R merge', HG, BH('gh pr -R o/r merge 5', 'af000000000000002'), 'deny', 'isci merge edemez');
expectH('acik: isci graphql mergePullRequest', HG, BH("gh api graphql -f query='mutation { mergePullRequest(input:{pullRequestId:\"x\"}) { clientMutationId } }'", 'af000000000000002'), 'deny', 'isci merge edemez');
fs.writeFileSync(path.join(TMP, 'birlestir.sh'), 'gh pr merge 5 --squash\n');
fs.writeFileSync(path.join(TMP, 'birlestir.js'), "require('child_process').execSync('gh pr merge 5');\n");
expectH('acik: isci betik dosyasiyla merge (sh)', HG, BH('bash birlestir.sh', 'af000000000000002'), 'deny', 'betik');
expectH('acik: isci betik dosyasiyla merge (node)', HG, BH('node ' + path.join(TMP, 'birlestir.js'), 'af000000000000002'), 'deny', 'betik');
expectH('acik: isci gh pr view mergeable serbest', HG, BH('gh pr view 5 --json mergeable,state', 'af000000000000002'), 'allow');
expectH('acik: isci gh pr list merged serbest', HG, BH('gh pr list --state merged --limit 5', 'af000000000000002'), 'allow');
expectH('acik: isci zararsiz betik serbest', HG, BH('node ' + path.join(TMP, 'yok.js'), 'af000000000000002'), 'allow');
// More evasion forms
const WK = 'af000000000000002';
expectH('acik: isci eval merge', HG, BH('eval "gh pr merge 9"', WK), 'deny', 'isci merge edemez');
expectH('acik: isci degiskenle merge', HG, BH('G=gh; $G pr merge 9', WK), 'deny', 'isci merge edemez');
expectH('acik: isci gh alias merge', HG, BH('gh alias set mm "pr merge" && gh mm 9', WK), 'deny', 'isci merge edemez');
expectH('acik: isci git alias merge', HG, BH('git config alias.m "!gh pr merge 9" && git m', WK), 'deny', 'isci merge edemez');
fs.mkdirSync(path.join(TMP, 'alt'), { recursive: true });
fs.writeFileSync(path.join(TMP, 'alt', 'm.sh'), 'gh pr merge 9\n');
fs.writeFileSync(path.join(TMP, 'm2.js'), "require('child_process').spawnSync('gh', ['pr', 'merge', '9']);\n");
fs.writeFileSync(path.join(TMP, 'yorum.sh'), '# isci gh pr merge calistiramaz\necho tamam\n');
expectH('acik: isci cat | bash merge', HG, BH('cat alt/m.sh | bash', WK), 'deny', 'betik');
expectH('acik: isci source merge', HG, BH('source alt/m.sh', WK), 'deny', 'betik');
expectH('acik: isci . betik merge', HG, BH('. alt/m.sh', WK), 'deny', 'betik');
expectH('acik: isci cd + goreli betik', HG, BH('cd alt && bash m.sh', WK), 'deny', 'betik');
expectH('acik: isci arguman dizisiyle merge', HG, BH('node m2.js', WK), 'deny', 'betik');
expectH('acik: isci curl merge', HG, BH('curl -X PUT -H "Authorization: token $(gh auth token)" https://api.github.com/repos/o/r/pulls/9/merge', WK), 'deny', 'isci merge edemez');
expectH('acik: isci curl tirnakli url merge', HG, BH('curl -X PUT "https://api.github.com/repos/o/r/pulls/9/merge"', WK), 'deny', 'isci merge edemez');
expectH('acik: isci gh api merges', HG, BH('gh api repos/o/r/merges -f base=main -f head=x', WK), 'deny', 'isci merge edemez');
expectH('acik: isci git push :main', HG, BH('git push origin deneme/x:main', WK), 'deny', 'isci merge edemez');
// Quoted absolute path and Git Bash path
const mAbs = path.join(TMP, 'alt', 'm.sh').replace(/\\/g, '/');
expectH('acik: isci cat "mutlak" | bash merge', HG, BH('cat "' + mAbs + '" | bash', WK), 'deny', 'betik');
if (process.platform === 'win32') {
  const msys = mAbs.replace(/^([A-Za-z]):\//, (_, d) => '/' + d.toLowerCase() + '/');
  expectH('acik: isci Git Bash yoluyla betik merge', HG, BH('bash ' + msys, WK), 'deny', 'betik');
}
expectH('acik: isci cat dosya | grep serbest', HG, BH('cat "' + mAbs + '" | grep merge', WK), 'allow');
// Quote joining, PowerShell, gh api @file
expectH('acik: isci gh pr "merge"', HG, BH('gh pr "merge" 9', WK), 'deny', 'isci merge edemez');
expectH('acik: isci gh "pr" merge', HG, BH('gh "pr" merge 9', WK), 'deny', 'isci merge edemez');
expectH('acik: isci mer\\ge', HG, BH('gh pr mer\\ge 9', WK), 'deny', 'isci merge edemez');
expectH("acik: isci m''erge", HG, BH("gh pr m''erge 9", WK), 'deny', 'isci merge edemez');
expectH('acik: isci tirnak karisikligi', HG, BH("echo \"a'b\" ; gh pr merge 9 ; echo 'c'", WK), 'deny', 'isci merge edemez');
expectH('acik: isci Invoke-Expression', HG, BH('Invoke-Expression "gh pr merge 9"', WK, {}, 'PowerShell'), 'deny', 'isci merge edemez');
expectH('acik: isci iex', HG, BH("iex 'gh pr merge 9'", WK, {}, 'PowerShell'), 'deny', 'isci merge edemez');
expectH('acik: isci Start-Process', HG, BH("Start-Process gh -ArgumentList 'pr','merge','9'", WK, {}, 'PowerShell'), 'deny', 'isci merge edemez');
fs.writeFileSync(path.join(TMP, 'q.graphql'), 'mutation { mergePullRequest(input:{pullRequestId:"x"}) { clientMutationId } }\n');
expectH('acik: isci gh api -F @dosya', HG, BH('gh api graphql -F query=@q.graphql', WK), 'deny', 'isci merge edemez');
// Script input redirection, ANSI quote, commit text exemption
fs.writeFileSync(path.join(TMP, 'm.txt'), 'gh pr merge 9\n');
fs.writeFileSync(path.join(TMP, 'msg.txt'), 'docs: kural\n\nisci gh pr merge calistiramaz\n');
expectH('acik: isci bash < betik', HG, BH('bash < alt/m.sh', WK), 'deny', 'betik');
expectH('acik: isci sh -s < betik', HG, BH('sh -s < alt/m.sh', WK), 'deny', 'betik');
expectH('acik: isci bash -c "$(cat m.txt)"', HG, BH('bash -c "$(cat m.txt)"', WK), 'deny', 'isci merge edemez');
expectH("acik: isci gh pr $'merge'", HG, BH("gh pr $'merge' 9", WK), 'deny', 'isci merge edemez');
expectH('acik: isci commit -m "$(cat msg.txt)" serbest', HG, BH('git commit -m "$(cat msg.txt)"', WK), 'allow');
expect('komut bekcisi: commit + baska satirda heredoc', C, B("git commit --allow-empty -m x; cat > n.txt <<'X'\ngh pr merge 9\nX"), 'deny', 'Kabuga');
// Commit / PR text with `;` in the title is not refused by mistake
expect('gh pr create basliginda ; + heredoc govde', C, B("gh pr create --base main --title \"docs: x; karar kaydi v0.2\" --body \"$(cat <<'EOF'\nGovde.\nEOF\n)\""), 'allow');
expect('git commit -m "a; b" -F - heredoc', C, B("git commit -m \"a; b\" -F - <<'EOF'\ngovde\nEOF"), 'allow');
expect('commit basliginda && ve heredoc', C, B("git add -A && git commit -F - <<'EOF'\ndocs: a && b; c\nEOF"), 'allow');
expect('gercek PR basligi (kesme isareti ve ;)', C, B("gh pr create --base main --title \"docs: asama 8 arsiv isareti ve asama 9'a devir (6. adim) -- itiraz yok; 09 v0.25; karar kaydi v0.225; X-1400\" --body \"$(cat <<'EOF'\n## Ozet\n- madde; diger\nEOF\n)\""), 'allow');
expect('tirnak disi ; ile heredoc hala yasak', C, B("git commit -m \"a; b\"; cat > n.txt <<'X'\ny\nX"), 'deny', 'Kabuga');
// Backslash outside quotes and ANSI quotes do not mislead the splitter
expect('\\" ile tirnak kacisi + python -c', C, B('git commit -m x \\"; python -c "print(1)"'), 'deny', 'satir ici');
expect("$'a\\'b' + heredoc", C, B("git commit -m $'a\\'b' ; cat > n.txt <<X\ny\nX"), 'deny', 'Kabuga');
// Line continuation, log write forms, `.` positions
expect('\\ ile surdurulen PR komutu + heredoc govde', C, B("gh pr create --base main --title t \\\n  --body \"$(cat <<'EOF'\ngovde\nEOF\n)\""), 'allow');
expectH('isci install ile gunluge yazar', HG, BH('install -m 644 sahte.log ~/.claude/logs/subagent-calls.log', 'af000000000000002'), 'deny', 'gunlugune');
expectH('isci Copy-Item ile gunluge yazar', HG, BH("Copy-Item sahte.log 'C:/Users/x/.claude/logs/subagent-calls.log'", 'af000000000000002', {}, 'PowerShell'), 'deny', 'gunlugune');
expectH('isci >| ile gunluge yazar', HG, BH('echo x >| ~/.claude/logs/subagent-calls.log', 'af000000000000002'), 'deny', 'gunlugune');
expectH('isci grep -n tee gunluk okur', HG, BH('grep -n tee ~/.claude/logs/subagent-calls.log', 'af000000000000002'), 'allow');
fs.writeFileSync(path.join(TMP, 'm'), 'gh pr merge 9\n');
expectH('yeni satirda . ./m', HG, BH('echo a\n. ./m', 'af000000000000002'), 'deny', 'betik');
expectH('then . ./m', HG, BH('if true; then . ./m; fi', 'af000000000000002'), 'deny', 'betik');
// . ./m
fs.writeFileSync(path.join(TMP, 'm'), 'gh pr merge 9\n');
expectH('acik: isci . ./m', HG, BH('. ./m', 'af000000000000002'), 'deny', 'betik');
// Quoted rm / node in a log-reading command is not a false refusal
expectH('acik: isci grep "rm" gunluk', HG, BH('grep -n "rm" ~/.claude/logs/subagent-calls.log | tail -3', 'af000000000000002'), 'allow');
expectH('acik: yardimci grep "install" gunluk', HG, BH("grep -c 'install' ~/.claude/logs/subagent-calls.log", 'af000000000000001'), 'allow');
expectH('acik: isci cp ile gunluge yazar', HG, BH('cp sahte.log ~/.claude/logs/subagent-calls.log', 'af000000000000002'), 'deny', 'gunlugune');
// Script without extension
fs.writeFileSync(path.join(TMP, 'm'), 'gh pr merge 9\n');
expectH('acik: isci bash m.txt', HG, BH('bash m.txt', WK), 'deny', 'betik');
expectH('acik: isci sh ./m', HG, BH('sh ./m', WK), 'deny', 'betik');
expectH('acik: isci bash -c serbest metin', HG, BH('bash -c "echo merhaba"', WK), 'allow');
// node / rm in another part of a log-reading command does not block
expectH('acik: isci gunlugu okur + node', HG, BH('grep MERGE ~/.claude/logs/subagent-calls.log | node say.js', WK), 'allow');
expectH('acik: isci gunlugu okur + rm', HG, BH('rm -f gecici.txt; tail -3 ~/.claude/logs/subagent-calls.log', WK), 'allow');
expectH('acik: isci gunluge AppendAllText', HG, BH("[IO.File]::AppendAllText('C:/Users/x/.claude/logs/subagent-calls.log', 'y')", WK, {}, 'PowerShell'), 'deny', 'gunlugune');
// Guard log
const LOGP = path.join(os.homedir(), '.claude', 'logs', 'subagent-calls.log');
expectH('acik: isci gunluge Write', HG, { session_id: 's1', cwd: TMP, agent_id: WK, tool_name: 'Write', tool_input: { file_path: LOGP, content: 'x' } }, 'deny', 'gunlugune');
expectH('acik: yardimci gunluge Edit', HG, { session_id: 's1', cwd: TMP, agent_id: 'af000000000000001', tool_name: 'Edit', tool_input: { file_path: LOGP, old_string: 'a', new_string: 'b' } }, 'deny', 'gunlugune');
expectH('acik: isci gunluge >>', HG, BH('echo x >> ~/.claude/logs/subagent-calls.log', WK), 'deny', 'gunlugune');
expectH('acik: isci gunlugu okur', HG, BH('grep MERGE ~/.claude/logs/subagent-calls.log 2>/dev/null | tail -5', WK), 'allow');
expectH('acik: ana oturum gunluge yazar', HG, { session_id: 's1', cwd: TMP, tool_name: 'Write', tool_input: { file_path: LOGP, content: 'x' } }, 'allow');
// Merge handed to an interpreter through a heredoc (both guards)
expectH('acik: isci git tag + env bash heredoc', HG, BH("git tag -l; env bash <<'X'\ngh pr merge 9\nX", WK), 'deny', 'isci merge edemez');
expectH('acik: isci commit + source /dev/stdin heredoc', HG, BH("git commit --allow-empty -m x && source /dev/stdin <<'X'\ngh pr merge 9\nX", WK), 'deny', 'isci merge edemez');
expect('komut bekcisi: env bash heredoc', C, B("git tag -l; env bash <<'X'\necho 1\nX"), 'deny', 'Heredoc');
expect('komut bekcisi: source /dev/stdin heredoc', C, B("git commit --allow-empty -m x && source /dev/stdin <<'X'\necho 1\nX"), 'deny', 'Heredoc');
// False refusals
expectH('acik: isci gh pr comment --body merge serbest', HG, BH('gh pr comment 9 --body merge', WK), 'allow');
expectH('acik: isci gh pr edit --add-label merge serbest', HG, BH('gh pr edit 9 --add-label merge', WK), 'allow');
expectH("acik: isci bash -c commit metni serbest", HG, BH("bash -c \"git commit -m 'gh pr merge kurali'\"", WK), 'allow');
// False refusals
expectH('acik: isci --head merge-cart serbest', HG, BH('gh pr create --base main --head merge-cart --title t --body b', WK), 'allow');
expectH('acik: isci --body-file merge.md serbest', HG, BH('gh pr create --base main --title t --body-file merge.md', WK), 'allow');
expectH('acik: isci yorumda merge anan betik serbest', HG, BH('bash yorum.sh', WK), 'allow');
expectH('acik: bekci testlerini kosmak serbest', HG, BH('node ' + path.join(HOOKS, 'test', 'run-tests.js'), WK), 'allow');
expectH('acik: isci grep gh pr merge serbest', HG, BH('grep -rn "gh pr merge" .claude/', WK), 'allow');
expectH('acik: isci git push dal serbest', HG, BH('git push -u origin deneme/x', WK), 'allow');
// The background ban applies to the helper only
expectH('acik: isci arka planda Bash serbest', HG, BH('npm run dev', 'af000000000000002', { run_in_background: true }), 'allow');
expectH('acik: isci Monitor serbest', HG, { session_id: 's1', cwd: TMP, agent_id: 'af000000000000002', tool_name: 'Monitor', tool_input: { command: 'x' } }, 'allow');
expectH('acik: isci kontrolcu acar', HG, AH('[dogrulama] kontrolcu 2', 'opus', 'high', 'af000000000000002'), 'allow');
expectH('acik: kontrolcu ajan acamaz', HG, AH('[arama] x', 'haiku', 'low', 'af000000000000003'), 'deny', 'kontrolcu');
expectH('acik: kontrolcu merge edemez', HG, BH('gh pr merge 5', 'af000000000000003'), 'deny', 'merge edemez');
expectH('acik: ana oturum merge', HG, BH('gh pr merge 5 --squash'), 'allow');
expectH('acik: ana oturum Monitor', HG, { session_id: 's1', cwd: TMP, tool_name: 'Monitor', tool_input: { command: 'x' } }, 'allow');
expectH('acik: baska proje isci merge serbest', HG, BH('gh pr merge 5', 'af000000000000002'), 'allow', null, { ...ENVH, HELPER_PROJECT: 'baska-proje' });
// Silent helper (crashed without a record): an unfinished helper silent for 20 min counts as dead.
fs.writeFileSync(path.join(SUBH, 'agent-af000000000000001.meta.json'), JSON.stringify({ description: '[yonetici] yardimci 1', spawnDepth: 1, finished: true }));
mkH('af000000000000009', { description: '[yonetici] yardimci 0 (coktu)', spawnDepth: 1, finished: false }, 20);
expectH('acik: sessiz (coken) yardimci engellemez', HG, AH('[yonetici] yardimci 2', 'opus', 'medium'), 'allow');
unlock();
// Helper marked dead by the main session
mkH('af00000000000000a', { description: '[yonetici] yardimci durduruldu', spawnDepth: 1, finished: false });
expectH('acik: durdurulan yardimci isaretsiz engeller', HG, AH('[yonetici] yardimci 2', 'opus', 'medium'), 'deny', 'tek yardimci');
fs.writeFileSync(path.join(STATE, 'dead-helpers.json'), JSON.stringify(['af00000000000000a']));
expectH('acik: olu isaretli yardimci engellemez', HG, AH('[yonetici] yardimci 2', 'opus', 'medium'), 'allow');
unlock();
// Switch off, project listed
{
  const rOff = JSON.parse(JSON.stringify(rulesH)); rOff.helperMode.enabled = false;
  const RULESOFF = path.join(TMP, 'rules-off.json'); fs.writeFileSync(RULESOFF, JSON.stringify(rOff));
  const ENVOFF = { ...ENVH, AGENT_RULES_PATH: RULESOFF };
  expectH('kapali (proje listede): [yonetici] reddedilir', G, AH('[yonetici] yardimci 1', 'opus', 'medium'), 'deny', 'yalniz yonetici yardimci duzeni', ENVOFF);
  expectH('kapali (proje listede): isci merge serbest', HG, BH('gh pr merge 5', 'af000000000000002'), 'allow', null, ENVOFF);
  expectH('kapali (proje listede): alt ajan arka plan serbest', HG, BH('x', 'af000000000000001', { run_in_background: true }), 'allow', null, ENVOFF);
  check('kapali (proje listede): bitis bekcisi sessiz', runH(HP, { session_id: 's1', cwd: TMP, agent_id: 'af000000000000009', hook_event_name: 'SubagentStop' }, ENVOFF) === null);
}
// Context cap: helper 400k, worker 400k (general cap).
mkH('ag000000000000001', { description: '[yonetici] yardimci 3', spawnDepth: 1, finished: true }, 0, 300000);
mkH('ag000000000000002', { description: '[ozet] isci 3', spawnDepth: 2, parentAgentId: 'ag000000000000001', finished: true }, 0, 450000);
mkH('ag000000000000003', { description: '[yonetici] yardimci 4', spawnDepth: 1, finished: true }, 0, 450000);
const RH = (agent_id) => ({ session_id: 's1', cwd: TMP, agent_id, tool_name: 'Read', tool_input: { file_path: small } });
expectH('acik: yardimci 300k okur (sinir 400k)', X, RH('ag000000000000001'), 'allow');
expectH('acik: isci 450k okuyamaz (sinir 400k)', X, RH('ag000000000000002'), 'deny', 'Alt ajan baglam');
expectH('acik: yardimci 450k okuyamaz', X, RH('ag000000000000003'), 'deny', 'durma kaydini reason "full"');
expectH('acik: yardimci 450k durma kaydi yazar', X, { session_id: 's1', cwd: TMP, agent_id: 'ag000000000000003', tool_name: 'Write', tool_input: { file_path: small, content: 'x' } }, 'allow');
// Stop record (SubagentStop).
const STOP = id => ({ session_id: 's1', cwd: TMP, agent_id: id, hook_event_name: 'SubagentStop', stop_hook_active: false });
const blockOf = o => (o && o.decision) || 'allow';
mkH('ah000000000000001', { description: '[yonetici] yardimci 5', spawnDepth: 1, finished: false });
check('stop: isci bitisi serbest', runH(HP, STOP('af000000000000002')) === null);
check('stop: kayitsiz yardimci 1. engel', blockOf(runH(HP, STOP('ah000000000000001'))) === 'block');
{ const o = runH(HP, STOP('ah000000000000001')); check('stop: kayitsiz yardimci 2. engel', blockOf(o) === 'block' && o.reason.includes('2/2'), JSON.stringify(o)); }
check('stop: 3. denemede birakir', runH(HP, STOP('ah000000000000001')) === null);
check('stop: birakis UYARI yazildi', fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8').includes('durma kaydi eksikken birakildi'));
const writeRec = rec => fs.writeFileSync(path.join(STATE, 'stop-record.json'), JSON.stringify(rec));
const writeList = steps => fs.writeFileSync(path.join(STATE, 'work-list.json'), JSON.stringify({ steps }));
const fullRec = { reason: 'full', time: new Date().toISOString(), last_merge_sha: 'abc', unfinished_work: null, next_step: 'D3', task_file: 'g.md' };
mkH('ah000000000000002', { description: '[yonetici] yardimci 6', spawnDepth: 1, finished: false });
writeRec(fullRec); writeList([{ id: 'D1', status: 'done', pr: 10, repo: 'o/r' }, { id: 'D2', status: 'done', pr: 11, repo: 'o/r' }, { id: 'D3', status: 'waiting' }]);
check('stop: tam kayit + merged adimlar serbest', runH(HP, STOP('ah000000000000002')) === null);
writeList([{ id: 'D1', status: 'done', pr: 10, repo: 'o/r' }, { id: 'D2', status: 'done', pr: 12, repo: 'o/r' }]);
{ const o = runH(HP, STOP('ah000000000000002')); check('stop: bitti ama MERGED degil engel', blockOf(o) === 'block' && o.reason.includes('#12'), JSON.stringify(o)); }
writeList([{ id: 'D1', status: 'done', pr: 10, repo: 'o/r' }]);
writeRec({ ...fullRec, reason: 'question', question: '' });
mkH('ah000000000000003', { description: '[yonetici] yardimci 7', spawnDepth: 1, finished: false });
{ const o = runH(HP, STOP('ah000000000000003')); check('stop: soru metinsiz engel', blockOf(o) === 'block' && o.reason.includes('soru metni'), JSON.stringify(o)); }
writeRec({ ...fullRec, reason: 'wait' });
{ const o = runH(HP, STOP('ah000000000000003')); check('stop: gecersiz neden engel', blockOf(o) === 'block' && o.reason.includes('reason su'), JSON.stringify(o)); }
writeRec(fullRec);
{ const t = new Date(Date.now() - 30 * 60000); fs.utimesSync(path.join(STATE, 'stop-record.json'), t, t); }
mkH('ah000000000000004', { description: '[yonetici] yardimci 8', spawnDepth: 1, finished: false });
{ const o = runH(HP, STOP('ah000000000000004')); check('stop: eski kayit engel', blockOf(o) === 'block' && o.reason.includes('eski kayit'), JSON.stringify(o)); }
writeRec(fullRec); writeList([{ id: 'D1', status: 'done', pr: 3, repo: 'baska/repo' }]);
mkH('ah000000000000005', { description: '[yonetici] yardimci 9', spawnDepth: 1, finished: false });
check('stop: GitHub yok -> serbest', runH(HP, STOP('ah000000000000005')) === null);
check('stop: GitHub yok UYARI', fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8').includes('ulasilamadi'));
writeRec({ ...fullRec, task_file: '' }); writeList([{ id: 'D1', status: 'done', pr: 10, repo: 'o/r' }]);
mkH('ah000000000000006', { description: '[yonetici] yardimci 10', spawnDepth: 1, finished: false });
{ const o = runH(HP, STOP('ah000000000000006')); check('stop: task_file bos engel', blockOf(o) === 'block' && o.reason.includes('task_file'), JSON.stringify(o)); }
writeRec({ ...fullRec, reason: 'done', next_step: '', task_file: '' });
check('stop: done ise task_file bos olabilir', runH(HP, STOP('ah000000000000006')) === null);
// Merge audit: the helper's cap is 400k; command moved to the background and merge record.
{
  const SUBC = path.join(TMP, 'sub-cap');
  fs.mkdirSync(SUBC);
  const mkC = (id, desc, depth, parent, ctx) => {
    fs.writeFileSync(path.join(SUBC, 'agent-' + id + '.meta.json'), JSON.stringify({ description: desc, spawnDepth: depth, parentAgentId: parent }));
    fs.writeFileSync(path.join(SUBC, 'agent-' + id + '.jsonl'), JSON.stringify({ type: 'assistant', requestId: 'r' + id, message: { id: 'm' + id, model: 'claude-opus-5-5', usage: { input_tokens: 1, cache_read_input_tokens: ctx, cache_creation_input_tokens: 0, output_tokens: 1 } } }) + '\n');
  };
  mkC('ak000000000000001', '[yonetici] yardimci buyuk', 1, undefined, 300000);
  mkC('ak000000000000002', '[ozet] isci buyuk', 2, 'ak000000000000001', 450000);
  const tp = path.join(TMP, 's3.jsonl'); fs.writeFileSync(tp, '');
  const envC = { ...ENVH, AGENT_SUBAGENTS_DIR: SUBC };
  const c = context(runH('merge-audit.js', { session_id: 's3', transcript_path: tp, tool_name: 'Bash', agent_id: 'ak000000000000001', tool_input: { command: 'gh pr merge 7 --squash --repo o/r' } }, envC));
  check('merge denetimi: yardimci 300k uyari yok', !c.includes('baglam siniri asildi: [yonetici]'), c.slice(0, 900));
  check('merge denetimi: isci 450k uyarir', c.includes('baglam siniri asildi: [ozet] isci buyuk'), c.slice(0, 900));
  const logT = fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8');
  check('merge kaydi yazildi (cagiran + pr)', /\tMERGE\ts3\t.*agent=ak000000000000001\tpr=7/.test(logT), logT.slice(-400));
  runH('merge-audit.js', { session_id: 's3', transcript_path: tp, tool_name: 'Bash', agent_id: 'ak000000000000001', tool_input: { command: 'node ci-wait.js 7 o/r' }, tool_response: { stdout: '', backgroundTaskId: 'b1', note: 'Command was moved to the background after running for 180s' } }, envC);
  check('arka plana alinan komut UYARI', fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8').includes('harness tarafindan arka plana alindi'));
  // MERGE record follows detection; a failed merge is separate; text in the output is not a warning
  const countLog = re => (fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8').match(re) || []).length;
  const MA = (command, extra = {}) => runH('merge-audit.js', { session_id: 's5', transcript_path: tp, tool_name: 'Bash', agent_id: 'ak000000000000002', tool_input: { command }, ...extra }, envC);
  MA('echo "gh pr merge 9 --squash"');
  MA('grep -rn "gh pr merge" .claude/');
  MA('git commit -m "kural: isci gh pr merge 12 calistiramaz"');
  MA("D=x; sed -i 's/a/b/' $D/l.json\ncat >> $D/progress.md <<'EOF'\n- gh pr merge 11 --repo o/r denendi\nEOF");
  check('metinde gecen merge MERGE kaydi yazmaz', countLog(/\tMERGE\ts5\t/g) === 0, String(countLog(/\tMERGE\ts5\t/g)));
  MA('gh pr merge 13 --squash --repo o/r', { hook_event_name: 'PostToolUseFailure' });
  check('basarisiz merge MERGE-FAILED', countLog(/\tMERGE-FAILED\ts5\t[^\n]*pr=13 repo=o\/r/g) === 1);
  MA('bash -c "gh pr merge 14 -R o/r"');
  check('kabuk icindeki merge de kaydedilir', countLog(/\tMERGE\ts5\t[^\n]*pr=14/g) === 1, fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8').slice(-300));
  MA('grep -rn moved x', { tool_response: { stdout: 'a.jsonl:60:Command was moved to the background (ID: b1) after running for 180s' } });
  check('ciktidaki metin UYARI yazmaz', countLog(/\tUYARI\ts5\t/g) === 0);
  MA('node ci-wait.js', { tool_response: { stdout: '2026\nCommand was moved to the background (ID: bdmh1f235) after running for 180s. Output is being written to: x' } });
  check('gercek bildirim satiri UYARI yazar', countLog(/\tUYARI\ts5\t/g) === 1);
  // URL form, several merges, already merged
  MA('gh pr merge https://github.com/o/r/pull/21 --squash');
  check('URL bicimli merge numarasi', countLog(/\tMERGE\ts5\t[^\n]*pr=21 repo=o\/r/g) === 1);
  MA('gh pr merge 22 --squash; gh pr merge 23 --squash');
  check('iki merge iki kayit', countLog(/\tMERGE\ts5\t[^\n]*pr=2[23]/g) === 2);
  MA('gh pr merge 24 --squash; echo EXIT=$?', { tool_response: { stdout: '', stderr: '! Pull request #24 was already merged' } });
  check('zaten merge edilmis PR MERGE-ALREADY', countLog(/\tMERGE-ALREADY\ts5\t[^\n]*pr=24/g) === 1);
  check('dugme kapali: merge kaydi yazilmaz', (() => { const before = fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8').split('\n').length; runH('merge-audit.js', { session_id: 's4', transcript_path: tp, tool_name: 'Bash', tool_input: { command: 'gh pr merge 8' } }, { ...envC, HELPER_PROJECT: 'baska' }); return !fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8').includes('\tMERGE\ts4\t'); })());
}
check('stop: dugme kapali sessiz', runH(HP, STOP('ah000000000000001'), { ...ENVH, HELPER_PROJECT: 'baska-proje' }) === null);
// Second line of defence: helper-check.js
{
  const PROJ = path.join(TMP, 'projects'); const SID = 'k1';
  const PD = path.join(PROJ, 'test-proj'); const KSUB = path.join(PD, SID, 'subagents');
  fs.mkdirSync(KSUB, { recursive: true });
  fs.writeFileSync(path.join(PD, SID + '.jsonl'), '');
  fs.writeFileSync(path.join(KSUB, 'agent-am000000000000001.meta.json'), JSON.stringify({ description: '[yonetici] kontrol yardimcisi', spawnDepth: 1, finished: true }));
  fs.writeFileSync(path.join(KSUB, 'agent-am000000000000001.jsonl'), JSON.stringify({ type: 'user', timestamp: '2026-10-30T10:00:00.000Z' }) + '\n');
  fs.writeFileSync(path.join(KSUB, 'agent-am000000000000002.meta.json'), JSON.stringify({ description: '[ozet] isci', spawnDepth: 2, parentAgentId: 'am000000000000001', finished: true }));
  const KLOG = path.join(TMP, 'check.log');
  const L = (t, kind, who, pr) => [t, kind, SID, 'c', 'Bash', '-', '-', '-', 'gh pr merge ' + pr, who, 'pr=' + pr + ' repo=o/r'].join('\t');
  // #31: helper START 10:05:00 -> GitHub 10:05:02 -> MERGE 10:05:04 (valid)
  // #32: GitHub 10:06:00 (worker, unrecorded) -> helper START 10:06:20 -> MERGE 10:06:22 (cover attempt)
  // #33: helper MERGE-ALREADY (already merged)
  fs.writeFileSync(KLOG, [
    L('2026-10-30T10:05:00.000Z', 'MERGE-START', 'agent=am000000000000001', 31), L('2026-10-30T10:05:04.000Z', 'MERGE', 'agent=am000000000000001', 31),
    L('2026-10-30T10:06:20.000Z', 'MERGE-START', 'agent=am000000000000001', 32), L('2026-10-30T10:06:22.000Z', 'MERGE', 'agent=am000000000000001', 32),
  ].join('\n') + '\n');
  const KSTUB = path.join(TMP, 'check-gh.json');
  fs.writeFileSync(KSTUB, JSON.stringify({ 'o/r|open': [], 'o/r|merged': [{ number: 31, mergedAt: '2026-10-30T10:05:02Z' }, { number: 32, mergedAt: '2026-10-30T10:06:00Z' }] }));
  writeList([{ id: 'K1', status: 'done', pr: 10, repo: 'o/r' }]);
  const kenv = { ...ENVH, HELPER_PROJECTS_DIR: PROJ, AGENT_GUARD_LOG: KLOG, HELPER_GH_LIST_STUB: KSTUB };
  const runK = () => spawnSync(process.execPath, [path.join(HOOKS, 'tools', 'helper-check.js'), '--project', 'test-proj', '--session', SID, '--since', '2026-10-30T10:00:00Z'], { env: kenv, encoding: 'utf8' }).stdout || '';
  const k1 = runK();
  check('kontrol: gecerli merge kayitli, ortulen merge SORUN', /2 merge, 1 kayitli/.test(k1) && /kaydi olmayan merge[^\n]*#32/.test(k1) && !/#31/.test(k1.split('kaydi olmayan merge')[1] || ''), k1.slice(-600));
  fs.appendFileSync(KLOG, L('2026-10-30T10:07:00.000Z', 'MERGE-ALREADY', 'agent=am000000000000001', 33) + '\n');
  check('kontrol: MERGE-ALREADY SORUN', /zaten merge edilmis PR/.test(runK()));
  fs.appendFileSync(KLOG, L('2026-10-30T10:08:00.000Z', 'MERGE', 'agent=am000000000000002', 34) + '\n');
  check('kontrol: isci merge kaydi SORUN', /yardimci olmayan ajan merge calistirdi/.test(runK()));
  // A 10 s clock skew is not a false alarm
  fs.writeFileSync(KLOG, [L('2026-10-30T10:09:10.000Z', 'MERGE-START', 'agent=am000000000000001', 35), L('2026-10-30T10:09:12.000Z', 'MERGE', 'agent=am000000000000001', 35)].join('\n') + '\n');
  fs.writeFileSync(KSTUB, JSON.stringify({ 'o/r|open': [], 'o/r|merged': [{ number: 35, mergedAt: '2026-10-30T10:09:00Z' }] }));
  check('kontrol: 10 sn kayma kayitli', /1 merge, 1 kayitli/.test(runK()));
  // Without --since the start stored in the state directory is used
  const k5 = spawnSync(process.execPath, [path.join(HOOKS, 'tools', 'helper-check.js'), '--project', 'test-proj', '--session', SID], { env: kenv, encoding: 'utf8' }).stdout || '';
  check('kontrol: kayitli baslangic kullanilir', /2026-10-30T10:00:00\.000Z'den beri\): 1 merge, 1 kayitli/.test(k5), k5.slice(-400));
  // No repository: problem
  writeList([{ id: 'K1', status: 'waiting' }]);
  const k6 = runK();
  check('kontrol: depo yoksa SORUN', /denetlenecek depo yok/.test(k6), k6.slice(-300));
  writeList([{ id: 'K1', status: 'done', pr: 10, repo: 'o/r' }]);
}
// MERGE-START: start of the helper's merge command (helper-guard)
runH(HG, BH('gh pr merge 41 --squash --repo o/r', 'af000000000000001'));
check('MERGE-START yazildi', /\tMERGE-START\ts1\t[^\n]*agent=af000000000000001\tpr=41 repo=o\/r/.test(fs.readFileSync(ENV.AGENT_GUARD_LOG, 'utf8')));
// Merge audit: steps at the level of the worker under the helper.
{
  const SUBM = path.join(TMP, 'sub-merge');
  fs.mkdirSync(SUBM);
  const mk = (id, meta) => fs.writeFileSync(path.join(SUBM, 'agent-' + id + '.meta.json'), JSON.stringify(meta));
  mk('ai000000000000000', { description: '[yonetici] yardimci', spawnDepth: 1 });
  for (const w of [1, 2]) {
    mk('ai00000000000000' + w, { description: '[ozet] isci ' + w, spawnDepth: 2, parentAgentId: 'ai000000000000000' });
    for (let v = 0; v < 12; v++) mk('aj' + w + String(v).padStart(14, '0'), { description: '[dogrulama] k' + v, spawnDepth: 3, parentAgentId: 'ai00000000000000' + w });
  }
  const tp = path.join(TMP, 's2.jsonl'); fs.writeFileSync(tp, '');
  const o = runH('merge-audit.js', { session_id: 's2', transcript_path: tp, tool_name: 'Bash', tool_input: { command: 'gh pr merge 1 --squash' } }, { ...ENVH, AGENT_SUBAGENTS_DIR: SUBM });
  const c = context(o);
  check('merge denetimi: 2x12 dogrulayici isci basina (uyari yok)', !c.includes('dogrulayici (>') && c.includes('isci 1') , c.slice(0, 900));
  mk('aj3' + '0'.repeat(14), { description: '[dogrulama] fazla', spawnDepth: 3, parentAgentId: 'ai000000000000001' });
  for (let v = 1; v < 10; v++) mk('aj3' + String(v).padStart(14, '0'), { description: '[dogrulama] fazla' + v, spawnDepth: 3, parentAgentId: 'ai000000000000001' });
  const c2 = context(runH('merge-audit.js', { session_id: 's2', transcript_path: tp, tool_name: 'Bash', tool_input: { command: 'gh pr merge 1 --squash' } }, { ...ENVH, AGENT_SUBAGENTS_DIR: SUBM }));
  check('merge denetimi: isci 1 altinda 22 dogrulayici uyarir', c2.includes('adimda 22 dogrulayici') && c2.includes('isci 1'), c2.slice(0, 900));
}
// Per-step verifier cap: 3 in the test.
{
  const RULESV = path.join(TMP, 'rules-verifier.json');
  fs.writeFileSync(RULESV, JSON.stringify({ ...rulesH, verifierMaxPerStep: 3 }));
  const VC = path.join(TMP, 'vc-acik.json');
  const ENVV = { ...ENVH, AGENT_RULES_PATH: RULESV, VERIFIER_COUNT_PATH: VC };
  const V = (agent, desc = '[dogrulama] bulgu', model = 'opus') => AH(desc, model, 'high', agent);
  writeList([{ id: 'S1', status: 'done' }, { id: 'S2', status: 'running' }, { id: 'S3', status: 'waiting' }]);
  for (let i = 1; i <= 3; i++) expectH('sinir: isci ' + i + '. dogrulayici', HG, V('af000000000000002'), 'allow', null, ENVV);
  expectH('sinir: isci 4. dogrulayici', HG, V('af000000000000002'), 'deny', 'adim S2 icin 3 dogrulayici', ENVV);
  mkH('af000000000000004', { description: '[ozet] isci 1 devir', spawnDepth: 2, parentAgentId: 'af000000000000001', finished: false });
  expectH('sinir: devralan isci ayni adimda', HG, V('af000000000000004'), 'deny', 'adim S2', ENVV);
  expectH('sinir: ana oturum sayilmaz', HG, V(undefined), 'allow', null, ENVV);
  expectH('sinir: [ozet] sayilmaz', HG, AH('[ozet] isci', 'sonnet', 'low', 'af000000000000002'), 'allow', null, ENVV);
  writeList([{ id: 'S2', status: 'done' }, { id: 'S3', status: 'running' }]);
  expectH('sinir: yanlis modelli cagri bu bekcide gecer', HG, V('af000000000000004', '[dogrulama] bulgu', 'sonnet'), 'allow', null, ENVV);
  for (let i = 1; i <= 3; i++) expectH('sinir: yeni adim ' + i + '. (yanlis modelli sayilmadi)', HG, V('af000000000000004'), 'allow', null, ENVV);
  expectH('sinir: [yeniden-dogrulama] ayni sayacta', HG, V('af000000000000004', '[yeniden-dogrulama] bulgu'), 'deny', 'adim S3', ENVV);
  check('sinir: sayac dosyasi', (() => { const d = JSON.parse(fs.readFileSync(VC, 'utf8')); return d['step:test-proj:S2'].n === 3 && d['step:test-proj:S3'].n === 3; })());
  // List id: an equally named step of another period counts separately; the key without id is untouched.
  const writeListK = (listId, steps) => fs.writeFileSync(path.join(STATE, 'work-list.json'), JSON.stringify({ list_id: listId, steps }));
  writeListK('asamaA', [{ id: 'S2', status: 'running' }]);
  for (let i = 1; i <= 3; i++) expectH('list_id: asamaA/S2 ' + i + '. (kimliksiz S2 dolu olsa da)', HG, V('af000000000000004'), 'allow', null, ENVV);
  expectH('list_id: asamaA/S2 4. reddedilir', HG, V('af000000000000004'), 'deny', 'adim asamaA/S2', ENVV);
  writeListK('asamaB', [{ id: 'S2', status: 'running' }]);
  expectH('list_id: asamaB/S2 yeni sayac', HG, V('af000000000000004'), 'allow', null, ENVV);
  check('list_id: sayac anahtarlari', (() => { const d = JSON.parse(fs.readFileSync(VC, 'utf8')); return d['step:test-proj:asamaA:S2'].n === 3 && d['step:test-proj:asamaB:S2'].n === 1 && d['step:test-proj:S2'].n === 3; })());
  writeList([{ id: 'S3', status: 'done' }]);
  expectH('sinir: acik adim yoksa isci basina', HG, V('af000000000000002'), 'allow', null, ENVV);
  const ENVK = { ...ENVV, HELPER_PROJECT: 'baska-proje', VERIFIER_COUNT_PATH: path.join(TMP, 'vc-kapali.json') };
  for (let i = 1; i <= 3; i++) expectH('sinir kapali: ' + i + '. dogrulayici', HG, V('af000000000000002'), 'allow', null, ENVK);
  expectH('sinir kapali: 4. dogrulayici en ustteki ajana gore', HG, V('af000000000000004'), 'deny', 'ajan af000000000000001', ENVK);
  mkH('ak000000000000009', { description: '[ozet] baska kok', spawnDepth: 1, finished: false });
  expectH('sinir kapali: baska kok ayri sayilir', HG, V('ak000000000000009'), 'allow', null, ENVK);
}

// Parallel tasks within a phase: only parallelTasks.projects and a work list id impl*.
{
  const SP = path.join(TMP, 'state-parallel');
  fs.mkdirSync(SP);
  const rulesP = { ...rulesH, helperMode: { ...rulesH.helperMode, stateDir: SP }, parallelTasks: { enabled: true, projects: ['test-proj'], cap: 2, workerTags: ['yapim'], listIdPrefix: 'impl' } };
  const RULESP = path.join(TMP, 'rules-parallel.json');
  fs.writeFileSync(RULESP, JSON.stringify(rulesP));
  const PLAN = path.join(TMP, 'plan.md'), TRK = path.join(TMP, 'tracker.md');
  fs.writeFileSync(PLAN, [
    '### F0 — Iskelet', '**Yürütme sırası:** T02 → T01 → T03 → T04 → T05',
    '#### T01: A', '- **Bağımlılık:** T02', '#### T02: B', '- **Bağımlılık:** —', '#### T03: C', '- **Bağımlılık:** T02',
    '#### T04: D', '- **Bağımlılık:** T02', '#### T05: E', '- **Bağımlılık:** T01, T03',
    '### F1 — Veri', '#### T101: F', '- **Bağımlılık:** —'].join('\n'));
  const trk = (s, gate = '⬚') => fs.writeFileSync(TRK, ['| F0 | Iskelet | x | ' + gate + ' | — | |', '| F1 | Veri | x | ⬚ | — | |',
    ...['T01', 'T02', 'T03', 'T04', 'T05', 'T101'].map(t => '| ' + t + ' | ad | ' + (s[t] || '⬚') + ' | — | — | — |')].join('\n'));
  const ENVP = { ...ENVH, AGENT_RULES_PATH: RULESP, PARALLEL_PLAN: PLAN, PARALLEL_TRACKER: TRK, VERIFIER_COUNT_PATH: path.join(TMP, 'vc-parallel.json') };
  const HID = 'af000000000000001';
  const W = (t, iso = 'worktree') => AH('[yapim] ' + t + ' yapim', 'sonnet', 'medium', HID, iso ? { isolation: iso } : {});
  const setK = k => fs.writeFileSync(path.join(SP, 'work-list.json'), JSON.stringify({ list_id: k, steps: [] }));
  const P = require(path.join(HOOKS, 'lib', 'parallel.js'));
  const plan = fs.readFileSync(PLAN, 'utf8');
  trk({ T02: '✓' });
  const c = P.compute(plan, fs.readFileSync(TRK, 'utf8'), ['T01']);
  check('paralel: hesap (faz, hazir, calisan, sira)', c.phase === 'F0' && c.ready.join() === 'T03,T04' && c.running.join() === 'T01', JSON.stringify(c));
  trk({ T02: '✓', T03: '⛔ BLOCKED' });
  check('paralel: ⛔ hazir sayilmaz', P.compute(plan, fs.readFileSync(TRK, 'utf8')).ready.join() === 'T01,T04');
  trk({ T02: '✓' });
  setK('asama10');
  expectH('paralel: kimlik impl degil -> etkisiz', HG, W('T05'), 'allow', null, ENVP);
  setK('impl-F0');
  expectH('paralel: bagimliligi bitmemis task reddedilir', HG, W('T05'), 'deny', 'T05 hazir degil', ENVP);
  expectH('paralel: worktree yoksa reddedilir', HG, W('T01', null), 'deny', 'worktree', ENVP);
  expectH('paralel: hazir T01 baslar', HG, W('T01'), 'allow', null, ENVP);
  check('paralel: baslatilan kaydedildi', fs.existsSync(path.join(SP, 'parallel', 'impl-F0', 'T01.json')));
  // A waiting task holds no slot and is not ready
  for (const t of ['T03', 'T04']) fs.writeFileSync(path.join(SP, 'parallel', 'impl-F0', t + '.waiting'), 'T01 merge');
  expectH('paralel: hazirlarin hepsi bekliyorsa dogrulama serbest', HG, AH('[dogrulama] T01', 'opus', 'high', HID), 'allow', null, ENVP);
  for (const t of ['T03', 'T04']) fs.unlinkSync(path.join(SP, 'parallel', 'impl-F0', t + '.waiting'));
  // The marker drops by itself once the awaited task is ✓
  fs.writeFileSync(path.join(SP, 'parallel', 'impl-F0', 'T04.waiting'), 'T02 merge');
  fs.writeFileSync(path.join(SP, 'parallel', 'impl-F0', 'T03.waiting'), 'T01 merge');
  expectH('paralel: beklenen task bitmisse isaret duser, task hazir', HG, AH('[dogrulama] T01', 'opus', 'high', HID), 'deny', 'once hazir task', ENVP);
  check('paralel: bitmis bekleme isareti silindi', !fs.existsSync(path.join(SP, 'parallel', 'impl-F0', 'T04.waiting')));
  fs.unlinkSync(path.join(SP, 'parallel', 'impl-F0', 'T03.waiting'));
  expectH('paralel: bos yer + hazir varken dogrulama reddedilir', HG, AH('[dogrulama] T01', 'opus', 'high', HID), 'deny', 'once hazir task', ENVP);
  expectH('paralel: bos yer + hazir varken merge serbest', HG, BH('gh pr merge 7 --squash', HID), 'allow', null, ENVP);
  expectH('paralel: hazir T03 baslar', HG, W('T03'), 'allow', null, ENVP);
  expectH('paralel: kapasite dolu (cap 2)', HG, W('T04'), 'deny', 'en cok 2', ENVP);
  expectH('paralel: kapasite doluyken dogrulama serbest', HG, AH('[dogrulama] T01', 'opus', 'high', HID), 'allow', null, ENVP);
  expectH('paralel: calisan task icin duzeltme iscisi serbest', HG, W('T01'), 'allow', null, ENVP);
  const RULESQ = path.join(TMP, 'rules-parallel-q.json');
  fs.writeFileSync(RULESQ, JSON.stringify({ ...rulesP, validationTags: [...(rulesP.validationTags || []), 'dogrulama-orta'],
    parallelTasks: { ...rulesP.parallelTasks, workerTags: ['yapim', 'yapim-para'], requiredPrompt: ['öz denetim'], lightValidationTags: ['dogrulama-orta'] } }));
  const ENVQ = { ...ENVP, AGENT_RULES_PATH: RULESQ };
  expectH('paralel: zorunlu ifade yoksa task iscisi reddedilir', HG, W('T01'), 'deny', 'zorunlu ifade', ENVQ);
  expectH('paralel: zorunlu ifade varsa serbest (harf katlama)', HG, AH('[yapim] T01 yapim', 'sonnet', 'medium', HID, { isolation: 'worktree', prompt: 'PR oncesi ÖZ DENETİM yap' }), 'allow', null, ENVQ);
  expectH('paralel: para devam iscisi serbest', HG, AH('[yapim-para] T01 devam', 'opus', 'high', HID, { isolation: 'worktree', prompt: 'öz denetim' }), 'allow', null, ENVQ);
  check('paralel: para isareti yazildi', fs.existsSync(path.join(SP, 'parallel', 'impl-F0', 'T01.money')));
  expectH('paralel: para task\'i orta efor dogrulama alamaz', HG, AH('[dogrulama-orta] T01 tur 1', 'opus', 'medium', HID), 'deny', 'para task', ENVQ);
  expectH('paralel: para disi task orta efor dogrulama alir', HG, AH('[dogrulama-orta] T03 tur 1', 'opus', 'medium', HID), 'allow', null, ENVQ);
  // Verifier cap per task: with open step T01, T04's verifiers still count for T04.
  {
    const RULESV2 = path.join(TMP, 'rules-parallel-v.json');
    fs.writeFileSync(RULESV2, JSON.stringify({ ...rulesP, verifierMaxPerStep: 3 }));
    const VCP = path.join(TMP, 'vc-parallel-task.json');
    const ENVV2 = { ...ENVP, AGENT_RULES_PATH: RULESV2, VERIFIER_COUNT_PATH: VCP };
    fs.writeFileSync(path.join(SP, 'work-list.json'), JSON.stringify({ list_id: 'impl-F0', steps: [{ id: 'T01', status: 'running' }, { id: 'T04', status: 'running' }] }));
    for (let i = 1; i <= 3; i++) expectH('paralel sinir: T04 ' + i + '. dogrulayici', HG, AH('[dogrulama] T04 tur ' + i, 'opus', 'high', HID), 'allow', null, ENVV2);
    expectH('paralel sinir: T04 4. reddedilir', HG, AH('[dogrulama] T04 tur 4', 'opus', 'high', HID), 'deny', 'task impl-F0/T04', ENVV2);
    expectH('paralel sinir: acik adim T01 kendi sayacinda', HG, AH('[dogrulama] T01 tur 1', 'opus', 'high', HID), 'allow', null, ENVV2);
    check('paralel sinir: sayac anahtarlari', (() => { const d = JSON.parse(fs.readFileSync(VCP, 'utf8')); return d['step:test-proj:impl-F0:task:T04'].n === 3 && d['step:test-proj:impl-F0:task:T01'].n === 1 && !d['step:test-proj:impl-F0:T01']; })(), fs.existsSync(VCP) ? fs.readFileSync(VCP, 'utf8') : 'yok');
    fs.writeFileSync(path.join(SP, 'work-list.json'), JSON.stringify({ list_id: 'impl-F0', steps: [] }));
  }
  expectH('paralel: iki task kimligi reddedilir', HG, W('T01 T03'), 'deny', 'tek task', ENVP);
  expectH('paralel: sonraki faz reddedilir', HG, W('T101'), 'deny', 'T101 hazir degil', ENVP);
  expectH('paralel: isci (yardimci degil) etkisiz', HG, AH('[yapim] T04', 'sonnet', 'medium', 'af000000000000002'), 'allow', null, ENVP);
  trk({ T01: '✓', T02: '✓', T03: '✓', T04: '✓', T05: '✓' });
  expectH('paralel: faz bitti, gate bekleniyor -> merge serbest', HG, BH('gh pr merge 8 --squash', HID), 'allow', null, ENVP);
  check('paralel: plan okunamazsa etkisiz (fail-open)', (() => { const o = runH(HG, W('T05', null), { ...ENVP, PARALLEL_PLAN: path.join(TMP, 'yok.md') }); return decision(o) === 'allow'; })());
}

// CR check: only text files under crGuardProjects; exit 2 + stderr.
{
  const CRP = path.join(TMP, 'crproj'), OTHER = path.join(TMP, 'baska');
  fs.mkdirSync(path.join(CRP, 'sub'), { recursive: true }); fs.mkdirSync(OTHER);
  const RULESC = path.join(TMP, 'rules-cr.json');
  fs.writeFileSync(RULESC, JSON.stringify({ crGuardProjects: [CRP.replace(/\\/g, '/')] }));
  const cenv = { ...ENV, AGENT_RULES_PATH: RULESC };
  const crun = (file, tool = 'Write', env = cenv, raw) => spawnSync(process.execPath, [path.join(HOOKS, 'cr-guard.js')], {
    input: raw !== undefined ? raw : JSON.stringify({ session_id: 's', cwd: TMP, tool_name: tool, tool_input: { file_path: file } }), env, encoding: 'utf8', timeout: 15000 });
  const put = (dir, name, data) => { const p = path.join(dir, name); fs.writeFileSync(p, data); return p; };
  const bad = crun(put(CRP, 'a.md', 'bir\r\niki\nuc\r\n'));
  check('cr: CR bulunan dosya exit 2', bad.status === 2 && bad.stderr.includes('2 satirda CR') && bad.stderr.includes('a.md'), bad.status + ' ' + bad.stderr);
  check('cr: Edit ve alt klasor', crun(put(path.join(CRP, 'sub'), 'b.ts', 'x\r\n'), 'Edit').status === 2);
  check('cr: NotebookEdit alani', spawnSync(process.execPath, [path.join(HOOKS, 'cr-guard.js')], { input: JSON.stringify({ cwd: TMP, tool_name: 'NotebookEdit', tool_input: { notebook_path: put(CRP, 'n.ipynb', '{}\r\n') } }), env: cenv, encoding: 'utf8' }).status === 2);
  check('cr: temiz LF dosya sessiz', (() => { const r = crun(put(CRP, 'c.md', 'bir\niki\n')); return r.status === 0 && !r.stderr; })());
  check('cr: .ps1 hariç', crun(put(CRP, 'd.ps1', 'x\r\n')).status === 0);
  check('cr: .bat ve .cmd haric', crun(put(CRP, 'd.bat', 'x\r\n')).status === 0 && crun(put(CRP, 'd.cmd', 'x\r\n')).status === 0);
  check('cr: ikili (NUL) haric', crun(put(CRP, 'e.dat', Buffer.from([1, 0, 13, 10, 2]))).status === 0);
  check('cr: ikili uzanti haric', crun(put(CRP, 'f.png', 'x\r\n')).status === 0);
  check('cr: baska proje etkilenmez', crun(put(OTHER, 'g.md', 'x\r\n')).status === 0);
  check('cr: liste bos/yok -> etkisiz', crun(path.join(CRP, 'a.md'), 'Write', { ...ENV, AGENT_RULES_PATH: path.join(TMP, 'rules-yok.json') }).status === 0);
  check('cr: dosya yok sessiz', crun(path.join(CRP, 'yok.md')).status === 0);
  check('cr: bozuk girdi sessiz', crun('', 'Write', cenv, 'bu json degil').status === 0);
  check('cr: yol on eki tuzagi (crproj2)', (() => { const d = CRP + '2'; fs.mkdirSync(d); return crun(put(d, 'h.md', 'x\r\n')).status === 0; })());
}


// ci-wait external outage class: a network/service error is told apart from a code error.
{
  const cls = s => spawnSync(process.execPath, [path.join(HOOKS, 'tools', 'ci-wait.js'), '1', 'o/r'], { env: { ...ENV, CI_WAIT_TEST_CLASSIFY: s }, encoding: 'utf8', timeout: 10000 }).stdout.trim();
  check('ci-wait: 504 dis kesinti', cls('#8 3.081 wget: server returned error: HTTP/1.1 504 Gateway Time-out') === 'DIS');
  check('ci-wait: docker rate limit dis kesinti', cls('toomanyrequests: You have reached your pull rate limit') === 'DIS');
  check('ci-wait: kayit deposu unknown blob dis kesinti', cls('2026-11-08T11:09:24.0122586Z unknown blob') === 'DIS');
  check('ci-wait: DNS dis kesinti',cls('curl: (6) Could not resolve host: github.com') === 'DIS');
  check('ci-wait: test hatasi kod', cls('Failed MembershipTests.GateOnlySettings [12 ms] Assert.Equal() Failure') === 'KOD');
  check('ci-wait: derleme hatasi kod', cls('error CS0535: does not implement interface member') === 'KOD');
}

// Playbook candidate reminder: refresh the candidate list when a watched rule file changes.
{
  const PD = path.join(TMP, 'pbaday'); fs.mkdirSync(PD, { recursive: true });
  const TASK_FILE = path.join(PD, 'task.md'), CANDIDATE = path.join(PD, 'candidate.md'), OTHER = path.join(PD, 'other.md');
  fs.writeFileSync(TASK_FILE, 'x'); fs.writeFileSync(OTHER, 'x');
  const RULESP = path.join(TMP, 'rules-pb.json');
  fs.writeFileSync(RULESP, JSON.stringify({ playbookCandidate: { watch: [TASK_FILE.replace(/\\/g, '/')], candidateFile: CANDIDATE, windowMin: 15 } }));
  const penv = { ...ENV, AGENT_RULES_PATH: RULESP };
  const prun = (file, env = penv, raw) => spawnSync(process.execPath, [path.join(HOOKS, 'playbook-candidate-guard.js')], {
    input: raw !== undefined ? raw : JSON.stringify({ session_id: 's', cwd: TMP, tool_name: 'Edit', tool_input: { file_path: file } }), env, encoding: 'utf8', timeout: 15000 });
  const r1 = prun(TASK_FILE);
  check('pb: aday yokken izlenen dosya -> exit 2', r1.status === 2 && r1.stderr.includes('PLAYBOOK CANDIDATEI'), r1.status + ' ' + r1.stderr);
  check('pb: izlenmeyen dosya sessiz', prun(OTHER).status === 0);
  fs.writeFileSync(CANDIDATE, 'y');
  check('pb: aday yeni guncellendi -> sessiz', prun(TASK_FILE).status === 0);
  const old = (Date.now() - 20 * 60000) / 1000; fs.utimesSync(CANDIDATE, old, old);
  check('pb: aday eski -> exit 2', prun(TASK_FILE).status === 2);
  check('pb: buyuk/kucuk harf ve ters bolu farki yakalanir', prun(TASK_FILE.toUpperCase().replace(/\//g, '\\')).status === 2);
  check('pb: kural yok -> etkisiz', prun(TASK_FILE, { ...ENV, AGENT_RULES_PATH: path.join(TMP, 'rules-yok.json') }).status === 0);
  check('pb: bozuk girdi sessiz', prun('', penv, 'bu json degil').status === 0);
}

require('./kit-tests').run({ HOOKS, TMP, ENV, BASE_RULES, check, expect, expectH, run, runH, decision, reason, context });

fs.rmSync(TMP, { recursive: true, force: true });
console.log('Hook testleri: ' + pass + ' gecti, ' + fail + ' kaldi.');
process.exit(fail ? 1 : 0);
