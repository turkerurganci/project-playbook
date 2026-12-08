// PreToolUse (Bash | PowerShell | Monitor) guard.
// 1) `gh run watch` is refused: with parallel agents it hits GitHub's secondary rate limit and reports a
//    false failure; poll with `gh run list` every 1-2 minutes instead.
// 2) Bulk Docker cleanup (`docker ... prune`) is refused: it deletes other agents' volumes and containers.
//    `docker rm` without -v is refused: the container's anonymous volume stays on disk and piles up.
// 3) Bypassing the repository git hooks is refused: an environment variable with the configured prefix
//    (gitGuardEnvPrefix) in command position, `-c core.hooksPath`, push/commit `--no-verify`.
// 4) Heredoc, here-string and inline scripts (`python -c`, `node -e`) are refused in Bash, except for
//    commit and PR text: a heredoc can silently corrupt backslashes and write control characters.
//    The script is written to a file with the Write tool and run from the file.
// 5) A build/closing sub-agent does not wait for CI: in a sub-agent whose tag has noCiWatch, a command
//    polling the branch CI is refused. Allowed: `gh run list ... --branch main` and
//    `gh run view <id> --log[-failed]` (diagnosis). The tag is read from the description in the agent's
//    meta file; the main session and untagged agents are not subject to this rule.
const fs = require('fs');
const path = require('path');
const { loadRules, fold, log, deny, readInput } = require('./lib/rules');

const EVENT = 'PreToolUse';

// Tag of the sub-agent ([tag] at the start of meta.description); '' in the main session or when not found.
function subagentTag(input) {
  if (!input.agent_id) return '';
  const dir = process.env.AGENT_SUBAGENTS_DIR ||
    (input.transcript_path && input.session_id ? path.join(path.dirname(input.transcript_path), input.session_id, 'subagents') : null);
  if (!dir) return '';
  try {
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'agent-' + input.agent_id + '.meta.json'), 'utf8'));
    const m = /^\s*\[([^\]]+)\]/.exec(String(meta.description || ''));
    return m ? fold(m[1]).trim() : '';
  } catch (_) { return ''; }
}

// Heredoc that runs or writes a script: the heredoc goes to an interpreter (`python - <<EOF`,
// `cat <<EOF | node`) or into a script file (`cat <<EOF > x.py`). `env bash`, `source /dev/stdin`,
// `. /dev/stdin` and `xargs` count as interpreters too.
const HEREDOC = /(^|[^<])<<-?\s*["']?[A-Za-z_]/;
const INTERP = /(^|[;&|(]|\$\()\s*(?:\w+=\S+\s+)*(?:(?:\S*[\/\\])?env\s+(?:-\S+\s+)*(?:\w+=\S+\s+)*)?(?:(?:\S*[\/\\])?(?:python[0-9.]*|py|node|bash|sh|zsh|dash|perl|ruby|php|deno|bun|pwsh|powershell|xargs)(?:\.exe)?(?=\s|$|[;&|)])|(?:source|\.)\s+\/dev\/stdin\b)/i;
const SCRIPT_FILE = /(?:>>?|\btee\s+(?:-a\s+)?)\s*["']?[^\s"';&|]+\.(?:py|js|mjs|cjs|ts|sh|bash|ps1|pl|rb|php)(?=["'\s;&|)]|$)/i;

function heredocScriptHit(cmd) {
  for (const line of String(cmd || '').split('\n')) {
    if (!HEREDOC.test(line)) continue;
    if (INTERP.test(line)) return 'yorumlayiciya heredoc';
    if (SCRIPT_FILE.test(line)) return 'betik dosyasina heredoc';
  }
  return null;
}

