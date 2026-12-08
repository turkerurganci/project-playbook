// Checks that the given JSON files parse. Usage: node json-check.js a.json b.json
const fs = require('fs');
let bad = 0;
for (const f of process.argv.slice(2)) {
  try { JSON.parse(fs.readFileSync(f, 'utf8')); console.log('ok ' + f); } catch (e) { bad++; console.log('BOZUK ' + f + ': ' + e.message); }
}
process.exit(bad ? 1 : 0);
