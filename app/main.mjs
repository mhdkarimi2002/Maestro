import stagePracticals from '../content/stage-practicals.json' with {type:'json'};
import { catalogIndex, redact, recordReview, stagesShort, stageGate } from './domain.mjs';
import { key, fresh, parseBackup, makeMarkdown } from './storage.mjs';
import { lessons } from './lesson-library.mjs';
import { h, icon, link, cardHead, empty, stageIcon } from './view.mjs';
import { availableSimulators, simulatorMarkup, mountSimulator } from './interactive.mjs';
import { simulators } from './simulators.mjs';
import { conceptGraph, exercises, hintUsed, instance, isManual, normalSeed, parseStudy, recordAttempt, score, sequenceFormats } from './study.mjs';
import { adaptiveQueue, exercisePage, exerciseRoute, hintPanel, invalidExercise, journalPage, manualFeedback, objectiveFeedback, studyPage } from './study-pages.mjs';
import { overview, curriculum, modulePage, lessonPage, lessonTabs, related, reviews, notebook, references, search, simulatorPage, incidentPage } from './pages.mjs';

const shell = document.getElementById('shell');
const request = async path => {
  const response = await fetch(path);
  if (!response.ok) throw Error(path+' returned '+response.status+'.');
  return response.json();
};
const [data,coverage] = await Promise.all([request('/infrastructure-curriculum.json'),request('/content/coverage.json')]).catch(error => {
  shell.textContent = 'Could not load curriculum. '+error.message;
  throw error;
});
const index = catalogIndex(data);
let state = fresh();
let storageNotice = '';
const previousStudyKey = key+'.previous-content';
let previousStudy;
function rememberPreviousStudy(raw, current) {
  if (previousStudy) return;
  const input = JSON.parse(raw);
  const fields = ['mastery','attempts','reviews','evidence','stagePracticals'];
  const count = value=>value && typeof value==='object' ? Object.keys(value).length : 0;
  if (fields.some(field=>count(input[field])>count(current[field]))
      || ['attempts','hints','journal'].some(field=>count(input.study?.[field])>count(current.study[field]))) {
    previousStudy = raw;
  }
}
try {
  const saved = localStorage.getItem(key);
  previousStudy = localStorage.getItem(previousStudyKey);
  if (saved) {
    state = parseBackup(saved,index,lessons);
    rememberPreviousStudy(saved,state);
  }
} catch {
  storageNotice = 'The saved record could not be read. Export or import a backup from Notes & portfolio.';
}
const context = {data,coverage,index,lessons,studyGraph:conceptGraph(index),get state(){return state;},get hasPreviousStudy(){return Boolean(previousStudy);}};
let activeLesson;
let navOpen = false;
let noticeTimer;
const openStages = new Set();

const primary = [
  ['overview','home','Overview'],['curriculum','book','Curriculum'],['simulators','terminal','Simulator Lab'],
  ['incidents','target','Incident Workbench'],['study','target','Study Planner'],['reviews','rotate','Review Queue'],['bookmarks','bookmark','Bookmarks'],
];
const resources = [['graph','graph','Dependency Map'],['notes','notes','Notes & Portfolio'],['journal','notes','Engineering Journal'],['references','book','References']];

function notify(message) {
  const notice = document.getElementById('notice');
  if (!notice) return;
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(()=>{notice.hidden=true;},5200);
}

function commit(message) {
  document.documentElement.dataset.theme = state.theme;
  try {
    if (previousStudy && !localStorage.getItem(previousStudyKey)) localStorage.setItem(previousStudyKey,previousStudy);
    localStorage.setItem(key,JSON.stringify(state));
    if (message) notify(message);
  } catch {
    notify('Could not write browser storage. Export a backup from Notes & portfolio.');
  }
}

