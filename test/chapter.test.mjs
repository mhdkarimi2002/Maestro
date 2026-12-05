import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { catalogIndex } from '../app/domain.mjs';
import { compileChapter, loadLessons, validateChapter } from '../tools/lesson-library.mjs';

test('textbook renderer escapes raw markup and rejects repeat or invalid component placement',()=>{
  const text = '## Mechanics\n\n<script>alert(1)</script>\n\n[run](javascript:alert(1))\n\n![remote](https://example.com/image.png)\n\n```component\nflow\n```\n\n## Mechanics\n\nMore text.';
  const plot = {type:'architecture'};
  const sections = compileChapter(text,{flow:plot});
  assert.deepEqual(sections.map(section=>section.id),['mechanics','mechanics-2']);
  assert.match(sections[0].parts[0].html,/&lt;script&gt;/);
  assert.doesNotMatch(sections[0].parts[0].html,/<(?:script|img)\b|href="javascript:/i);
  assert.equal(sections[0].parts[1].component,'flow');
  assert.throws(()=>compileChapter(text,{}),/component/);
  assert.throws(()=>compileChapter(text+'\n\n```component\nflow\n```',{flow:plot}),/component/);
});

test('one chapter can be independently authored for an empty curriculum module',async t=>{
  const directory = await mkdtemp(join(tmpdir(),'academy-chapter-'));
  t.after(()=>rm(directory,{recursive:true}));
  const curriculum = catalogIndex(JSON.parse(await readFile('infrastructure-curriculum.json','utf8')));
  const module = curriculum.byId.N01;
  const name = 'N01-01';
  const folder = join(directory,name);
  await mkdir(folder);
  assert.deepEqual(await loadLessons(await mkdir(join(directory,'empty'),{recursive:true})),{});
  await rm(join(directory,'empty'),{recursive:true});
  const labFields = ['title','environment','safety','setup','commands','flags','evidence','cleanup','task','acceptance','solution'];
  const metadata = {
    schemaVersion:1,version:'1.0.0',id:name,moduleId:module.id,objectives:[module.theory[0]],
    title:'Test chapter',summary:'Test summary',diagnostic:'Test prompt',diagnosticAnswer:'Test answer',
    length:10,status:'draft',moduleComplete:false,simulator:'tcp',
    lab:{...Object.fromEntries(labFields.map(key=>[key,'Test '+key])),mode:'manual-vm',validation:'not-run',minutes:5,files:[],hints:['one','two','three']},
    incident:{summary:'Test incident',evidence:['Test observation'],hypotheses:['Test hypothesis'],correct:0,resolution:'Test resolution'},
    questions:[{id:'recall',kind:'recall',prompt:'Test question',explanation:'Test explanation',concept:'Test concept'}],
    rubric:['one','two','three','four'],
    sources:[{title:'Test source',url:'https://example.com/',section:'One',version:'1',execution:'Test only',verifiedAt:'2026-12-05'}],
  };
  await writeFile(join(folder,'lesson.json'),JSON.stringify(metadata));
  await writeFile(join(folder,'theory.md'),'## Method\n\nOne paragraph with **emphasis**.');
  const imported = await loadLessons(directory);
  assert.deepEqual(Object.keys(imported),['N01']);
  assert.equal(imported.N01.version,metadata.version);
  assert.match(imported.N01.sections[0].parts[0].html,/<strong>emphasis<\/strong>/);
  assert.throws(()=>validateChapter({...metadata,moduleComplete:true},module,name),/Completed module/);
  const mistake = {...metadata,components:{map:{type:'simulation',title:'Map',model:'tcp',inputs:{path:'invented'}}}};
  assert.throws(()=>validateChapter(mistake,module,name),/component/);
  await writeFile(join(folder,'lesson.json'),JSON.stringify({...metadata,id:'X00-01'}));
  await assert.rejects(loadLessons(directory),/chapter identity/);
});

