import { lessons } from './lesson-library.mjs';
import { inspectEvidence } from './evidence.mjs';
import validators from '../content/validators.json' with {type:'json'};
import { redact, slug, stageGate } from './domain.mjs';
import { simulate, simulators } from './simulators.mjs';

export const day = 86_400_000;
export const formats = {
  'multiple-choice':'Multiple choice', 'multiple-selection':'Multiple selection',
  'fill-in-the-blank':'Fill in the blank', matching:'Matching', ordering:'Ordering',
  'command-completion':'Command completion', 'configuration-correction':'Configuration correction',
  'code-completion':'Code completion', 'output-prediction':'Output prediction',
  'packet-flow-prediction':'Packet-flow prediction', 'diagram-reconstruction':'Diagram reconstruction',
  simulation:'Interactive simulation', lab:'Practical lab', incident:'Hidden-root-cause incident',
  'architecture-challenge':'Architecture challenge', 'documentation-only-challenge':'Documentation-only challenge',
  'free-text':'Free-text explanation',
};
export const dimensions = {
  theory:'Theoretical understanding', models:'Mental models', practical:'Practical implementation',
  troubleshooting:'Troubleshooting', retention:'Retention', transfer:'Knowledge transfer',
  architecture:'Architectural reasoning', independence:'Independence',
};
export const sequenceFormats = ['matching','ordering','packet-flow-prediction','diagram-reconstruction'];
export const hintLabels = ['No assistance','Guiding question','Relevant subsystem','Diagnostic approach','Command or configuration area','Partial solution','Complete solution and explanation'];
export const journalKinds = ['Work task','Incident report','Technical note','Lesson learned','Recall question','Follow-up task','Knowledge gap'];
export const normalSeed = raw => (typeof raw==='number' || typeof raw==='string')
  && /^\d{1,10}$/.test(String(raw)) && Number(raw)<=0xffffffff ? Number(raw) : 0;

const root = module => module + '/module';
const conceptId = (module, term) => module + '/' + slug(term);
const modulePractice = (lesson, fields) => ({module:lesson.moduleId, concept:root(lesson.moduleId), minutes:5, ...fields});
const tagged = (lesson, question) => conceptId(lesson.moduleId, question.concept);
const manuals = new Set(['free-text','architecture-challenge']);
export const isManual = item => manuals.has(item.format);

function lessonExercises(lesson) {
  const { lab, incident, questions } = lesson;
  const intro = questions.map(q => modulePractice(lesson, {
    id:'recall-'+q.id, concept:tagged(lesson,q), minutes:3,
    format:q.options ? (q.kind === 'predict' ? 'output-prediction' : 'multiple-choice') : 'free-text',
    dimension:({predict:'models',interpret:'models',design:'architecture',practical:'transfer'})[q.kind] ?? 'theory',
    prompt:q.prompt, options:q.options, expected:q.correct, solution:q.explanation,
    rubric:['State the relevant mechanism in your own words.', 'Connect it to an observable result or a concrete example.', 'Identify an assumption that bounds the explanation.'],
    followup:'What observable result would lead you to revise this explanation?',
    clues:[lesson.diagnostic, 'Identify the mechanism addressed by ' + q.concept + '.', 'Write a causal chain before consulting the worked example.', 'Look in the ' + lab.title + ' lab for observable evidence.', lab.hints[0]],
    misconception: q.options ? 'distinguish-'+q.id : undefined,
  }));
  const cases = [
    modulePractice(lesson, {
      id:'predict', format:'simulation', dimension:'models', simulator:lesson.simulator, minutes:6,
      prompt:'Predict the outcome before opening the trace. Then compare the events with your mental model.',
      clues:[lesson.diagnostic,'Name the mechanism that processes the selected input.',
        'Follow the input through each boundary and predict which state changes.', 'Inspect the listed simulator controls and hold all but one input fixed.', lab.hints[0]],
    }),
    modulePractice(lesson, {
      id:'incident', format:'incident', dimension:'troubleshooting', minutes:7,
      prompt:incident.summary, evidence:incident.evidence, options:incident.hypotheses, expected:incident.correct,
      solution:incident.resolution, misconception:'incident-causal-attribution',
      clues:['Which observation would distinguish two competing causes?', lesson.diagnostic,
        'Reproduce one variable at a time and write down what each hypothesis predicts.', lab.hints[2], incident.evidence[0]],
      followup:'Describe a test that could falsify your leading hypothesis and a verification step after repair.',
    }),
    modulePractice(lesson, {
      id:'teach-back', format:'free-text', dimension:'models',
      prompt:'Without notes, explain the answer to this prerequisite question to a colleague. '+lesson.diagnostic,
      solution:lesson.diagnosticAnswer, rubric:[lesson.rubric[0], 'Explain why the behavior follows from the mechanism.', 'Give an example and state one limit.'],
      clues:[lesson.diagnostic, 'Start with the lesson’s first component and its responsibility.',
        'Sketch how an input crosses one boundary and changes an outcome.', lab.hints[2], lab.hints[0]],
      followup:'Draw one arrow per relationship in your explanation. Which arrow would you test first and why?',
    }),
  ];
  const specialized = (lesson.workshops ?? []).map(item => {
    const question = questions.find(q => q.id === item.question);
    if (!question) throw Error('Unknown concept tag for '+lesson.moduleId+'/'+item.id);
    return modulePractice(lesson, {dimension:'theory', misconception:item.id+'-reasoning', ...item, concept:tagged(lesson,question)});
  });
  return [...intro,...cases,...specialized];
}