function sidebar(section, currentModule) {
  const nav = items => items.map(([id,glyph,label])=>'<a class="nav-link '+(section===id?'active':'')+'" '+(section===id?'aria-current="page"':'')+' href="#/'+id+'">'+icon(glyph,18)+'<span>'+label+'</span></a>').join('');
  return '<aside class="sidebar" id="sidebar"><a class="brand" href="#/overview"><span class="brand-mark">'+icon('layers',24)+'</span><span><strong>Infrastructure</strong><small>ENGINEERING ACADEMY</small></span></a>'
    +'<div class="sidebar-scroll"><nav aria-label="Workspace"><div class="nav-caption">WORKSPACE</div>'+nav(primary)+'</nav><nav aria-label="Learning path"><div class="nav-caption">LEARNING PATH</div>'
    +data.stages.map(stage=>'<details class="side-stage" data-stage="'+stage.id+'" '+((openStages.has(stage.id) || currentModule?.startsWith(stage.id))?'open':'')+'><summary>'+icon(stageIcon[stage.id],16)+'<span>'+h(stagesShort[stage.id])+'</span>'+icon('chevron',13)+'</summary><div>'+link('curriculum/'+stage.id,'Stage overview','side-module')+stage.modules.map(mod=>'<a class="side-module" href="#/module/'+h(mod.id)+'" '+(mod.id===currentModule?'aria-current="page"':'')+'>'+h(mod.id+' '+mod.title)+'</a>').join('')+'</div></details>').join('')
    +'</nav><nav aria-label="Resources"><div class="nav-caption">RESOURCES</div>'+nav(resources)+'</nav></div><div class="sidebar-footer"><span class="local-dot"></span><span>Local workspace</span></div></aside>';
}

function routeInfo() {
  const fragment = location.hash.startsWith('#/') ? location.hash.slice(2) : 'overview';
  const [path, query] = fragment.split('?');
  const [page,id,subpage] = path.split('/');
  return {page,id,subpage,params:Object.fromEntries(new URLSearchParams(query))};
}

function render(focus=false) {
  const {page,id,subpage,params} = routeInfo();
  let section = page;
  let breadcrumb = [...primary,...resources].find(([name])=>name===page)?.[2] ?? 'Academy';
  let markup;
  activeLesson = undefined;
  if (page === 'overview') markup = overview(context);
  if (page === 'curriculum') markup = curriculum(context,id);
  if (page === 'search') { markup = search(context,params); breadcrumb = 'Search'; }
  if (page === 'simulators') markup = simulatorPage(lessons);
  if (page === 'incidents') {
    activeLesson = Object.hasOwn(lessons,id)?lessons[id]:Object.values(lessons)[0];
    markup = incidentPage(context,activeLesson);
  }
  if (page === 'reviews') markup = adaptiveQueue(state.study)+reviews(context);
  if (page === 'study') markup = studyPage(context,params);
  if (page === 'journal') markup = journalPage(context,params);
  if (page === 'exercise') {
    section = 'study';
    breadcrumb = 'Study / '+id;
    const exercise = exercises[id+'/'+subpage];
    markup = exercise ? exercisePage(context,exercise,params) : invalidExercise();
  }
  if (page === 'notes') markup = notebook(context);
  if (page === 'bookmarks') markup = notebook(context,true);
  if (page === 'references') markup = references(context);
  if (page === 'module' && Object.hasOwn(index.byId,id)) {
    section = 'curriculum';
    breadcrumb = 'Curriculum / '+id;
    markup = modulePage(context,index.byId[id]);
  }
  if (page === 'lesson') {
    activeLesson = Object.values(lessons).find(item=>item.id===id);
    if (activeLesson) {
      section = 'curriculum';
      breadcrumb = 'Curriculum / '+activeLesson.moduleId;
      state.lastLesson = id;
      commit();
      markup = lessonPage(context,activeLesson,Object.hasOwn(lessonTabs,subpage)?subpage:'theory',params.section);
    }
  }
  if (page === 'sim' && availableSimulators(lessons).has(id)) {
    section = 'simulators';
    breadcrumb = 'Simulator Lab / '+simulators[id].title;
    markup = cardHead(simulators[id].title)+simulatorMarkup(id);
  }
  if (page === 'graph') {
    const module = Object.hasOwn(index.byId,id) ? id : 'F01';
    markup = cardHead('Dependency map','Inspect requirements, dependents and shared concepts by module.')
      +'<section class="panel"><label>Selected module<select data-graph>'+index.list.map(item=>'<option value="'+item.id+'" '+(item.id===module?'selected':'')+'>'+h(item.id+' · '+item.title)+'</option>').join('')+'</select></label></section>'+related(context,module);
  }
  if (!markup) markup = empty('Page unavailable','Use the curriculum to find a module or authored lesson.',link('curriculum','Browse curriculum','primary'));
  shell.className = navOpen ? 'navigation-open' : '';
  shell.innerHTML = sidebar(section,page==='module'?id:page==='lesson'?activeLesson?.moduleId:undefined)+'<div class="app"><header class="topbar"><button class="icon-button mobile-menu" data-menu aria-controls="sidebar" aria-expanded="'+navOpen+'" aria-label="Toggle navigation">'+icon('menu')+'</button><span class="top-location">'+h(breadcrumb)+'</span><div class="top-actions"><form class="global-search" data-search><label class="sr" for="global-search">Search curriculum</label>'+icon('search',17)+'<input id="global-search" type="search" name="query" placeholder="Search anything…" maxlength="250"><kbd aria-hidden="true">/</kbd></form><button class="icon-button" data-theme aria-label="Switch to '+(state.theme==='dark'?'light':'dark')+' theme">'+icon(state.theme==='dark'?'sun':'moon',18)+'</button></div></header>'
    +'<main tabindex="-1" id="main">'+(storageNotice?'<div class="callout">'+h(storageNotice)+'</div>':'')+markup+'</main><div id="notice" class="toast" role="status" hidden></div></div>';
  for (const stage of shell.querySelectorAll('.side-stage')) stage.addEventListener('toggle',()=>{
    if (stage.open) openStages.add(stage.dataset.stage); else openStages.delete(stage.dataset.stage);
  });
  shell.querySelectorAll('[data-simulator]').forEach(mountSimulator);
  document.title = (page==='overview'?'Infrastructure Engineering Academy':breadcrumb+' · Infrastructure Engineering Academy');
  document.documentElement.dataset.theme = state.theme;
  if (page==='lesson' && params.section && focusChapter(params.section)) return;
  if (focus) {
    document.getElementById('main').focus();
    window.scrollTo(0,0);
  }
}

