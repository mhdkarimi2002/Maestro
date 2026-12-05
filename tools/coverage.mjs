import { readFile, writeFile, access } from 'node:fs/promises';
import { catalogIndex } from '../app/domain.mjs';
import { simulators } from '../app/simulators.mjs';
import { lessons } from '../app/lesson-library.mjs';
import stagePracticals from '../content/stage-practicals.json' with {type:'json'};
import { byModule, conceptGraph, exercises, formats } from '../app/study.mjs';
import validators from '../content/validators.json' with {type:'json'};

const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
const [catalog,roadmap] = await Promise.all([read('infrastructure-curriculum.json').then(JSON.parse),read('infrastructure-engineering-roadmap.md')]);
const index = catalogIndex(catalog);
const {list} = index;
const graph = conceptGraph(index);
const mapSection = roadmap.split('## 4. Cross-layer equivalence and prerequisite matrix')[1].split('## 5.')[0];
const layerRows = mapSection.split('\n').filter(line => line.startsWith('| ')).slice(1);
if (layerRows.length !== catalog.crossLayerMappings.length) throw Error('Cross-layer mapping count differs.');
layerRows.forEach((line,i)=>{
  const [concept,...cells] = line.split('|').slice(1,-1).map(cell=>cell.trim());
  const row = catalog.crossLayerMappings[i];
  const columns = ['foundation','docker','runtime','kubernetes'];
  if (concept !== row.concept || columns.some((key,j)=>cells[j] !== (row[key].join(' ') || '—'))) {
    throw Error('Cross-layer mapping differs at '+concept);
  }
});