const list = [
  ...Object.values(lessons).flatMap(lessonExercises),
  ...validators.map(contract => ({
    id:contract.id, module:contract.module, concept:root(contract.module), minutes:8,
    format:'lab', dimension:'practical', prompt:contract.task, contract,
    solution:contract.reference, clues:contract.hints, misconception:'state-validation',
  })),
];
export const exercises = Object.fromEntries(list.map(item => [item.module+'/'+item.id,{...item,key:item.module+'/'+item.id}]));
export const byModule = module => Object.values(exercises).filter(item=>item.module===module);

export function conceptGraph(index) {
  const graph = Object.create(null);
  for (const module of index.list) {
    graph[root(module.id)] = {module:module.id,title:module.title,requires:module.prerequisites.map(root)};
    const lesson = lessons[module.id];
    for (const q of lesson?.questions ?? []) {
      const term = slug(q.concept);
      const requirements = lesson.conceptPrerequisites?.[term] ?? [];
      graph[tagged(lesson,q)] = {module:module.id,title:q.concept,requires:[root(module.id),...requirements.map(id=>module.id+'/'+id)]};
    }
  }
  const done = new Set();
  const active = new Set();
  function visit(id) {
    if (done.has(id)) return;
    if (!graph[id] || active.has(id)) throw Error('Invalid concept dependency at '+id);
    active.add(id);
    graph[id].requires.forEach(visit);
    active.delete(id);
    done.add(id);
  }
  Object.keys(graph).forEach(visit);
  if (Object.keys(exercises).length !== list.length || Object.values(exercises).some(item=>!graph[item.concept] || item.clues?.length!==5)) throw Error('Invalid exercise catalog.');
  return graph;
}

// Freeze the mixing and shuffling rules for portable exercise links.
function randomFor(key, seed) {
  let state = 2166136261 ^ normalSeed(seed);
  for (const char of key) state = Math.imul(state ^ char.codePointAt(0),16777619);
  return size => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return Math.floor(state / 0x100000000 * size);
  };
}

export function instance(item, seed) {
  const random = randomFor(item.key,seed);
  let options = item.options;
  let expected = item.expected;
  let observations;
  let parameters;
  let solution = item.solution;
  let prompt = item.prompt;
  if (item.simulator) {
    const model = simulators[item.simulator];
    parameters = Object.fromEntries(Object.entries(model.controls).map(([name,control])=>[name,control.options[random(control.options.length)]]));
    const result = simulate(item.simulator,parameters);
    options = result.prediction.choices;
    expected = options.indexOf(result.prediction.answer);
    if (expected < 0) throw Error('Invalid simulation prediction for '+item.simulator);
    observations = result.events;
    prompt = result.prediction.ask;
    solution = 'The model predicts '+result.prediction.answer+'. '+result.events.at(-1)?.detail;
  }
  let choices;
  if (options) {
    choices = options.map((label,value)=>({label,value}));
    for (let i=choices.length-1;i>0;i--) {
      const j = random(i+1);
      [choices[i],choices[j]] = [choices[j],choices[i]];
    }
  }
  return {...item,seed:normalSeed(seed),choices,expected,observations,parameters,prompt,solution};
}

