// Prints the Bash/PowerShell commands of an agent transcript (optionally only those matching a pattern).
// Diagnosis tool. Usage: node commands.js <agent-jsonl> [pattern]
const fs = require('fs');
const [file, pat] = process.argv.slice(2);
if (!file) { console.log('kullanim: node commands.js <agent-jsonl> [desen]'); process.exit(1); }
const re = pat ? new RegExp(pat, 'i') : null;
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  if (!line.includes('"tool_use"')) continue;
  let o; try { o = JSON.parse(line); } catch (_) { continue; }
  if (!o.timestamp) continue; // progress lines repeat the same command without a time stamp
  for (const c of (o.message && o.message.content) || []) {
    if (c.type !== 'tool_use' || !c.input || typeof c.input.command !== 'string') continue;
    if (!re || re.test(c.input.command)) console.log(o.timestamp + ' ' + c.name + ': ' + c.input.command.slice(0, 700) + '\n---');
  }
}
