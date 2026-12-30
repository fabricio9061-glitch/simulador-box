// Tres modelos de ficha con los mismos datos que hoy arma main.js para setPanel (data.js: sacados de una partida de verdad).
{
const fix = s => String(s ?? '').replace(/IMG(\d+)#/g, (_, i) => PICS[i]);
const plain = s => String(s ?? '').replace(/<[^>]+>/g, '');
const pct = v => `${Math.round(v * 100)}%`, num = t => t.num ?? Math.round(t.v * 100);
SHAPE.calma = '<path d="M2 12h5l3-7 4 14 3-7h5"/>';
const svg = (d, c, n = 14) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const need = (t, n, c = t.color) => svg(SHAPE[t.icon] ?? SHAPE.star, c, n);
const AIM = svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/>', 'currentColor', 16), X = svg('<path d="M5 5l14 14M19 5L5 19"/>', 'currentColor', 15);
const bar = t => `<span class="meter"><i style="width:${pct(t.v)};background:${t.color}"></i></span>`;
// En qué cartel va cada sección de hoy. Lo que una criatura no tiene, no sale.
const GROUPS = [['mente', 'Qué piensa', 'Mente', 'piensa', ['peste', 'zombie', 'mutageno', 'piensa', 'animo']], ['como', 'Cómo es', 'Carácter', 'como', ['como', 'fama', 'sabe']], ['cuerpo', 'Su cuerpo', 'Cuerpo', 'fuerza', ['fuerza', 'soldado', 'vida']],
  ['sentidos', 'Qué percibe', 'Sentidos', 'sentidos', ['sentidos']], ['suyos', 'Los suyos', 'Los suyos', 'grupo', ['familia', 'grupo']], ['come', 'Qué come', 'Comida', 'come', ['come']], ['casa', 'Su lugar', 'Lugar', 'casa', ['casa']]];
const secOf = (c, k) => c.secs.find(s => s[0] === k);
const groups = c => GROUPS.map(([k, title, name, icon, L]) => ({ k, title, name, icon: fix(c.secIcon[icon] ?? c.secIcon[L.find(q => secOf(c, q))]), secs: L.map(q => secOf(c, q)).filter(Boolean) })).filter(g => g.secs.length);
const body = (g, S, skipSay) => g.secs.map(([k, name, , html]) => {
  let h = fix(skipSay ? html.replace(/<p class="say">.*?<\/p>/, '') : html);
  if (!S.calm) h = h.replace(/<div class="updown">[\s\S]*$/, '');                                  // qué lo calma: al tocar la barra de los nervios
  if (k === 'vida' && g.secs.length > 1) h = h.replace(/<p class="note">.*?<\/p>/, '');               // la misma nota ya está en «Fuerza»
  return `<div class="sec">${g.secs.length > 1 && k !== g.secs[0][0] ? `<h4 class="bh">${name}</h4>` : ''}${h}</div>`;
}).join('');
const thought = c => { const m = /<p class="say">(.*?)<\/p>/.exec(secOf(c, 'piensa')?.[3] ?? ''); return m ? fix(m[1]).replace(/[«»]/g, '') : ''; };
const tags = c => c.tags.length ? `<div class="tags">${fix(c.tags.join(''))}</div>` : '';
const pic = n => `<img class="pix" src="${n}" alt="">`;
const btns = S => `<div class="bt"><button class="ib" data-follow aria-pressed="${S.follow}" title="Seguir de cerca" aria-label="Seguir de cerca">${AIM}</button><button class="ib" title="Cerrar" aria-label="Cerrar">${X}</button></div>`;
// Un renglón: lo que preocupa, o lo que significa la necesidad que se tocó.
const caption = (c, S) => { const t = c.tiles.find(t => t.k === S.tip); if (t) return `<p class="cap"><b>${t.label} ${num(t)}${t.num ? '' : '%'} · ${t.word}:</b> ${t.means}</p>`;
  const L = c.tiles.filter(t => t.warn || (t.icon !== 'warm' && t.icon !== 'fat' && t.v < .7)).map(t => `<span class="${t.warn ? 'w' : ''}">${t.word}</span>`); return `<p class="cap">${L.length ? `<b>Ahora:</b> ${L.join(' · ')}` : 'Todo en orden'}</p>`; };

const M = {};
M.A = (c, S, cel) => {
  const G = groups(c), at = G.find(g => g.k === S.tab) ?? (cel ? null : G[0]);
  return `<div class="g wood A"><div class="hd"><img class="pic" src="${fix(c.scene)}" alt=""><div><h2>${c.title}</h2><p class="sub">${c.sub}</p></div>${btns(S)}</div>
  <p class="doing">${fix(c.act)}</p>${tags(c)}
  <div class="needs">${c.tiles.map(t => `<button class="nd${t.warn ? ' warn' : ''}${S.tip === t.k ? ' on' : ''}" data-tip="${t.k}" title="${t.label}: ${t.word}">${need(t, 16)}<b>${num(t)}</b>${bar(t)}</button>`).join('')}</div>${caption(c, S)}
  <div class="signs" role="tablist">${G.map(g => `<button role="tab" data-tab="${g.k}" aria-selected="${g === at}" title="${g.title}" aria-label="${g.title}">${pic(g.icon)}</button>`).join('')}</div>
  ${at ? `<div class="pg bodyscroll"><h3>${at.title}</h3>${body(at, S)}</div>` : ''}</div>`;
};
// Escena: nada de la ficha de hoy se pierde. Lo que se siente va en la portada; lo que no tiene cajón propio cae en «Vida».
const DRAWERS = [['mente', 'Qué piensa', 'Mente', ['piensa', 'animo', 'luz', 'notas']], ['como', 'Cómo es', 'Carácter', ['como', 'sabe', 'fama', 'obras', 'arbol', 'curo', 'trofeos']], ['cuerpo', 'Qué tan fuerte es', 'Cuerpo', ['fuerza', 'soldado']], ['sentidos', 'Qué percibe', 'Sentidos', ['sentidos']],
  ['suyos', 'Los suyos', 'Los suyos', ['familia', 'grupo']], ['come', 'Qué come', 'Comida', ['come']], ['casa', 'Su lugar', 'Lugar', ['casa']], ['vida', 'Su vida', 'Vida', ['vida', 'suerte', 'volvio', 'antes']]];
const FRONT = ['peste', 'zombie', 'mutageno'];
const drawers = c => { const known = new Set([...FRONT, ...DRAWERS.flatMap(d => d[3])]), rest = c.secs.map(s => s[0]).filter(k => !known.has(k));
  return DRAWERS.map(([k, title, name, L]) => { const secs = [...L, ...(k === 'vida' ? rest : [])].map(q => secOf(c, q)).filter(Boolean); return { k, title: secs.length === 1 ? secs[0][1] : title, name, secs, icon: secs.length ? fix(c.secIcon[secs[0][0]]) : '' }; }).filter(d => d.secs.length); };
const sheet = d => d.secs.map(([, name, sum, html], i) => { const h = fix(html), t = plain(sum); return `<div class="sec">${d.secs.length > 1 && (i || name !== d.title) ? `<h4 class="bh">${name}</h4>` : ''}${t && !plain(h).includes(t.slice(0, 30)) ? `<p class="lead">${t[0].toUpperCase() + t.slice(1)}</p>` : ''}${h}</div>`; }).join('');
M.B = (c, S, cel) => {
  const G = drawers(c), at = G.find(g => g.k === S.tab);
  if (at) return `<div class="g wood B"><button class="back" data-tab=""><small>‹ Volver</small><span></span>${pic(at.icon)}${at.title}</button><div class="pg bodyscroll">${sheet(at)}</div></div>`;
  const all = fix(secOf(c, 'animo')?.[3] ?? ''), cut = all.indexOf('<div class="updown">'), pole = /<div class="pole nerves">.*?--v:([\d.]+).*?<\/div>/.exec(all), mood = (cut < 0 ? all : all.slice(0, cut)).replace(pole?.[0] ?? '', '').trim();
  // Los nervios, como una necesidad más: lleno es en calma y vacío es muy nervioso, igual que los otros cuadritos.
  const nv = pole ? +pole[1] : 0, fem = /Hembra|Mujer|Niña/.test(c.sub), calm = pole && { k: 'calma', icon: 'calma', label: 'Calma', v: 1 - nv, color: '#a58be0', warn: nv >= .5, word: (w => fem ? w.replace(/o$/, 'a') : w)(nv < .25 ? 'Tranquilo' : nv < .5 ? 'Algo nervioso' : nv < .75 ? 'Nervioso' : 'Muy nervioso'), means: `qué tan en calma está. Baja con los nervios.${cut < 0 ? '' : all.slice(cut)}` };
  // Lo que siente ya está en las etiquetas: el motivo sale al tocarlas (y entero en «Mente»). Nada se dice dos veces.
  const rows = mood.split(/(?=<div class="brow">)/).map(t => t.trim()).filter(Boolean), names = c.tags.map(t => plain(t).trim()), whyOf = n => rows.find(t => plain(t).startsWith(n + ':')), rest = rows.filter(t => !names.some(n => plain(t).startsWith(n + ':')));
  if (calm) calm.means += rest.join('');
  // Cada estado es solo su dibujo; al tocarlo dice cuál es y por qué.
  const icons = names.length ? `<div class="states">${c.tags.map((t, i) => { const own = /src="([^"]+)"/.exec(t), draw = Object.keys(ART).find(q => new RegExp(q, 'i').test(names[i])), tone = /class="tag (\w*)/.exec(t)?.[1] ?? ''; return `<button class="st ${tone}${S.tip === 'tag' + i ? ' on' : ''}" data-tip="tag${i}" title="${names[i]}" aria-label="${names[i]}"><img src="${draw ? bake(ART[draw]) : own ? fix(own[1]) : fix(c.secIcon.animo)}" alt=""></button>`; }).join('')}</div>` : '';
  const pick = /^tag\d/.test(S.tip ?? '') ? +S.tip.slice(3) : -1, hot = c.tiles.find(t => t.word === names[pick]), why = pick < 0 ? null : whyOf(names[pick]) ?? `<b>${names[pick]}${calm?.word === names[pick] ? `:</b> ${rest.map(t => plain(t).trim().replace(/^Ahora: /, '')).join('. ') || calm.means}` : hot ? `:</b> ${hot.means}` : '</b>'}`;
  const T = [...c.tiles, calm].filter(Boolean), say = thought(c), tip = T.find(t => t.k === S.tip);
  const jar = t => `<button class="jar${t.warn ? ' warn' : ''}${tip === t ? ' on' : ''}" data-tip="${t.k}" title="${t.label}: ${t.word}"><i><u style="height:${pct(t.v)};background:${t.color}"></u>${need(t, 19, '#fff8e8')}</i><b>${num(t)}</b></button>`,
    word = t => `<span class="${t.warn ? 'w' : ''}">${t.word === 'Normal' ? `${t.label}: normal` : t.word}</span>`;
  return `<div class="g wood B"><div class="sc"><canvas width="112" height="52" data-scene></canvas>${say ? `<p class="bub">${say}</p>` : ''}${btns(S)}</div>
  <div class="plate"><h2>${c.title}${c.pen ? '<button class="pen" title="Cambiarle el nombre" aria-label="Cambiarle el nombre">' + svg('<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/>', 'currentColor', 13) + '</button>' : ''}</h2><p class="sub">${c.sub}</p></div>
  <div class="in">${fix(c.top ?? '')}<p class="doing">${fix(c.act)}</p>${icons}
  <div class="jars">${T.map(jar).join('')}</div><div class="cap${tip || why ? ' tip' : ''}">${tip ? `<b>${tip.label} ${num(tip)}${tip.num ? '' : '%'} · ${tip.word}:</b> ${tip.means}` : why ? why : T.map(word).join(' · ')}</div>
  ${FRONT.map(k => secOf(c, k)).filter(Boolean).map(s => `<div class="feel"><h4 class="bh">${s[1]}</h4>${fix(s[3])}</div>`).join('')}
  ${cel && !S.more ? '<div class="dr"><button data-more style="height:36px">Ver más ▴</button></div>' : `<div class="dr">${G.map((g, i) => `<button data-tab="${g.k}" style="flex-basis:${i < 4 || G.length === 8 ? 22 : 30}%">${pic(g.icon)}${g.name}</button>`).join('')}</div>`}</div></div>`;
};
M.C = (c, S, cel) => {
  const G = groups(c), at = G.find(g => g.k === S.tab) ?? G[0];
  const who = `<div class="r"><img class="pic" src="${fix(c.scene)}" alt=""><div><h2>${c.title}</h2><p class="sub">${c.sub}</p></div>${cel ? btns(S) : ''}</div><p class="doing">${fix(c.act)}</p>${tags(c)}`;
  const list = c.tiles.map(t => `<button class="${t.warn ? 'warn' : ''}${S.tip === t.k ? ' on' : ''}" data-tip="${t.k}" title="${t.means}">${need(t, 14)}<span>${t.word}</span>${bar(t)}<b>${num(t)}</b></button>`).join('');
  if (cel) return `<div class="g wood C"><div class="car"><section class="who">${who}${thought(c) ? `<p class="say">«${thought(c)}»</p>` : ''}</section><section class="nl">${list}</section>${G.map(g => `<section><h3>${g.title}</h3>${body(g, S)}</section>`).join('')}</div>
    <div class="dots">${[['Quién es', pic(fix(c.scene))], ['Cómo está', need(c.tiles[0], 20)], ...G.map(g => [g.title, pic(g.icon)])].map(([t, i], n) => `<button data-page="${n}" aria-selected="${n === (S.page ?? 0)}" title="${t}" aria-label="${t}">${i}</button>`).join('')}</div></div>`;
  return `<div class="g wood C"><section class="who">${who}</section><section class="nl">${list}</section><section class="det"><div class="tb" role="tablist">${G.map(g => `<button role="tab" data-tab="${g.k}" aria-selected="${g === at}" title="${g.title}" aria-label="${g.title}">${pic(g.icon)}${g === at ? g.title : ''}</button>`).join('')}${btns(S).replace(/<\/?div[^>]*>/g, '')}</div><div class="pg bodyscroll"><div>${body(at, S)}</div></div></section></div>`;
};

// El paisaje de la escena: los colores y las formas de los cuadritos del menú (ui/menu-scenes.js), más ancho.
const LOOK = { desert: ['#a9cbd0', '#e2dcb6', '#cf9f63', '#d9b273', '#ebcb8f', '#b98d52'], savanna: ['#e0b070', '#edcf92', '#b58c4c', '#c79f55', '#dcb86c', '#a37c3f'], farm: ['#9fc6cf', '#c5dccb', '#7ea765', '#6f9a4c', '#8bb35f', '#55803d'] };
const PLACE = { meerkat: 'desert', lion: 'savanna', cow: 'desert', human: 'farm' };
function scene(cv, id, c) {
  const g = cv.getContext('2d'), W = 112, H = 52, k = PLACE[id], [s1, s2, hill, gr, lit, dark] = LOOK[k], F = 34; let s = 7 + id.length * 31;
  const r = () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32, px = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x | 0, y | 0, w, h); };
  px(0, 0, W, H, s1); px(0, 15, W, H, s2); for (let x = 0; x < W; x += 2) px(x, 14, 1, 1, s2);
  for (let i = 0; i < 3; i++) { const x = 8 + i * 38 + r() * 10, y = 7 + r() * 7; px(x, y, 14, 2, '#edf5f2'); px(x + 4, y - 2, 7, 2, '#edf5f2'); px(x + 1, y + 2, 12, 1, '#cfe2e4'); }
  for (let x = 0; x < W; x++) px(x, F - 5 - Math.sin(x / 11 + 1) * 3 - Math.sin(x / 4.3) * 1.2, 1, 12, hill);
  px(0, F, W, H, gr); px(0, F, W, 1, lit);
  if (k === 'desert') for (const [x, h] of [[96, 19], [13, 12]]) { const q = '#6e9159', d = '#55764a'; px(x, F + 2 - h, 3, h, q); px(x + 2, F + 2 - h, 1, h, d); px(x - 4, F - h * .55, 2, 5, q); px(x - 4, F - h * .55 + 4, 4, 2, q); px(x + 5, F - h * .75, 2, 6, q); px(x + 3, F - h * .75 + 5, 4, 2, d); }
  if (k === 'savanna') { px(94, F - 15, 2, 17, '#7a5a36'); px(83, F - 18, 24, 3, '#7d8a45'); px(87, F - 21, 17, 3, '#8f9c50'); px(10, F - 5, 1, 7, '#7a5a36'); px(5, F - 7, 12, 2, '#7d8a45'); }
  if (k === 'farm') { for (let x = 1; x < W; x += 9) px(x, F - 6, 2, 8, '#8d6a42'); px(0, F - 5, W, 1, '#a88050'); px(0, F - 2, W, 1, '#a88050'); }
  for (let i = 0; i < 46; i++) px(r() * W, F + 2 + r() * 16, 2, 1, i % 2 ? lit : dark);
  const im = new Image(); im.onload = () => {
    const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, t.width, t.height).data; let a = 99, b = 99, e = 0, f = 0;
    for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) if (d[(y * t.width + x) * 4 + 3] > 20) { a = Math.min(a, x); e = Math.max(e, x + 1); b = Math.min(b, y); f = Math.max(f, y + 1); }
    const X = Math.round(76 - (e - a) / 2) - a, Y = 43 - f; g.fillStyle = 'rgba(20,14,8,.28)'; g.fillRect(X + a + 1, 42, e - a - 2, 2); g.drawImage(im, X, Y);
  }; im.src = fix(c.body ?? c.img);
}

