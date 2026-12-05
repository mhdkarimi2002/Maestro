import stagePracticals from '../content/stage-practicals.json' with {type:'json'};
import { h, link, cardHead, badge, empty } from './view.mjs';
import { simulatorMarkup } from './interactive.mjs';
import { simulators } from './simulators.mjs';
import { byModule, conceptHistory, cumulative, dimensions, exercises, formats, hintLabels, hintText, hintUsed, instance, isManual, journalKinds, masteryFor, normalSeed, sequenceFormats, studyPlan } from './study.mjs';

const list = (items, render=h) => '<ul>'+items.map(item=>'<li>'+render(item)+'</li>').join('')+'</ul>';
const date = value => new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(value);
export const exerciseRoute = (item, seed=0) => 'exercise/'+item.key+'?seed='+normalSeed(seed);
const itemLink = (item, seed, label=item.prompt) => link(exerciseRoute(item,seed),h(label));
const option = (value,label,selected=false) => '<option value="'+h(value)+'" '+(selected?'selected':'')+'>'+h(label)+'</option>';

export function pedagogyPanel(context, lesson) {
  const {moduleId,id,sections,lab,sources,rubric,incident} = lesson;
  const items = byModule(moduleId);
  const modes = new Map([
    ['Mechanism and worked example',['Read '+sections[0].title+'. Identify the input, the mechanism and the output. Explain why the output follows, then change one assumption.', 'lesson/'+id+'/theory','Read theory']],
    ['Teach back and map',['From memory, draw the components as boxes and label the arrows with what moves or changes. Then explain the map aloud, using the prerequisite question as your starting point.',exerciseRoute(exercises[moduleId+'/teach-back']),'Start teach-back']],
    ['Predict, observe and explain',[lesson.diagnostic,exerciseRoute(exercises[moduleId+'/predict']),'Predict a seeded result']],
    ['Guided to independent practice',[lab.task,'lesson/'+id+'/practice','Open the lab']],
    ['Diagnose from evidence',[incident.summary,exerciseRoute(exercises[moduleId+'/incident']),'Investigate the incident']],
    ['Transfer and design',[rubric.at(-1),exerciseRoute(exercises[moduleId+'/recall-transfer']),'Try a transfer question']],
    ['Read a primary source',['Find '+sources[0].section+' in '+sources[0].title+'. Identify one guarantee and one detail the source leaves to an implementation.', 'lesson/'+id+'/theory','Open lesson sources']],
    ['Integrated project',['Apply this mechanism in the stage practical. Record the initial state, one fault, the evidence that isolated it and the verification after repair.','curriculum/'+moduleId[0],'Open stage work']],
    ['Reflect and record',['Write what you predicted, the evidence that changed your mind, and one question to retrieve later. Give the entry a concept tag.', 'journal?module='+moduleId,'Open engineering journal']],
  ]);
  if (!Object.hasOwn(stagePracticals,moduleId[0])) modes.delete('Integrated project');
  const gates = context.studyGraph[moduleId+'/module'].requires;
  const concepts = Object.entries(context.studyGraph).filter(([id,node])=>node.module===moduleId && id!==moduleId+'/module');
  return '<section class="panel prose"><h2>Study workflow</h2>'+[...modes].map(([title,[prompt,href,label]])=>'<details><summary>'+h(title)+'</summary><p>'+h(prompt)+'</p><p>'+link(href,label)+'</p></details>').join('')
    +'</section><section class="panel prose"><h2>Concept map</h2>'
    +(gates.length?'<p>Module prerequisites</p>'+list(gates,key=>link('module/'+context.studyGraph[key].module,h(context.studyGraph[key].title))):'<p>First module in the curriculum.</p>')
    +'<details><summary>Concepts and dependency arrows</summary>'+list(concepts,([,node])=>h(node.requires.map(key=>context.studyGraph[key].title).join(' + ')+' → '+node.title))+'</details></section>'
    +'<section class="panel"><h2>Exercise bank</h2>'+list(items,item=>itemLink(item,0)+' <span class="muted">· '+h(formats[item.format])+'</span>')+'</section>';
}

export function evidencePanel(study, module) {
  const status = masteryFor(study,module);
  return '<section class="panel"><h2>Skill evidence</h2><p>Each dimension shows the strongest evidence recorded in the exercise engine. The curriculum gate uses the practical and module requirements below.</p><dl class="study-evidence">'
    +Object.keys(dimensions).map(id=>'<div><dt>'+h(dimensions[id])+'</dt><dd>'+h(status[id])+'</dd></div>').join('')+'</dl></section>';
}

