// PreToolUse (every tool) context guard. Most of the tokens a long session processes are re-reads; the
// rules below keep re-reading in check and are enforced rather than requested.
// 1) No whole read of a large file: Read cannot read a text file larger than readMaxBytesWithoutRange
//    without `limit`; in Bash/PowerShell `cat`/`type`/`Get-Content` cannot dump a large file unpiped.
//    Applies to the main session and to sub-agents.
// 2) Sub-agent context cap: when the context of a sub-agent's last call exceeded subagentContextCapTokens
//    (or its tag's cap in tagContextCaps), new reading/research tools are refused; only the tools needed to
//    finish stay open (Write, Edit, shell commands starting with contextCapAllowedCommands). The agent writes
//    its handover note and ends; the manager continues the rest with a new agent. The main session is exempt.
// Thresholds live in ~/.claude/rules/agent-rules.json (single source).
const fs = require('fs');
const path = require('path');
const { loadRules, log, deny, readInput } = require('./lib/rules');
const H = require('./lib/helper');

const EVENT = 'PreToolUse';
const DEFAULTS = {
  readMaxBytesWithoutRange: 102400,
  subagentContextCapTokens: 400000,
  contextCapAllowedCommands: ['git', 'gh', 'cd', 'echo', 'printf', 'tr', 'wc', 'pwd', 'ls', 'date', 'grep', 'sort', 'uniq'],
};
const BINARY = /\.(png|jpe?g|gif|webp|bmp|ico|pdf|zip|gz|7z|exe|dll|woff2?|ttf|mp4|mp3)$/i;
const FINISH_TOOLS = new Set(['Write', 'Edit', 'TodoWrite', 'TaskUpdate', 'TaskCreate', 'TaskList', 'TaskGet']);

function settings(rules) {
  const r = rules || {};
  return {
    readMax: Number(r.readMaxBytesWithoutRange) || DEFAULTS.readMaxBytesWithoutRange,
    cap: Number(r.subagentContextCapTokens) || DEFAULTS.subagentContextCapTokens,
    allowed: Array.isArray(r.contextCapAllowedCommands) ? r.contextCapAllowedCommands : DEFAULTS.contextCapAllowedCommands,
  };
}

function fileSize(p, cwd) {
  if (!p) return -1;
  const full = path.isAbsolute(p) ? p : path.join(cwd || process.cwd(), p);
  try { const st = fs.statSync(full); return st.isFile() ? st.size : -1; } catch (_) { return -1; }
}

// Unpiped whole-file dump such as `cat file`; returns the file name when it is large.
function bigDumpHit(cmd, cwd, readMax) {
  for (const line of String(cmd || '').split('\n')) {
    for (const seg of line.split(/&&|\|\||;/)) {
      if (seg.includes('|') || seg.includes('>')) continue;
      const m = /^\s*(?:cat|type|gc|get-content)\s+(?:-raw\s+)?("([^"]+)"|'([^']+)'|(\S+))\s*$/i.exec(seg);
      if (!m) continue;
      const p = m[2] || m[3] || m[4];
      const size = fileSize(p, cwd);
      if (size > readMax) return p + ' (' + Math.round(size / 1024) + ' KB)';
    }
  }
  return null;
}

// Context (tokens) of the sub-agent's last API call; 0 when not found.
function subagentContext(input) {
  if (!input.agent_id) return 0;
  const dir = process.env.AGENT_SUBAGENTS_DIR ||
    (input.transcript_path && input.session_id ? path.join(path.dirname(input.transcript_path), input.session_id, 'subagents') : null);
  if (!dir) return 0;
  const file = path.join(dir, 'agent-' + input.agent_id + '.jsonl');
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const size = fs.fstatSync(fd).size;
    const len = Math.min(size, 512 * 1024);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, size - len);
    const lines = buf.toString('utf8').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i].includes('"usage"')) continue;
      try {
        const u = JSON.parse(lines[i]).message.usage;
        return (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      } catch (_) { /* partial line */ }
    }
  } catch (_) { /* no file */ } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch (_) { /* none */ } }
  return 0;
}

// Quoted text is blanked before splitting, so `;` or `|` inside a PR title or a commit path does not
// start a new command. Loop keywords are allowed as structure; the command after `do`/`then`/`else` is
// still checked.
const SHELL_KEYWORDS = new Set(['for', 'done', 'fi']);
function blankQuotes(s) {
  return s.replace(/'[^']*'/g, "''").replace(/"(?:[^"\\]|\\.)*"/g, '""');
}

// head/tail/cut only trim another command's output, so they are allowed after a pipe, not as the
// first command of a segment.
const PIPE_FILTERS = ['head', 'tail', 'cut'];

