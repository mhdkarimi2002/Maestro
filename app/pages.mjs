import stagePracticals from '../content/stage-practicals.json' with {type:'json'};
import { stagesShort, requiredLevel, labels, remainingPrereqs, intervals, stageGate } from './domain.mjs';
import { h, attr, icon, link, badge, moduleLink, cardHead, empty, stageIcon } from './view.mjs';
import { simulatorMarkup, challengeMarkup, simulatorCards } from './interactive.mjs';
import { evidencePanel as skillEvidence, pedagogyPanel } from './study-pages.mjs';
import { byModule } from './study.mjs';
import { chapterMarkup } from './chapter.mjs';

export const lessonTabs = {theory:'Theory', practice:'Practice', incident:'Troubleshooting', recall:'Recall', mastery:'Mastery', study:'Study', related:'Related layers'};
const status = lesson => !lesson ? 'Planned' : lesson.moduleComplete ? 'Validated' : lesson.status==='draft' ? 'Review pending' : 'Lesson available';
const lessonStatus = {draft:'Review pending',reviewed:'Reviewed',validated:'Validated'};
const prettyDate = time => new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(time);
const list = (items, cls='') => '<ul class="'+cls+'">'+items.map(item=>'<li>'+h(item)+'</li>').join('')+'</ul>';

function stageCard(stage, state, lessons) {
  const count = stage.modules.filter(module=> lessons[module.id]).length;
  const passed = stage.modules.filter(module=> state.mastery[module.id]?.passed).length;
  return link('curriculum/'+stage.id,'<article class="stage-card"><div class="stage-card-top"><div class="mini-icon '+(stage.id === 'F' ? '' : stage.id === 'L' ? 'purple' : stage.id === 'N' ? 'green' : 'orange')+'">'+icon(stageIcon[stage.id])+'</div><span class="stage-label">Stage '+stage.id+'</span></div><h3>'+h(stagesShort[stage.id])+'</h3><p>'+h(stage.title.replace(/^.*?: /,'').replace(/ and /g,' & '))+'</p><div class="stage-meta"><span>'+stage.modules.length+' modules</span><span>'+stage.estimatedHours+' h</span></div><div class="stage-bottom">'+h(passed ? passed+' mastered' : count ? count+' lessons available' : 'Planned')+icon('chevron',15)+'</div></article>','stage-link');
}

export function overview(context) {
  const {data,index,state,lessons} = context;
  const started = Object.values(lessons).find(item => item.id === state.lastLesson) ?? Object.values(lessons)[0];
  const due = Object.values(state.reviews).filter(item=>item.due <= Date.now()).length;
  const stats = [
    ['book',index.list.length,'Curriculum modules',''],
    ['layers',data.stages.length,'Learning stages','purple'],
    ['target',Object.values(state.mastery).filter(item=>item.passed).length,'Modules mastered','green'],
    ['rotate',due,'Reviews due','orange'],
  ];
  return '<div class="dashboard-title"><h1>Overview</h1><p>Your infrastructure engineering study workspace.</p></div>'
    +'<section class="hero"><div class="hero-copy"><div class="hero-kicker"><span></span> YOUR LEARNING PATH</div><h2>Infrastructure<br>Engineering <em>Academy</em></h2><p>Build a mental model of infrastructure, from machine instructions to production Kubernetes. Learn by predicting, testing and tracing what happens.</p><div class="button-row">'
    +(started?link('lesson/'+started.id,state.lastLesson ? 'Continue learning' : 'Start learning','primary'):'<p>Lessons will appear here as they are imported.</p>')+link('curriculum','Explore curriculum',started?'button':'primary')+'</div></div>'
    +'<div class="hero-art" aria-hidden="true"><div class="circuit-plane"></div><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="circuit-chip"><div></div><div></div><div></div><span>'+icon('layers',45)+'</span></div><span class="art-tag a1">HARDWARE</span><span class="art-tag a2">KERNEL</span><span class="art-tag a3">NETWORK</span><span class="art-tag a4">RUNTIME</span><span class="art-spark s1"></span><span class="art-spark s2"></span><span class="art-spark s3"></span></div></section>'
    +'<section class="stat-grid" aria-label="Progress summary">'+stats.map(([glyph,value,label,color])=>'<div class="stat"><div class="mini-icon '+color+'">'+icon(glyph)+'</div><div><strong>'+value+'</strong><span>'+h(label)+'</span></div></div>').join('')+'</section>'
    +'<section class="dashboard-section"><div class="section-title spread"><div><h2>Curriculum roadmap</h2><p>Ten ordered stages, from hardware to production.</p></div>'+link('curriculum','View curriculum','subtle-link')+'</div><div class="stage-grid">'+data.stages.map(stage=>stageCard(stage,state,lessons)).join('')+'</div></section>'
    +(started?'<section class="dashboard-section"><div class="section-title spread"><div><h2>Simulator lab</h2><p>Predict an outcome and inspect the resulting trace.</p></div>'+link('simulators','View all simulators','subtle-link')+'</div><div class="lab-grid">'+simulatorCards(lessons)+'</div></section>':'');
}