export function studyPage(context, params) {
  const {index,data,state,studyGraph} = context;
  const {minutes,priority} = state.study.settings;
  const rows = studyPlan(index,data,state,studyGraph,Date.now());
  const stage = data.stages.find(stage=>stage.id===params.stage) ?? data.stages[0];
  const seed = normalSeed(params.seed);
  const cumulativeItems = cumulative(index,stage.id,seed);
  const attempts = state.study.attempts;
  const progress = cumulativeItems.map(item=>attempts.findLast(a=>a.key===item.key && a.seed===seed));
  const result = progress.filter(Boolean);
  const checks = byModule('D01').concat(byModule('K01')).filter(item=>item.contract?.fixtureOnly);
  return cardHead('Study planner','Put available study time toward prerequisite work, due reviews and deliberate practice.')
    +'<section class="panel"><h2>Study session</h2><form data-study-plan><div class="study-fields"><label>Available minutes<input type="number" name="minutes" min="5" max="180" required value="'+minutes+'"></label><label>Learning priority<select name="priority">'
    +[['balanced','Balanced'],['practical','Practical work'],['retention','Retention']].map(([id,title])=>option(id,title,priority===id)).join('')+'</select></label></div><button class="primary">Build study plan</button></form>'
    +(rows.length?'<ol class="study-plan">'+rows.map(row=>'<li><strong>'+(row.item?itemLink(row.item,row.seed):link(row.href,h(row.title)))+'</strong><p>'+h(row.reason)+' · '+row.minutes+' min</p></li>').join('')+'</ol>':'<p class="muted">No scheduled work fits this session. Try a cumulative check or open an authored lesson.</p>')+'</section>'
    +'<section class="panel"><h2>Cumulative assessment</h2><p>One seeded question per available module. Use a stage you have studied.</p><form data-study-cumulative><div class="study-fields"><div><label for="cumulative-stage">Stage</label><select name="stage" id="cumulative-stage">'+data.stages.map(current=>option(current.id,current.id+' · '+current.title,stage.id===current.id)).join('')+'</select></div>'
    +'<label>Assessment seed<input type="number" name="seed" min="0" max="4294967295" required value="'+seed+'"></label></div><button>Load assessment</button></form>'
    +(cumulativeItems.length?'<p>'+result.length+' of '+cumulativeItems.length+' answered · '+result.filter(a=>a.passed && a.hint===0).length+' correct without hints</p>'
      +'<ol class="study-plan">'+cumulativeItems.map((item,i)=>'<li>'+itemLink(item,seed,item.module+' · Question '+(i+1))+(progress[i]?' <span class="muted">· '+(progress[i].passed?'correct':'review')+'</span>':'')+'</li>').join('')+'</ol>'
      :'<p class="muted">Cumulative questions for this stage are planned.</p>')+'</section>'
    +(checks.length?'<section class="panel"><h2>Validation fixture previews</h2><p>Practice reading selected API fields using synthetic observations.</p>'+list(checks,item=>itemLink(item,0,item.contract.title))+'</section>':'');
}

function answerFields(item) {
  if (sequenceFormats.includes(item.format)) {
    const labels = item.left ?? item.expected.map((_,i)=>'Position '+(i+1));
    return labels.map((label,i)=>'<label>'+h(label)+'<select name="slot'+i+'" required><option value="">Select an item</option>'+item.choices.map(choice=>option(choice.value,choice.label)).join('')+'</select></label>').join('');
  }
  if (item.choices) return '<fieldset><legend>'+ (item.format==='multiple-selection'?'Select every correct statement':'Choose one answer')+'</legend>'+item.choices.map(({label,value})=>
    '<label class="choice"><input type="'+(item.format==='multiple-selection'?'checkbox':'radio')+'" name="answer" '+(item.format==='multiple-selection'?'':'required')+' value="'+value+'"> '+h(label)+'</label>').join('')+'</fieldset>';
  if (isManual(item)) return '<label>Your explanation<textarea name="answer" required maxlength="4000" rows="5"></textarea></label>';
  if (item.contract) return '<label>Observation JSON<textarea name="answer" required maxlength="16000" rows="8"></textarea></label>';
  return '<label>Your answer<input name="answer" maxlength="400" required autocomplete="off"></label>';
}

function hintList(item, level) {
  return level===0?'':list(hintLabels.slice(1,level+1),(label)=>'<strong>'+h(label)+'</strong><p>'+h(hintLabels.indexOf(label)===6 && !item.contract && !isManual(item) ? expected(item)+'. '+item.solution : hintText(item,hintLabels.indexOf(label)))+'</p>');
}

export function hintPanel(item, level) {
  return '<p>Highest hint level for this seed · '+level+' / 6</p>'+hintList(item,level)
    +(level<6?'<button type="button" data-study-hint>Reveal '+h(hintLabels[level+1].toLowerCase())+'</button>':'');
}

