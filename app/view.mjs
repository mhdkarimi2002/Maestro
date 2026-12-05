const paths = {
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
  book:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zm0 0v15"/>',
  terminal:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  rotate:'<path d="M3 12a9 9 0 1 1 2.5 6.2M3 5v7h7"/>',
  bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>',
  graph:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 8v4m-7 4v-4h14v4"/>',
  notes:'<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h6"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  moon:'<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM8 2v3m8-3v3M8 19v3m8-3v3M2 8h3m-3 8h3m14-8h3m-3 8h3"/>',
  network:'<rect x="9" y="3" width="6" height="6" rx="1"/><path d="M12 9v4m-7 3v-3h14v3"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/>',
  shield:'<path d="M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6z"/><path d="m8 12 3 3 5-6"/>',
  box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10"/>',
  bar:'<path d="M4 20h16M6 16v-4m6 4V7m6 9V3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  play:'<path d="m8 5 12 7-12 7z"/>',
};
export const icon = (name, width = 20) => '<svg aria-hidden="true" width="'+width+'" height="'+width+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name] ?? paths.layers)+'</svg>';
export const h = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
export const attr = h;
export const route = path => '#/' + path;
export const link = (to, text, cls = '') => '<a class="'+cls+'" href="'+attr(route(to))+'">'+text+'</a>';
export const badge = (text, cls = '') => '<span class="badge '+cls+'">'+h(text)+'</span>';
export const moduleLink = id => link('module/'+id,h(id),'code-chip');
export const paragraphs = data => data.map(p => '<p>'+h(p)+'</p>').join('');
export const cardHead = (title, description = '') => '<div class="page-head"><h1>'+h(title)+'</h1>'+(description?'<p>'+h(description)+'</p>':'')+'</div>';
export const empty = (title, description, action = '') => '<div class="empty"><div class="mini-icon">'+icon('notes')+'</div><h2>'+h(title)+'</h2><p>'+h(description)+'</p>'+action+'</div>';
export const stageIcon = {F:'cpu',L:'terminal',N:'network',W:'shield',A:'terminal',D:'box',R:'layers',S:'graph',K:'network',P:'target'};