const same = (a,b) => a.length===b.length && a.every((value,i)=>value===b[i]);
const normalize = (value, format) => ['code-completion','configuration-correction'].includes(format)
  ? value.replace(/\s*([/()[\]=])\s*/g,'$1').replace(/\s+/g,' ').trim()
  : value.trim().replace(/\s+/g,' ');
export function score(item, response) {
  if (isManual(item)) return null;
  if (item.contract) {
    const checks = inspectEvidence(item.contract,response);
    return checks && {passed:checks.every(check=>check.passed), checks, provenance:item.contract.fixtureOnly?'fixture':'submitted-state'};
  }
  let passed;
  if (Array.isArray(response)) {
    const required = item.expected;
    passed = Array.isArray(required) && typeof required[0] === 'number' && (item.format === 'multiple-selection'
      ? same([...response].sort((a,b)=>a-b),[...required].sort((a,b)=>a-b))
      : same(response,required));
  } else if (typeof item.expected === 'number') {
    passed = response === item.expected;
  } else {
    passed = typeof item.expected[0]==='string' && typeof response==='string' && item.expected.some(value=>normalize(value,item.format)===normalize(response,item.format));
  }
  const misconception = !passed && item.misconception
    ? item.module+'/'+item.misconception+(typeof response==='number' && item.choices ? '/choice-'+response:'')
    : undefined;
  return {passed,provenance:item.simulator?'simulation':'automatic',misconception};
}

export function hintText(item, level) {
  return level===6 ? item.solution : item.clues[level-1];
}

export function hintUsed(study, key, seed) {
  return study.hints.reduce((level,event)=>event.key===key && event.seed===seed ? Math.max(level,event.level) : level,0);
}

const intervals = [1,3,7,14,30,60];
export function schedule(previous, attempt) {
  const independent = attempt.passed && attempt.hint===0 && attempt.confidence>=3 && ['automatic','simulation'].includes(attempt.provenance);
  if (previous && attempt.at < previous.due && attempt.passed && attempt.hint < 5) return previous;
  const step = independent ? Math.min((previous?.step ?? -1)+1, intervals.length-1) : 0;
  let days = intervals[step];
  if (!attempt.passed && attempt.confidence>=4) days = 0.25;
  const due = attempt.at+days*day;
  return {at:attempt.at,due:previous && attempt.at<previous.due && !independent?Math.min(due,previous.due):due,
    step,wins:independent?(previous?.wins ?? 0)+1:0};
}

export const newStudy = () => ({attempts:[],hints:[],journal:[],settings:{minutes:30,priority:'balanced'}});

export function recordAttempt(study, item, result, confidence, at) {
  const record = conceptHistory(study)[item.concept]?.reviews[item.key];
  const practice = Boolean(record && at < record.due);
  const window = record ? (practice ? record.at : record.due) : 0;
  const assisted = study.hints.reduce((level,entry)=>entry.key===item.key && entry.at<=at &&
    (entry.seed===item.seed || entry.at>=window) ? Math.max(level,entry.level):level,0);
  const attempt = {key:item.key,seed:item.seed,at,confidence,hint:assisted,passed:result.passed,
    provenance:result.provenance,practice,...(result.misconception?{misconception:result.misconception}:{})};
  study.attempts = [...study.attempts,attempt].slice(-3000);
  return attempt;
}

export function conceptHistory(study) {
  const history = Object.create(null);
  for (const attempt of [...study.attempts].sort((a,b)=>a.at-b.at)) {
    const item = exercises[attempt.key];
    const record = history[item.concept] ??= {attempts:[],reviews:Object.create(null)};
    record.attempts.push(attempt);
    record.last = attempt;
    if (item.contract) continue;
    const previous = record.reviews[item.key];
    const review = schedule(previous,attempt);
    if (review!==previous) record.reviews[item.key] = {...review,key:item.key,seed:(attempt.seed+1)>>>0};
  }
  return history;
}