export function exercisePage(context, item, params) {
  const seed = normalSeed(params.seed);
  const exercise = instance(item,seed);
  const {contract,observations,parameters,sources} = exercise;
  const title = contract?.title ?? formats[item.format];
  const module = context.index.byId[item.module];
  const previous = context.state.study.attempts.findLast(attempt=>attempt.key===item.key && attempt.seed===seed);
  const links = link('module/'+module.id,h(module.id+' · '+module.title))+' · '+link('study','Study planner')
    +(context.lessons[module.id]?' · '+link('lesson/'+context.lessons[module.id].id+'/study','Lesson exercises'):'');
  return cardHead(title)+'<div class="breadcrumb">'+links+'</div><div class="reading">'
    +'<section class="panel prose">'+badge(context.studyGraph[item.concept].title)+' '+badge(dimensions[item.dimension])+'<h2>'+h(exercise.prompt)+'</h2>'
    +(exercise.evidence?'<h3>Available observations</h3>'+list(exercise.evidence):'')
    +(parameters?'<h3>Scenario inputs</h3>'+list(Object.entries(parameters),([id,value])=>h(simulators[item.simulator].controls[id].label+' · '+value)):'')
    +(contract?labContract(contract):'')+sourceList(sources)
    +'<form data-study-answer="'+h(item.key)+'" data-seed="'+seed+'">'+answerFields(exercise)
    +'<label>Confidence before feedback<select name="confidence" required><option value="">Choose a rating</option>'+['Guessing','Low','Moderate','High','Very high'].map((label,i)=>option(i+1,(i+1)+' · '+label)).join('')+'</select></label>'
    +'<button class="primary">'+(isManual(exercise)?'Compare with rubric':'Check exercise')+'</button></form><div data-study-result aria-live="polite"></div>'
    +(previous?'<p class="muted">Previous attempt for this seed · '+h(date(previous.at))+' · '+(previous.passed?'criteria met':'needs practice')+' · hint level '+previous.hint+'</p>':'')+'</section>'
    +'<section class="panel prose"><h2>Hints</h2><div data-hint-panel aria-live="polite">'+hintPanel(exercise,hintUsed(context.state.study,item.key,seed))+'</div></section>'
    +'<section class="panel"><h2>Reproduce this exercise</h2><form data-study-seed="'+h(item.key)+'"><label>Exercise seed<input type="number" name="seed" min="0" max="4294967295" value="'+seed+'" required></label><button>Load seed</button></form></section>'
    +(observations?'<details class="panel" data-model-explore hidden><summary>Explore other inputs and test a predicted change</summary>'+simulatorMarkup(item.simulator)+'</details>':'')+'</div>';
}

function sourceList(sources) {
  if (!sources?.length) return '';
  return '<h3>References</h3>'+list(sources,([label,url])=>'<a href="'+h(url)+'">'+h(label)+'</a>');
}

function labContract(contract) {
  return '<h3>Prerequisites</h3><p>'+h(contract.prerequisites)+'</p><h3>Initial state</h3><p>'+h(contract.initial)+'</p><h3>Safety constraints</h3><p>'+h(contract.safety)+'</p>'
    +'<h3>Acceptance criteria</h3>'+list(contract.checks,check=>h(check.path.join('.')+' must equal '+JSON.stringify(check.expected)))
    +'<details><summary>'+ (contract.fixtureOnly?'Read-only capture reference':'Capture observations')+'</summary><pre><code>'+h(contract.capture)+'</code></pre>'
    +(contract.fixture??[]).map(file=>'<p><a download href="/fixtures/'+h(file)+'">'+h(file)+'</a></p>').join('')+'</details>'
    +'<details><summary>'+ (contract.fixtureOnly?'Synthetic observation record':'Example of a passing observation record')+'</summary><pre>'+h(JSON.stringify(contract.example,null,2))+'</pre></details>'
    +'<h3>Cleanup</h3><p>'+h(contract.cleanup)+'</p>'+sourceList(contract.sources);
}

function expected(item) {
  const names = values=>values.map(value=>item.choices.find(choice=>choice.value===value)?.label);
  if (!item.choices) return item.expected?.[0];
  if (typeof item.expected==='number') return names([item.expected])[0];
  const ordered = names(item.expected);
  return item.left ? ordered.map((label,i)=>item.left[i]+' → '+label).join(' · ') : ordered.join(' · ');
}

