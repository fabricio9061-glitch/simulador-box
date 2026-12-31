// El árbol genealógico (Civilizaciones → Árbol genealógico): las familias de la isla, con los vivos y los que ya murieron. Los parentescos los anota world/lineage.js.
// Arriba se elige la familia, en el medio va el árbol (se arrastra y se acerca como el mapa) y abajo quién es el que se tocó.
//
// buildKinTree(ui): ui = { data(), img(id, renglón), how(renglón), rank(renglón), was(id, renglón): mandó y ya no, go(id), onOpen() }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { yearDay } from '../core/calendar.js?v=843';
import { cap } from './card-bits.js?v=843';
import { cardIcon } from './icons-card.js?v=843';
import { familiesOf, kidsOf, matesOf } from '../world/lineage.js?v=843';

const $ = id => document.getElementById(id), W = 70, H = 128, BOX = 78, GAP = 26, FOOT = 46;   // ancho de cada uno, alto de una generación, alto de su cuadro, aire entre dos ramas que no son hermanas, lugar de los botones de abajo
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

// Dónde va cada uno. Devuelve { nodes: [{ e, x, y, kin }], lines: [{ d, to }], w, h }. x: el centro; kin 0: llegó de otra familia.
export function layout(K, root) {
  const kids = kidsOf(K), seen = new Set(), nodes = [], lines = [];
  const plan = e => {
    seen.add(e);
    const mates = matesOf(K, kids, e), row = mates.length > 1 ? [mates[0], e, ...mates.slice(1)] : [e, ...mates], at = row.indexOf(e);
    const sets = [...mates, null].map(o => ({ o, L: (kids.get(e) ?? []).filter(c => (K.p[c].m === e ? K.p[c].d : K.p[c].m) === o || (o === null && !mates.includes(K.p[c].m === e ? K.p[c].d : K.p[c].m))) }));
    for (const s of sets) s.L = s.L.filter(c => !seen.has(c)).map(c => (seen.has(c) ? null : plan(c))).filter(Boolean);   // si los padres son primos, sus hijos cuelgan de uno solo
    const wide = sets.flatMap(s => s.L).reduce((a, c) => a + c.w, 0) + GAP * Math.max(0, sets.filter(s => s.L.length).length - 1);
    return { e, row, at, sets, wide, w: Math.max(row.length * W, wide) };
  };
  const put = (n, left, y) => {
    const mid = left + n.w / 2, x0 = mid - (n.row.length - 1) * W / 2, X = i => x0 + i * W; let x = mid - n.wide / 2, k = 0; const me = X(n.at);
    n.row.forEach((e, i) => { nodes.push({ e, x: X(i), y, kin: e === n.e ? 1 : 0 }); if (e !== n.e) lines.push({ d: `M${Math.min(X(i), i > n.at ? X(i - 1) : X(i)) + 21} ${y + 21}H${(i > n.at ? X(i) : X(i + 1)) - 21}`, pair: 1 }); });
    for (const s of n.sets) {
      if (!s.L.length) continue;
      const i = n.row.indexOf(s.o), from = s.o == null ? me : (X(i) + X(i > n.at ? i - 1 : i + 1)) / 2, top = s.o == null ? y + BOX : y + 21, bar = y + BOX + 14 + (k++ % 4) * 7;
      for (const c of s.L) { const cx = put(c, x, y + H); lines.push({ d: `M${from} ${top}V${bar}H${cx}V${y + H - 3}`, to: c.e }); x += c.w; }
      x += GAP;
    }
    return me;
  };
  const p = plan(root); put(p, 0, 0);
  return { nodes, lines, w: p.w, h: Math.max(...nodes.map(n => n.y)) + BOX };
}
// Los que hay que subir desde alguien hasta el comienzo de esta familia: para marcar el camino.
function pathOf(K, all, e) { const out = new Set(); let gen = [e]; while (gen.length) { const next = []; for (const o of gen) if (!out.has(o) && all.has(o)) { out.add(o); const r = K.p[o]; for (const p of [r.m, r.d]) if (p != null) next.push(p); } gen = next; } return out; }

