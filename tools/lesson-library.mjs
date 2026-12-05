import { readFile, readdir, access, realpath } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import { catalogIndex, slug } from '../app/domain.mjs';
import { simulators } from '../app/simulators.mjs';

const root = new URL('../',import.meta.url);
const md = new MarkdownIt({html:false,linkify:false});
md.disable('image');
md.renderer.rules.table_open = () => '<div class="chapter-scroll"><table>';
md.renderer.rules.table_close = () => '</table></div>';

const record = value => Boolean(value && typeof value==='object' && !Array.isArray(value));
const string = value => typeof value==='string' && value.trim().length>0;
const strings = value => Array.isArray(value) && value.length>0 && value.every(string);
const https = value => {
  try { return typeof value==='string' && new URL(value).protocol==='https:'; }
  catch { return false; }
};
const codeId = /^[a-z][a-z0-9-]*$/;
const asset = /^[a-zA-Z0-9_-]+(?:\.[a-z0-9]+){1,2}$/;
const readJson = async path => JSON.parse(await readFile(path,'utf8'));

export function compileChapter(markdown, components={}) {
  const tokens = md.parse(markdown,{});
  const sections = [];
  const anchors = new Set();
  const used = new Set();
  let section;
  let pending = [];
  let depth = 0;
  function flush() {
    if (pending.length) section.parts.push({html:md.renderer.render(pending,md.options,{})});
    pending = [];
  }
  for (let i=0;i<tokens.length;i++) {
    const token = tokens[i];
    if (token.type==='heading_open' && token.tag==='h2' && depth===0) {
      if (section) flush();
      const title = tokens[i+1].content;
      const base = slug(title) || 'section';
      let id = base;
      let suffix = 2;
      while (anchors.has(id)) id = base+'-'+suffix++;
      anchors.add(id);
      section = {id,title,parts:[]};
      sections.push(section);
      i+=2;
    } else {
      if (!section) throw Error('Start theory.md with a level-two heading.');
      if (token.type==='heading_open' && !['h3','h4'].includes(token.tag)) throw Error('Use heading levels two through four.');
      if (token.type==='fence' && token.info.trim()==='component') {
        const id = token.content.trim();
        if (depth || !Object.hasOwn(components,id) || used.has(id)) throw Error('Invalid or repeated component '+id+'.');
        used.add(id);
        flush();
        section.parts.push({component:id});
      } else {
        pending.push(token);
        depth += token.nesting;
      }
    }
  }
  if (section) flush();
  if (!sections.length || sections.some(item=>!item.parts.length) || used.size!==Object.keys(components).length) throw Error('Each section needs content and each component needs one placement.');
  return sections;
}

function failUnless(valid, message) {
  if (!valid) throw Error(message);
}

export function validateChapter(lesson, module, folder) {
  failUnless(record(lesson) && lesson.schemaVersion===1 && /^\d+\.\d+\.\d+$/.test(lesson.version)
    && lesson.id===folder && lesson.id===module.id+'-01' && lesson.moduleId===module.id,
  'Invalid chapter identity, schema or version.');
  failUnless(['draft','reviewed','validated'].includes(lesson.status) && typeof lesson.moduleComplete==='boolean'
    && (lesson.layout===undefined || lesson.layout==='textbook') && Number.isInteger(lesson.length) && lesson.length>0 && Object.hasOwn(simulators,lesson.simulator)
    && ['title','summary','diagnostic','diagnosticAnswer'].every(key=>string(lesson[key]))
    && strings(lesson.objectives) && new Set(lesson.objectives).size===lesson.objectives.length
    && lesson.objectives.every(value=>module.theory.includes(value)), 'Invalid chapter metadata.');
  failUnless(!lesson.moduleComplete || (lesson.status==='validated' && lesson.objectives.length===module.theory.length && lesson.lab?.validation==='tested'),
    'Completed module needs all objectives and a validated lab.');
  const { lab,incident,questions,sources } = lesson;
  failUnless(record(lab) && lab.mode==='manual-vm' && ['not-run','partial','tested'].includes(lab.validation)
    && Number.isInteger(lab.minutes) && lab.minutes>0 && Array.isArray(lab.files) && lab.files.every(name=>typeof name==='string' && asset.test(name))
    && strings(lab.hints) && lab.hints.length===3 && ['title','environment','safety','setup','commands','flags','evidence','cleanup','task','acceptance','solution'].every(key=>string(lab[key])),
    'Invalid practical lab.');
  failUnless(record(incident) && string(incident.summary) && strings(incident.evidence) && strings(incident.hypotheses)
    && Number.isInteger(incident.correct) && Boolean(incident.hypotheses[incident.correct]) && string(incident.resolution), 'Invalid incident.');
  failUnless(Array.isArray(questions) && questions.length>0 && questions.every(q=>record(q) && codeId.test(q.id)
    && ['recall','predict','interpret','practical','design'].includes(q.kind) && ['prompt','explanation','concept'].every(key=>string(q[key]))
    && (q.options===undefined ? q.correct===undefined : strings(q.options) && Number.isInteger(q.correct) && Boolean(q.options[q.correct])))
    && new Set(questions.map(q=>q.id)).size===questions.length, 'Invalid assessment questions.');
  const concepts = new Set(questions.map(q=>slug(q.concept)));
  const relationships = lesson.conceptPrerequisites ?? {};
  failUnless(record(relationships) && Object.entries(relationships).every(([key,required])=>concepts.has(key) && strings(required)
    && new Set(required).size===required.length && required.every(id=>id!==key && concepts.has(id))), 'Invalid concept prerequisite.');
  failUnless(strings(lesson.rubric) && lesson.rubric.length===4 && Array.isArray(sources) && sources.length>0 && sources.every(source=>record(source)
    && https(source.url) && ['title','section','version','execution'].every(key=>string(source[key]))
    && /^\d{4}-\d{2}-\d{2}$/.test(source.verifiedAt) && Number.isFinite(Date.parse(source.verifiedAt))), 'Invalid rubric or sources.');
  const workshops = lesson.workshops ?? [];
  failUnless(Array.isArray(workshops) && workshops.every(item=>record(item) && codeId.test(item.id) && !item.id.startsWith('recall-')
    && !['predict','teach-back','incident'].includes(item.id) && questions.some(q=>q.id===item.question)
    && string(item.prompt) && string(item.solution) && strings(item.clues) && item.clues.length===5
    && (item.sources===undefined || Array.isArray(item.sources) && item.sources.every(pair=>Array.isArray(pair) && string(pair[0]) && https(pair[1])))
    && checkWorkshop(item)) && new Set(workshops.map(item=>item.id)).size===workshops.length, 'Invalid workshop exercise.');
  const components = lesson.components ?? {};
  failUnless(record(components) && Object.entries(components).every(([id,item])=>codeId.test(id) && checkComponent(item,lesson,workshops)),
    'Invalid chapter component or reference.');
}

