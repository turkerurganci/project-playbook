#!/usr/bin/env node
// Installs the user-level kit into a Claude configuration directory (default ~/.claude).
// Usage: node user-kit/install.js [--target <dir>] [--dry-run] [--force-rules]
//   --target <dir>  configuration directory to install into (default: ~/.claude)
//   --dry-run       prints what would be copied and backed up; writes nothing
//   --force-rules   replaces an existing rules/agent-rules.json (backed up first); by default an existing
//                   rule file is kept, because it carries the user's project lists
// What it does:
//   hooks/**          -> <target>/hooks/**   (guards, lib, tools, tests, deploy.js)
//   rules/*.json      -> <target>/rules/     (only when missing, or with --force-rules)
//   skills/** (if present in the kit) -> <target>/skills/**
//   helper/** (if present in the kit) -> <target>/helper/**   (helper mode templates and operating rules)
//   settings.hooks.json -> <target>/settings.hooks.json with {{HOOKS_DIR}} resolved
// Before overwriting an existing, different file it copies it to <target>/kit-backup/<time>/<path>.
// It never edits <target>/settings.json or <target>/CLAUDE.md: it prints how to merge the fragments.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const KIT = __dirname;
const args = process.argv.slice(2);
const flag = k => args.includes(k);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
if (flag('--help') || flag('-h')) {
  console.log('Kullanim: node install.js [--target <dizin>] [--dry-run] [--force-rules]');
  process.exit(0);
}
const known = new Set(['--target', '--dry-run', '--force-rules']);
for (let i = 0; i < args.length; i++) {
  if (!known.has(args[i])) { console.error('Bilinmeyen arguman: ' + args[i]); process.exit(2); }
  if (args[i] === '--target') {
    // A missing value must not fall back to the default target (the real ~/.claude).
    const value = args[i + 1];
    if (!value || value.startsWith('--')) { console.error('--target bir dizin bekler.'); process.exit(2); }
    i++;
  }
}
const target = path.resolve(opt('--target') || path.join(os.homedir(), '.claude'));
const dryRun = flag('--dry-run');
const forceRules = flag('--force-rules');
if (path.resolve(target).toLowerCase() === path.resolve(KIT).toLowerCase()) { console.error('Hedef dizin kitin kendisi olamaz: ' + target); process.exit(2); }

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupRoot = path.join(target, 'kit-backup', stamp);
const plan = []; // { rel, from | content, action: new|update|same|keep }

function listFiles(dir, base = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', 'staging', 'backup', '.git'].includes(e.name)) continue;
      out.push(...listFiles(p, base));
    } else out.push(path.relative(base, p));
  }
  return out;
}

function add(rel, content, opts = {}) {
  const dest = path.join(target, rel);
  let action = 'new';
  if (fs.existsSync(dest)) {
    const cur = fs.readFileSync(dest);
    if (Buffer.compare(cur, content) === 0) action = 'same';
    else action = opts.keepExisting ? 'keep' : 'update';
  }
  plan.push({ rel, content, action });
}

for (const rel of listFiles(path.join(KIT, 'hooks'))) add(path.join('hooks', rel), fs.readFileSync(path.join(KIT, 'hooks', rel)));
for (const rel of listFiles(path.join(KIT, 'rules'))) add(path.join('rules', rel), fs.readFileSync(path.join(KIT, 'rules', rel)), { keepExisting: !forceRules });
for (const rel of listFiles(path.join(KIT, 'skills'))) add(path.join('skills', rel), fs.readFileSync(path.join(KIT, 'skills', rel)));
for (const rel of listFiles(path.join(KIT, 'helper'))) add(path.join('helper', rel), fs.readFileSync(path.join(KIT, 'helper', rel)));
const hooksDir = path.join(target, 'hooks').replace(/\\/g, '/');
const fragment = fs.readFileSync(path.join(KIT, 'settings.hooks.json'), 'utf8').split('{{HOOKS_DIR}}').join(hooksDir);
JSON.parse(fragment);
add('settings.hooks.json', Buffer.from(fragment, 'utf8'));

const count = a => plan.filter(p => p.action === a).length;
console.log((dryRun ? 'KURU CALISTIRMA — hicbir sey yazilmaz. ' : '') + 'Hedef: ' + target);
console.log('Yeni ' + count('new') + ', guncellenecek ' + count('update') + ' (once yedeklenir), ayni ' + count('same') + ', korunan ' + count('keep'));
for (const p of plan.filter(x => x.action !== 'same')) {
  const label = { new: 'YENI     ', update: 'GUNCELLE ', keep: 'KORUNDU  ' }[p.action];
  console.log('  ' + label + p.rel.replace(/\\/g, '/'));
}
if (count('keep')) console.log('Not: var olan kural dosyasi korundu (proje listelerin icinde). Kitin kural dosyasini almak icin --force-rules ver ya da yeni anahtarlari elle ekle.');

if (!dryRun) {
  for (const p of plan) {
    if (p.action === 'same' || p.action === 'keep') continue;
    const dest = path.join(target, p.rel);
    if (p.action === 'update') {
      const bk = path.join(backupRoot, p.rel);
      fs.mkdirSync(path.dirname(bk), { recursive: true });
      fs.copyFileSync(dest, bk);
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, p.content);
  }
  if (count('update')) console.log('Yedek: ' + backupRoot);
  // Compile check of the installed guards (does not run them).
  const bad = plan.filter(p => /\.js$/.test(p.rel) && p.action !== 'keep').filter(p => {
    const r = spawnSync(process.execPath, ['--check', path.join(target, p.rel)], { encoding: 'utf8' });
    return r.status !== 0;
  });
  if (bad.length) { console.error('DERLENMEYEN DOSYA: ' + bad.map(p => p.rel).join(', ')); process.exit(1); }
}

const settingsPath = path.join(target, 'settings.json');
console.log('');
console.log('Sonraki adimlar (elle):');
let step = 0;
const say = s => console.log((++step) + '. ' + s);
say(path.join(target, 'settings.hooks.json') + ' icindeki "hooks" girdilerini ' + settingsPath +
  ' dosyasinin "hooks" alanina ekle (ayni olay altinda var olan girdilerin yanina; var olanlari silme). Kurulum betigi settings.json\'u degistirmez.');
if (fs.existsSync(path.join(KIT, 'CLAUDE.md'))) {
  say(path.join(KIT, 'CLAUDE.md') + ' genel kural parcasini ' + path.join(target, 'CLAUDE.md') + ' dosyana ekle (kurulum betigi CLAUDE.md\'ye dokunmaz).');
}
say('Proje listelerini ' + path.join(target, 'rules', 'agent-rules.json') + ' icinde doldur (helperMode.projects, parallelTasks.projects, crGuardProjects, playbookCandidate); hepsi bos baslar.');
say('Testleri kos: node "' + path.join(target, 'hooks', 'test', 'run-tests.js') + '" (canli dosyalara dokunmaz; gecici dizinde calisir).');
say('Bekci degisikligi bundan sonra yalniz staging uzerinden: ' + path.join(target, 'hooks', 'staging') + ' + node "' + path.join(target, 'hooks', 'deploy.js') + '".');
