import { h, link, icon } from './view.mjs';
import { simulatorMarkup } from './interactive.mjs';

const list = (items, render=h) => items.map(item=>'<li>'+render(item)+'</li>').join('');
const kinds = {
  architecture: 'Architecture', 'packet-flow': 'Packet flow', 'state-machine': 'State transitions', timeline: 'Timeline',
  comparison: 'Comparison', 'annotated-code': 'Annotated code', terminal: 'Terminal exercise',
  misconception: 'Misconception', prediction: 'Prediction', hints: 'Progressive hints', lab: 'Practical lab', mastery: 'Mastery assessment',
};
const flowTypes = ['architecture','packet-flow','state-machine','timeline'];
const actions = {prediction:'Make a prediction',hints:'Open exercise and hints',lab:'Open lab and evidence',mastery:'Start mastery exercise'};
const glyphs = {architecture:'layers','packet-flow':'network','state-machine':'graph',timeline:'rotate',lab:'terminal',prediction:'target',hints:'notes',mastery:'target'};

function composition(item, lesson) {
  const {type,title} = item;
  if (type==='simulation') return simulatorMarkup(item.model,item.inputs,title);
  const titleMarkup = '<header class="chapter-component-title"><span class="mini-icon" aria-hidden="true">'+icon(glyphs[type]??'book',18)+'</span>'
    +'<div><p>'+h(kinds[type])+'</p><h3>'+h(title)+'</h3></div></header>';
  let body;
  if (flowTypes.includes(type)) {
    body = '<ol class="chapter-flow">'+list(item.steps,step=>'<details><summary>'+h(step.label)+'</summary><p>'+h(step.detail)+'</p></details>')+'</ol>';
  } else if (type==='comparison') {
    body = '<div class="chapter-scroll"><table><caption class="sr">'+h(title)+'</caption><thead><tr>'
      +item.columns.map(column=>'<th scope="col">'+h(column)+'</th>').join('')+'</tr></thead><tbody>'
      +item.rows.map(([heading,...cells])=>'<tr><th scope="row">'+h(heading)+'</th>'+cells.map(cell=>'<td>'+h(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  } else if (type==='annotated-code' || type==='terminal') {
    body = '<pre><code>'+h(item.code)+'</code></pre><ol class="chapter-annotations">'+list(item.notes)+'</ol>';
  } else if (type==='misconception') {
    body = '<p class="chapter-claim">'+h(item.claim)+'</p><details><summary>Test this claim</summary><p>'+h(item.explanation)+'</p></details>';
  } else {
    const target = type==='lab' ? 'lesson/'+lesson.id+'/practice' : 'exercise/'+lesson.moduleId+'/'+item.exercise+'?seed='+(item.seed??0);
    body = '<p>'+h(item.summary)+'</p>'+link(target,actions[type],'button');
  }
  return '<section class="chapter-component chapter-'+h(type)+'">'+titleMarkup+body+'</section>';
}

export function chapterMarkup(lesson, current) {
  const chapters = lesson.sections;
  const showContents = lesson.layout==='textbook';
  const base = 'lesson/'+lesson.id+'/theory?section=';
  const contents = '<nav class="chapter-contents" aria-label="Chapter contents"><h2>In this chapter</h2><ol>'
    +list(chapters,section=>'<a href="#/'+h(base+section.id)+'"'+(section.id===current?' aria-current="location"':'')+'>'+h(section.title)+'</a>')+'</ol></nav>';
  return '<div class="chapter-layout'+(showContents?' has-chapter-index':'')+'">'+(showContents?contents:'')
    +'<article class="panel prose chapter-copy">'+chapters.map(({id,title,parts})=>'<section aria-labelledby="chapter-'+h(id)+'"><h2 tabindex="-1" id="chapter-'+h(id)+'">'+h(title)+'</h2>'
      +parts.map(part=>part.component ? composition(lesson.components[part.component],lesson) : part.html).join('')+'</section>').join('')+'</article></div>';
}
