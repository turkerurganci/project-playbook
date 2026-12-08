// PreToolUse (Agent | Bash | PowerShell | Monitor | Write | Edit | NotebookEdit): helper mode guard.
// Works only while agent-rules.json > helperMode.enabled is on and the session's project is in
// helperMode.projects (single switch; off = no helper rules).
// 1) The helper tag is opened only by the main session and only one helper runs at a time (a 30 s lock
//    covers a second call in the same message).
// 2) The helper cannot start background work: Agent/Bash/PowerShell run_in_background and Monitor are
//    refused for the helper (it waits for its work in the foreground; the ban applies to the helper only).
// 3) A checker (spawnDepth >= 3) cannot open agents.
// 4) Only the helper and the main session merge: a worker or checker cannot run a merge in any form;
//    detection lives in lib/merge-detect.js (shared with merge-audit).
// 5) At most verifierMaxPerStep verifiers per step (independent of the switch; verifierCap below).
// 6) Parallel tasks within a phase (only parallelTasks.projects; parallelRule below).
// Every refusal is written to ~/.claude/logs/subagent-calls.log as DENY (with the command text for Bash).
const { loadRules, fold, log, deny, readInput } = require('./lib/rules');
const H = require('./lib/helper');
const { mergeHit, parseMerges } = require('./lib/merge-detect');
const P = require('./lib/parallel');

