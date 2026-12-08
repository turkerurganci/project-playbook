// PostToolUse (Write | Edit): permanent rule -> playbook feedback candidate reminder.
// Process improvements written into rule files were not reaching the playbook feedback unless the owner
// asked each time. When a watched rule file (agent-rules.json > playbookCandidate.watch, e.g. the helper
// instructions) changes and the candidate list (playbookCandidate.candidateFile) was not updated within
// windowMin minutes, the tool gets feedback (exit 2 + stderr): if the change is a process improvement,
// a general sentence goes to the candidate list in the same turn. The phase gate moves the list to the
// playbook feedback file. On any error it passes SILENTLY (never locks the tool).
const fs = require('fs');
const path = require('path');
const { loadRules, readInput } = require('./lib/rules');

function norm(p) { return String(p).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase(); }

function check(input, rules, now = Date.now()) {
  const cfg = rules && rules.playbookCandidate;
  if (!cfg || !cfg.candidateFile || !Array.isArray(cfg.watch) || !cfg.watch.length) return null;
  const ti = input.tool_input || {};
  if (!ti.file_path) return null;
  const abs = norm(path.resolve(input.cwd || process.cwd(), String(ti.file_path)));
  if (!cfg.watch.some(w => norm(w) === abs)) return null;
  const windowMs = (Number(cfg.windowMin) || 15) * 60000;
  let candidateAt = 0;
  try { candidateAt = fs.statSync(cfg.candidateFile).mtimeMs; } catch (_) { /* none: remind */ }
  if (now - candidateAt < windowMs) return null;
  return 'PLAYBOOK ADAYI: ' + path.basename(String(ti.file_path)) + ' degisti. Bu bir surec iyilestirmesi / yeni kalici kuralsa ' +
    'AYNI TURDA ' + cfg.candidateFile + ' dosyasina, en alttaki tarih basligi altina, projeye ozel sayi/task/PR numarasi olmadan genel cumleyle ' +
    'numarali madde ekle (faz kapisi playbook geri bildirim dosyasina aktarir; sahip bunu tekrar soylemek zorunda kalmamali). ' +
    'Yalniz durum/karar kaydi ya da yazim duzeltmesiyse bu uyariyi yok say.';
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