export function moduleRow(module, state, lessons) {
  const authored = lessons[module.id];
  const passed = state.mastery[module.id]?.passed;
  const iconName = passed ? 'check' : authored ? 'book' : 'lock';
  return link('module/'+module.id,'<span class="row-id">'+h(module.id)+'</span><span class="row-title">'+h(module.title)+'</span><span class="row-state">'+icon(iconName,15)+h(passed?'Mastered':status(authored,module.id))+'</span>','module-row');
}

function stagePractical(state, id) {
  const prior = state.stagePracticals[id];
  const practical = stagePracticals[id];
  return '<section class="stage-practical"><h3>'+h(practical.title)+'</h3><p>'+h(practical.description)+'</p>'
    +'<a class="button" download href="/fixtures/'+attr(practical.file)+'">Download incident sheet</a>'
    +'<form data-stage-practical="'+attr(id)+'"><label>Incident case<select name="case">'
    +Object.entries(practical.cases).map(([key,title])=>'<option value="'+attr(key)+'" '+(prior?.case===key?'selected':'')+'>'+h(key+' · '+title)+'</option>').join('')
    +'</select></label><label>Practical evidence<textarea name="text" required minlength="40" maxlength="12000" rows="5" placeholder="Prediction, actual guest output, competing hypothesis, remediation, verification and rollback">'+h(prior?.text)+'</textarea></label>'
    +'<fieldset><legend>Level 5 self-assessment</legend>'+practical.rubric.map((criterion,i)=>'<label class="choice"><input type="checkbox" name="criterion'+i+'" required '+(prior?.criteria[i]?'checked':'')+'> '+h(criterion)+'</label>').join('')+'</fieldset>'
    +'<button>Save stage practical</button></form></section>';
}

export function curriculum({data,index,state,lessons}, stageId) {
  const selected = data.stages.find(stage=>stage.id===stageId);
  const stages = selected ? [selected] : data.stages;
  const available = Object.keys(lessons).length;
  return cardHead('Curriculum',index.list.length+' modules · '+data.estimatedHours.toLocaleString()+' estimated hours · '+available+' authored lessons')
    +'<div class="pill-nav" aria-label="Curriculum stages">'+link('curriculum','All stages',selected?'':'selected')+data.stages.map(stage=>link('curriculum/'+stage.id,h(stagesShort[stage.id]),stage.id===stageId?'selected':'')).join('')+'</div>'
    +stages.map(stage=>'<section class="panel curriculum-stage"><div class="section-title"><div class="mini-icon">'+icon(stageIcon[stage.id])+'</div><div><h2>Stage '+stage.id+' · '+h(stagesShort[stage.id])+'</h2><p>'+h(stage.description)+'</p></div></div>'+stage.modules.map(mod=>moduleRow(index.byId[mod.id],state,lessons)).join('')
    +'<details class="stage-gate"><summary>Stage gate · '+stageGate(stage,state)+'</summary><p>Pass or test out of each module and complete the stage practical where assigned. Record an explicit override when you can demonstrate equivalent capability.</p>'
    +(stagePracticals[stage.id]?stagePractical(state,stage.id):'')
    +(state.gates[stage.id] ? '<p>'+h(state.gates[stage.id].reason)+'</p>' : '')+'<form data-stage-gate="'+stage.id+'"><label>Practical evidence and reason<textarea name="reason" required minlength="20" maxlength="4000" rows="2"></textarea></label><button>Record stage override</button></form></details></section>').join('');
}

