// PreToolUse (SendMessage) guard: no continuation message to a FINISHED sub-agent with a large transcript.
// A continued agent re-reads its whole history at every step; a new agent with a short brief is cheaper.
// A message to a running agent (finished=false) only queues and is allowed. A target that is not a
// sub-agent of this session (main chat, another session) is allowed.
// Threshold: ~/.claude/rules/agent-rules.json > sendMessageMaxTranscriptBytes.
const fs = require('fs');
const path = require('path');
const { loadRules, log, deny, readInput } = require('./lib/rules');

const EVENT = 'PreToolUse';

function subagentsDir(input) {
  if (process.env.AGENT_SUBAGENTS_DIR) return process.env.AGENT_SUBAGENTS_DIR;
  if (!input.transcript_path || !input.session_id) return null;
  return path.join(path.dirname(input.transcript_path), input.session_id, 'subagents');
}

function evaluate(input, rules) {
  const ti = input.tool_input || {};
  const to = String(ti.to || '').trim().replace(/\s*\[[^\]]*\]$/, '');
  const dir = subagentsDir(input);
  const res = { to, size: null, finished: null, errors: [] };
  if (!/^a[0-9a-f]{8,}$/i.test(to) || !dir) return res;
  const jsonl = path.join(dir, 'agent-' + to + '.jsonl');
  const meta = path.join(dir, 'agent-' + to + '.meta.json');
  if (!fs.existsSync(jsonl)) return res;
  res.size = fs.statSync(jsonl).size;
  try { res.finished = JSON.parse(fs.readFileSync(meta, 'utf8')).finished === true; }
  catch (_) { res.finished = true; } // meta unreadable: safe side, count as finished
  if (res.finished && res.size > rules.sendMessageMaxTranscriptBytes) {
    res.errors.push('hedef ajan bitmis ve gecmisi ' + Math.round(res.size / 1024) + ' KB (> ' +
      Math.round(rules.sendMessageMaxTranscriptBytes / 1024) + ' KB); devam mesaji her adimda tum gecmisi yeniden okutur. ' +
      'Kisa, hedefli talimatla YENI ajan ac (ara kayit / rapor dosyasinin yolunu ver)');
  }
  return res;
}

if (require.main === module) {
  readInput(input => {
    let rules;
    try { rules = loadRules(); } catch (e) {
      deny(EVENT, 'SendMessage korumasi: kural dosyasi okunamadi (' + e.message + ').');
      process.exit(0);
    }
    const r = evaluate(input, rules);
    log([new Date().toISOString(), r.errors.length ? 'DENY' : 'ALLOW', input.session_id, input.cwd, 'SendMessage',
         '-', '-', '-', 'to=' + r.to, 'size=' + (r.size ?? '-') + ' finished=' + (r.finished ?? '-'), r.errors.join('; ')]);
    if (r.errors.length) deny(EVENT, 'SendMessage kurali: ' + r.errors.join('; ') + '.');
    process.exit(0);
  }, e => {
    deny(EVENT, 'SendMessage korumasi: hook girdisi okunamadi (' + e.message + ').');
    process.exit(0);
  });
}

module.exports = { evaluate };
