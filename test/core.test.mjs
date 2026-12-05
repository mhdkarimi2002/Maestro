import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { catalogIndex, recordReview, intervals, remainingPrereqs, redact } from '../app/domain.mjs';
import { parseBackup, makeMarkdown, fresh } from '../app/storage.mjs';
import { simulate, simulators } from '../app/simulators.mjs';

const data = JSON.parse(await readFile(new URL('../infrastructure-curriculum.json',import.meta.url)));
const index = catalogIndex(data);
const config = id => Object.fromEntries(Object.entries(simulators[id].controls).map(([key,field])=>[key,field.initial]));
const run = (id,values={}) => simulate(id,{...config(id),...values});
const day = 86400000;

test('validate the 106-module DAG, exact stage order and 22 cross-layer mappings',()=>{
  assert.equal(index.list.length,106);
  assert.equal(index.list.reduce((sum,module)=>sum+module.prerequisites.length,0),281);
  assert.equal(data.crossLayerMappings.length,22);
  assert.deepEqual(index.byId.W05.prerequisites,['W02','W04','N04']);
  assert.deepEqual(remainingPrereqs(index.byId.F02,fresh()),['F01']);
  const user = fresh();
  user.overrides.F01 = {reason:'Prior evidence substantiates independent implementation.'};
  assert.deepEqual(remainingPrereqs(index.byId.F02,user),[]);
  for (const invalid of ['F02','F99','F01']) {
    const malformed=structuredClone(data);
    malformed.stages[0].modules[0].prerequisites=[invalid];
    assert.throws(()=>catalogIndex(malformed),/order/);
  }
  const orphan=structuredClone(data);
  orphan.crossLayerMappings[0].foundation.push('F99');
  assert.throws(()=>catalogIndex(orphan),/mapping/);
  const duplicate=structuredClone(data);
  duplicate.stages[0].modules[1].id='F01';
  assert.throws(()=>catalogIndex(duplicate),/unique/);
});

test('each simulator has a deterministic default and rejects unknown options',()=>{
  for (const id of Object.keys(simulators)) {
    const first = run(id);
    assert.deepEqual(first,run(id));
    assert.ok(first.nodes.length && first.events.length);
    assert.ok(first.prediction.choices.includes(first.prediction.answer));
    const key = Object.keys(config(id))[0];
    assert.throws(()=>run(id,{[key]:'bad-input'}),/Invalid value/);
  }
  assert.throws(()=>simulate('constructor',{}),/Unknown simulator/);
});

test('byte order and syscall outcomes follow configuration',()=>{
  assert.equal(run('bytes',{sample:'01 bb'}).prediction.answer,'443');
  assert.equal(run('bytes',{sample:'01 bb',order:'Little-endian'}).prediction.answer,'47873');
  assert.equal(run('syscall',{target:'Missing path'}).prediction.answer,'ENOENT');
  assert.equal(run('syscall',{target:'Present, denied'}).prediction.answer,'EACCES');
});

test('round robin runs queued tasks and replenishes group quota',()=>{
  const ready=run('cpu',{quota:'1',arrival:'0'});
  assert.equal(ready.events.filter(event=>/throttled/.test(event.summary)).length,6);
  assert.equal(ready.events.at(-1).summary,'Tick 9 · task B');
  assert.equal(ready.prediction.answer,'A');
});

test('TCP hex marks ACK, retransmits unchanged byte sequence and diagnoses SYN drop',()=>{
  const retry=run('tcp',{loss:'Lose once',size:'12'});
  assert.equal(retry.events[1].fields.Acknowledgement,101);
  assert.equal(retry.events[3].hex,retry.events[4].hex);
  assert.equal(retry.events.at(-1).fields.Acknowledgement,113);
  assert.equal(retry.events[0].hex.split(' ').length,20);
  assert.equal(run('tcp',{path:'Drop SYN'}).events.at(-1).fields['Drop reason'],'Router policy');
});

test('topology checks prefix, policy, TTL, MTU and recalculates NAT header checksum',()=>{
  assert.equal(run('topology',{route:'198.51.100.128/25'}).prediction.answer,'No route');
  assert.equal(run('topology',{route:'198.51.100.128/25',endpoint:'198.51.100.140'}).prediction.answer,'Delivered');
  assert.equal(run('topology',{ttl:'1',policy:'Deny UDP'}).prediction.answer,'TTL expired');
  assert.equal(run('topology',{policy:'Deny UDP'}).prediction.answer,'Forward policy drop');
  assert.equal(run('topology',{mtu:'1280',bytes:'1400'}).prediction.answer,'MTU exceeded');
  const forwarded=run('topology',{nat:'198.51.100.1'}).events[2];
  assert.equal(forwarded.fields['Source address'],'198.51.100.1');
  assert.equal(forwarded.fields.TTL,63);
  const header=forwarded.hex.split(' ').map(byte=>parseInt(byte,16));
  let sum = 0;
  for (let i=0;i<20;i+=2) sum+=(header[i]<<8)+header[i+1];
  while (sum>65535) sum=(sum&65535)+(sum>>>16);
  assert.equal(sum,65535);
});

