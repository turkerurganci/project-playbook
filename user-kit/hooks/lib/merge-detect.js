// Merge command detection, shared by helper-guard (a worker cannot merge) and merge-audit (MERGE record):
// two separate patterns in two places produced wrong records.
// mergeHit(cmd, cwd) -> null | reason. parseMerges(cmd) -> [{ pr, repo }] (for a direct `gh pr merge`).
// This is the first line of defence and relies on text patterns; the real assurance is the comparison of
// merge records with GitHub in tools/helper-check.js.
const fs = require('fs');
const path = require('path');

// Between `pr` and `merge` only options and their values (`-R o/r`, `--repo=o/r`): `gh pr comment --body merge`
// and `--head merge-cart` do not match.
const OPTS = '(?:-{1,2}[\\w-]+(?:=\\S+|\\s+(?![-\\s])\\S+)?\\s+)*';
const PR_MERGE = '\\bgh(?:\\.exe)?\\s+' + OPTS + 'pr\\s+' + OPTS + 'merge(?=\\s|$)';
const MERGE_RE = new RegExp(
  PR_MERGE +
  '|\\bgh(?:\\.exe)?\\s+api\\b[^\\n;&|]*\\/(?:pulls\\/\\d+\\/merge\\b|merges\\b)' +
  '|mergePullRequest' +
  '|\\b(?:curl|wget|Invoke-RestMethod|Invoke-WebRequest|irm|iwr)\\b[^\\n;&|]*\\/pulls\\/\\d+\\/merge\\b' +
  '|\\bgit\\s+push\\b[^\\n;&|]*\\s\\S*:(?:refs\\/heads\\/)?main\\b', 'i');