function focusChapter(section) {
  const destination = document.getElementById('chapter-'+section);
  if (!destination) return false;
  for (const link of shell.querySelectorAll('.chapter-contents a')) {
    if (new URL(link.href).hash.endsWith('?section='+section)) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  destination.focus({preventScroll:true});
  destination.scrollIntoView();
  return true;
}

function saveAttempt(module,question,answer,passed) {
  const now=Date.now();
  const id=module+'/'+question.id;
  state.attempts = [...state.attempts,{module,question:question.id,answer:redact(answer),passed,at:now}].slice(-3000);
  state.reviews[id] = recordReview(state.reviews[id],passed,now);
  commit(passed?'Attempt saved. Review scheduled.':'Attempt saved. This concept will return tomorrow.');
}

function answerPanel(form,reveal=false) {
  const [module,questionId]=form.dataset.answer.split('/');
  const question=lessons[module].questions.find(item=>item.id===questionId);
  const target=form.nextElementSibling;
  const raw=new FormData(form).get('answer')?.trim() ?? '';
  const answer=redact(raw);
  if (!reveal && !raw) { notify('Write or choose an answer first.'); return; }
  const heading=reveal?'Revealed answer':question.options?(Number(raw)===question.correct?'Correct':'Review the reasoning'):'Compare your response';
  target.innerHTML='<div class="callout"><strong>'+heading+'</strong><p>'+h(question.explanation)+'</p>'
    +(question.options?'<p>Expected: '+h(question.options[question.correct])+'</p>':'')
    +(!reveal&&!question.options?'<div class="button-row"><button type="button" data-assess="true">Recalled independently</button><button type="button" data-assess="false">Needs practice</button></div>':'')+'</div>';
  if (reveal) return;
  form.querySelectorAll('button').forEach(button=>{button.disabled=true;});
  if (question.options) {
    saveAttempt(module,question,question.options[Number(raw)],Number(raw)===question.correct);
    target.tabIndex=-1;
    target.focus();
  } else {
    target.querySelector('[data-assess]').focus();
    target.querySelectorAll('[data-assess]').forEach(button=>button.addEventListener('click',()=>{
      saveAttempt(module,question,answer,button.dataset.assess==='true');
      button.parentElement.remove();
      target.tabIndex=-1;
      target.focus();
    },{once:true}));
  }
}

function submitExercise(form, values) {
  const item = instance(exercises[form.dataset.studyAnswer],form.dataset.seed);
  const target = form.nextElementSibling;
  const confidence = Number(values.get('confidence'));
  let response = values.get('answer');
  if (sequenceFormats.includes(item.format)) {
    const entries = item.expected.map((_,i)=>values.get('slot'+i));
    if (entries.includes('') || new Set(entries).size!==entries.length) { notify('Choose a different item for each position.'); return; }
    response = entries.map(Number);
  } else if (item.format==='multiple-selection') {
    response = values.getAll('answer').map(Number);
    if (!response.length) { notify('Select at least one statement.'); return; }
  } else if (item.choices) {
    if (response===null) return;
    response = Number(response);
  } else if (!response?.trim()) {
    notify('Enter a response before checking.');
    return;
  }
  if (!Number.isInteger(confidence) || confidence<1 || confidence>5) { notify('Record your confidence before feedback.'); return; }
  const manual = isManual(item);
  const result = manual?null:score(item,response);
  if (!manual && !result) { notify('Enter a valid JSON observation object.'); return; }

  form.querySelectorAll('input, select, textarea, button').forEach(control=>{ control.disabled = true; });
  target.tabIndex = -1;
  if (manual) {
    target.innerHTML = manualFeedback(item,redact(response),context.studyGraph[item.concept].title);
    target.querySelectorAll('[data-study-self]').forEach(button=>button.addEventListener('click',()=>{
      const passed = button.dataset.studySelf==='pass';
      if (passed && target.querySelector('[data-study-rubric]:not(:checked)')) {
        notify('Check every criterion you met, or record needs practice.');
        return;
      }
      recordAttempt(state.study,item,{passed,provenance:'self-reported'},confidence,Date.now());
      target.innerHTML = '<div class="callout">Self-assessment recorded · '+(passed?'criteria met':'needs practice')+'</div>';
      target.focus();
      commit('Self-assessment saved.');
    }));
  } else {
    const attempt = recordAttempt(state.study,item,result,confidence,Date.now());
    target.innerHTML = objectiveFeedback(item,result,attempt);
    const explore = shell.querySelector('[data-model-explore]');
    if (explore) explore.hidden = false;
    commit('Exercise attempt saved.');
  }
  target.focus();
}

function download(filename,text,type) {
  const blob = URL.createObjectURL(new Blob([text],{type}));
  const anchor = Object.assign(document.createElement('a'),{href:blob,download:filename});
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(blob),1000);
}