const EVENT = 'PreToolUse';
const LOG_NAME = /subagent-calls\.log/i;
// The write form must be in the SAME command part as the log name; `node` or `rm` in another part of a
// reading command does not block. The write form is searched outside quotes (`grep -n "rm" log` is a read)
// and interpreter names do not count: forging the log through a script is a known residual risk.
// Command names (tee, cp, mv, install, truncate, dd) count only at the start of the part: `grep -n tee <log>`
// is a read.
const LOG_WRITE = />[>|]?\s*["']?[^\s"'|;&]*subagent-calls\.log|^\s*(?:sudo\s+)?(?:tee|cp|mv|install|truncate|dd)\s|\b(?:Add|Set|Clear)-Content\b|\b(?:Out|Copy|Move)-(?:File|Item)\b|\bsed\s+(?:-\S+\s+)*-i|\b(?:append|write)(?:All)?(?:File|Text|Lines)(?:Sync)?\b/i;
function logWriteHit(cmd) {
  return String(cmd || '').split(/(?<!>)\||;|&&|\n/).some(seg => {
    if (!LOG_NAME.test(seg)) return false;
    // Quoted text not carrying the log path is blanked; a quoted path stays.
    return LOG_WRITE.test(seg.replace(/"[^"]*"|'[^']*'/g, m => (LOG_NAME.test(m) ? m : '""')));
  });
}

// 5) Per-step verifier cap (agent-rules.json > verifierMaxPerStep): verifier tags opened by a sub-agent
//    are counted; applies with the switch off too (counter in lib/helper.js).
function verifierCap(input, rules, errors) {
  const ti = input.tool_input || {};
  if (input.tool_name !== 'Agent' || !input.agent_id) return;
  const m = /^\s*\[([^\]]+)\]/.exec(String(ti.description || ''));
  if (!m || !(rules.validationTags || []).includes(fold(m[1]).trim())) return;
  // A call that will be refused does not consume the counter: this guard's and the model guard's verdict first.
  if (errors.length || require('./subagent-model-guard').evaluate(ti, rules, input).errors.length) return;
  const max = Number(rules.verifierMaxPerStep) || Number(rules.verifierWarnPerStep) || 20;
  const { key, label } = H.verifierStepKey(input, rules);
  if (!H.takeVerifierSlot(key, max).ok) {
    errors.push(label + ' icin ' + max + ' dogrulayici acildi; adim basina en cok ' + max + '. ' +
      'Kalan bulgulari dogrulamadan birak: isini kaydet (commit/push), dogrulanmayanlari devir notuna yaz ve bitir; ' +
      'kalan dogrulama yeni bir adimda yapilir (yardimci is listesine yeni adim ekler)');
  }
}

function evaluate(input, rules) {
  const errors = [];
  if (!H.helperModeOn(rules, input)) {
    verifierCap(input, rules, errors);
    return { errors, role: 'kapali' };
  }
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  const dir = H.subagentsDir(input);
  const htag = H.helperTag(rules);
  const meta = input.agent_id ? H.readMeta(dir, input.agent_id) : null;
  const depth = meta ? Number(meta.spawnDepth) || 1 : 0;
  const callerTag = H.tagOf(meta);
  const role = !input.agent_id ? 'ana' : callerTag === htag ? 'yardimci' : depth >= 3 ? 'kontrolcu' : 'isci';
  let wantsLock = false;
  let mergeStart = null;

  if (tool === 'Agent') {
    const m = /^\s*\[([^\]]+)\]/.exec(String(ti.description || ''));
    const newTag = m ? fold(m[1]).trim() : '';
    if (newTag === htag) {
      if (role !== 'ana') errors.push('[' + htag + '] yalniz ana oturum acar (cagiran: ' + role + ')');
      else {
        const live = H.liveHelpers(dir, rules);
        if (live.length) errors.push('ayni anda tek yardimci: calisan [' + htag + '] var (' + live.join(', ') + '); once o bitmeli ya da ' + ((rules.helperMode && rules.helperMode.staleMinutes) || 15) + ' dk sessiz kalmali (ana oturumun durdurdugu yardimci icin: node ~/.claude/hooks/tools/helper-dead.js <id>)');
        else wantsLock = true;
      }
    }
    if (role === 'kontrolcu') errors.push('kontrolcu (3. kat) ajan acamaz');
    if (role === 'yardimci' && ti.run_in_background === true) errors.push('yardimci arka planda ajan acamaz; on planda ac');
  } else if (tool === 'Write' || tool === 'Edit' || tool === 'NotebookEdit') {
    // A sub-agent cannot write the log the second line of defence relies on.
    if (role !== 'ana' && LOG_NAME.test(String(ti.file_path || ti.notebook_path || ''))) errors.push('alt ajan bekci gunlugune yazamaz');
  } else if (tool === 'Monitor') {
    if (role === 'yardimci') errors.push('yardimci Monitor calistiramaz; on planda Bash yoklamasi kullan (her cagri < 170 sn)');
  } else if (tool === 'Bash' || tool === 'PowerShell') {
    if (role === 'yardimci' && ti.run_in_background === true) errors.push('yardimci arka planda komut calistiramaz; on planda calistir (her cagri < 170 sn)');
    if (role !== 'ana' && logWriteHit(ti.command)) {
      errors.push('alt ajan bekci gunlugune yazamaz (okumak serbest)');
    }
    const hit = mergeHit(ti.command, input.cwd);
    if (hit && (role === 'isci' || role === 'kontrolcu')) {
      errors.push('isci merge edemez (' + hit + '): PR\'i yardimci (ya da ana oturum) CI yesilse merge eder; push et, PR ac ve bitir');
    } else if (hit) {
      // START of the helper's or main session's merge command: tools/helper-check.js checks that GitHub's
      // mergedAt lies between this start and merge-audit's end record (a later merge command cannot cover
      // a merge a worker made earlier).
      mergeStart = parseMerges(ti.command).length ? parseMerges(ti.command) : parseMerges(ti.command, true);
      if (!mergeStart.length) mergeStart = [{ pr: (/\/pulls\/(\d+)\/merge\b/.exec(String(ti.command)) || [])[1] || '', repo: '' }];
    }
  }
  // The lock is taken only when the call will not be refused for another reason: the model guard is asked
  // too (a refused call must not hold the lock).
  if (wantsLock && !errors.length) {
    const modelErrors = require('./subagent-model-guard').evaluate(ti, rules, input).errors;
    if (!modelErrors.length && !H.takeLock(rules)) {
      errors.push('ayni anda tek yardimci: son 30 sn icinde bir [' + htag + '] acildi (ayni mesajda iki yardimci acilamaz; ilk yardimci acilmadiysa 30 sn bekleyip yeniden dene)');
    }
  }
  const started = parallelRule(input, rules, role, errors);
  verifierCap(input, rules, errors);
  if (started && !errors.length) P.markStarted(rules, started.k, started.task, { agent: input.agent_id || '' });
  return { errors, role, mergeStart };
}