// Forms that hand text to a shell or another command.
const PAYLOAD_INVOKER = /(?:\b(?:bash|sh|zsh|dash|pwsh|powershell|cmd)(?:\.exe)?\s+(?:-\S+\s+)*(?:-c|-Command|\/c|\/k)|\beval|\bInvoke-Expression|\biex)\s+("((?:[^"\\]|\\.)*)"|'([^']*)')/gi;
const OTHER_INVOKER = /\|\s*(?:\S*[\/\\])?(?:ba|z|da)?sh\b|\|\s*(?:iex|Invoke-Expression)\b|\bgh\s+alias\b|\bgit\s+config\b[^\n;&|]*\balias\.|\bStart-Process\b|\bxargs\b/i;
// Text handed to gh through a variable: `$G pr merge`.
const INDIRECT = new RegExp('\\$\\{?\\w+\\}?\\s+' + OPTS + 'pr\\s+' + OPTS + 'merge(?=\\s|$)', 'i');
const SCRIPT_RUN = /\b(?:node|python[0-9.]*|py|bash|sh|zsh|pwsh|powershell|ruby|perl|deno|bun|source)(?:\.exe)?\s+(?:-\S+\s+)*("([^"]+)"|'([^']+)'|(\S+\.(?:js|mjs|cjs|py|sh|bash|ps1|rb|pl|ts)))|(?:^|[;&|\n]|\b(?:then|do|else))\s*\.\s+([^\s;&|<>()]+)|\b(?:cat|type|gc|Get-Content)\s+(?:"([^"]+)"|'([^']+)'|(\S+))\s*\|\s*(?:\S*[\/\\])?(?:ba|z|da)?sh\b|\b(?:cat|type|gc|Get-Content)\s+(?:"([^"]+)"|'([^']+)'|(\S+))\s*\|\s*(?:iex|Invoke-Expression|pwsh|powershell|node|python[0-9.]*)\b|\bgh\s+api\b[^\n;&|]*?(?:(?:-F|--field)[=\s]+[^\s@]*@|--input[=\s]+)("([^"]+)"|'([^']+)'|(\S+))|\b(?:bash|sh|zsh|dash|pwsh|powershell|node|python[0-9.]*)(?:\.exe)?(?:\s+-\S+)*\s*<\s*("([^"]+)"|'([^']+)'|(\S+))|\b(?:bash|sh|zsh|dash|source)(?:\.exe)?\s+(?:-(?![cs]\b)\S+\s+)*(?!-)("([^"]+)"|'([^']+)'|([^\s;&|<>()]+))/gi;
// Last alternative: a shell also runs a file without extension or a .txt file as a script (`bash m.txt`, `sh ./m`).
// `$(cat X)` / `$(< X)` inside text handed to a shell: X runs as a command (scanned only inside an invoker;
// text use such as `git commit -m "$(cat msg.txt)"` is not scanned).
const CAT_SUBST = /\$\(\s*(?:cat\s+|<\s*)("([^"]+)"|'([^']+)'|([^\s)]+))/gi;
// Merge through an argument array inside a script: spawn('gh', ['pr', 'merge', '9']), Start-Process -ArgumentList 'pr','merge'.
const ARGV_MERGE = /["']pr["']\s*,\s*(?:["'][^"']*["']\s*,\s*)*["']merge["']/i;
// The hooks directory this file belongs to (lib/..).
const HOOKS_DIR = path.join(__dirname, '..');
// Guard files that are not scanned: the guards at the top of the hooks directory, lib, staging and tests;
// tools and any other place are scanned.
const GUARD_FILES = new Set(['command-guard.js', 'context-guard.js', 'deploy.js', 'helper-guard.js', 'helper-stop-guard.js',
  'merge-audit.js', 'sendmessage-guard.js', 'session-rules-reminder.js', 'subagent-model-guard.js', 'parallel-watch.js',
  'cr-guard.js', 'playbook-candidate-guard.js']);
function exempt(full) {
  const rel = path.relative(HOOKS_DIR, path.resolve(full));
  if (rel.startsWith('..') || path.isAbsolute(rel)) return false;
  const parts = rel.split(/[\/\\]/);
  return parts.length === 1 ? GUARD_FILES.has(parts[0].toLowerCase()) : ['lib', 'staging', 'test'].includes(parts[0]);
}

// Imitates the shell's quote joining: `"merge"`, `m''erge`, `mer\ge` -> merge.
function shellJoin(s) {
  return String(s || '')
    .replace(/\$'([\w.\/:@=-]+)'/g, '$1') // ANSI quote $'merge'
    .replace(/(["'])([\w.\/:@=-]+)\1/g, '$2')
    .replace(/(\S)(?:''|"")|(?:''|"")(?=\S)/g, '$1')
    // A backslash is an escape only in a word that is not a path (`mer\ge`); `C:\Users\...` is left alone.
    .replace(/[^\s"']+/g, w => (/[:\/~]/.test(w) || /^\./.test(w)) ? w : w.replace(/\\([A-Za-z])/g, '$1'));
}
// Blanks quoted text left to right in one pass (nested ' and " mixes).
function blankQuotes(s) {
  let out = '', q = null;
  const t = String(s || '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '\\' && q === '"') { i++; continue; }
      if (c === q) { out += c; q = null; }
      continue;
    }
    if (c === '"' || c === "'") { q = c; out += c; continue; }
    out += c;
  }
  return out;
}
// A heredoc body is text and is dropped; when the heredoc goes to an interpreter the body is a command
// and is kept (`env bash <<X`, `source /dev/stdin <<X`).
const HEREDOC_TO_INTERP = /(?:^|[;&|(]\s*|\benv\s+(?:-\S+\s+)*)(?:\S*[\/\\])?(?:bash|sh|zsh|dash|pwsh|powershell|python[0-9.]*|py|node|perl|ruby|xargs|iex)(?:\.exe)?\b[^\n]*<<|\b(?:source|\.)\s+\/dev\/stdin\b|<<[^\n]*\|\s*(?:\S*[\/\\])?(?:ba|z|da)?sh\b/i;
function stripHeredocBodies(cmd) {
  const out = [];
  let end = null, keep = false;
  for (const line of String(cmd || '').split('\n')) {
    if (end !== null) {
      if (line.trim() === end) { end = null; if (keep) out.push(line); continue; }
      if (keep) out.push(line);
      continue;
    }
    out.push(line);
    const m = /<<-?\s*(["']?)([A-Za-z_][\w-]*)\1/.exec(line);
    if (m && !/<<</.test(line)) { end = m[2]; keep = HEREDOC_TO_INTERP.test(line); }
  }
  return out.join('\n');
}
// A quoted gh path ("C:/Program Files/GitHub CLI/gh.exe") is reduced to `gh`.
function normalize(cmd) {
  return shellJoin(stripHeredocBodies(cmd).replace(/(["'])[^"'\n]*[\/\\]gh(?:\.exe)?\1/gi, 'gh'));
}
// Git Bash path (/c/Users/...) to a Windows path.
function winPath(p) {
  return process.platform === 'win32' ? String(p).replace(/^\/([a-zA-Z])\//, '$1:/') : p;
}
function stripComments(text) {
  return text.split('\n').filter(l => !/^\s*(?:#|\/\/|\*|\/\*|REM\b|::)/i.test(l)).join('\n');
}
// The last `cd X` of the command (a relative script path is also resolved against it).
function lastCd(cmd, cwd) {
  let dir = cwd || process.cwd();
  for (const m of String(cmd || '').matchAll(/\bcd\s+("([^"]+)"|'([^']+)'|(\S+))/g)) {
    const p = winPath(m[2] || m[3] || m[4]);
    dir = path.isAbsolute(p) ? p : path.join(dir, p);
  }
  return dir;
}
function scriptTexts(cmd, cwd, re = SCRIPT_RUN) {
  const out = [];
  const bases = [...new Set([cwd || process.cwd(), lastCd(cmd, cwd)])];
  for (const m of String(cmd || '').matchAll(re)) {
    const p0 = m.slice(2).filter(Boolean).find(x => !/^["']/.test(x));
    if (!p0) continue;
    const p = winPath(p0.replace(/^@/, ''));
    for (const b of bases) {
      const full = path.isAbsolute(p) ? p : path.join(b, p);
      if (exempt(full)) continue;
      try { const st = fs.statSync(full); if (st.isFile() && st.size < 1024 * 1024) { out.push(fs.readFileSync(full, 'utf8')); break; } } catch (_) { /* none */ }
    }
  }
  return out;
}

function mergeHit(cmd, cwd, depth = 0) {
  const raw = normalize(cmd);
  const blank = blankQuotes(raw);
  if (MERGE_RE.test(blank)) return 'komut';
  if (INDIRECT.test(blank)) return 'degisken uzerinden';
  // Text handed to a shell (bash -c, eval, iex): its content is scanned as a separate command; quoted
  // text inside it (`bash -c "git commit -m 'gh pr merge'"`) is not a merge.
  if (depth < 3) {
    for (const m of raw.matchAll(PAYLOAD_INVOKER)) {
      const inner = m[2] !== undefined ? m[2].replace(/\\(["\\$`])/g, '$1') : m[3];
      if (mergeHit(inner, cwd, depth + 1)) return 'kabuk cagiricisi icinde';
    }
  }
  const orig = stripHeredocBodies(cmd);
  if (OTHER_INVOKER.test(blank) && (MERGE_RE.test(raw) || /\bpr\s+merge(?=\s|$|["'])/i.test(raw) || ARGV_MERGE.test(orig))) return 'kabuk cagiricisi icinde';
  if (/\bgh(?:\.exe)?\s+api\b|\b(?:curl|wget|Invoke-RestMethod|Invoke-WebRequest|irm|iwr)\b/i.test(blank) &&
      /mergePullRequest|\/pulls\/\d+\/merge\b|\/repos\/[^\s"']+\/merges\b/i.test(raw)) return 'api istegi govdesinde';
  for (const t of [...scriptTexts(raw, cwd), ...(depth > 0 ? scriptTexts(raw, cwd, CAT_SUBST) : [])]) {
    const code = stripComments(t);
    if (MERGE_RE.test(code) || ARGV_MERGE.test(code) || /\bpr\s+merge(?=\s|$|["'])/i.test(code)) return 'calistirilan betik icinde';
  }
  return null;
}

// Direct `gh pr merge <n|url> [--repo R]`: one record per merge in the command.
// raw = true: quoted text is read too (for the number of a merge inside a shell invoker).
function parseMerges(cmd, raw = false) {
  const text = raw ? normalize(cmd) : blankQuotes(normalize(cmd));
  const re = new RegExp(PR_MERGE + '([^\\n;&|]*)', 'gi');
  const out = [];
  for (const m of text.matchAll(re)) {
    const rest = m[0];
    const url = /\/pull\/(\d+)\b/.exec(rest);
    const pr = url ? url[1] : ((/\bmerge\s+(?:-\S+\s+(?:\S+\s+)?)*?(\d+)\b/i.exec(rest) || /\s(\d+)(?=\s|$)/.exec(rest) || [])[1] || '');
    const repo = (/(?:--repo|-R)[=\s]+(\S+)/.exec(rest) || [])[1] || (url ? (/github\.com\/([^\/\s]+\/[^\/\s]+)\/pull\//.exec(rest) || [])[1] || '' : '');
    out.push({ pr, repo });
  }
  return out;
}
function parseMerge(cmd, raw = false) { return parseMerges(cmd, raw)[0] || null; }

module.exports = { mergeHit, parseMerge, parseMerges, blankQuotes };
