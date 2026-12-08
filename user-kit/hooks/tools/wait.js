// Waits N seconds in the foreground (at most 570) and prints time stamps. Stands in for a "long job" in
// helper mode trials.
// Usage: node wait.js <seconds> [label]
const s = Math.min(Number(process.argv[2]) || 60, 570);
const label = process.argv[3] || 'bekle';
console.log(label + ' basladi ' + new Date().toISOString());
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
console.log(label + ' bitti ' + new Date().toISOString() + ' (' + s + ' sn)');
