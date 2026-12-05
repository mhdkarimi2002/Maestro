import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { fresh, key } from '../app/storage.mjs';

const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,ACADEMY_PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try {
  const base = await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.once('exit',code=>reject(Error('Preview server exited '+code)));
    server.stdout.once('data',data=>resolve(data.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]));
  });
  const systemChromium=await access('/usr/bin/chromium').then(()=>'/usr/bin/chromium',()=>undefined);
  browser=await chromium.launch({executablePath:process.env.ACADEMY_CHROMIUM??systemChromium});
  const context=await browser.newContext({viewport:{width:1440,height:940}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
  const blockedExternal=[];
  await page.route(/https?:\/\//,route=>{
    const url = new URL(route.request().url());
    if (url.origin===base) return route.continue();
    blockedExternal.push(url.origin);
    return route.abort();
  });
  const go = to => page.goto(base+'/#/'+to);
  const heading = name => page.getByRole('heading',{name,exact:true});
  await go('overview');
  await heading('Overview').waitFor();
  const audit = async label => {
    const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    assert.deepEqual(violations.map(item=>({rule:item.id,nodes:item.nodes.map(node=>node.target)})),[],label);
  };
  await audit('Overview accessibility');
  assert.equal(await page.locator('.stage-card').count(),10);
  const libraryResponse = await page.request.get(base+'/lesson-library.json');
  assert.equal(libraryResponse.status(),200);
  const library = await libraryResponse.json();
  const first = Object.values(library)[0];
  if (!first) await page.getByText('Lessons will appear here as they are imported.').waitFor();
  await page.getByRole('link',{name:'Explore curriculum'}).click();
  await heading('Curriculum').waitFor();
  assert.equal(await page.locator('.module-row').count(),106);
  assert.equal(await page.locator('.module-row .row-state').filter({hasText:'Planned'}).count(),106-Object.keys(library).length);

  if (first) {
    await go('lesson/'+first.id+'/theory');
    await heading(first.title).waitFor();
  } else {
    await go('lesson/F01-01/theory');
    await heading('Page unavailable').waitFor();
    await go('incidents');
    await heading('No incidents available').waitFor();
    await go('simulators');
    await heading('No simulator exercises available').waitFor();
    await go('sim/bytes');
    await heading('Page unavailable').waitFor();
  }

  await go('reviews');
  await heading('No reviews due').waitFor();
  await go('study');
  await heading('Study planner').waitFor();
  await go('references');
  await heading('Content coverage').waitFor();
  await go('module/K20');
  await page.getByRole('button',{name:'Bookmark',exact:true}).click();
  await page.getByLabel('Your notes').fill('<img src=x onerror=alert(1)> token=example');
  await page.getByRole('button',{name:'Save notes'}).click();
  await page.reload();
  await page.getByRole('button',{name:'Bookmarked',exact:true}).waitFor();
  assert.equal(await page.getByLabel('Your notes').inputValue(),'<img src=x onerror=alert(1)> token=[redacted]');
  assert.equal(await page.locator('img').count(),0);
  await go('bookmarks');
  assert.equal(await page.locator('.module-row').count(),1);

  const prior = fresh();
  prior.evidence.push({module:'F01',mode:'simulation',text:'Prior observation',at:10});
  prior.attempts.push({module:'F01',question:'retired-question',answer:'Retired response',passed:true,at:10});
  await page.evaluate(({key,prior})=>localStorage.setItem(key,JSON.stringify(prior)),{key,prior});
  await page.reload();
  await go('notes');
  const previous = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export study data from previous content'}).click();
  assert.deepEqual(JSON.parse(await readFile(await (await previous).path(),'utf8')),prior);
  await go('module/F01');
  await page.getByLabel('Your notes').fill('Study note for the new library.');
  await page.getByRole('button',{name:'Save notes'}).click();
  await page.getByText('Notes saved.',{exact:true}).waitFor();
  assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key+'.previous-content')),key),prior);
  await go('notes');
  await page.setViewportSize({width:390,height:844});
  await audit('Mobile portfolio accessibility');
  await go('overview');
  await audit('Mobile overview accessibility');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));

  const blocked=await page.request.post(base+'/');
  assert.equal(blocked.status(),405);
  const source=await page.request.get(base+'/tools/serve.mjs');
  assert.equal(source.status(),404);
  assert.deepEqual(errors,[]);
  assert.deepEqual(blockedExternal,[]);
  console.log('Browser checks passed for empty-library routes, curriculum, notes, preservation of earlier study records, offline runtime and accessibility.');
} finally {
  await browser?.close();
  server.kill();
}