function gateBlock(context,module) {
  const {data,index,state,lessons} = context;
  const missing = remainingPrereqs(module,state);
  const earlier = index.list.slice(0,index.list.findIndex(item=>item.id===module.id)).find(item=>!state.mastery[item.id]?.passed && !state.overrides[item.id] && !state.gates[item.stage]);
  const override = state.overrides[module.id]?.reason;
  const practicalPending = data.stages.slice(0,data.stages.findIndex(stage=>stage.id===module.stage)).find(stage=>stageGate(stage,state)==='practical evidence required');
  if (!missing.length && !earlier && !override && !practicalPending && !lessons[module.id]) return '';
  return '<div class="callout '+(missing.length||earlier||practicalPending?'gap':'')+'"><strong>'+h(override?'Evidence-based test-out recorded':missing.length?'Prerequisites still need evidence':earlier?'Earlier modules remain on your study path':practicalPending?stagePracticals[practicalPending.id].title+' still needs evidence':'Prerequisites satisfied')+'</strong>'
    +(missing.length ? '<div class="chip-row">'+missing.map(moduleLink).join('')+'</div>' : '')
    +(earlier ? '<p>Next in order '+link('module/'+earlier.id,h(earlier.id+' · '+earlier.title))+'.'+(lessons[module.id]?' You can preview this lesson and use its exercises.':'')+'</p>' : '')
    +(practicalPending ? '<p>'+link('curriculum/'+practicalPending.id,'Open the '+h(stagePracticals[practicalPending.id].title))+'</p>' : '')
    +(override ? '<p>'+h(override)+'</p>' : '<details><summary>Record evidence-based test-out</summary><form data-override="'+module.id+'"><label>Describe equivalent work and cite the evidence<textarea name="reason" required minlength="20" maxlength="4000" rows="3"></textarea></label><button>Save test-out record</button></form></details>')+'</div>';
}

function notesPanel(id,state) {
  return '<section class="panel"><div class="section-title"><div class="mini-icon">'+icon('notes')+'</div><div><h2>Study notes</h2><p>Saved in this browser.</p></div></div><form data-note="'+id+'"><label>Your notes<textarea name="note" rows="5" maxlength="12000">'+h(state.notes[id])+'</textarea></label><button>Save notes</button></form></section>';
}

function moduleActions(module,state) {
  return '<button class="bookmark-toggle" data-bookmark="'+module.id+'" aria-pressed="'+Boolean(state.bookmarks[module.id])+'">'+icon('bookmark',16)+' '+(state.bookmarks[module.id]?'Bookmarked':'Bookmark')+'</button>';
}

export function related({data,index}, id) {
  const groups = [['foundation','Hardware, Linux and web'],['docker','Docker'],['runtime','Runtime bridge'],['kubernetes','Distributed systems and Kubernetes']];
  const rows = data.crossLayerMappings.filter(row => groups.some(([key])=>row[key].includes(id)));
  const reverse = index.list.filter(mod=>mod.prerequisites.includes(id));
  return '<section class="panel"><h2>Prerequisite graph</h2><div class="dependency"><div><h3>Requires</h3>'+(index.byId[id].prerequisites.map(moduleLink).join(' ') || '<p>Entry module</p>')+'</div><div><h3>Selected module</h3>'+moduleLink(id)+'</div><div><h3>Unlocks</h3>'+(reverse.map(mod=>moduleLink(mod.id)).join(' ') || '<p>End of direct links</p>')+'</div></div></section>'
    +(rows.length?'<section class="panel"><h2>Where this appears across layers</h2><p>These links trace shared mechanisms. Docker and Kubernetes may use different runtime and networking implementations.</p>'+rows.map(row=>'<article class="map-row"><h3>'+h(row.concept)+'</h3><div class="map-columns">'+groups.map(([key,title])=>'<div><h4>'+title+'</h4><div class="chip-row">'+(row[key].map(mod=>mod===id?badge(mod,'accent'):moduleLink(mod)).join('') || '<span class="muted">—</span>')+'</div></div>').join('')+'</div></article>').join('')+'</section>':'');
}

