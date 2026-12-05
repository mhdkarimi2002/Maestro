import { simulators, simulate } from './simulators.mjs';
import simulatorSources from '../content/simulator-sources.json' with {type:'json'};
import { h, attr, icon, link, badge } from './view.mjs';

export function simulatorMarkup(id, initial = {}, title) {
  const model = simulators[id];
  const source = simulatorSources[id];
  const heading = title ? 'h3' : 'h2';
  return '<section class="panel simulator" data-simulator="'+id+'"><header class="section-title"><div class="mini-icon">'+icon(['tcp','dns','topology','transport'].includes(id) ? 'network' : 'terminal')+'</div><div><'+heading+'>'+h(title ?? model.title)+'</'+heading+'><p>'+h(model.description)+'</p></div></header>'
    +'<div class="sim-controls">'+Object.entries(model.controls).map(([key, config]) => '<label>'+h(config.label)+'<select data-config="'+key+'">'+config.options.map(value => '<option'+(value === (initial[key] ?? config.initial) ? ' selected' : '')+'>'+h(value)+'</option>').join('')+'</select></label>').join('')+'</div>'
    +'<p class="model-limit"><strong>Simplified model.</strong> '+h(model.limits)+(source ? ' <a href="'+attr(source[1])+'">'+h(source[0])+'</a>.' : '')+'</p>'
    +'<div data-sim-work></div></section>';
}

export function mountSimulator(section) {
  const modelId = section.dataset.simulator;
  const inputs = [...section.querySelectorAll('[data-config]')];
  const output = section.querySelector('[data-sim-work]');
  let result, progress, selected, response, timer;
  function reset() {
    clearInterval(timer);
    timer = undefined;
    result = simulate(modelId, Object.fromEntries(inputs.map(input => [input.dataset.config, input.value])));
    progress = 0;
    selected = 0;
    response = '';
    draw();
  }
  function draw(focus) {
    const current = result.events[selected];
    const visible = result.events.slice(0, progress);
    const complete = progress === result.events.length;
    const passed = response === result.prediction.answer;
    const buttons = '<div class="button-row"><button data-sim-action="step" '+(!response || complete ? 'disabled' : '')+'>Step</button>'
      +'<button data-sim-action="play" '+(!response || complete ? 'disabled' : '')+'>'+ (timer ? 'Pause' : 'Play')+'</button><button data-sim-action="reset">Reset</button></div>';
    output.innerHTML = '<div class="topology" aria-label="Model topology">'+result.nodes.map((node,i) => (i ? '<span aria-hidden="true" class="wire"></span>' : '')+'<div class="topology-node '+(progress && [current.from,current.to].includes(node) ? 'active' : '')+'">'+icon(i === 0 ? 'terminal' : i === result.nodes.length-1 ? 'box' : 'network')+'<span>'+h(node)+'</span></div>').join('')+'</div>'
      +'<form class="prediction" data-prediction><label>'+h(result.prediction.ask)+'<select name="prediction" required '+(response?'disabled':'')+'><option value="">Choose a prediction</option>'+result.prediction.choices.map(value => '<option '+(value === response ? 'selected' : '')+'>'+h(value)+'</option>').join('')+'</select></label><button class="primary" '+(response?'disabled':'')+'>Submit prediction</button></form>'
      +buttons
      +'<p class="sim-feedback" aria-live="polite">'+(complete ? (passed ? 'Correct. ' : 'Expected '+h(result.prediction.answer)+'. ') + h(result.events.at(-1).detail) : progress ? 'Event '+progress+' of '+result.events.length : response ? 'Prediction recorded. Step through the events to check it.' : 'Make a prediction to start the trace.')+'</p>'
      +(progress ? '<div class="inspector"><div class="trace-table"><table><caption>Event timeline</caption><thead><tr><th scope="col">No.</th><th scope="col">Layer</th><th scope="col">Event</th></tr></thead><tbody>'
      +visible.map((row,i) => '<tr class="'+(selected===i?'selected':'')+'"><td>'+(i+1)+'</td><td>'+h(row.layer)+'</td><td><button class="plain" data-event="'+i+'">'+h(row.summary)+'</button></td></tr>').join('')
      +'</tbody></table></div><div class="event-detail"><h3>'+h(current.summary)+'</h3><p>'+h(current.from)+' → '+h(current.to)+'</p><p>'+h(current.detail)+'</p>'
      +(Object.keys(current.fields).length ? '<details open><summary>Fields</summary><dl>'+Object.entries(current.fields).map(([key,value])=>'<dt>'+h(key)+'</dt><dd>'+h(value)+'</dd>').join('')+'</dl></details>' : '')
      +(current.hex ? '<details><summary>Header hex</summary><pre>'+h(current.hex)+'</pre></details>' : '') +'</div></div>' : '');
    if (focus) {
      const action = output.querySelector(focus);
      (action?.disabled ? output.querySelector('[data-sim-action="reset"]') : action)?.focus();
    }
  }
  function advance(focus) {
    if (progress === result.events.length) return;
    selected = progress++;
    if (progress === result.events.length) {
      clearInterval(timer);
      timer = undefined;
    }
    draw(focus);
  }
  inputs.forEach(input => input.addEventListener('change', reset));
  output.addEventListener('submit', event => {
    event.preventDefault();
    response = new FormData(event.target).get('prediction');
    draw('[data-sim-action="step"]');
  });
  output.addEventListener('click', event => {
    const action = event.target.closest('button');
    if (!action) return;
    if (action.dataset.event !== undefined) {
      selected = Number(action.dataset.event);
      draw('[data-event="'+selected+'"]');
    }
    if (action.dataset.simAction === 'reset') {
      reset();
      output.querySelector('[name="prediction"]').focus();
    }
    if (action.dataset.simAction === 'step') advance('[data-sim-action="step"]');
    if (action.dataset.simAction === 'play') {
      if (timer) { clearInterval(timer); timer = undefined; }
      else timer = setInterval(() => {
        if (!section.isConnected) { clearInterval(timer); timer = undefined; return; }
        advance(output.contains(document.activeElement) && document.activeElement?.dataset.simAction === 'play' ? '[data-sim-action="play"]' : '');
      }, 750);
      draw('[data-sim-action="play"]');
    }
  });
  reset();
}

