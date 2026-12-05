import stagePracticals from '../content/stage-practicals.json' with {type:'json'};
import { redact, requiredLevel } from './domain.mjs';
import { dimensions, exercises, masteryFor, newStudy, parseStudy } from './study.mjs';

export const key = 'infrastructure-academy.v1';
export const fresh = () => ({
  version: 1, notes: {}, bookmarks: {}, mastery: {}, attempts: [], reviews: {},
  overrides: {}, evidence: [], gates: {}, stagePracticals: {}, theme: 'dark', lastLesson: '', study: newStudy(),
});

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const clean = value => typeof value === 'string' ? redact(value.trim().slice(0, 12000)) : '';
const time = value => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
const level = value => Number.isInteger(value) && value >= 0 && value <= 5;

export function parseBackup(raw, index, lessons) {
  const input = JSON.parse(raw);
  if (!object(input) || input.version !== 1) throw Error('This file is not an Academy version 1 backup.');
  const result = fresh();
  const known = id => Object.hasOwn(index.byId, id);
  const knownLesson = id => Object.hasOwn(lessons, id);
  const knownQuestion = (id, question) => lessons[id]?.questions.some(q => q.id === question);
  const each = (source, callback) => {
    if (object(source)) for (const [id, value] of Object.entries(source)) callback(id, value);
  };
  each(input.notes, (id, value) => { if (known(id) && typeof value === 'string') result.notes[id] = clean(value); });
  each(input.bookmarks, (id, value) => { if (known(id) && value === true) result.bookmarks[id] = true; });
  each(input.overrides, (id, value) => {
    if (known(id) && object(value) && time(value.at) && clean(value.reason)) result.overrides[id] = { at: value.at, reason: clean(value.reason) };
  });
  const practice = new Set(['simulation', 'manual-vm', 'recorded']);
  if (Array.isArray(input.evidence)) result.evidence = input.evidence.slice(-500).filter(item =>
    object(item) && knownLesson(item.module) && practice.has(item.mode) && time(item.at) && clean(item.text)
  ).map(item => ({ module: item.module, mode: item.mode, at: item.at, text: clean(item.text) }));
  each(input.mastery, (id, value) => {
    if (!knownLesson(id) || !object(value) || !Array.isArray(value.ratings) || value.ratings.length !== 4
        || !value.ratings.every(level) || !time(value.at) || !clean(value.evidence)) return;
    if (!Number.isInteger(value.confidence) || value.confidence < 1 || value.confidence > 5) return;
    result.mastery[id] = {
      ratings: value.ratings, level: Math.min(...value.ratings), confidence: value.confidence,
      evidence: clean(value.evidence), weak: clean(value.weak), at: value.at, passed: false,
    };
  });
  each(input.gates, (id, value) => {
    if ('FLNWADRSKP'.includes(id) && id.length === 1 && object(value) && clean(value.reason) && time(value.at)) result.gates[id] = { reason: clean(value.reason), at: value.at };
  });
  for (const [id, definition] of Object.entries(stagePracticals)) {
    const practical = input.stagePracticals?.[id];
    if (object(practical) && time(practical.at) && Object.hasOwn(definition.cases, practical.case)
        && clean(practical.text).length >= 40 && Array.isArray(practical.criteria)
        && practical.criteria.length === definition.rubric.length && practical.criteria.every(item=>item===true)) {
      result.stagePracticals[id] = { at:practical.at, case:practical.case, text:clean(practical.text), criteria:practical.criteria };
    }
  }
  const sequential = Object.fromEntries(Object.keys(stagePracticals).map(id=>[id,true]));
  const prerequisiteStages = [];
  let previousStage;
  for (const module of index.list) {
    if (previousStage && previousStage !== module.stage && Object.hasOwn(sequential,previousStage)) prerequisiteStages.push(previousStage);
    previousStage = module.stage;
    const record = result.mastery[module.id];
    const canProgress = sequential[module.stage] !== false
      && prerequisiteStages.every(id=>result.gates[id] || (sequential[id] && result.stagePracticals[id]));
    if (canProgress && record && record.level >= requiredLevel(module)
        && lessons[module.id].moduleComplete && lessons[module.id].lab.validation === 'tested'
        && module.prerequisites.every(id => result.mastery[id]?.passed || result.overrides[id])
        && result.evidence.some(item => item.module === module.id && item.mode === 'manual-vm')) record.passed = true;
    if (Object.hasOwn(sequential,module.stage)) {
      sequential[module.stage] &&= Boolean(record?.passed || result.overrides[module.id]);
    }
  }
  if (Array.isArray(input.attempts)) result.attempts = input.attempts.slice(-3000).filter(item =>
    object(item) && knownLesson(item.module) && knownQuestion(item.module, item.question)
    && time(item.at) && typeof item.passed === 'boolean' && clean(item.answer)
  ).map(item => ({ module: item.module, question: item.question, at: item.at, passed: item.passed, answer: clean(item.answer) }));
  each(input.reviews, (id, value) => {
    const [module, question, extra] = id.split('/');
    if (!extra && knownLesson(module) && knownQuestion(module, question) && object(value)
        && time(value.due) && time(value.last) && typeof value.passed === 'boolean'
        && Number.isInteger(value.index) && value.index >= 0 && value.index <= 4) {
      result.reviews[id] = { due: value.due, last: value.last, passed: value.passed, index: value.index };
    }
  });
  result.study = parseStudy(input.study,index);
  result.theme = input.theme === 'light' ? 'light' : 'dark';
  result.lastLesson = Object.values(lessons).some(lesson => lesson.id === input.lastLesson) ? input.lastLesson : '';
  return result;
}