test('transport comparison exposes the correct scope of ordered delivery',()=>{
  assert.equal(run('transport').prediction.answer,'A then B');
  assert.equal(run('transport',{protocol:'UDP'}).prediction.answer,'Only B');
  assert.equal(run('transport',{protocol:'QUIC'}).prediction.answer,'B then A');
  assert.equal(run('transport',{protocol:'QUIC',loss:'Deliver A'}).prediction.answer,'A then B');
});

test('DNS expires cache and distinguishes negative answers from upstream failure',()=>{
  assert.equal(run('dns',{cache:'Fresh',health:'Unreachable'}).prediction.answer,'Address');
  assert.equal(run('dns',{cache:'Expired',health:'Unreachable'}).prediction.answer,'SERVFAIL');
  assert.equal(run('dns',{health:'Missing name'}).prediction.answer,'NXDOMAIN');
});

test('TLS distinguishes trusted endpoint, IP mismatch, expired identity and ALPN',()=>{
  assert.equal(run('tls').prediction.answer,'HTTP 200');
  assert.equal(run('tls',{host:'127.0.0.1'}).prediction.answer,'Identity failure');
  assert.equal(run('tls',{trust:'Unknown'}).prediction.answer,'Trust failure');
  assert.equal(run('tls',{time:'Expired'}).prediction.answer,'Validity failure');
  assert.equal(run('tls',{protocol:'None',trust:'Unknown'}).prediction.answer,'ALPN failure');
});

test('review intervals advance to 30 days and reset on a missed recall',()=>{
  let item;
  let now=Date.UTC(2026,11,5,12);
  for (const interval of [...intervals,30]) {
    item=recordReview(item,true,now);
    assert.equal(item.due-now,interval*day);
    now=item.due;
  }
  assert.equal(recordReview(item,true,item.last+60000).due,item.due);
  assert.equal(recordReview(item,false,now).due,now+day);
});

test('backup sanitation, falsified mastery, unsupported versions and safe Markdown',()=>{
  const user=fresh();
  user.notes.F01='<script>bad()</script> token=demo';
  user.notes.BAD='not a catalog ID';
  Object.defineProperty(user.notes,'__proto__',{enumerable:true,value:'pollution'});
  user.lastLesson='F07-01';
  user.mastery.F01={passed:true,level:5,at:0,confidence:5,ratings:[5,5,5,5],evidence:'Appropriate evidence'};
  user.evidence=[{module:'F01',mode:'simulation',at:10,text:'Bearer abc123'}];
  user.reviews['F01/unknown']={due:0,last:0,index:0,passed:false};
  const restored=parseBackup(JSON.stringify(user),index,{});
  assert.deepEqual(restored.notes,{F01:'<script>bad()</script> token=[redacted]'});
  assert.equal(restored.lastLesson,'');
  assert.deepEqual(restored.mastery,{});
  assert.deepEqual(restored.evidence,[]);
  assert.deepEqual(restored.reviews,{});
  assert.match(makeMarkdown(restored,index), /&lt;script&gt;/);
  assert.throws(()=>parseBackup('{"version":2}',index,{}),/version 1/);
  assert.equal(redact('-----BEGIN PRIVATE KEY-----\nsecret\n-----END PRIVATE KEY-----'),'[redacted private key]');
});

test('Stage F models separate hardware, process and filesystem failure boundaries',()=>{
  assert.equal(run('dma',{mapping:'Unmapped'}).events.at(-1).layer,'IOMMU');
  assert.equal(run('dma',{locality:'Remote'}).prediction.answer,'Remote completion');
  assert.equal(run('durability',{drive:'Power-loss protected'}).prediction.answer,'Write lost');
  assert.equal(run('durability',{outage:'Reaches controller',drive:'Power-loss protected'}).prediction.answer,'Write survives');
  assert.equal(run('nic',{ring:'2',link:'CRC errors'}).prediction.answer,'Both boundaries');
  assert.equal(run('contract',{payload:'Boolean'}).prediction.answer,'Schema');
  assert.equal(run('process',{parent:'Delay wait'}).prediction.answer,'Zombie');
  assert.equal(run('memory',{frames:'1'}).prediction.answer,'Write blocked');
  assert.equal(run('memory',{mapping:'Shared',frames:'1'}).prediction.answer,'Parent reads C');
  assert.equal(run('descriptors',{handles:'Two via dup'}).prediction.answer,'Descriptor still owns inode');
  assert.equal(run('descriptors',{links:'Two hard links'}).prediction.answer,'Name still owns inode');
});