shell.addEventListener('submit', event => {
  const form=event.target;
  if (form.matches('[data-prediction]')) return;
  event.preventDefault();
  const values = new FormData(form);
  const read = name=>redact((values.get(name)??'').trim());
  const rerender = message=>{ commit(); render(); notify(message); };
  if (form.matches('[data-study-plan]')) {
    state.study.settings = parseStudy({settings:{minutes:Number(values.get('minutes')),priority:values.get('priority')}},index).settings;
    rerender('Study plan updated.');
    document.querySelector('[data-study-plan] button').focus();
    return;
  }
  if (form.matches('[data-study-cumulative]')) {
    const next = '/study?'+new URLSearchParams({stage:values.get('stage'),seed:normalSeed(values.get('seed'))});
    if (location.hash === '#'+next) notify('Assessment loaded.'); else location.hash=next;
    return;
  }
  if (form.dataset.studySeed) {
    const next = '/'+exerciseRoute(exercises[form.dataset.studySeed],values.get('seed'));
    if (location.hash === '#'+next) notify('This seed is already loaded.'); else location.hash=next;
    return;
  }
  if (form.matches('[data-study-journal]')) {
    const entry = {at:Date.now(),kind:values.get('kind'),title:read('title'),note:read('note'),
      followup:read('followup'),concepts:values.getAll('concepts')};
    const [valid] = parseStudy({journal:[entry]},index).journal;
    if (!valid?.concepts.length) { notify('Enter a title, notes and at least one curriculum concept.'); return; }
    state.study.journal = [...state.study.journal,valid].slice(-500);
    rerender('Journal entry saved.');
    document.querySelector('[data-study-journal] [name=title]').focus();
    return;
  }
  if (form.dataset.studyAnswer) {
    submitExercise(form,values);
    return;
  }
  if (form.matches('[data-search]')) {
    const params=new URLSearchParams([...values].filter(([,value])=>value.trim()).map(([name,value])=>[name,value.trim()]));
    location.hash='/search'+(params.size?'?'+params:'');
    return;
  }
  if (form.dataset.note) {
    const raw=values.get('note').trim();
    state.notes[form.dataset.note]=read('note');
    form.elements.note.value=state.notes[form.dataset.note];
    const redacted=raw!==state.notes[form.dataset.note];
    commit(redacted?'Notes saved. Secret-like values were redacted.':'Notes saved.');
  }
  if (form.dataset.override || form.dataset.stageGate) {
    const reason=read('reason');
    if (reason.length<20) { notify('Include an evidence-based reason of at least 20 characters.'); return; }
    const records=form.dataset.override?state.overrides:state.gates;
    records[form.dataset.override??form.dataset.stageGate]={reason,at:Date.now()};
    state=parseBackup(JSON.stringify(state),index,lessons);
    rerender('Evidence-based override saved.');
  }
  const practicalId=form.dataset.stagePractical;
  if (Object.hasOwn(stagePracticals,practicalId)) {
    const practical=stagePracticals[practicalId];
    const text=read('text');
    const chosen=values.get('case');
    const criteria=practical.rubric.map((_,i)=>values.has('criterion'+i));
    if (text.length<40 || !Object.hasOwn(practical.cases,chosen) || criteria.includes(false)) {
      notify('Record the practical evidence and assess all four criteria.');
      return;
    }
    state.stagePracticals[practicalId]={text,case:chosen,criteria,at:Date.now()};
    state=parseBackup(JSON.stringify(state),index,lessons);
    commit('Stage practical saved.');
    form.elements.text.value=text;
    form.closest('details').querySelector('summary').textContent='Stage gate · '+stageGate(data.stages.find(stage=>stage.id===practicalId),state);
  }
  if (form.dataset.answer) answerPanel(form);
  if (form.dataset.evidence) {
    if (!read('text')) { notify('Enter evidence before saving.'); return; }
    state.evidence = [...state.evidence,{module:form.dataset.evidence,mode:values.get('mode'),text:read('text'),at:Date.now()}].slice(-500);
    state=parseBackup(JSON.stringify(state),index,lessons);
    rerender(values.get('text').trim()===read('text')?'Evidence saved.':'Evidence saved. Secret-like values were redacted.');
  }
  if (form.dataset.mastery) {
    if (!read('evidence')) { notify('Describe your evidence before saving.'); return; }
    const ratings = [0,1,2,3].map(i=>Number(values.get('dim'+i)));
    state.mastery[form.dataset.mastery]={ratings,level:Math.min(...ratings),confidence:Number(values.get('confidence')),evidence:read('evidence'),weak:read('weak'),at:Date.now()};
    state=parseBackup(JSON.stringify(state),index,lessons);
    rerender('Self-assessment saved.');
  }
  if (form.matches('[data-incident]') && activeLesson) {
    const {incident,moduleId}=activeLesson;
    const passed=Number(values.get('hypothesis'))===incident.correct;
    if (!read('reason')) { notify('Enter the evidence that supports your hypothesis.'); return; }
    state.evidence=[...state.evidence,{module:moduleId,mode:'recorded',text:'Incident reasoning: '+read('reason'),at:Date.now()}].slice(-500);
    form.elements.reason.value=read('reason');
    commit('Incident reasoning saved as recorded evidence.');
    form.nextElementSibling.innerHTML='<div class="callout"><strong>'+(passed?'Correct leading hypothesis':'Revisit the evidence')+'</strong><p>'+h(incident.resolution)+'</p><p><strong>RCA template:</strong> Impact and timeline · Evidence · Root cause · Remediation · Verification · Prevention</p></div>';
  }
});

