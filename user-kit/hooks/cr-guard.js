// PostToolUse (Write | Edit | NotebookEdit): line ending (CR, \r) check.
// Text-editing tools on Windows can write CRLF or control characters; checking by hand before each commit
// is forgotten. When the written file contains \r the tool gets feedback (exit 2 + stderr).
// NARROW SCOPE: only paths under agent-rules.json > crGuardProjects (repositories that use LF; a
// repository that legitimately uses CRLF is simply not listed). Binary files and extensions where CRLF is
// legitimate (crGuardSkipExt) are skipped. On any error it passes SILENTLY (never locks the tool).
const fs = require('fs');
const path = require('path');
const { loadRules, readInput } = require('./lib/rules');

const BIN_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf', '.zip', '.gz', '.7z', '.exe', '.dll',
  '.woff', '.woff2', '.ttf', '.otf', '.mp4', '.mov', '.mp3', '.wav', '.sqlite', '.db', '.pfx', '.bin']);
const MAX_BYTES = 5 * 1024 * 1024;

function norm(p) { return String(p).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase(); }

function check(input, rules) {
  const projects = Array.isArray(rules.crGuardProjects) ? rules.crGuardProjects : [];
  if (!projects.length) return null;
  const ti = input.tool_input || {};
  const raw = ti.file_path || ti.notebook_path;
  if (!raw) return null;
  const abs = path.resolve(input.cwd || process.cwd(), String(raw));
  const n = norm(abs);
  if (!projects.some(p => n.startsWith(norm(p) + '/'))) return null;
  if (/\/(\.git|node_modules)\//.test(n)) return null;
  const ext = path.extname(n);
  const skip = (Array.isArray(rules.crGuardSkipExt) ? rules.crGuardSkipExt : ['.bat', '.cmd', '.ps1']).map(e => String(e).toLowerCase());
  if (skip.includes(ext) || BIN_EXT.has(ext)) return null;
  const st = fs.statSync(abs);
  if (!st.isFile() || st.size > MAX_BYTES) return null;
  const buf = fs.readFileSync(abs);
  if (buf.subarray(0, 8192).includes(0)) return null; // binary
  if (!buf.includes(13)) return null;
  const lines = buf.toString('utf8').split('\n');
  const bad = [];
  lines.forEach((l, i) => { if (l.includes('\r')) bad.push(i + 1); });
  const sample = bad.slice(0, 5).join(', ') + (bad.length > 5 ? ', ...' : '');
  return abs + ' dosyasinda ' + bad.length + ' satirda CR (\\r) var (satir: ' + sample + '). Bu projede satir sonu LF olmali. ' +
    'Duzelt: `sed -i \'s/\\r$//\' "<dosya>"` (Bash) ya da dosyayi CR olmadan yeniden yaz; Write/Edit metnine \\r koyma. ' +
    'Commit oncesi dosyada CR kalmadigini dogrula.';
}

if (require.main === module) {
  readInput(input => {
    try {
      const msg = check(input, loadRules());
      if (msg) { process.stderr.write(msg + '\n'); process.exit(2); }
    } catch (_) { /* pass silently */ }
  }, () => { /* pass silently */ });
}

module.exports = { check };