const catalogSection = roadmap.split('## 3. Complete ordered module catalog')[1].split('## 4.')[0];
const sections = catalogSection.split(/^### ([A-Z]\d\d) — (.+)$/gm).slice(1);
if (sections.length !== list.length * 3) throw Error('Roadmap count differs from the companion.');
const modules = list.map((module,i)=>{
  const [id,title,body] = sections.slice(i*3,i*3+3);
  const previous = body.match(/\*\*Prerequisites:\*\* ([^\r\n]+)/)?.[1].trim();
  const track = body.match(/\*\*Track:\*\* ([^\r\n]+)/)?.[1].trim();
  const theory = body.split('**Theory objectives:**')[1]?.split('**Guided practical work:**')[0].match(/^- .+$/gm)?.map(text=>text.slice(2).trim());
  const notesEqual = [
    ['Guided practical work',module.guidedLab],
    ['Troubleshooting / independent exercise',module.troubleshooting],
    ['Mastery gate / active recall',module.masteryGate],
  ].every(([label,value]) => body.includes('**'+label+':** '+value));
  if (id!==module.id || title.trim()!==module.title || previous!==(module.prerequisites.join(', ')||'None')
      || track!==module.track || JSON.stringify(theory)!==JSON.stringify(module.theory) || !notesEqual) {
    throw Error('Curriculum JSON and Markdown disagree at '+module.id);
  }
  const lesson = lessons[id];
  if (lesson) {
    const kinds = lesson.questions.reduce((acc,q)=>({...acc,[q.kind]:(acc[q.kind]??0)+1}),{});
    if (lesson.id !== id+'-01' || lesson.moduleId!==id || !Object.hasOwn(simulators,lesson.simulator)
        || !lesson.sections.length || lesson.objectives.some(objective=>!module.theory.includes(objective))
        || !lesson.diagnostic || !lesson.lab.cleanup || lesson.lab.hints.length!==3
        || lesson.lab.mode!=='manual-vm' || !['not-run','partial','tested'].includes(lesson.lab.validation)
        || (lesson.lab.validation==='partial' && !lesson.lab.verificationNote) || !lesson.incident.hypotheses[lesson.incident.correct]
        || kinds.recall<5 || (kinds.predict??0)+(kinds.interpret??0)<3 || !kinds.design || !kinds.practical
        || lesson.rubric.length!==4 || !lesson.sources.length
        || new Set(lesson.questions.map(q=>q.id)).size!==lesson.questions.length
        || lesson.questions.some(q=>!q.prompt || !q.explanation || !q.concept || (q.options && !q.options[q.correct]))
        || lesson.sources.some(source=>!/^https:\/\//.test(source.url)||!source.section||!source.version||!source.verifiedAt||!source.execution)) {
      throw Error('Incomplete lesson schema: '+lesson.id);
    }
    if (lesson.moduleComplete && (lesson.status!=='validated'||lesson.lab.validation!=='tested'||new Set(lesson.objectives).size!==module.theory.length)) {
      throw Error('Module marked complete without coverage and lab validation: '+id);
    }
  }
  return {
    id, stage:module.stage, track:module.track, title:module.title, prerequisites:module.prerequisites,
    status:lesson?.moduleComplete?'validated':lesson?'in-progress':'planned',
    objectives:module.theory.map(objective=>({objective,status:lesson?.objectives.includes(objective)?(lesson.moduleComplete?'validated':'introduced'):'planned'})),
    ...(byModule(id).length?{study:{
      exercises:byModule(id).length,
      formats:[...new Set(byModule(id).map(item=>item.format))],
      validators:byModule(id).filter(item=>item.contract).map(item=>({id:item.id,mode:item.contract.fixtureOnly?'synthetic-fixture':'submitted-state'})),
    }}:{}),
    lessons:lesson?[{id:lesson.id,title:lesson.title,status:lesson.status,version:lesson.version,format:'markdown-json',...(lesson.layout==='textbook'?{referenceChapter:true}:{}),labValidation:lesson.lab.validation,...(lesson.lab.verificationNote?{labVerificationNote:lesson.lab.verificationNote}:{}),simulator:lesson.simulator,sourceCount:lesson.sources.length}]:[],
  };
});
const fixtureNames = [...Object.values(lessons).flatMap(lesson=>lesson.lab.files), ...Object.values(stagePracticals).map(practical=>practical.file), ...validators.flatMap(contract=>contract.fixture??[])];
await Promise.all([...new Set(fixtureNames)].map(file=>access(new URL('../fixtures/'+file,import.meta.url))));

const manifest = {
  schemaVersion:1,
  curriculumHours:catalog.estimatedHours,
  counts:{
    stages:catalog.stages.length, modules:list.length,
    prerequisiteEdges:list.reduce((sum,module)=>sum+module.prerequisites.length,0),
    crossLayerMappings:catalog.crossLayerMappings.length,
    authoredModules:modules.filter(module=>module.lessons.length).length,
    plannedModules:modules.filter(module=>module.status==='planned').length,
    guestTestedLabs:Object.values(lessons).filter(lesson=>lesson.lab.validation==='tested').length,
    partiallyTestedLabs:Object.values(lessons).filter(lesson=>lesson.lab.validation==='partial').length,
    validatedModules:modules.filter(module=>module.status==='validated').length,
  },
  pedagogy: {conceptNodes:Object.keys(graph).length, exercises:Object.keys(exercises).length, supportedFormats:Object.keys(formats).length, observationContracts:validators.length},
  milestones: {
    lpicObjectiveAudit:'planned', dockerGuideAudit:'planned', kubernetesConceptAudit:'planned',
    continuousApplication:'planned', optionalLiveExecution:'planned',
  },
  stages: catalog.stages.map(stage=>({
    id:stage.id,
    authored:stage.modules.filter(module=>lessons[module.id]).length,
    validated:stage.modules.filter(module=>lessons[module.id]?.moduleComplete).length,
    ...(stagePracticals[stage.id]?{practical:stagePracticals[stage.id].file}:{}),
  })),
  modules,
};
const expected=JSON.stringify(manifest,null,2)+'\n';
if (process.argv.includes('--check')) {
  if (await read('content/coverage.json')!==expected) throw Error('Run node tools/coverage.mjs to update the coverage manifest.');
} else await writeFile(new URL('../content/coverage.json',import.meta.url),expected);
console.log(manifest.counts);