export function masteryFor(study, module, history=conceptHistory(study)) {
  const evidence = Object.values(history).flatMap(record=>record.attempts.filter(attempt=>exercises[attempt.key].module===module));
  const result = Object.fromEntries(Object.keys(dimensions).map(id=>[id,'Unassessed']));
  const canVerify = attempt=>attempt.passed && !attempt.practice && attempt.hint===0 && ['automatic','simulation'].includes(attempt.provenance);
  const self = attempt=>attempt.passed && attempt.hint<5;
  for (const id of ['theory','models','practical','troubleshooting','transfer','architecture']) {
    const matching = evidence.filter(attempt=>exercises[attempt.key].dimension===id);
    if (matching.some(canVerify)) result[id]='Automatically verified exercise';
    else if (matching.some(attempt=>self(attempt) && attempt.provenance==='submitted-state')) result[id]='Submitted state matched checks';
    else if (matching.some(attempt=>self(attempt) && attempt.provenance==='fixture')) result[id]='Fixture matched checks';
    else if (matching.some(attempt=>self(attempt) && attempt.provenance==='self-reported')) result[id]='Self-reported';
    else if (matching.length) result[id]='More evidence needed';
  }
  const retained = Object.values(history).some(record=>Object.values(record.reviews).some(review=>exercises[review.key].module===module && review.wins>=2));
  if (retained) result.retention='Automatically verified spaced recall';
  else if (evidence.length) result.retention='More evidence needed';
  const independent = new Set(evidence.filter(attempt=>canVerify(attempt) && attempt.hint===0).map(attempt=>exercises[attempt.key].dimension));
  if (independent.size>=2) result.independence='Automatically verified on multiple skills';
  else if (evidence.length) result.independence='More evidence needed';
  return result;
}

const priorities = new Set(['balanced','practical','retention']);
export function studyPlan(index, data, state, graph, now) {
  const {minutes,priority} = state.study.settings;
  const history = conceptHistory(state.study);
  const order = new Map(index.list.map((module,i)=>[module.id,i]));
  const next = index.list.find(module=>!state.mastery[module.id]?.passed && !state.overrides[module.id]);
  const nextStage = next && data.stages.find(stage=>stage.id===next.stage);
  const gate = data.stages.slice(0,nextStage?data.stages.indexOf(nextStage):data.stages.length)
    .find(stage=>stageGate(stage,state)==='practical evidence required');
  const candidates = [];
  if (gate) candidates.push({title:'Complete the '+gate.id+' stage practical',href:'curriculum/'+gate.id,reason:'Required before the next stage',minutes:Math.min(minutes,15),rank:120});
  if (next && !gate) candidates.push({title:next.id+' · '+next.title,href:'module/'+next.id,reason:lessons[next.id]?'Next module in curriculum order':'Next module in curriculum order · lesson planned',minutes:Math.min(minutes,12),rank:priority==='retention'?55:95, module:next.id});
  for (const [concept,record] of Object.entries(history)) {
    const last = record.last;
    const definition = exercises[last.key];
    const dependency = graph[concept].requires.find(id=>history[id]?.last.passed===false);
    const needsHelp = !last.passed || last.hint>=3 || last.confidence<=2;
    if (needsHelp) {
      const prior = history[dependency]?.last;
      const remedy = exercises[prior?.key] ?? definition;
      const reason = !last.passed && (last.misconception || definition.misconception)
        ? 'Revisit '+graph[concept].title+' · '+definition.misconception.replaceAll('-',' ')
        : 'Revisit '+graph[concept].title+' · confidence, hint use or recent result';
      candidates.push({item:remedy,reason:dependency?'Refresh prerequisite · '+graph[dependency].title:reason,rank:!last.passed&&last.confidence>=4?110:75,seed:prior?.seed ?? last.seed});
    }
    for (const review of Object.values(record.reviews)) {
      if (review.due<=now) candidates.push({item:exercises[review.key],rank:priority==='retention'?105:85,reason:'Spaced review due',seed:review.seed,due:review.due});
    }
  }
  if (next && !gate && lessons[next.id]) {
    const records = state.evidence.some(item=>item.module===next.id && item.mode==='manual-vm');
    const lab = byModule(next.id).find(item=>item.contract && !state.study.attempts.some(attempt=>attempt.key===item.key && attempt.passed));
    if (lab) candidates.push({item:lab,rank:priority==='practical'?101:80,reason:'Observable-state exercise pending'});
    if (!records) candidates.push({title:lessons[next.id].lab.title,href:'lesson/'+lessons[next.id].id+'/practice',reason:'Lab evidence pending · start or resume',minutes:Math.min(minutes,15),rank:priority==='practical'?100:70,module:next.id});
  }
  const sorted = candidates.sort((a,b)=>b.rank-a.rank || (a.due ?? Infinity)-(b.due ?? Infinity)
    || (order.get(a.item?.module ?? a.module) ?? 0)-(order.get(b.item?.module ?? b.module) ?? 0)
    || compareIds(a.item?.key ?? a.href,b.item?.key ?? b.href));
  const selected = [];
  const used = new Set();
  let remaining = minutes;
  let previous;
  while (sorted.length) {
    const rank = sorted[0].rank;
    const alternate = sorted.findIndex(row=>row.rank===rank && row.item && row.item.concept!==previous);
    const [row] = sorted.splice(alternate>=0?alternate:0,1);
    const cost = row.item?.minutes ?? row.minutes;
    const key = row.item?.key ?? row.href;
    if (cost>remaining || used.has(key)) continue;
    remaining -= cost;
    used.add(key);
    selected.push({...row,minutes:cost});
    previous = row.item?.concept;
  }
  return selected;
}