shell.addEventListener('click', event => {
  const button=event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-study-hint')) {
    const form = shell.querySelector('[data-study-answer]');
    const item = instance(exercises[form.dataset.studyAnswer],form.dataset.seed);
    const level = Math.min(6,hintUsed(state.study,item.key,item.seed)+1);
    state.study.hints = [...state.study.hints,{key:item.key,seed:item.seed,level,at:Date.now()}].slice(-6000);
    commit();
    const panel = button.parentElement;
    panel.innerHTML = hintPanel(item,level);
    panel.tabIndex = -1;
    panel.focus();
  }
  if (button.hasAttribute('data-menu')) {
    navOpen=!navOpen;
    shell.classList.toggle('navigation-open',navOpen);
    button.setAttribute('aria-expanded',String(navOpen));
  }
  if (button.hasAttribute('data-theme')) {
    state.theme=state.theme==='dark'?'light':'dark';
    button.setAttribute('aria-label','Switch to '+(state.theme==='dark'?'light':'dark')+' theme');
    button.innerHTML=icon(state.theme==='dark'?'sun':'moon',18);
    commit();
  }
  if (button.dataset.bookmark) {
    const id=button.dataset.bookmark;
    if (state.bookmarks[id]) delete state.bookmarks[id]; else state.bookmarks[id]=true;
    button.setAttribute('aria-pressed',String(Boolean(state.bookmarks[id])));
    button.innerHTML=icon('bookmark',16)+(state.bookmarks[id]?' Bookmarked':' Bookmark');
    commit(state.bookmarks[id]?'Bookmark saved.':'Bookmark removed.');
  }
  if (button.hasAttribute('data-reveal')) answerPanel(button.form,true);
  if (button.dataset.download==='json') download('academy-backup.json',JSON.stringify(state,null,2),'application/json');
  if (button.dataset.download==='previous' && previousStudy) download('academy-previous-content-study-backup.json',previousStudy,'application/json');
  if (button.dataset.download==='markdown') download('academy-portfolio.md',makeMarkdown(state,index),'text/markdown');
  if (button.hasAttribute('data-import')) document.getElementById('backup-file').click();
  if (button.hasAttribute('data-delete') && confirm('Delete all local Academy study data? Export a backup first if you want to keep it.')) {
    try { localStorage.removeItem(previousStudyKey); localStorage.removeItem(key); }
    catch { notify('Could not clear browser storage.'); return; }
    previousStudy=undefined;
    state=fresh();
    storageNotice='';
    render();
    notify('Local study data deleted.');
  }
});