export function buildKinTree(ui) {
  const box = $('kin'), strip = $('kinFams'), view = $('kinView'), info = $('kinWho');
  let fam = null, sel = null, drawn = '', at = 0, T = null, cam = { x: 0, y: 0, z: 1 }, fams = [], town = null, down = new Map(), moved = false, holding = false, had = null;
  const name = r => (r?.u ? '<span>No se recuerda</span>' : `<span data-nolang>${r.n}${r.x != null ? ' †' : ''}</span>`);
  const title = (K, f) => { const m = f.mates[0], r = K.p[f.root]; return r.u && (m == null || K.p[m].u) ? 'Familia sin nombre' : m == null || K.p[m].u ? `Familia de ${r.n}` : r.u ? `Familia de ${K.p[m].n}` : `Familia de ${r.n} y ${K.p[m].n}`; };
  const face = (K, e) => { const r = K.p[e]; return r.u ? '<i class="nobody">?</i>' : `<img src="${ui.img(e, r)}" alt="">`; };

  function families(K) {
    const L = familiesOf(K); fams = L.sort((a, b) => !!b.alive - !!a.alive || b.gens - a.gens || b.all.size - a.all.size || a.root - b.root);
    const towns = [...new Set(L.flatMap(f => [...f.towns]))].filter(v => K.towns[v]); if (town != null && !towns.includes(town)) town = null;
    return { towns, L: town == null ? fams : fams.filter(f => f.towns.has(town)) };
  }
  const has = (f, e) => f.all.has(e) || f.mates.includes(e);
  // La familia donde se lo ve por ser hijo de alguien; si no nació acá, la que empezó, o la de su pareja.
  const homeOf = (K, e) => fams.find(f => f === cur() && f.all.has(e)) ?? fams.find(f => f.all.has(e)) ?? fams.find(f => [...f.all].some(o => K.p[o].w?.includes(e)));
  const cur = () => fams.find(f => f.root === fam);

  function draw(force = false) {
    if (box.hidden) return;
    const now = performance.now(); if (!force && (holding || now - at < 1500)) return; at = now;
    const K = ui.data(), P = Object.entries(K.p), key = [fam, sel, town, P.length, P.reduce((a, [, r]) => a + (r.x != null ? 1 : 0) * 1000003 + (r.w?.length ?? 0) * 31 + (r.r ?? '').length * 7 + (r.st ?? '').length * 53 + r.n?.length, 0), P.map(([, r]) => r.v).join('')].join('|');
    if (key === drawn && !force) return; drawn = key;
    const { towns, L } = families(K), scroll = strip.querySelector('.kfams')?.scrollLeft ?? 0;
    if (!L.length) { strip.innerHTML = ''; info.innerHTML = ''; T = null; view.innerHTML = '<p class="knone">Todavía no hay familias. Soltá aldeanos desde Vida: acá van a quedar sus parejas, sus hijos y los que ya no estén.</p>'; return; }
    if (!L.some(f => f.root === fam)) { fam = L[0].root; sel = null; }
    const f = cur();
    strip.innerHTML = (towns.length > 1 ? `<div class="chart-chips" role="group" aria-label="De qué pueblo">${[[null, 'Todos'], ...towns.map(v => [v, K.towns[v][0], K.towns[v][1]])].map(([v, n, c]) => `<button data-town="${v ?? ''}" aria-pressed="${v === town}">${c ? `<i class="swatch" style="background:${c}"></i>` : ''}${n}</button>`).join('')}</div>` : '')
      + `<div class="kfams" role="group" aria-label="Elegir una familia">${L.map(q => `<button data-fam="${q.root}" aria-pressed="${q === f}"><span class="two">${[q.root, ...q.mates.slice(0, 1)].map(e => face(K, e)).join('')}</span><span><b>${title(K, q)}</b><small>${q.rank === 'king' ? `<img class="pix" src="${cardIcon('crown')}" alt="Dio reyes" title="Dio reyes">` : ''}${q.alive ? many(q.alive, 'vivo', 'vivos') : 'Ya no queda nadie'} · ${many(q.gens, 'generación', 'generaciones')}</small></span></button>`).join('')}</div>`;
    const row = strip.querySelector('.kfams'), mine = row.querySelector('[aria-pressed="true"]'); row.scrollLeft = scroll;
    const old = T?.root; if (old !== fam && (mine.offsetLeft < row.scrollLeft || mine.offsetLeft + mine.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollLeft = mine.offsetLeft - 20; T = { root: fam, ...layout(K, fam) };
    const way = sel != null && f.all.has(sel) ? pathOf(K, f.all, sel) : new Set();
    view.innerHTML = `<div class="kworld" style="width:${T.w}px;height:${T.h}px"><svg width="${T.w}" height="${T.h}" aria-hidden="true">${[...T.lines].sort((a, b) => way.has(a.to) - way.has(b.to)).map(l => `<path d="${l.d}" class="${l.pair ? 'pair' : way.has(l.to) ? 'way' : ''}"/>`).join('')}</svg>${T.nodes.map(n => { const r = K.p[n.e]; return `<button class="kn${r.x != null || r.u ? ' gone' : ''}${f.all.has(n.e) ? '' : ' wed'}${n.e === sel ? ' on' : ''}${way.has(n.e) ? ' way' : ''}" data-e="${n.e}" style="left:${n.x - W / 2}px;top:${n.y}px">${face(K, n.e)}${r.r === 'king' && ui.was(n.e, r) ? `<img class="kr" src="${cardIcon('crown')}" alt="">` : ''}${name(r)}</button>`; }).join('')}</div>`;
    box.style.setProperty('--tree', `${Math.round(Math.max(170, ((Math.max(...L.map(q => q.gens)) - 1) * H + BOX) * 1.5 + 24) + FOOT)}px`);   // el alto que pide la familia con más generaciones: con pocas, no queda un hueco vacío
    if (old !== fam) frame(); else place();
    person(K);
  }
  // Quién es el que se tocó: de dónde viene, qué fue, cuándo vivió, y los suyos para seguir por ahí.
  function person(K) {
    const r = sel != null ? K.p[sel] : null;
    if (!r) { info.innerHTML = '<p class="note">Tocá a alguien para saber quién fue. Con borde de puntos, los que llegaron de otra familia.</p>'; return; }
    const btn = e => `<button class="kin${K.p[e].x != null || K.p[e].u ? ' gone' : ''}" data-e="${e}">${face(K, e)}${name(K.p[e])}</button>`, group = (label, L) => (L.length ? `<div class="gen"><span class="lbl">${label}</span>${L.map(btn).join('')}</div>` : '');
    const kids = kidsOf(K), age = Math.max(0, Math.floor(((r.x ?? K.now) - r.b) / TPD)), days = many(age, 'día', 'días');
    const facts = r.u ? ['Murió hace mucho, y nadie anotó quién era'] : [r.r ? `${r.x == null ? '' : 'Fue '}${ui.rank(r)}` : '', K.towns[r.v]?.[0] ?? '', r.x == null ? `Tiene ${days}` : `Vivió ${days}`, r.x == null ? '' : `${cap(ui.how(r))} (${yearDay(r.x)})`, r.o ? 'Volvió de la muerte' : ''].filter(Boolean);
    info.innerHTML = `<div class="kwho">${face(K, sel)}<div><h3>${name(r)}</h3><p>${facts.map(t => `<span>${cap(t)}</span>`).join(' · ')}</p></div>${r.x == null && !r.u ? `<button class="btn" data-go="${sel}">Ir a verl${r.f ? 'a' : 'o'}</button>` : ''}</div>`
      + `<div class="kkin">${group('Padres', [r.m, r.d].filter(e => e != null && K.p[e]))}${group('Pareja', matesOf(K, kids, sel))}${group('Hijos', kids.get(sel) ?? [])}</div>`;
  }

  // ---- mover y acercar ----
  const place = () => { const el = view.firstElementChild; if (el && T) el.style.transform = `translate(${Math.round(cam.x)}px,${Math.round(cam.y)}px) scale(${cam.z})`; };
  const hold = () => { if (!T) return; const w = view.clientWidth, h = view.clientHeight, m = 60; cam.x = Math.min(w - m, Math.max(m - T.w * cam.z, cam.x)); cam.y = Math.min(h - m, Math.max(m - T.h * cam.z, cam.y)); place(); };
  function frame() {                                                       // entera si entra; si es muy grande, desde el comienzo o desde el elegido
    if (!T) return; const w = view.clientWidth, h = view.clientHeight - FOOT, z = Math.min(1.5, (w - 24) / T.w, (h - 24) / T.h);
    cam.z = Math.max(0.7, z); const n = T.nodes.find(q => q.e === (sel ?? T.root)) ?? T.nodes[0];
    cam.x = T.w * cam.z <= w ? (w - T.w * cam.z) / 2 : w / 2 - n.x * cam.z; cam.y = T.h * cam.z <= h ? (h - T.h * cam.z) / 2 : sel == null ? 14 : h / 2 - (n.y + BOX / 2) * cam.z; hold();
  }
  function show(e) { const n = T?.nodes.find(q => q.e === e); if (!n) return; const X = n.x * cam.z + cam.x, Y = (n.y + BOX / 2) * cam.z + cam.y; if (X < 40 || Y < 50 || X > view.clientWidth - 40 || Y > view.clientHeight - FOOT - 40) { cam.x += view.clientWidth / 2 - X; cam.y += view.clientHeight / 2 - Y; hold(); } }
  const zoom = (k, x = view.clientWidth / 2, y = view.clientHeight / 2) => { const z = Math.min(2, Math.max(0.25, cam.z * k)); cam.x = x - (x - cam.x) * z / cam.z; cam.y = y - (y - cam.y) * z / cam.z; cam.z = z; hold(); };
  const spot = ev => { const b = view.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  view.addEventListener('pointerdown', ev => { if (!down.size) moved = false; holding = true; down.set(ev.pointerId, spot(ev)); had = down.size === 1 ? ev.target.closest('[data-e]')?.dataset.e : null; view.setPointerCapture(ev.pointerId); });
  view.addEventListener('pointermove', ev => {
    const was = down.get(ev.pointerId); if (!was) return; const p = spot(ev);
    if (down.size === 1) { if (!moved && Math.hypot(p[0] - was[0], p[1] - was[1]) < 6) return; moved = true; cam.x += p[0] - was[0]; cam.y += p[1] - was[1]; hold(); }
    else { moved = true; const o = [...down].find(([id]) => id !== ev.pointerId)[1], a = Math.hypot(was[0] - o[0], was[1] - o[1]), b = Math.hypot(p[0] - o[0], p[1] - o[1]); if (a > 1) zoom(b / a, (p[0] + o[0]) / 2, (p[1] + o[1]) / 2); }
    down.set(ev.pointerId, p);
  });
  const up = (ev, tap) => { if (!down.delete(ev.pointerId)) return; if (down.size) return; holding = false; if (tap && !moved && had != null) pick(+had); };
  view.addEventListener('pointerup', ev => up(ev, true)); view.addEventListener('pointercancel', ev => up(ev, false));
  view.addEventListener('wheel', ev => { ev.preventDefault(); zoom(Math.exp(-ev.deltaY * 0.0015), ...spot(ev)); }, { passive: false });
  view.addEventListener('click', ev => { if (ev.detail === 0) { const b = ev.target.closest('[data-e]'); if (b) pick(+b.dataset.e); } });   // con el teclado
  new ResizeObserver(() => { if (!box.hidden) hold(); }).observe(view);

  // Elegir a alguien: si no está en este árbol, se pasa al de su familia.
  function pick(e) {
    const K = ui.data(); if (!K.p[e]) return; sel = e; families(K);
    if (!T || !T.nodes.some(n => n.e === e) || !cur()) { const f = homeOf(K, e); if (f) { fam = f.root; if (town != null && !f.towns.has(town)) town = null; } }
    draw(true); show(e);
  }
  box.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || view.contains(b)) return;
    if (b.dataset.fam) { fam = +b.dataset.fam; sel = null; draw(true); }
    else if (b.dataset.town != null) { town = b.dataset.town === '' ? null : +b.dataset.town; draw(true); strip.querySelector('.kfams').scrollLeft = 0; }
    else if (b.dataset.e) pick(+b.dataset.e);
    else if (b.dataset.go) { api.close(); ui.go(+b.dataset.go); }
    else if (b.dataset.zoom) { if (b.dataset.zoom === 'fit') { sel = null; draw(true); frame(); if (T) { const z = Math.min(1.5, (view.clientWidth - 24) / T.w, (view.clientHeight - FOOT - 24) / T.h); cam.z = Math.max(0.25, z); cam.x = (view.clientWidth - T.w * cam.z) / 2; cam.y = (view.clientHeight - FOOT - T.h * cam.z) / 2; hold(); } } else zoom(b.dataset.zoom === 'in' ? 1.3 : 1 / 1.3); }
  });
  const api = {
    get isOpen() { return !box.hidden; }, draw,
    open(e = null) { ui.onOpen(); box.hidden = false; town = null; T = null; if (e != null) { fam = null; pick(e); } else { sel = null; draw(true); } },
    close() { box.hidden = true; down.clear(); holding = false; },
    reset() { fam = sel = town = T = null; drawn = ''; api.close(); },
  };
  return api;
}
