// Shared helpers: reads the rule file, folds Turkish letters, writes the guard log, emits hook output.
// Rule source: ~/.claude/rules/agent-rules.json (single source; AGENT_RULES_PATH overrides it).
const fs = require('fs');
const path = require('path');
const os = require('os');

const HOME = os.homedir();
const RULES_PATH = process.env.AGENT_RULES_PATH || path.join(HOME, '.claude', 'rules', 'agent-rules.json');
const LOG = process.env.AGENT_GUARD_LOG || path.join(HOME, '.claude', 'logs', 'subagent-calls.log');

function loadRules() {
  return JSON.parse(fs.readFileSync(RULES_PATH, 'utf8'));
}

// Folds Turkish letters to ASCII and lower-cases (I/İ/ı/i all become 'i').
function fold(s) {
  return String(s || '')
    .replace(/[İIı]/g, 'i')
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c')
    .replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
}

function log(fields) {
  try {
    fs.mkdirSync(path.dirname(LOG), { recursive: true });
    fs.appendFileSync(LOG, fields.map(f => String(f ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t') + '\n', 'utf8');
  } catch (_) { /* the decision stands even when the log cannot be written */ }
}

function deny(eventName, reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: eventName, permissionDecision: 'deny', permissionDecisionReason: reason },
  }));
}

function addContext(eventName, text) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: eventName, additionalContext: text },
  }));
}

// Reads JSON from stdin; calls onError(e) when it cannot be parsed into an object.
function readInput(onInput, onError) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', c => { raw += c; });
  process.stdin.on('end', () => {
    let input;
    try { input = JSON.parse(raw); } catch (e) { onError(e); return; }
    if (!input || typeof input !== 'object' || Array.isArray(input)) { onError(new Error('girdi bir nesne degil')); return; }
    onInput(input);
  });
}

module.exports = { loadRules, fold, log, deny, addContext, readInput, LOG, RULES_PATH };