export function modulePage(context,module) {
  const {state,lessons,index} = context;
  const lesson = lessons[module.id];
  const position = index.list.indexOf(module);
  const nav = '<div class="button-row path-nav">'+[index.list[position-1],index.list[position+1]].filter(Boolean).map(mod=>link('module/'+mod.id,h(mod.id+' · '+mod.title),'button')).join('')+'</div>';
  return '<div class="breadcrumb">'+link('curriculum/'+module.stage,h(stagesShort[module.stage]))+' / '+h(module.id)+'</div>'
    +'<div class="page-head with-action"><div>'+badge(module.id,'accent')+' '+badge(module.track)+'<h1>'+h(module.title)+'</h1></div>'+moduleActions(module,state)+'</div>'+gateBlock(context,module)
    +(lesson?'<section class="panel authored"><div><h2>'+h(lesson.title)+'</h2><p>'+h(lesson.summary)+'</p>'+badge(lessonStatus[lesson.status]+' lesson')+' '+badge(lesson.length+' min')+(lesson.layout==='textbook'?' '+badge('Chapter v'+lesson.version):'')+'</div>'+link('lesson/'+lesson.id,'Open lesson','primary')+'</section>'
    :'<section class="panel planned"><h2>Lesson planned</h2><p>Lesson status is Not authored. The objectives and prerequisites below come from the curriculum.</p></section>')
    +'<section class="panel"><h2>Curriculum objectives</h2>'+list(module.theory,'objectives')+'<details><summary>Practical and mastery targets</summary><p>'+h(module.guidedLab)+'</p><p>'+h(module.troubleshooting)+'</p><p>'+h(module.masteryGate)+'</p></details></section>'
    +related(context,module.id)+notesPanel(module.id,state)+(stagePracticals[module.stage] && index.list[position+1]?.stage!==module.stage?link('curriculum/'+module.stage,'Open the '+h(stagePracticals[module.stage].title),'button'):'')+nav;
}

function sourceList(lesson) {
  return '<section class="panel sources"><h2>Sources</h2>'+lesson.sources.map(source=>'<article><a href="'+attr(source.url)+'">'+h(source.title)+'</a><p>'+h(source.section)+' · '+h(source.version)+' · Checked '+h(source.verifiedAt)+'</p><p>'+h(source.execution)+'</p></article>').join('')+'</section>';
}

function theory(lesson, current) {
  return '<section class="panel prose"><h2>Prerequisite diagnostic</h2><p>'+h(lesson.diagnostic)+'</p><details><summary>Check your reasoning</summary><p>'+h(lesson.diagnosticAnswer)+'</p></details></section>'
    +chapterMarkup(lesson,current)+sourceList(lesson);
}

function practice(lesson,state) {
  const lab = lesson.lab;
  return simulatorMarkup(lesson.simulator)
    +'<section class="panel prose"><div class="section-title"><div class="mini-icon purple">'+icon('terminal')+'</div><div><h2>'+h(lab.title)+'</h2><p>Manual VM lab · '+lab.minutes+' min · '+(lab.validation==='tested'?'Guest validated':lab.validation==='partial'?'Partial guest validation':'Guest validation pending')+'</p></div></div><div class="callout"><strong>Disposable VM scope</strong><p>'+h(lab.environment)+'</p><p>'+h(lab.safety)+'</p>'+(lab.verificationNote?'<p>'+h(lab.verificationNote)+'</p>':'')+'</div>'
    +'<h3>Setup</h3><p>'+h(lab.setup)+'</p><div class="button-row">'+lab.files.map(file=>'<a class="button" download href="/fixtures/'+attr(file)+'">'+h(file)+'</a>').join('')+'</div><h3>Commands</h3><pre><code>'+h(lab.commands)+'</code></pre><p>'+h(lab.flags)+'</p><h3>Verification</h3><p>'+h(lab.evidence)+'</p><h3>Rollback and cleanup</h3><p>'+h(lab.cleanup)+'</p><h3>Independent exercise</h3><p>'+h(lab.task)+'</p><p><strong>Acceptance:</strong> '+h(lab.acceptance)+'</p>'
    +byModule(lesson.moduleId).filter(item=>item.contract).map(item=>'<p>'+link('exercise/'+item.key,h(item.contract.title))+'</p>').join('')+lab.hints.map((hint,i)=>'<details><summary>'+['Conceptual hint','Diagnostic hint','Command-level hint'][i]+'</summary><p>'+h(hint)+'</p></details>').join('')
    +'<details><summary>Reveal solution</summary><p>'+h(lab.solution)+'</p></details></section>'+evidencePanel(lesson,state);
}

