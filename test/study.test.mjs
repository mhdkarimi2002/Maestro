import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { catalogIndex } from '../app/domain.mjs';
import { fresh } from '../app/storage.mjs';
import { conceptGraph, cumulative, day, instance, normalSeed, schedule, score, studyPlan } from '../app/study.mjs';

const data = JSON.parse(readFileSync('infrastructure-curriculum.json','utf8'));
const index = catalogIndex(data);
const graph = conceptGraph(index);

test('study graph preserves the curriculum without requiring chapters',()=>{
  assert.equal(Object.keys(graph).filter(key=>key.endsWith('/module')).length,106);
  const state=fresh();
  assert.ok(studyPlan(index,data,state,graph,day).some(row=>row.href==='module/F01'));
  assert.ok(cumulative(index,'F',10).every(item=>item.module.startsWith('F')));
  assert.equal(normalSeed('4294967296'),0);
});

test('scoring checks order, sets, exact state and selected misconception identity',()=>{
  const multi = instance({key:'F01/set',format:'multiple-selection',options:['A','B','C'],expected:[0,1]},4);
  assert.equal(score(multi,[1,0]).passed,true);
  assert.equal(score(multi,[0,0]).passed,false);
  const matching = instance({key:'N04/order',format:'ordering',options:['A','B','C','D'],expected:[1,3,2,0]},904);
  assert.equal(score(matching,[1,3,2,0]).passed,true);
  assert.equal(score(matching,[1,3,0,2]).passed,false);
  const wire = instance({key:'F01/choice',module:'F01',format:'multiple-choice',options:['A','B','C'],expected:0,misconception:'distinguish-wire'},2);
  assert.equal(score(wire,2).misconception,'F01/distinguish-wire/choice-2');
  assert.equal(score(wire,0).misconception,undefined);
  const contract = {checks:[{path:['state','limit'],expected:64}]};
  const item = {key:'F01/validation',format:'lab',contract};
  assert.equal(score(item,'{"state":{"limit":64}}').passed,true);
  assert.equal(score(item,'{"state":{"limit":"64"}}').passed,false);
  const scenarios = Array.from({length:20},(_,seed)=>instance({key:'F01/sim',simulator:'bytes'},seed));
  assert.ok(scenarios.some(item=>item.solution!==scenarios[0].solution));
});

test('review scheduling requires due-day independent successes and resets high confidence lapses',()=>{
  const attempt = { at:day,passed:true, confidence:4,hint:0,provenance:'automatic' };
  const first = schedule(undefined,attempt);
  assert.deepEqual(first,{at:day,due:2*day,step:0,wins:1});
  assert.equal(schedule(first,{...attempt,at:first.due-1}),first);
  const second = schedule(first,{...attempt,at:first.due});
  assert.deepEqual(second,{at:2*day,due:5*day,step:1,wins:2});
  const lapse = schedule(second,{...attempt,at:second.due,passed:false});
  assert.deepEqual(lapse,{at:5*day,due:5.25*day,step:0,wins:0});
  assert.equal(schedule(second,{...attempt,at:second.due,hint:1}).wins,0);
  assert.equal(schedule(second,{...attempt,at:second.due,confidence:2}).wins,0);
  assert.equal(schedule(second,{...attempt,at:second.due,provenance:'self-reported'}).wins,0);
});