// Side doors: apart from commit/PR text, a here-string (`<<<`), any heredoc (`cat >/dev/null <<EOF`,
// `cat >> notes.md <<EOF`) and an inline script to an interpreter (`python -c`, `node -e`) are refused.
// Quoted text containing a space (a sentence mentioning the ban) is not scanned; delimiter quotes such as
// `<<'EOF'` are kept.
const HERESTRING = /<<</;
const INLINE_SCRIPT = /(^|[;&|(]|\$\()\s*(?:\w+=\S+\s+)*(?:\S*[\/\\])?(?:python[0-9.]*|py|node|perl|ruby|php|deno|bun)(?:\.exe)?(?:\s+(?:-[XW]\s+\S+|-[A-Za-z]+))*?\s+-(?:c|e)(?=\s|$)/i;
const TEXT_COMMAND = /\bgit\b[^\n|;&]*\b(?:commit|tag)\b|\bgh\s+(?:pr|issue|release)\s+(?:create|edit|comment|review)\b|\bgh\s+api\b/i;

function stripSpacedQuotes(s) {
  return s.replace(/"(?:[^"\\]|\\.)*\s(?:[^"\\]|\\.)*"/g, '""').replace(/'[^']*\s[^']*'/g, "''");
}

// Command text with heredoc bodies removed.
function commandLines(cmd) {
  const out = [];
  let end = null;
  // A command continued with a trailing `\` counts as one line.
  for (const line of String(cmd || '').replace(/\\\r?\n/g, ' ').split('\n')) {
    if (end !== null) { if (line.trim() === end) end = null; continue; }
    out.push(line);
    const m = /<<-?\s*(["']?)([A-Za-z_][\w-]*)\1/.exec(line);
    if (m && !/<<</.test(line)) end = m[2];
  }
  return out.join('\n');
}

// Splits a line only at `;`, `&&`, `||` outside quotes; a quote left open at the end of the line
// (`--body "$(cat <<'EOF'`) does not split the part (a `;` inside a PR title must not cause a refusal).
function splitUnquoted(line) {
  const out = [];
  let cur = '', q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      cur += c;
      // Inside double quotes and ANSI quotes ($'...') a backslash escapes the next character.
      if (c === '\\' && (q === '"' || q === 'ansi') && i + 1 < line.length) cur += line[++i];
      else if (c === (q === 'ansi' ? "'" : q)) q = null;
      continue;
    }
    // Outside quotes a backslash escapes the next character (a quote or ;).
    if (c === '\\' && i + 1 < line.length) { cur += c + line[++i]; continue; }
    if (c === '$' && line[i + 1] === "'") { q = 'ansi'; cur += "$'"; i++; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if (c === ';') { out.push(cur); cur = ''; continue; }
    if ((c === '&' || c === '|') && line[i + 1] === c) { out.push(cur); cur = ''; i++; continue; }
    cur += c;
  }
  out.push(cur);
  return out;
}

function sideDoorHit(cmd) {
  const c = String(cmd || '');
  // The exemption looks at command lines only: "gh pr create" / "git commit" inside a heredoc body does
  // not turn a note into commit text. It is per command part: a heredoc or here-string is allowed only
  // on the commit or PR command's own part (`git commit -F - <<EOF`, `--body "$(cat <<EOF`); another
  // part's heredoc (`git commit ...; cat > n.txt <<X`) is not exempt.
  for (const rawLine of commandLines(c).split('\n')) {
    for (const raw of splitUnquoted(rawLine)) {
      if (TEXT_COMMAND.test(raw)) continue;
      const line = stripSpacedQuotes(raw);
      // A quoted `<<<` (a grep for the conflict marker '^<<<<<<<') is not a here-string.
      const noQuotes = raw.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'[^']*'/g, "''");
      if (HERESTRING.test(noQuotes)) return 'here-string (`<<<`)';
      if (HEREDOC.test(line)) return 'heredoc';
      if (INLINE_SCRIPT.test(line)) return 'satir ici betik (`-c`/`-e`)';
    }
  }
  return null;
}

// Does the command bypass the git hooks? (in command position; mentioning it in echo/text is allowed)
function bypassHit(cmd, envPrefix = 'PB_') {
  const c = String(cmd || '');
  const prefix = String(envPrefix || '').replace(/[^A-Za-z0-9_]/g, '');
  const pos = '(^|[;&|(\\n]|\\$\\(|\\{)\\s*';
  if (prefix) {
    if (new RegExp(pos + '(export\\s+|env\\s+)?' + prefix + '[A-Z_]*=', 'i').test(c)) return prefix + '* ortam degiskeni';
    if (new RegExp('\\$env:' + prefix + '[A-Z_]*\\s*=', 'i').test(c)) return prefix + '* ortam degiskeni';
  }
  if (new RegExp(pos + '([A-Z_]+=\\S*\\s+)*git\\b[^\\n;&|]*\\s-c\\s+["\']?core\\.hooksPath', 'i').test(c)) return '-c core.hooksPath';
  if (new RegExp(pos + '([A-Z_]+=\\S*\\s+)*git\\b[^\\n;&|]*\\b(push|commit)\\b[^\\n;&|]*\\s(--no-verify|-n)(\\s|$)', 'i').test(c) &&
      /--no-verify/i.test(c)) return '--no-verify';
  return null;
}

// Does the command poll the branch CI? (main check and log diagnosis excepted)
function ciPollHit(text) {
  const t = String(text || '');
  const segments = t.split(/[;&|\n]+/);
  for (const seg of segments) {
    if (/\bgh\s+run\s+list\b/i.test(seg) && !/--branch[=\s]+["']?main["']?(?=\s|$)/i.test(seg)) return 'gh run list (dal)';
    if (/\bgh\s+run\s+view\b/i.test(seg) && !/--log(-failed)?\b/i.test(seg)) return 'gh run view (durum)';
    if (/\bgh\s+run\s+watch\b/i.test(seg)) return 'gh run watch';
    if (/\bgh\s+pr\s+checks\b/i.test(seg)) return 'gh pr checks';
    if (/\bgh\s+api\b[^\n]*actions\/runs/i.test(seg)) return 'gh api actions/runs';
  }
  return null;
}

function evaluate(input, rules) {
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  const errors = [];
  let tag = '';
  if (tool === 'Bash' || tool === 'PowerShell' || tool === 'Monitor') {
    const cmd = tool === 'Monitor' ? JSON.stringify(ti) : String(ti.command || '');
    if (tool !== 'Monitor') {
      // Only `gh run watch` run as a command (line start or after ; & | ( $( ); mentioning it in text is allowed.
      if (/(^|[;&|(\n]|\$\()\s*gh\s+run\s+watch\b/i.test(cmd)) {
        errors.push('`gh run watch` yasak (ikincil hiz siniri, yanlis basarisiz); `gh run list` ile 1-2 dk aralikla yokla ya da arka plan dongusu kullan');
      }
      if (/(^|[;&|(\n]|\$\()\s*docker\s+(volume\s+|system\s+|container\s+|image\s+|network\s+|builder\s+)?prune\b/i.test(cmd)) {
        errors.push('`docker ... prune` yasak (baskasinin volume/konteyner verisini siler); yalniz kendi olusturdugun kaynagi adiyla sil (`docker volume rm <ad>`, `docker compose -p <proje> down -v`)');
      }
      // -v removes only that container's anonymous volume.
      const rmRe = /(^|[;&|(\n]|\$\()\s*docker\s+(container\s+)?rm\b([^;&|\n]*)/gi;
      let rm;
      while ((rm = rmRe.exec(cmd)) !== null) {
        if (!/(^|\s)(-[a-z]*v[a-z]*|--volumes)\b/i.test(rm[3])) {
          errors.push('`docker rm` -v olmadan yasak (konteynerin isimsiz volume\'u diskte kalir): `docker rm -f -v <ad>` kullan; yeni konteynerde `docker run --rm` ya da tmpfs veri dizini tercih et');
          break;
        }
      }
      const bp = bypassHit(cmd, rules && rules.gitGuardEnvPrefix !== undefined ? rules.gitGuardEnvPrefix : 'PB_');
      if (bp) errors.push('Git bekcisini atlama yasak (' + bp + '): ortam degiskeni, -c core.hooksPath ya da --no-verify kullanma; eski yerel main ise `git fetch origin && git update-ref refs/heads/main origin/main` ile ileri al, bekci yine engellerse dur ve yoneticiye bildir');
      if (tool === 'Bash') {
        const hd = heredocScriptHit(cmd);
        if (hd) errors.push('Heredoc ile betik calistirma/yazma yasak (' + hd + '; heredoc metni sessizce bozabilir): betigi Write araciyla dosyaya yaz ve dosyadan calistir (ornek: `python -I betik.py`)');
        else {
          const sd = sideDoorHit(cmd);
          if (sd) errors.push('Kabuga metin/betik gommek yasak (' + sd + '; commit ve PR metni disinda): metni ya da betigi Write araciyla dosyaya yaz, dosyadan calistir ya da dosyayi argumanla ver');
        }
      }
    }
    tag = subagentTag(input);
    const spec = tag && rules && rules.tags ? rules.tags[tag] : undefined;
    if (spec && spec.noCiWatch) {
      const hit = ciPollHit(cmd);
      if (hit) {
        errors.push('[' + tag + '] alt ajani dal CI\'ini yoklamaz/beklemez (' + hit + '): push et, HEAD SHA\'yi donus metnine yaz ve BITIR; CI\'i yonetici izler. Serbest: `gh run list --branch main`, `gh run view <id> --log-failed` (teshis)');
      }
    }
  }
  return { tool, tag, errors };
}

if (require.main === module) {
  readInput(input => {
    let rules = null;
    try { rules = loadRules(); } catch (_) { /* no rule file: only the fixed rules */ }
    const r = evaluate(input, rules);
    if (r.errors.length) {
      const ti = input.tool_input || {};
      log([new Date().toISOString(), 'DENY', input.session_id, input.cwd, r.tool, '-', '-', r.tag || '-',
           String(ti.command || JSON.stringify(ti)).slice(0, 160), input.agent_id ? 'agent=' + input.agent_id : '', r.errors.join('; ')]);
      deny(EVENT, 'Komut kurali: ' + r.errors.join('; ') + '.');
    }
    process.exit(0);
  }, e => {
    deny(EVENT, 'Komut korumasi: hook girdisi okunamadi (' + e.message + ').');
    process.exit(0);
  });
}

module.exports = { evaluate, ciPollHit, heredocScriptHit, sideDoorHit, bypassHit };