function evidencePanel(lesson,state) {
  const records = state.evidence.filter(item=>item.module===lesson.moduleId);
  return '<section class="panel"><h2>Lab evidence</h2><p>Paste sanitized output and describe what you observed. Common secret patterns are redacted before saving. Recording simulation evidence does not verify a real lab.</p><form data-evidence="'+lesson.moduleId+'"><label>Evidence source<select name="mode"><option value="manual-vm">Manual VM</option><option value="simulation">Simulation</option><option value="recorded">Recorded trace</option></select></label><label>Output and observations<textarea name="text" maxlength="12000" required rows="4"></textarea></label><button>Save evidence</button></form>'
    +records.map(item=>'<article class="saved-entry"><h3>'+h(item.mode)+' · '+h(prettyDate(item.at))+'</h3><pre>'+h(item.text)+'</pre></article>').join('')+'</section>';
}

export function questionMarkup(question,id,prior,repeating=false) {
  const options = question.options?.map((option,i)=>'<label class="choice"><input type="radio" name="answer" value="'+i+'" required> '+h(option)+'</label>').join('');
  return '<article class="question" data-question="'+attr(id+'/'+question.id)+'" id="question-'+attr(question.id)+'"><div class="question-meta">'+badge(question.kind)+' '+badge(question.concept)+'</div><h3>'+h(question.prompt)+'</h3><form data-answer="'+attr(id+'/'+question.id)+'" '+(repeating?'data-repeat':'')+'>'+ (options?'<fieldset><legend class="sr">Select one answer</legend>'+options+'</fieldset>':'<label>Your reasoning<textarea name="answer" rows="3" maxlength="2000" required></textarea></label>')
    +'<div class="button-row"><button>'+ (options?'Check answer':'Compare with rubric')+'</button><button type="button" class="quiet" data-reveal>Reveal</button></div></form><div class="answer-result" aria-live="polite"></div>'
    +(prior?'<p class="muted">Last attempt · '+h(prettyDate(prior.at))+' · '+(prior.passed?'recalled':'needs practice')+'</p>':'')+'</article>';
}

function recall(lesson,state) {
  return '<section class="panel"><h2>Retrieval practice</h2><p>Answer from memory, then compare your reasoning. Free responses use self-assessment.</p><p>'+link('lesson/'+lesson.id+'/study','Practice with adaptive review and progressive hints')+'</p>'
    +lesson.questions.map(q=>questionMarkup(q,lesson.moduleId,state.attempts.findLast(item=>item.module===lesson.moduleId&&item.question===q.id))).join('')+'</section>';
}

function mastery(lesson,state,module) {
  const prior = state.mastery[module.id];
  return '<section class="panel"><h2>Mastery assessment</h2><p>Minimum for this track is level '+requiredLevel(module)+'. The lowest dimension sets the assessed level. A module gate also requires completed content, learner-reported VM evidence and prerequisite evidence.</p>'
    +'<form data-mastery="'+module.id+'">'+lesson.rubric.map((rubric,i)=>'<label>'+['Explain','Implement','Troubleshoot','Design'][i]+' · '+h(rubric)+'<select name="dim'+i+'">'+labels.map((label,j)=>'<option value="'+j+'" '+(prior?.ratings[i]===j?'selected':'')+'>'+j+' · '+h(label)+'</option>').join('')+'</select></label>').join('')
    +'<label>Confidence from 1 to 5<input name="confidence" type="number" min="1" max="5" value="'+(prior?.confidence??3)+'" required></label><label>Evidence for these ratings<textarea name="evidence" required maxlength="12000" rows="4">'+h(prior?.evidence)+'</textarea></label><label>Weak concepts<textarea name="weak" maxlength="2000" rows="2">'+h(prior?.weak)+'</textarea></label><button class="primary">Save self-assessment</button></form>'
    +(prior?'<p class="callout">Saved self-assessed level '+prior.level+' · '+h(labels[prior.level])+' · '+(prior.passed?'gate passed':'module gate pending')+'</p>':'')+'</section>';
}