function shellAllowedAtCap(cmd, allowed) {
  const words = new Set(allowed.map(w => w.toLowerCase()));
  const piped = new Set([...words, ...PIPE_FILTERS]);
  const firstWord = s => s.replace(/^(?:\w+=\S+\s+)*/, '').split(/\s+/)[0].replace(/^["']|["']$/g, '').toLowerCase();
  for (const line of blankQuotes(String(cmd || '')).split('\n')) {
    for (const part of line.split(/&&|\|\||;/)) {
      const pieces = part.split('|');
      for (let i = 0; i < pieces.length; i++) {
        const t = pieces[i].trim().replace(/^(?:(?:do|then|else|elif|if|while|until|!)\s+)+/, '');
        if (!t || SHELL_KEYWORDS.has(t.split(/\s+/)[0])) continue;
        if (/^(?:\w+=\S*\s*)+$/.test(t)) continue; // bare variable assignment (S="..." && git ...)
        if (!(i === 0 ? words : piped).has(firstWord(t))) return false;
      }
    }
  }
  return true;
}

function evaluate(input, rules) {
  const s = settings(rules);
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  const errors = [];

  if (tool === 'Read') {
    const p = String(ti.file_path || '');
    const size = fileSize(p, input.cwd);
    if (size > s.readMax && !BINARY.test(p) && !ti.limit) {
      errors.push('Buyuk dosyayi butun okuma yasak (' + Math.round(size / 1024) + ' KB > ' + Math.round(s.readMax / 1024) + ' KB): once Grep ile yeri bul, sonra Read\'e `offset` ve `limit` ver (yalniz gereken satirlar)');
    }
  } else if (tool === 'Bash' || tool === 'PowerShell') {
    const hit = bigDumpHit(ti.command, input.cwd, s.readMax);
    if (hit) errors.push('Buyuk dosyayi butun ekrana dokme yasak: ' + hit + ' — `grep -n`, `sed -n "a,bp"`, `head`/`Select-Object -First` ile yalniz gereken kismi al');
  }

  if (input.agent_id && !errors.length) {
    const ctx = subagentContext(input);
    // Per-tag cap (tagContextCaps; e.g. the helper).
    const tag = H.tagOf(H.readMeta(H.subagentsDir(input), input.agent_id));
    const caps = (rules && rules.tagContextCaps) || {};
    const cap = tag && Number(caps[tag]) ? Number(caps[tag]) : s.cap;
    const isHelper = rules && H.helperModeOn(rules, input) && tag === H.helperTag(rules);
    if (ctx > cap) {
      const ok = FINISH_TOOLS.has(tool) ||
        ((tool === 'Bash' || tool === 'PowerShell') && shellAllowedAtCap(ti.command, s.allowed));
      if (!ok && isHelper) {
        errors.push('Yardimci baglam siniri asildi (' + Math.round(ctx / 1000) + 'k > ' + Math.round(cap / 1000) + 'k belirtec): yeni is yok. Yarim adimi kaydet (commit/push), is listesini ve ilerleme notunu guncelle, durma kaydini reason "full" ile yaz ve BITIR; ana oturum yeni yardimci acar. Serbest: Write, Edit, ' + s.allowed.join('/') + ' komutlari');
      } else if (!ok) {
        errors.push('Alt ajan baglam siniri asildi (' + Math.round(ctx / 1000) + 'k > ' + Math.round(cap / 1000) + 'k belirtec): yeni okuma/arastirma yok. Yaptigin isi kaydet (commit/push/PR), kalan isleri ve kaldigin yeri devir notuna yaz, donus raporunda "BOLUNDU — devam gerekiyor" de ve BITIR; yonetici kalan isi yeni ajanla surdurur. Serbest: Write, Edit, ' + s.allowed.join('/') + ' komutlari');
      }
    }
  }
  return { tool, errors };
}

if (require.main === module) {
  readInput(input => {
    let rules = null;
    try { rules = loadRules(); } catch (_) { /* defaults */ }
    const r = evaluate(input, rules);
    if (r.errors.length) {
      const ti = input.tool_input || {};
      log([new Date().toISOString(), 'DENY', input.session_id, input.cwd, r.tool, '-', '-', '-',
           String(ti.command || ti.file_path || '').slice(0, 160), input.agent_id ? 'agent=' + input.agent_id : '', r.errors.join('; ')]);
      deny(EVENT, 'Baglam kurali: ' + r.errors.join('; ') + '.');
    }
    process.exit(0);
  }, () => process.exit(0));
}

module.exports = { evaluate, bigDumpHit, shellAllowedAtCap };
