// The SINGLE SWITCH of helper mode (agent-rules.json > helperMode.enabled).
// Usage: node switch.js on | off | status [--state <dir>]
// Before every change a time-stamped copy of agent-rules.json and settings.json is taken under
// ~/.claude/hooks/backup/rules-<time>/. AGENT_RULES_PATH and CLAUDE_SETTINGS_PATH override the paths.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { RULES_PATH } = require('../lib/rules');

const SETTINGS = process.env.CLAUDE_SETTINGS_PATH || path.join(os.homedir(), '.claude', 'settings.json');
const BACKUP_ROOT = process.env.KIT_BACKUP_DIR || path.join(__dirname, '..', 'backup');
const [cmd] = process.argv.slice(2);
const si = process.argv.indexOf('--state');
const rules = JSON.parse(fs.readFileSync(RULES_PATH, 'utf8'));
const h = rules.helperMode || {};
const helperCap = (rules.tagContextCaps || {})[h.helperTag || 'yonetici'];
if (cmd === 'status' || !cmd) {
  console.log('dugme ' + (h.enabled ? 'ACIK' : 'KAPALI') + ' · projeler ' + ((h.projects || []).join(',') || '-') + ' · durum dizini ' + h.stateDir + ' · yardimci siniri ' + (helperCap || '-'));
  process.exit(0);
}
if (cmd !== 'on' && cmd !== 'off') { console.log('kullanim: node switch.js on | off | status [--state <dizin>]'); process.exit(1); }
const backup = path.join(BACKUP_ROOT, 'rules-' + new Date().toISOString().replace(/[:.]/g, '-'));
fs.mkdirSync(backup, { recursive: true });
fs.copyFileSync(RULES_PATH, path.join(backup, 'agent-rules.json'));
if (fs.existsSync(SETTINGS)) fs.copyFileSync(SETTINGS, path.join(backup, 'settings.json'));
h.enabled = cmd === 'on';
if (si >= 0) h.stateDir = process.argv[si + 1];
rules.helperMode = h;
fs.writeFileSync(RULES_PATH, JSON.stringify(rules, null, 2) + '\n');
JSON.parse(fs.readFileSync(RULES_PATH, 'utf8'));
if (h.enabled && !(h.projects || []).length) console.log('UYARI: helperMode.projects bos; dugme acik olsa da hicbir projede gecerli degil.');
console.log('dugme ' + (h.enabled ? 'ACIK' : 'KAPALI') + ' · durum dizini ' + h.stateDir + ' · yedek ' + backup);