// Los dibujos que hoy faltan en el juego, con el mismo borde que los demás estados (render/status-icons.js): calor, frío, cría en camino y el aburrido entero.
const ART = { '^con calor': ['....uu......', '...u..u..Y..', '...u..u.YyY.', '...uv.u..Y..', '...uv.u.....', '...uv.u..Y..', '...uv.u.YyY.', '..u.vv.u.Y..', '..uvxvvu....', '..uvvvvu....', '...uvvu.....', '....uu......'],
  '^con fr': ['.....r.....', '..r.rrr.r..', '...r.r.r...', '.r..rrr..r.', 'rrrrrwrrrrr', '.r..rrr..r.', '...r.r.r...', '..r.rrr.r..', '.....r.....'],
  'preñada|embarazada': ['....PP....', '...PppP...', '....PP....', '..YYYYYY..', '...uuuu...', '..uuuuuu..', '..uPPPPu..', '..uPpPPu..', '..uPPPPu..', '..uPPPPu..', '...uuuu...'],
  '^aburrid': ['...........', 'uut.uut.uut', 'uts.uts.uts', 'tss.tss.tss'] };
const INK = { u: '#fbfcf8', t: '#d4dcea', s: '#a3b0ca', v: '#e0483f', x: '#ff9a80', y: '#f8d766', Y: '#e09a30', r: '#8ed0ee', w: '#ffffff', P: '#e887a8', p: '#fbd0e0' }, baked = new Map();
function bake(rows) {
  if (baked.has(rows)) return baked.get(rows);
  const S = 16, W = rows[0].length, c = document.createElement('canvas'), g = c.getContext('2d'), ox = (S - W) >> 1, oy = (S - rows.length) >> 1, at = (x, y) => INK[rows[y]?.[x]], dim = h => `rgb(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) * .42 | 0)})`; c.width = c.height = S;
  for (let y = -1; y <= rows.length; y++) for (let x = -1; x <= W; x++) { const own = at(x, y), near = own ?? at(x, y + 1) ?? at(x + 1, y) ?? at(x - 1, y) ?? at(x, y - 1); if (near) { g.fillStyle = own ?? dim(near); g.fillRect(x + ox, y + oy, 1, 1); } }
  baked.set(rows, c.toDataURL()); return baked.get(rows);
}
window.drawCard = (el, model, id, S, cel) => {
  const c = CARDS[id], old = el.querySelector('.car')?.scrollLeft; el.innerHTML = M[model](c, S, cel);
  const cv = el.querySelector('[data-scene]'); if (cv) scene(cv, id, c);
  const car = el.querySelector('.car'); if (car) { car.scrollLeft = old ?? (S.page ?? 0) * car.clientWidth; car.onscroll = () => { const n = Math.round(car.scrollLeft / car.clientWidth); if (n !== S.page) { S.page = n; el.querySelectorAll('[data-page]').forEach((b, i) => b.setAttribute('aria-selected', i === n)); } }; }
};
window.tapCard = (el, target, S) => {
  const q = s => target.closest(s); let b;
  if (q('[data-follow]')) S.follow = !S.follow;
  else if (q('[data-more]')) S.more = true;
  else if (q('.nerves,[data-calm]')) { S.calm = !S.calm; S.more = true; }
  else if (b = q('[data-tip]')) S.tip = S.tip === b.dataset.tip ? null : b.dataset.tip;
  else if (b = q('[data-page]')) { const car = el.querySelector('.car'); car.scrollTo({ left: b.dataset.page * car.clientWidth, behavior: 'smooth' }); return false; }
  else if (b = q('[data-tab]')) S.tab = S.tab === b.dataset.tab ? '' : b.dataset.tab;
  else return false;
  return true;
};
}
