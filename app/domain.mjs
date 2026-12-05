import stagePracticals from '../content/stage-practicals.json' with {type:'json'};

export const stagesShort = {
  F: 'Hardware & OS', L: 'Linux Foundations', N: 'Networking', W: 'Web & Cryptography',
  A: 'Advanced Linux', D: 'Docker Engineering', R: 'Container Runtimes',
  S: 'Distributed Systems', K: 'Kubernetes', P: 'Production Engineering',
};
export const labels = ['Unseen', 'Recognizes terms', 'Explains mechanism', 'Implements independently', 'Diagnoses unfamiliar failure', 'Designs and defends trade-offs'];
export const intervals = [1, 3, 7, 14, 30];
export const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const requiredLevel = module => ({ 'certification-depth': 2, capstone: 5 })[module.track] ?? 4;

export function catalogIndex(data) {
  const list = data.stages.flatMap(stage => stage.modules.map(module => ({ ...module, stage: stage.id })));
  const byId = Object.fromEntries(list.map(module => [module.id, module]));
  if (list.length !== 106 || data.moduleCount !== list.length || Object.keys(byId).length !== list.length) {
    throw Error('Expected 106 unique module IDs.');
  }
  const seen = new Set();
  for (const module of list) {
    if (!new RegExp('^' + module.stage + '[0-9]{2}$').test(module.id)
        || new Set(module.prerequisites).size !== module.prerequisites.length
        || module.prerequisites.some(id => !seen.has(id))) {
      throw Error('Invalid prerequisite or order at ' + module.id);
    }
    if (!module.theory.length || module.referenceCandidates.some(key => !data.references[key])) {
      throw Error('Invalid objectives or references at ' + module.id);
    }
    seen.add(module.id);
  }
  if (data.stages.map(stage => stage.id).join('') !== Object.keys(stagesShort).join('')
      || data.stages.reduce((hours, stage) => hours + stage.estimatedHours, 0) !== data.estimatedHours) {
    throw Error('Invalid stage order or hours.');
  }
  for (const row of data.crossLayerMappings) {
    const ids = [...row.foundation, ...row.docker, ...row.runtime, ...row.kubernetes];
    if (!row.concept || ids.length < 2 || new Set(ids).size !== ids.length || ids.some(id => !byId[id])) {
      throw Error('Invalid cross-layer mapping at ' + row.concept);
    }
  }
  return { list, byId };
}

export function stageGate(stage, state) {
  if (state.gates[stage.id]) return 'manual override recorded';
  if (!stage.modules.every(module => state.mastery[module.id]?.passed || state.overrides[module.id])) return 'module evidence required';
  if (stagePracticals[stage.id] && !state.stagePracticals[stage.id]) return 'practical evidence required';
  return 'passed through evidence';
}

export function remainingPrereqs(module, state) {
  return module.prerequisites.filter(id => !state.mastery[id]?.passed && !state.overrides[id]?.reason);
}

export function recordReview(previous, passed, time = Date.now()) {
  if (passed && previous && time < previous.due) return { ...previous, last: time, passed: true };
  const index = passed ? Math.min((previous?.index ?? -1) + 1, intervals.length - 1) : 0;
  const due = new Date(time);
  due.setDate(due.getDate() + intervals[index]);
  return { index, due: due.getTime(), last: time, passed };
}

export function redact(value) {
  return value
    .replace(/-----BEGIN [^-\r\n]*PRIVATE KEY-----[\s\S]*?-----END [^-\r\n]*PRIVATE KEY-----/gi, '[redacted private key]')
    .replace(/\bBearer\s+[^\s,;"']+/gi, 'Bearer [redacted]')
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, '[redacted token]')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{15,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{16,})\b/g, '[redacted key]')
    .replace(/\b(password|secret|api[_-]?key|token)\s*[:=]\s*(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s,;]+)/gi, '$1=[redacted]');
}