export function lessonPage(context, lesson, tab, current) {
  const {index,state} = context;
  const module = index.byId[lesson.moduleId];
  const parts = {
    theory:()=>theory(lesson,current), practice:()=>practice(lesson,state), incident:()=>challengeMarkup(lesson.incident),
    recall:()=>recall(lesson,state), mastery:()=>skillEvidence(state.study,module.id)+mastery(lesson,state,module), study:()=>pedagogyPanel(context,lesson), related:()=>related(context,module.id),
  };
  return '<div class="breadcrumb">'+link('curriculum/'+module.stage,h(stagesShort[module.stage]))+' / '+link('module/'+module.id,h(module.id))+'</div>'
    +'<div class="page-head with-action"><div>'+badge(lesson.id,'accent')+' '+badge(lessonStatus[lesson.status])+' '+badge(lesson.length+' min')+(lesson.layout==='textbook'?' '+badge('Chapter v'+lesson.version):'')+'<h1>'+h(lesson.title)+'</h1><p>'+h(lesson.summary)+'</p></div>'+moduleActions(module,state)+'</div>'+gateBlock(context,module)
    +'<nav class="tabs" aria-label="Lesson sections">'+Object.entries(lessonTabs).map(([key,title])=>'<a href="#/lesson/'+attr(lesson.id)+'/'+key+'" '+(key===tab?'class="selected" aria-current="page"':'')+'>'+h(title)+'</a>').join('')+'</nav>'
    +'<div class="reading">'+parts[tab]()+(tab==='theory'?'<div class="button-row lesson-next">'+link('lesson/'+lesson.id+'/practice','Continue to practice','primary')+'</div>'+notesPanel(module.id,state):'')+'</div>';
}

export function reviews({state,lessons}) {
  const first = Object.values(lessons)[0];
  const sorted = Object.entries(state.reviews).sort((a,b)=>a[1].due-b[1].due);
  const due = sorted.filter(([,item])=>item.due<=Date.now());
  const later = sorted.filter(([,item])=>item.due>Date.now());
  return cardHead('Review queue','Recall practice advances through 1, 3, 7, 14 and 30 days. A failed recall schedules an earlier retry.')
    +(due.length?due.map(([id,item])=>{
      const [module,question] = id.split('/');
      const lesson = lessons[module];
      return '<section class="panel"><div class="breadcrumb">'+link('lesson/'+lesson.id+'/recall',h(lesson.id+' · '+lesson.title))+'</div>'+questionMarkup(lesson.questions.find(q=>q.id===question),module,null,true)+'</section>';
    }).join(''):empty('No reviews due','Complete a retrieval question to schedule a review.',(first?link('lesson/'+first.id+'/recall','Start retrieval practice','primary'):link('curriculum','Browse curriculum','primary'))))
    +(later.length?'<section class="panel"><h2>Upcoming reviews</h2>'+later.map(([id,item])=>{
      const [module,question]=id.split('/');
      const lesson=lessons[module];
      return '<article class="saved-entry"><strong>'+h(lesson.questions.find(q=>q.id===question).concept)+'</strong><p>'+link('lesson/'+lesson.id+'/recall',h(module))+' · '+h(prettyDate(item.due))+' · '+intervals[item.index]+' day interval</p></article>';
    }).join('')+'</section>':'');
}

export function notebook({state,index,lessons,hasPreviousStudy},bookmarks=false) {
  const selected = index.list.filter(module=>bookmarks ? state.bookmarks[module.id] : state.notes[module.id]);
  return cardHead(bookmarks?'Bookmarks':'Notes & portfolio',bookmarks?'Saved modules for your next study session.':'Study notes, evidence and local backup tools.')
    +(bookmarks?'':'<section class="panel"><h2>Local study data</h2><p>Export the complete browser record as JSON or take your notes, attempts and lab evidence as Markdown. Import replaces the current local record.</p><div class="button-row"><button data-download="markdown">Export Markdown</button><button data-download="json">Export backup</button>'+(hasPreviousStudy?'<button data-download="previous">Export study data from previous content</button>':'')+'<button data-import>Import backup</button><button data-delete class="quiet">Delete study data</button><input type="file" id="backup-file" accept=".json,application/json" hidden></div></section>')
    +(selected.length?'<section class="panel"><h2>'+ (bookmarks?'Saved modules':'Saved notes')+'</h2>'+selected.map(module=>moduleRow(module,state,lessons)+(bookmarks?'':'<pre class="note-preview">'+h(state.notes[module.id])+'</pre>')).join('')+'</section>'
    :empty(bookmarks?'No bookmarked modules':'No saved notes',bookmarks?'Bookmark a module to keep it here.':'Add notes from a module or lesson.',link('curriculum','Browse curriculum','button')));
}