export function challengeMarkup(incident) {
  return '<section class="panel incident"><div class="section-title"><div class="mini-icon purple">'+icon('target')+'</div><div><h2>Incident workbench</h2><p>Synthetic evidence · choose a hypothesis before viewing the resolution</p></div></div>'
    +'<p>'+h(incident.summary)+'</p><ul class="evidence-list">'+incident.evidence.map(line=>'<li>'+h(line)+'</li>').join('')+'</ul>'
    +'<form data-incident><label>Leading hypothesis<select name="hypothesis" required><option value="">Select a hypothesis</option>'+incident.hypotheses.map((item,i)=>'<option value="'+i+'">'+h(item)+'</option>').join('')+'</select></label>'
    +'<label>What evidence supports your hypothesis?<textarea name="reason" required maxlength="2000" rows="3"></textarea></label><button class="primary">Review diagnosis</button></form>'
    +'<div data-incident-result aria-live="polite"></div></section>';
}

export function availableSimulators(lessons) {
  return new Set(Object.values(lessons).flatMap(lesson=>[lesson.simulator,
    ...Object.values(lesson.components??{}).filter(item=>item.type==='simulation').map(item=>item.model)]));
}

export function simulatorCards(lessons) {
  const available = availableSimulators(lessons);
  const ordered = ['topology','tcp','transport','tls','dns','bytes','cpu','dma','durability','nic','contract','syscall','process','memory','descriptors'];
  ordered.push(...Object.keys(simulators).filter(id=>!ordered.includes(id)));
  const colors = {tls:'purple',dns:'green',cpu:'orange',syscall:'purple',bytes:'green',transport:'green',durability:'orange',process:'purple',memory:'purple'};
  const glyphs = {topology:'network',tcp:'network',transport:'network',tls:'shield',dns:'network',dma:'layers',durability:'box',nic:'network',contract:'terminal',syscall:'terminal',process:'graph',descriptors:'notes'};
  return ordered.filter(id=>available.has(id)).map(id => {
    const sim = simulators[id];
    return link('sim/'+id,'<article class="lab-card"><div class="mini-icon '+(colors[id]??'')+'">'+icon(glyphs[id]??'cpu')+'</div>'+badge(sim.module)+'<h3>'+h(sim.title)+'</h3><p>'+h(sim.description)+'</p><span class="lab-open">Open simulator '+icon('chevron',14)+'</span></article>','lab-link');
  }).join('');
}