export function makeMarkdown(state, index) {
  const rows = ['# Infrastructure Engineering Academy', '', '## Notes and portfolio'];
  const date = value => new Date(value).toISOString().slice(0, 10);
  const quote = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').split('\n').map(line => '> ' + line).join('\n');
  for (const module of index.list) {
    const { id } = module;
    const mastery = state.mastery[id];
    const evidence = state.evidence.filter(item => item.module === id);
    const attempts = state.attempts.filter(item => item.module === id);
    if (!state.notes[id] && !state.bookmarks[id] && !mastery && !evidence.length && !state.overrides[id] && !attempts.length) continue;
    rows.push('', '### ' + id + ' — ' + module.title, '');
    if (state.bookmarks[id]) rows.push('Bookmarked.', '');
    if (state.notes[id]) rows.push(quote(state.notes[id]), '');
    if (state.overrides[id]) rows.push('Test-out record ' + date(state.overrides[id].at), quote(state.overrides[id].reason), '');
    if (mastery) {
      rows.push('Self-assessed level ' + mastery.level + '/5. Confidence ' + mastery.confidence + '/5.', quote(mastery.evidence), '');
      if (mastery.weak) rows.push('Weak concepts', quote(mastery.weak), '');
    }
    for (const item of evidence) rows.push('Evidence (' + item.mode + ', ' + date(item.at) + ')', quote(item.text), '');
    for (const item of attempts) rows.push(item.question + ' · ' + date(item.at) + ' · ' + (item.passed ? 'Recalled' : 'Needs review'), quote(item.answer), '');
  }
  for (const [id, practical] of Object.entries(state.stagePracticals)) {
    rows.push('', 'Stage ' + id + ' practical · Case ' + practical.case + ' · ' + date(practical.at), quote(practical.text));
  }
  for (const [id, gate] of Object.entries(state.gates)) rows.push('', 'Stage ' + id + ' override · ' + date(gate.at), quote(gate.reason));
  if (state.study.attempts.length) {
    rows.push('', '## Exercise evidence');
    const modules = new Set(state.study.attempts.map(attempt=>exercises[attempt.key].module));
    for (const module of index.list.filter(item=>modules.has(item.id))) {
      rows.push('', '### '+module.id+' — '+module.title, '');
      const status = masteryFor(state.study,module.id);
      for (const [id,label] of Object.entries(dimensions)) rows.push('- '+label+' — '+status[id]);
    }
  }
  if (state.study.journal.length) rows.push('', '## Engineering journal');
  for (const entry of state.study.journal) {
    rows.push('', '### '+entry.kind+' · '+date(entry.at), '',quote(entry.title), '', quote(entry.note), '', 'Concept IDs', quote(entry.concepts.join(', ')));
    if (entry.followup) rows.push('', 'Follow-up',quote(entry.followup));
  }
  return rows.join('\n') + '\n';
}
