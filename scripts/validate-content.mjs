import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { catalogIndex } from '../app/domain.mjs';
import { inspectEvidence } from '../app/evidence.mjs';
import { lessons } from '../app/lesson-library.mjs';
import { compileChapter, validateChapter } from '../tools/lesson-library.mjs';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--write')) {
  throw Error('Usage: node scripts/validate-content.mjs [--write]');
}

const root = new URL('../',import.meta.url);
const read = path => readFile(new URL(path,root),'utf8');
const readJson = async path => JSON.parse(await read(path));
const schemas = await Promise.all(['exercise','lab','lesson'].map(name=>readJson('schemas/'+name+'.schema.json')));
const ajv = new Ajv({allErrors:true,allowUnionTypes:true,schemas});

function check(schema, value, file) {
  const valid = ajv.getSchema(schema);
  if (!valid(value)) throw Error(file+'\n'+ajv.errorsText(valid.errors,{separator:'\n'}));
}

for (const chapter of Object.values(lessons)) {
  const path = 'content/chapters/'+chapter.id+'/lesson.json';
  check('lesson.schema.json',await readJson(path),path);
}

const index = catalogIndex(await readJson('infrastructure-curriculum.json'));
const templatePath = 'templates/example-lesson.json';
const template = await readJson(templatePath);
check('lesson.schema.json',template,templatePath);
validateChapter(template,index.byId[template.moduleId],template.id);
compileChapter(await read('templates/example-lesson.mdx'),template.components);

const contracts = await readJson('content/validators.json');
if (!Array.isArray(contracts)) throw Error('content/validators.json must contain an array.');
for (const [i,contract] of contracts.entries()) {
  const path = 'content/validators.json entry '+(i+1);
  check('lab.schema.json#/definitions/observationContract',contract,path);
  if (!Object.hasOwn(index.byId,contract.module)) throw Error(path+' references an unknown module.');
  if (!inspectEvidence(contract,JSON.stringify(contract.example)).every(check=>check.passed)) {
    throw Error(path+' has an example that fails its checks.');
  }
}
execFileSync(process.execPath,[fileURLToPath(new URL('tools/coverage.mjs',root)),...(args.length?[]:['--check'])],{stdio:'inherit'});
