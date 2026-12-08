// SessionStart: puts the sub-agent rule list into the context of every session (and after compaction).
// Source: ~/.claude/rules/agent-rules.json > checklist.
const { loadRules, addContext, readInput } = require('./lib/rules');

function build(rules) {
  return 'ALT AJAN KURALLARI (bekci ile zorlanir; kaynak ~/.claude/rules/agent-rules.json):\n' +
    rules.checklist.map((c, i) => (i + 1) + '. ' + c).join('\n');
}

if (require.main === module) {
  readInput(() => {
    try { addContext('SessionStart', build(loadRules())); }
    catch (e) { addContext('SessionStart', 'UYARI: alt ajan kural dosyasi okunamadi (' + e.message + '); ~/.claude/rules/agent-rules.json kontrol et.'); }
    process.exit(0);
  }, () => {
    try { addContext('SessionStart', build(loadRules())); } catch (_) { /* silent */ }
    process.exit(0);
  });
}

module.exports = { build };