// 6) Parallel tasks within a phase (only parallelTasks.projects and a work list id with listIdPrefix):
//    the helper's task worker opens only for a ready task (dependencies ✓) while a slot is free, and runs
//    in a worktree; while a slot is free and a task is ready the helper cannot open a verifier — it starts
//    the ready tasks first. Merging is a quick command and stays allowed. On error silent (the guard does
//    not stop the work). Returns the started { k, task }.
function parallelRule(input, rules, role, errors) {
  if (role !== 'yardimci') return null;
  const cfg = P.config(rules, input);
  if (!cfg) return null;
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  const m = tool === 'Agent' ? /^\s*\[([^\]]+)\]/.exec(String(ti.description || '')) : null;
  const tag = m ? fold(m[1]).trim() : '';
  const worker = tool === 'Agent' && cfg.workerTags.includes(tag);
  const ids = worker ? [...new Set(String(ti.description || '').match(P.TASK_ID) || [])] : [];
  const movingOn = tool === 'Agent' && (rules.validationTags || []).includes(tag);
  // A money task's verification cannot use a medium-effort verifier.
  const k = P.listId(rules);
  if (k.startsWith(cfg.listIdPrefix)) {
    if (worker && tag === 'yapim-para' && ids.length === 1) P.markMoney(rules, k, ids[0]);
    if (tool === 'Agent' && cfg.lightValidationTags.includes(tag)) {
      const money = [...new Set(String(ti.description || '').match(P.TASK_ID) || [])].filter(t => P.isMoney(rules, k, t));
      if (money.length) errors.push(money.join(', ') + ' para task\'i ([yapim-para] iscisiyle yapildi): dogrulamasi [dogrulama] / [yeniden-dogrulama] (opus high) ile acilir, [' + tag + '] ile degil');
    }
  }
  if (!(worker && ids.length) && !movingOn) return null;
  let st;
  try { st = P.state(rules, input, cfg); } catch (e) {
    log([new Date().toISOString(), 'UYARI', input.session_id, input.cwd, tool, '-', '-', '-', 'helper-guard', '', 'paralel kural atlandi: ' + e.message]);
    return null;
  }
  if (!st || !st.phase) return null;
  const hint = ' (hazir task listesi: node ~/.claude/hooks/tools/ready-tasks.js)';
  if (worker && ids.length) {
    if (ids.length > 1) { errors.push('task iscisinin aciklamasinda tek task kimligi olmali (' + ids.join(', ') + ')'); return null; }
    const task = ids[0];
    // Required prompt phrases (e.g. the pre-PR self-check; continuation and fix workers included).
    const miss = cfg.requiredPrompt.filter(s => !fold(ti.prompt).includes(s));
    if (miss.length) errors.push('task isci talimatinda zorunlu ifade yok: ' + miss.join(', ') + ' (agent-rules.json > parallelTasks.requiredPrompt; ifade ajana verilen kisa gorev metninde de bulunmali)');
    if (ti.isolation !== 'worktree') errors.push('paralel duzende task iscisi isolation: "worktree" ile acilir');
    if (st.running.includes(task)) return null; // fix worker: already started
    if (!st.ready.includes(task)) errors.push(task + ' hazir degil (faz ' + st.phase + '; hazir: ' + (st.ready.join(', ') || 'yok') + ')' + hint);
    else if (st.free <= 0) errors.push('ayni anda en cok ' + cfg.cap + ' task; calisan: ' + st.running.join(', '));
    return { k: st.k, task };
  }
  if (st.free > 0 && st.ready.length) {
    const want = st.ready.slice(0, st.free);
    errors.push('once hazir task\'lari baslat: ' + want.join(', ') + ' (bos yer ' + st.free + '; hepsi ayni mesajda, her biri isolation: "worktree"); dogrulama ondan sonra (merge serbest: yesil PASS PR lari ajan acmadan ONCE merge et)' + hint);
  }
  return null;
}

if (require.main === module) {
  readInput(input => {
    let r, rules;
    try {
      rules = loadRules();
      r = evaluate(input, rules);
    } catch (e) {
      // Guard error: when it is unknown whether the switch is on, do not stop the work; log it.
      log([new Date().toISOString(), 'UYARI', input.session_id, input.cwd, input.tool_name, '-', '-', '-', 'helper-guard', '', 'bekci hatasi: ' + e.message]);
      process.exit(0);
    }
    if (r.errors.length) {
      const ti = input.tool_input || {};
      log([new Date().toISOString(), 'DENY', input.session_id, input.cwd, input.tool_name, '-', '-', '-',
           String(ti.command || ti.description || '').slice(0, 160), input.agent_id ? 'agent=' + input.agent_id : '', 'yardimci duzeni (' + r.role + '): ' + r.errors.join('; ')]);
      deny(EVENT, 'Yardimci duzeni bekcisi (~/.claude/rules/agent-rules.json > helperMode): ' + r.errors.join('; ') + '. Kurali dolanma.');
    } else if (r.mergeStart) {
      const ti = input.tool_input || {};
      for (const pm of r.mergeStart) {
        log([new Date().toISOString(), 'MERGE-BASLA', input.session_id, input.cwd, input.tool_name, '-', '-', '-', String(ti.command || '').slice(0, 160), input.agent_id ? 'agent=' + input.agent_id : 'ana', 'pr=' + pm.pr + (pm.repo ? ' repo=' + pm.repo : '')]);
      }
    }
    process.exit(0);
  }, () => process.exit(0));
}

module.exports = { evaluate, mergeHit };