const compareIds = (a,b) => a<b?-1:a>b?1:0;

export function cumulative(index, stage, seed) {
  const choices = index.list.filter(module=>module.stage===stage)
    .map(module=>byModule(module.id).filter(item=>item.options && !item.contract && item.format!=='incident'));
  return choices.filter(items=>items.length).map(items=>items[randomFor(items[0].module,seed)(items.length)]);
}

const text = (value, max) => typeof value==='string'?redact(value.trim().slice(0,max)):'';
const time = value => Number.isSafeInteger(value) && value>=0 && value<=8_640_000_000_000_000-60*day;
export function parseStudy(input, index) {
  const result = newStudy();
  const graph = conceptGraph(index);
  const lookup = entry=>entry && typeof entry.key==='string' && Object.hasOwn(exercises,entry.key) && time(entry.at) && normalSeed(entry.seed)===entry.seed;
  if (Array.isArray(input?.hints)) {
    for (const entry of input.hints.slice(-6000)) {
      if (lookup(entry) && Number.isInteger(entry.level) && entry.level>=1 && entry.level<=6) result.hints.push({key:entry.key,seed:entry.seed,at:entry.at,level:entry.level});
    }
  }
  if (Array.isArray(input?.attempts)) {
    for (const entry of input.attempts.slice(-3000)) {
      if (!lookup(entry) || typeof entry.passed!=='boolean' || !Number.isInteger(entry.confidence) || entry.confidence<1 || entry.confidence>5
        || !Number.isInteger(entry.hint) || entry.hint<0 || entry.hint>6) continue;
      const item = exercises[entry.key];
      const provenance = item.contract ? (item.contract.fixtureOnly?'fixture':'submitted-state') : item.simulator?'simulation':isManual(item)?'self-reported':'automatic';
      if (provenance!==entry.provenance) continue;
      const base = item.module+'/'+item.misconception;
      const validIds = [base,...(item.options??[]).map((_,i)=>base+'/choice-'+i)];
      const misconception = !entry.passed && item.misconception && validIds.includes(entry.misconception) ? entry.misconception : undefined;
      result.attempts.push({key:entry.key,seed:entry.seed,at:entry.at,hint:entry.hint,confidence:entry.confidence,passed:entry.passed,
        provenance,practice:entry.practice===true,...(misconception?{misconception}:{})});
    }
  }
  if (Array.isArray(input?.journal)) {
    for (const entry of input.journal.slice(-500)) {
      if (!entry || !time(entry.at) || !journalKinds.includes(entry.kind) || !Array.isArray(entry.concepts)) continue;
      const title = text(entry.title,120);
      const note = text(entry.note,8000);
      if (title && note) result.journal.push({at:entry.at, kind:entry.kind, title,note,
        concepts:[...new Set(entry.concepts.filter(id=>typeof id==='string' && Object.hasOwn(graph,id)))].slice(0,12), followup:text(entry.followup,2000)});
    }
  }
  if (Number.isInteger(input?.settings?.minutes) && input.settings.minutes>=5 && input.settings.minutes<=180) result.settings.minutes=input.settings.minutes;
  if (priorities.has(input?.settings?.priority)) result.settings.priority=input.settings.priority;
  return result;
}