export function references({data,coverage,lessons}) {
  const reviewed = Object.values(lessons).flatMap(lesson=>lesson.sources.map(source=>({...source,id:lesson.id})));
  const staleDate = new Date();
  staleDate.setDate(staleDate.getDate()-180);
  return cardHead('Reference library','Primary sources and content validation records.')
    +'<section class="panel"><h2>Content coverage</h2><p>'+coverage.counts.authoredModules+' modules with authored lessons · '+coverage.counts.plannedModules+' planned · '+coverage.counts.validatedModules+' fully validated · '+coverage.counts.guestTestedLabs+' guided labs executed in QEMU.</p><p>Sources older than 180 days are flagged for review. Version drift checks are scheduled for the audit milestone.</p><div class="button-row"><a class="button" href="/content/coverage.json" download>Download manifest</a><a class="button" href="/STATUS.md">Read implementation status</a></div></section>'
    +'<section class="panel sources"><h2>Checked lesson sources</h2>'+reviewed.map(source=>'<article><a href="'+attr(source.url)+'">'+h(source.title)+'</a><p>'+link('lesson/'+source.id,h(source.id))+' · '+h(source.section)+' · '+h(source.version)+' · '+h(source.verifiedAt)+(new Date(source.verifiedAt)<staleDate?' · Review due':'')+'</p><p>'+h(source.execution)+'</p></article>').join('')+'</section>'
    +'<section class="panel sources"><h2>Curriculum reference candidates</h2>'+Object.entries(data.references).map(([title,url])=>'<article><a href="'+attr(url)+'">'+h(title)+'</a></article>').join('')+'</section>';
}

export function search({index,state,lessons}, args) {
  const {query='',track='',authoring=''}=args;
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = index.list.filter(module=>{
    const lesson=lessons[module.id];
    const fields=[module.id,module.title,...module.theory,module.guidedLab,module.troubleshooting,module.track,stagesShort[module.stage],lesson?.title,lesson?.summary,lesson?.searchText].join(' ').toLowerCase();
    return terms.every(term=>fields.includes(term)) && (!track||module.track===track)
      && (!authoring||(authoring==='authored'?Boolean(lesson):!lesson));
  });
  const filter = (name,label,options,selected)=>'<label>'+label+'<select name="'+name+'"><option value="">All</option>'+options.map(([value,text])=>'<option value="'+value+'" '+(value===selected?'selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  return cardHead('Search','Find curriculum objectives, authored lessons and engineering concepts.')
    +'<section class="panel"><form data-search class="search-form"><label>Keywords<input type="search" name="query" placeholder="e.g. TCP handshake" maxlength="250" value="'+attr(query)+'"></label>'
    +filter('track','Track',[['core','Core'],['certification-depth','Certification depth'],['version-aware','Version aware'],['capstone','Capstone']],track)
    +filter('authoring','Authoring status',[['authored','Lesson available'],['planned','Planned']],authoring)+'<button class="primary">Search</button></form></section>'
    +'<section class="panel"><h2>'+matches.length+' '+(matches.length===1?'result':'results')+'</h2>'+matches.map(module=>moduleRow(module,state,lessons)).join('')+'</section>';
}

export function incidentPage({index,lessons}, selected) {
  if (!selected) return cardHead('Incident workbench')+empty('No incidents available','Incident exercises appear as lessons are imported.',link('curriculum','Browse curriculum','primary'));
  const cases = Object.values(lessons);
  const choices = cases.map(lesson=>'<option value="'+attr(lesson.moduleId)+'" '+(lesson.moduleId===selected.moduleId?'selected':'')+'>'+h(lesson.moduleId+' · '+index.byId[lesson.moduleId].title)+'</option>').join('');
  return cardHead('Incident workbench','Compare hypotheses against synthetic evidence and save your reasoning.')
    +'<section class="panel"><label>Incident case<select data-case>'+choices+'</select></label></section>'
    +challengeMarkup(selected.incident);
}

export function simulatorPage(lessons) {
  const cards = simulatorCards(lessons);
  return cardHead('Simulator lab')+(cards?'<div class="lab-grid standalone">'+cards+'</div>':empty('No simulator exercises available','Simulator exercises appear as lessons are imported.',link('curriculum','Browse curriculum','primary')));
}
