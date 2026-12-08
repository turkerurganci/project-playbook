// PreToolUse (Agent) guard. Rule source: ~/.claude/rules/agent-rules.json.
// - The description starts with a tag (tags in the rule file); model + effort must match the tag.
// - Explore only with [arama]; fork only with [fork] and never for validation.
// - The prompt is at most maxPromptChars; a build/closing prompt does not ask to watch CI.
// - A call whose prompt carries a strong validation phrase, or whose description mentions validation,
//   must carry a validation tag.
// Every call (allowed or denied) is written to ~/.claude/logs/subagent-calls.log.
const { loadRules, fold, log, deny, readInput } = require('./lib/rules');
const H = require('./lib/helper');

const MODELS = ['haiku', 'sonnet', 'opus', 'fable'];
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
const EVENT = 'PreToolUse';

function evaluate(ti, rules, input = {}) {
  const type = ti.subagent_type || 'general-purpose';
  const model = String(ti.model || '').toLowerCase();
  const effort = String(ti.effort || '').toLowerCase();
  const prompt = String(ti.prompt || '');
  const description = String(ti.description || '');
  const errors = [];

  const m = /^\s*\[([^\]]+)\]/.exec(description);
  const tag = m ? fold(m[1]).trim() : '';
  const spec = tag ? rules.tags[tag] : undefined;
  const allTags = Object.keys(rules.tags).map(t => '[' + t + ']').join(' ');

  if (!tag) errors.push('description bir etiketle baslamali: ' + allTags);
  else if (!spec) errors.push('bilinmeyen etiket [' + tag + ']; gecerli: ' + allTags);

  const isValidationTag = rules.validationTags.includes(tag);
  const fp = fold(prompt);
  const fd = fold(description);
  const strongValidation = rules.strongValidationPatterns.some(p => new RegExp(p, 'i').test(fp));
  const descValidation = /dogrulama|validation|validasyon/.test(fd);
  if ((strongValidation || descValidation) && !isValidationTag) {
    errors.push('dogrulama isi [dogrulama] ya da [yeniden-dogrulama] etiketi tasimali');
  }

  if (type === 'fork') {
    if (tag && tag !== 'fork') errors.push('fork yalniz [fork] etiketiyle acilir');
    if (isValidationTag || strongValidation || descValidation) errors.push('dogrulama fork ile yapilamaz; general-purpose kullan');
  } else {
    if (tag === 'fork') errors.push('[fork] etiketi yalniz subagent_type "fork" ile');
    if (!model) errors.push('model verilmedi');
    else if (!MODELS.includes(model)) errors.push('model taninmiyor: ' + model);
    if (!effort) errors.push('effort verilmedi');
    else if (!EFFORTS.includes(effort)) errors.push('effort taninmiyor: ' + effort);
    if (type === 'Explore' && tag && tag !== 'arama') errors.push('Explore yalniz [arama] etiketiyle');
    if (spec && !spec.forkOnly) {
      if (model && !spec.models.includes(model)) errors.push('[' + tag + '] icin model ' + spec.models.join('/') + ' olmali (verilen: ' + model + ')');
      if (effort && !spec.efforts.includes(effort)) errors.push('[' + tag + '] icin effort ' + spec.efforts.join('/') + ' olmali (verilen: ' + effort + ')');
    }
  }

  // A tag valid only in helper mode (the helper tag); with the switch off the call is refused.
  if (spec && spec.requiresHelperMode && !H.helperModeOn(rules, input)) {
    errors.push('[' + tag + '] yalniz yonetici yardimci duzeni acikken (agent-rules.json > helperMode) kullanilir');
  }
  if (spec && spec.promptMustContain) {
    for (const w of spec.promptMustContain) {
      if (!fp.includes(fold(w))) errors.push('[' + tag + '] talimatinda "' + w + '" gecmeli');
    }
  }
  // A phrase narrowing the validation scope is refused: re-validation covers the whole task.
  if (spec && spec.promptMustNotContain) {
    for (const w of spec.promptMustNotContain) {
      if (fp.includes(fold(w))) errors.push('[' + tag + '] talimatinda "' + w + '" gecemez — dogrulama TAM yapilir');
    }
  }
  if (spec && spec.noCiWatch) {
    const hit = rules.ciWatchPatterns.find(p => new RegExp(p, 'i').test(fp));
    if (hit) errors.push('[' + tag + '] ajani CI izlemez/beklemez (push edip biter; CI\'i yonetici izler) — eslesen kalip: ' + hit);
  }
  if (prompt.length > rules.maxPromptChars) {
    errors.push('talimat ' + prompt.length + ' karakter; en fazla ' + rules.maxPromptChars);
  }
  return { type, model, effort, tag, errors };
}

if (require.main === module) {
  readInput(input => {
    let rules;
    try { rules = loadRules(); } catch (e) {
      deny(EVENT, 'Alt ajan korumasi: kural dosyasi okunamadi (' + e.message + ').');
      process.exit(0);
    }
    const ti = input.tool_input || {};
    const r = evaluate(ti, rules, input);
    const decision = r.errors.length ? 'DENY' : 'ALLOW';
    log([new Date().toISOString(), decision, input.session_id, input.cwd, r.type, r.model || '-', r.effort || '-',
         r.tag || '-', ti.description, 'prompt=' + String(ti.prompt || '').length + ' kr', r.errors.join('; ')]);
    if (r.errors.length) {
      deny(EVENT, 'Alt ajan kurali (~/.claude/rules/agent-rules.json): ' + r.errors.join('; ') +
           '. Cagriyi kurala uygun yeniden yap; hook\'u atlatmaya calisma.');
    }
    process.exit(0);
  }, e => {
    deny(EVENT, 'Alt ajan korumasi: hook girdisi okunamadi (' + e.message + ').');
    process.exit(0);
  });
}

module.exports = { evaluate };