export function objectiveFeedback(item, result, attempt) {
  const labels = {fixture:'Synthetic fixture check','submitted-state':'Submitted-state check',simulation:'Simulation assertion',automatic:'Deterministic answer check'};
  return '<div class="callout"><strong>'+h(result.passed?'Criteria met':'Review the result')+'</strong><p>'+h(labels[result.provenance])+' · confidence '+attempt.confidence+'/5 · hint level '+attempt.hint+'</p>'
    +(result.checks?list(result.checks,check=>h(check.field+' · '+(check.passed?'matched':'check failed'))):'<p>'+h(expected(item))+'</p>')
    +'<p>'+h(item.solution)+'</p>'
    +(result.passed && attempt.confidence<=2?'<p>Which observation would help you trust this result next time?</p>':'')
    +(!result.passed && item.misconception?'<p>Revisit '+h(item.misconception.replaceAll('-',' '))+(attempt.confidence>=4?' and identify why the incorrect prediction felt convincing.':'.')+'</p>':'')
    +(item.observations?'<h3>Observed trace</h3><ol>'+item.observations.map(event=>'<li><strong>'+h(event.summary)+'</strong> '+h(event.detail)+'</li>').join('')+'</ol><p>Explain where your predicted chain agreed with the trace and where it diverged.</p>':'')
    +(attempt.practice?'<p>Early practice recorded. The next spaced review can provide fresh evidence.</p>':'')+(item.followup?'<p>'+h(item.followup)+'</p>':'')+'</div>';
}

export function manualFeedback(item, response, concept) {
  return '<div class="callout"><h3>Reference answer</h3><p>'+h(item.solution)+'</p><details><summary>Your explanation</summary><p>'+h(response)+'</p></details>'
    +'<p>Find the mechanism, its observable consequences, and limits in your answer. Common mistakes include describing the outcome without a cause, or applying the result beyond its assumptions.</p>'
    +'<p>Expected lesson concept · '+h(concept)+'</p>'
    +'<p>'+h(item.followup)+'</p><fieldset><legend>Self-assessment checklist</legend>'+item.rubric.map((criterion,i)=>'<label class="choice"><input type="checkbox" data-study-rubric value="'+i+'"> '+h(criterion)+'</label>').join('')+'</fieldset>'
    +'<div class="button-row"><button type="button" data-study-self="pass">Save self-assessment</button><button type="button" data-study-self="retry">Record needs practice</button></div></div>';
}

export function journalPage(context, params) {
  const {studyGraph,state} = context;
  const entries = state.study.journal;
  const concepts = Object.entries(studyGraph).map(([id,node])=>option(id,node.module+' · '+node.title,params.module+'/module'===id)).join('');
  return cardHead('Engineering journal','Connect work, incidents and knowledge gaps to the curriculum using sanitized examples.')
    +'<section class="panel"><h2>Record an entry</h2><form data-study-journal>'
    +'<div class="study-fields"><label>Entry type<select name="kind">'+journalKinds.map(kind=>option(kind,kind)).join('')+'</select></label><label>Title<input name="title" required maxlength="120"></label></div>'
    +'<label>Curriculum concepts<select name="concepts" multiple size="6" required>'+concepts+'</select></label><p class="muted">Choose one or more concepts using your platform’s multi-select keys.</p>'
    +'<label>Notes<textarea name="note" required rows="5" maxlength="8000"></textarea></label><label>Follow-up task or recall question<textarea name="followup" rows="2" maxlength="2000"></textarea></label>'
    +'<button class="primary">Save journal entry</button></form></section>'
    +'<section class="panel"><h2>Entries</h2><div class="button-row"><button type="button" data-download="markdown">Export portfolio Markdown</button></div>'
    +(entries.length?[...entries].reverse().map(entry=>'<article class="saved-entry"><h3>'+h(entry.title)+'</h3><p>'+h(entry.kind)+' · '+h(date(entry.at))+'</p><p>'+entry.concepts.map(id=>link('module/'+studyGraph[id].module,h(studyGraph[id].title),'code-chip')).join(' ')+'</p><pre>'+h(entry.note)+'</pre>'
      +(entry.followup?'<p><strong>Follow-up</strong> '+h(entry.followup)+'</p>':'')+'</article>').join(''):'<p class="muted">Your entries will appear here.</p>')+'</section>';
}

export function adaptiveQueue(study) {
  const now = Date.now();
  const scheduled = Object.values(conceptHistory(study)).flatMap(record=>Object.values(record.reviews)).sort((a,b)=>a.due-b.due);
  if (!scheduled.length) return '';
  return '<section class="panel"><h2>Adaptive reviews</h2>'+list(scheduled,entry=>itemLink(exercises[entry.key],entry.seed)+' · '+h(entry.due<=now?'Due':date(entry.due)))+'</section>';
}

export const invalidExercise = () => empty('Exercise unavailable','Choose an exercise from an authored lesson.',link('curriculum','Browse curriculum','primary'));
