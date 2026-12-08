// Parallel tasks within a phase: prints the tasks that can start now in the open phase.
// Usage (from the project root): node ~/.claude/hooks/tools/ready-tasks.js [--json]
// Source: plan and tracker on origin/main; started tasks under the helper state directory parallel/<list id>/.
// The guard (helper-guard.js, rule 6) uses the same computation.
const path = require('path');
const { loadRules } = require('../lib/rules');
const P = require('../lib/parallel');

const rules = loadRules();
const projects = (rules.parallelTasks && rules.parallelTasks.projects) || [];
// The tool does not run inside a session: the project key is the first project of the rule (unless
// HELPER_PROJECT is given).
const input = { cwd: process.cwd(), transcript_path: path.join('x', process.env.HELPER_PROJECT || projects[0] || '', 'y.jsonl') };
const cfg = P.config(rules, input);
if (!cfg) { console.log('Paralel duzen kapali ya da bu proje listede degil (agent-rules.json > parallelTasks).'); process.exit(0); }
const st = P.state(rules, input, cfg);
if (!st) { console.log('Is listesi kimligi "' + P.listId(rules) + '" — paralel kural yalniz "' + cfg.listIdPrefix + '*" kimlikte gecerli.'); process.exit(0); }
const start = st.ready.slice(0, st.free);
if (process.argv.includes('--json')) { console.log(JSON.stringify({ listId: st.k, phase: st.phase, ready: st.ready, running: st.running, waiting: st.waiting, free: st.free, start })); process.exit(0); }
if (!st.phase) { console.log('Acik faz yok (butun gate\'ler ✓).'); process.exit(0); }
console.log('Kimlik ' + st.k + ' | faz ' + st.phase + ' | calisan: ' + (st.running.join(', ') || 'yok') + ' | bekleyen: ' + ((st.waiting || []).join(', ') || 'yok') + ' | bos yer: ' + st.free + ' | hazir: ' + (st.ready.join(', ') || 'yok'));
console.log(start.length ? 'Simdi ayni mesajda baslat (her biri isolation: "worktree"): ' + start.join(', ') : 'Baslatilacak task yok.');