function checkWorkshop(item) {
  const {expected,options,format,left} = item;
  if (item.dimension!==undefined && !['theory','models','practical','troubleshooting','transfer','architecture'].includes(item.dimension)) return false;
  if (['multiple-choice','output-prediction'].includes(format)) return strings(options) && Number.isInteger(expected) && Boolean(options[expected]);
  if (['matching','ordering','diagram-reconstruction','packet-flow-prediction','multiple-selection'].includes(format)) {
    return strings(options) && Array.isArray(expected) && expected.length>0 && new Set(expected).size===expected.length
      && expected.every(index=>Number.isInteger(index) && Boolean(options[index]))
      && (format==='matching'? strings(left) && left.length===expected.length: left===undefined);
  }
  if (['fill-in-the-blank','command-completion','configuration-correction','code-completion','documentation-only-challenge'].includes(format)) return strings(expected);
  return ['architecture-challenge','free-text'].includes(format) && strings(item.rubric) && string(item.followup);
}

function checkComponent(item, lesson, workshops) {
  if (!record(item) || !string(item.title)) return false;
  if (['architecture','packet-flow','state-machine','timeline'].includes(item.type)) {
    return Array.isArray(item.steps) && item.steps.length>0 && item.steps.every(step=>record(step) && string(step.label) && string(step.detail));
  }
  if (item.type==='comparison') {
    return strings(item.columns) && Array.isArray(item.rows) && item.rows.length>0 && item.rows.every(row=>strings(row) && row.length===item.columns.length);
  }
  if (['annotated-code','terminal'].includes(item.type)) return string(item.code) && strings(item.notes);
  if (item.type==='misconception') return string(item.claim) && string(item.explanation);
  if (item.type==='simulation') {
    const model = Object.hasOwn(simulators,item.model) && simulators[item.model];
    return model && record(item.inputs) && Object.entries(model.controls).every(([id,control])=>control.options.includes(item.inputs[id]))
      && Object.keys(item.inputs).length===Object.keys(model.controls).length;
  }
  if (['prediction','mastery','hints'].includes(item.type)) {
    const known = lesson.questions.some(q=>'recall-'+q.id===item.exercise) || workshops.some(workshop=>workshop.id===item.exercise)
      || ['predict','teach-back','incident'].includes(item.exercise);
    return known && string(item.summary) && (item.seed===undefined || Number.isInteger(item.seed) && item.seed>=0 && item.seed<=0xffffffff);
  }
  return item.type==='lab' && string(item.summary);
}

export async function loadLessons(chapters=fileURLToPath(new URL('content/chapters/',root))) {
  const curriculum = catalogIndex(await readJson(new URL('infrastructure-curriculum.json',root)));
  const entries = await readdir(chapters,{withFileTypes:true});
  const chapterNames = entries.filter(entry=>!entry.name.startsWith('.'));
  const lessons = await Promise.all(chapterNames.map(async entry => {
    const dir = join(chapters,entry.name);
    try {
      failUnless(entry.isDirectory() && /^[A-Z]\d\d-01$/.test(entry.name), 'Invalid chapter folder.');
      const module = curriculum.byId[entry.name.slice(0,3)];
      failUnless(module,'Unknown module.');
      const paths = ['lesson.json','theory.md'].map(name=>join(dir,name));
      const canonical = await realpath(dir);
      for (const path of paths) failUnless(dirname(await realpath(path))===canonical,'Chapter files must resolve inside their folder.');
      const [lesson,markdown] = await Promise.all([readJson(paths[0]),readFile(paths[1],'utf8')]);
      validateChapter(lesson,module,entry.name);
      const sections = compileChapter(markdown,lesson.components);
      await Promise.all(lesson.lab.files.map(file=>access(new URL('fixtures/'+file,root))));
      return { ...lesson, sections, searchText:markdown };
    } catch (error) {
      throw Error('Chapter '+resolve(dir)+': '+error.message,{cause:error});
    }
  }));
  const byModule = new Map(lessons.map(lesson=>[lesson.moduleId,lesson]));
  return Object.fromEntries(curriculum.list.filter(module=>byModule.has(module.id)).map(module=>[module.id,byModule.get(module.id)]));
}