shell.addEventListener('change',async event=>{
  const input=event.target;
  if (input.hasAttribute('data-graph')) location.hash='/graph/'+input.value;
  if (input.hasAttribute('data-case')) location.hash='/incidents/'+input.value;
  if (input.id!=='backup-file' || !input.files?.length) return;
  try {
    const file=input.files[0];
    if (file.size>10000000) throw Error('Maximum backup size is 10 MB.');
    const raw=await file.text();
    const next=parseBackup(raw,index,lessons);
    if (!confirm('Replace your current study data with this backup?')) { input.value=''; return; }
    rememberPreviousStudy(raw,next);
    state=next;
    storageNotice='';
    render();
    commit('Backup imported.');
  } catch (error) {
    input.value='';
    notify('Import failed. '+error.message);
  }
});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  document.getElementById('main')?.focus();
});
window.addEventListener('hashchange',event=>{
  const {page,id,subpage,params} = routeInfo();
  const previous = new URL(event.oldURL).hash.split('?')[0];
  const current = location.hash.split('?')[0];
  if (previous===current && page==='lesson' && activeLesson?.id===id && subpage==='theory' && focusChapter(params.section)) return;
  navOpen=false;
  render(true);
});
window.addEventListener('keydown',event=>{
  if (event.key==='/' && !event.altKey && !event.metaKey && !event.ctrlKey && !event.target.matches('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    document.getElementById('global-search')?.focus();
  }
  if (event.key==='Escape' && navOpen) {
    navOpen=false;
    shell.classList.remove('navigation-open');
    const button=shell.querySelector('[data-menu]');
    button.setAttribute('aria-expanded','false');
    button.focus();
  }
});
render();
