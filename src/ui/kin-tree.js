// El árbol genealógico (Civilizaciones → Árbol genealógico): las familias de la isla, con los vivos y los que ya murieron. Los parentescos los anota world/lineage.js.
// A la izquierda se busca y se elige la familia (en el celular, con el botón «Familias»); al lado va el árbol, tan alto como pide esa familia (se arrastra y se acerca como el mapa), y abajo quién es el que se tocó (v855).
//
// buildKinTree(ui): ui = { data(), img(id, renglón), how(renglón), rank(renglón), was(id, renglón): mandó y ya no, go(id), job(id): su oficio de ahora, onOpen() }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { yearDay } from '../core/calendar.js?v=929';
import { cap } from './card-bits.js?v=929';
import { chev } from './card.js?v=929';
import { cardIcon } from './icons-card.js?v=929';
import { landIcon } from './icons-land.js?v=929';
import { familiesOf, kidsOf, matesOf } from '../world/lineage.js?v=929';

const $ = id => document.getElementById(id), W = 98, H = 122, BOX = 80, HALF = 28, GAP = 26, AIR = 34, BIG = 1.16;   // ancho de cada uno, alto de una generación, alto de su cuadro, medio retrato, aire entre dos ramas que no son hermanas, margen del dibujo, lo más grande que se ve sola
const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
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
    n.row.forEach((e, i) => { nodes.push({ e, x: X(i), y, kin: e === n.e ? 1 : 0 }); if (e !== n.e) lines.push({ d: `M${Math.min(X(i), i > n.at ? X(i - 1) : X(i)) + HALF} ${y + HALF}H${(i > n.at ? X(i) : X(i + 1)) - HALF}`, pair: 1 }); });
    for (const s of n.sets) {
      if (!s.L.length) continue;
      const i = n.row.indexOf(s.o), from = s.o == null ? me : (X(i) + X(i > n.at ? i - 1 : i + 1)) / 2, top = s.o == null ? y + BOX : y + HALF, bar = y + BOX + 9 + (k++ % 4) * 6;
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
  const box = $('kin'), strip = $('kinFams'), chips = $('kinTowns'), find = $('kinFind'), label = $('kinName'), view = $('kinView'), info = $('kinWho');
  let fam = null, sel = null, drawn = '', at = 0, T = null, cam = { x: 0, y: 0, z: 1 }, fams = [], town = null, down = new Map(), moved = false, holding = false, had = null, free = false, hunt = '';
  $('kinIcon').src = landIcon('kin');
  const name = r => (r?.u ? '<span>No se recuerda</span>' : `<span data-nolang>${r.n}${r.x != null ? ' †' : ''}</span>`);
  const title = (K, f) => { const m = f.mates[0], r = K.p[f.root]; return r.u && (m == null || K.p[m].u) ? 'Familia sin nombre' : m == null || K.p[m].u ? `${r.n}` : r.u ? `${K.p[m].n}` : `${r.n} y ${K.p[m].n}`; };
  const face = (K, e) => { const r = K.p[e]; return r.u ? '<i class="nobody">?</i>' : `<img src="${ui.img(e, r)}" alt="">`; };

  function families(K) {
    const L = familiesOf(K); fams = L.sort((a, b) => !!b.alive - !!a.alive || b.gens - a.gens || b.all.size - a.all.size || a.root - b.root);
    const towns = [...new Set(L.flatMap(f => [...f.towns]))].filter(v => K.towns[v]); if (town != null && !towns.includes(town)) town = null;
    return towns;
  }
  // Las que se ven en la lista: las de ese pueblo y, si se está buscando, donde alguien (o el pueblo) se llama así.
  const known = K => e => K.p[e] && !K.p[e].u, called = (K, e) => known(K)(e) && norm(K.p[e].n).includes(hunt);
  const shown = K => fams.filter(f => (town == null || f.towns.has(town)) && (!hunt || norm([...f.towns].map(v => K.towns[v]?.[0] ?? '').join(' · ')).includes(hunt) || folkOf(f).some(e => called(K, e))));
  const folkOf = f => (f.folk ??= [...f.all, ...f.mates]), count = f => `${f.alive ? many(f.alive, 'vivo', 'vivos') : 'Ya no queda nadie'} · ${many(f.gens, 'generación', 'generaciones')}`;
  const flag = K => v => K.towns[v] ? `<img class="pix" src="${cardIcon('flag', K.towns[v][1])}" alt="${K.towns[v][0]}" title="${K.towns[v][0]}">` : '';
  function list(K) {
    const L = shown(K), at = strip.scrollTop;
    strip.innerHTML = L.length ? L.map(q => `<button data-fam="${q.root}" aria-pressed="${q.root === fam}"><span class="kduo">${[q.root, ...q.mates.slice(0, 1)].map(e => face(K, e)).join('')}</span><span><b>${title(K, q)}</b><small>${q.rank === 'king' ? `<img class="pix" src="${cardIcon('crown')}" alt="Dio reyes" title="Dio reyes">` : ''}${count(q)}</small></span>${[...q.towns].slice(0, 1).map(flag(K)).join('')}</button>`).join('')
      : '<div class="knone"><p>No encontramos esa familia.</p><button class="btn" data-all>Ver todas</button></div>';
    strip.scrollTop = at;
  }
  const seeMine = () => { const b = strip.querySelector('[aria-pressed="true"]'); if (b?.offsetParent && (b.offsetTop < strip.scrollTop || b.offsetTop + b.offsetHeight > strip.scrollTop + strip.clientHeight)) strip.scrollTop = b.offsetTop - 20; };
  const picking = on => { box.classList.toggle('picking', on); box.querySelector('[data-pickfam]').setAttribute('aria-expanded', on); if (on) seeMine(); };
  const has = (f, e) => f.all.has(e) || f.mates.includes(e);
  // La familia donde se lo ve por ser hijo de alguien; si no nació acá, la que empezó, o la de su pareja.
  const homeOf = (K, e) => fams.find(f => f === cur() && f.all.has(e)) ?? fams.find(f => f.all.has(e)) ?? fams.find(f => [...f.all].some(o => K.p[o].w?.includes(e)));
  const cur = () => fams.find(f => f.root === fam);

  function draw(force = false) {
    if (box.hidden) return;
    const now = performance.now(); if (!force && (holding || now - at < 1500)) return; at = now;
    const K = ui.data(), P = Object.entries(K.p), key = [fam, sel, town, P.length, P.reduce((a, [, r]) => a + (r.x != null ? 1 : 0) * 1000003 + (r.w?.length ?? 0) * 31 + (r.r ?? '').length * 7 + (r.st ?? '').length * 53 + r.n?.length, 0), P.map(([, r]) => r.v).join('')].join('|');
    if (key === drawn && !force) { if (T) person(K); return; } drawn = key;
    const towns = families(K);
    box.classList.toggle('bare', !fams.length);
    if (!fams.length) { strip.innerHTML = chips.innerHTML = label.innerHTML = info.innerHTML = ''; T = null; view.innerHTML = '<p class="knone">Todavía no hay familias. Soltá aldeanos desde Vida: acá van a quedar sus parejas, sus hijos y los que ya no estén.</p>'; return; }
    if (!cur()) { fam = (shown(K)[0] ?? fams[0]).root; sel = null; }
    const f = cur(); sel ??= [...folkOf(f)].find(known(K)) ?? null;
    chips.hidden = towns.length < 2; chips.innerHTML = towns.length < 2 ? '' : [[null, 'Todos'], ...towns.map(v => [v, K.towns[v][0]])].map(([v, n]) => `<button data-town="${v ?? ''}" aria-pressed="${v === town}">${v == null ? '' : flag(K)(v)}${n}</button>`).join('');
    list(K); label.innerHTML = `<h3>${title(K, f)}</h3><p>${count(f)}</p>`; box.querySelector('.kwed').hidden = !f.mates.length && ![...f.all].some(e => K.p[e].w?.some(o => !f.all.has(o)));
    const old = T?.root; if (old !== fam) seeMine(); T = { root: fam, ...layout(K, fam) };
    const way = sel != null && f.all.has(sel) ? pathOf(K, f.all, sel) : new Set();
    view.innerHTML = `<div class="kworld" style="width:${T.w}px;height:${T.h}px"><svg width="${T.w}" height="${T.h}" aria-hidden="true">${[...T.lines].sort((a, b) => way.has(a.to) - way.has(b.to)).map(l => `<path d="${l.d}" class="${l.pair ? 'pair' : way.has(l.to) ? 'way' : ''}"/>`).join('')}</svg>${T.nodes.map(n => { const r = K.p[n.e]; return `<button class="kn${r.x != null || r.u ? ' gone' : ''}${f.all.has(n.e) ? '' : ' wed'}${n.e === sel ? ' on' : ''}${way.has(n.e) ? ' way' : ''}" data-e="${n.e}" style="left:${n.x - W / 2}px;top:${n.y}px">${face(K, n.e)}${r.r === 'king' && ui.was(n.e, r) ? `<img class="kr" src="${cardIcon('crown')}" alt="">` : ''}${name(r)}</button>`; }).join('')}</div>`;
    if (old !== fam || !free) frame(); else { size(); place(); }
    person(K);
  }
  // Quién es el que se tocó: de dónde viene, qué fue, cuándo vivió, y los suyos para seguir por ahí.
  let told = '';
  function person(K) {
    const r = sel != null ? K.p[sel] : null; if (!r) { info.innerHTML = told = ''; return; }
    const btn = e => `<button class="kin${K.p[e].x != null || K.p[e].u ? ' gone' : ''}" data-e="${e}">${face(K, e)}${name(K.p[e])}</button>`, group = (label, L) => (L.length ? `<div class="gen"><span class="lbl">${label}</span>${L.map(btn).join('')}</div>` : '');
    const kids = kidsOf(K), age = Math.max(0, Math.floor(((r.x ?? K.now) - r.b) / TPD)), days = many(age, 'día', 'días'), role = r.u ? '' : r.r ? `${r.x == null ? '' : 'Fue '}${ui.rank(r)}` : r.x == null ? ui.job(sel) : '';
    const facts = r.u ? ['Murió hace mucho, y nadie anotó quién era'] : [K.towns[r.v]?.[0] ?? '', r.x == null ? days : `Vivió ${days}`, r.x == null ? '' : `${cap(ui.how(r))} (${yearDay(r.x)})`, r.o ? 'Volvió de la muerte' : ''].filter(Boolean);
    const html = `<div class="kwho">${face(K, sel)}<div><h3>${name(r)}${role ? `<small> · ${cap(role)}</small>` : ''}</h3><p>${facts.map(t => `<span>${cap(t)}</span>`).join(' · ')}</p></div>${r.x == null && !r.u ? `<button class="btn" data-go="${sel}" title="Va hasta donde está y abre su ficha">Ver ficha${chev}</button>` : ''}</div>`
      + `<div class="kkin">${group('Padres', [r.m, r.d].filter(e => e != null && K.p[e]))}${group('Pareja', matesOf(K, kids, sel))}${group('Hijos', kids.get(sel) ?? [])}</div>`;
    if (html !== told) { const same = info.dataset.e === String(sel), x = same ? info.querySelector('.kkin')?.scrollLeft : 0; info.innerHTML = told = html; info.dataset.e = sel; if (x) info.querySelector('.kkin').scrollLeft = x; }
  }

  // ---- mover y acercar ----
  const place = () => { const el = view.firstElementChild; if (el && T) el.style.transform = `translate(${Math.round(cam.x)}px,${Math.round(cam.y)}px) scale(${cam.z})`; };
  const hold = () => { if (!T) return; const w = view.clientWidth, h = view.clientHeight, m = 60; cam.x = Math.min(w - m, Math.max(m - T.w * cam.z, cam.x)); cam.y = Math.min(h - m, Math.max(m - T.h * cam.z, cam.y)); place(); };
  // El alto del cuadro sale de la familia elegida: una pareja sola no deja un hueco.
  function size() { const z = Math.min(BIG, Math.max(0.7, (view.clientWidth - AIR) / T.w)); box.style.setProperty('--tree', `${Math.round(T.h * z + AIR + 14)}px`); }
  function frame(all = false) {                                             // entera si entra; si es muy grande, con el elegido en el medio (all: entera aunque quede chica)
    if (!T) return; size(); free = false; const w = view.clientWidth, h = view.clientHeight; if (!w) return;
    const z = Math.min(BIG, (w - AIR) / T.w, (h - AIR) / T.h); cam.z = Math.max(all ? 0.12 : 0.7, z); const n = T.nodes.find(q => q.e === (sel ?? T.root)) ?? T.nodes[0];
    const inside = (v, side, size) => Math.min(18, Math.max(side - size - 14, v));   // sin dejar un hueco del lado donde la familia empieza o termina
    cam.x = T.w * cam.z <= w ? (w - T.w * cam.z) / 2 : inside(w / 2 - n.x * cam.z, w, T.w * cam.z); cam.y = T.h * cam.z <= h - 8 ? (h - T.h * cam.z) / 2 + 4 : inside(h / 2 - (n.y + BOX / 2) * cam.z, h, T.h * cam.z); hold();
  }
  function show(e) { const n = T?.nodes.find(q => q.e === e); if (!n) return; const X = n.x * cam.z + cam.x, Y = (n.y + BOX / 2) * cam.z + cam.y; if (X < 40 || Y < 50 || X > view.clientWidth - 40 || Y > view.clientHeight - 40) { cam.x += view.clientWidth / 2 - X; cam.y += view.clientHeight / 2 - Y; hold(); } }
  const zoom = (k, x = view.clientWidth / 2, y = view.clientHeight / 2) => { free = true; const z = Math.min(2, Math.max(0.12, cam.z * k)); cam.x = x - (x - cam.x) * z / cam.z; cam.y = y - (y - cam.y) * z / cam.z; cam.z = z; hold(); };
  const spot = ev => { const b = view.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  view.addEventListener('pointerdown', ev => { if (!down.size) moved = false; holding = true; down.set(ev.pointerId, spot(ev)); had = down.size === 1 ? ev.target.closest('[data-e]')?.dataset.e : null; view.setPointerCapture(ev.pointerId); });
  view.addEventListener('pointermove', ev => {
    const was = down.get(ev.pointerId); if (!was) return; const p = spot(ev);
    if (down.size === 1) { if (!moved && Math.hypot(p[0] - was[0], p[1] - was[1]) < 6) return; moved = free = true; cam.x += p[0] - was[0]; cam.y += p[1] - was[1]; hold(); }
    else { moved = true; const o = [...down].find(([id]) => id !== ev.pointerId)[1], a = Math.hypot(was[0] - o[0], was[1] - o[1]), b = Math.hypot(p[0] - o[0], p[1] - o[1]); if (a > 1) zoom(b / a, (p[0] + o[0]) / 2, (p[1] + o[1]) / 2); }
    down.set(ev.pointerId, p);
  });
  const up = (ev, tap) => { if (!down.delete(ev.pointerId)) return; if (down.size) return; holding = false; if (tap && !moved && had != null) pick(+had); };
  view.addEventListener('pointerup', ev => up(ev, true)); view.addEventListener('pointercancel', ev => up(ev, false));
  view.addEventListener('wheel', ev => { ev.preventDefault(); zoom(Math.exp(-ev.deltaY * 0.0015), ...spot(ev)); }, { passive: false });
  view.addEventListener('click', ev => { if (ev.detail === 0) { const b = ev.target.closest('[data-e]'); if (b) pick(+b.dataset.e); } });   // con el teclado
  new ResizeObserver(() => { if (box.hidden) return; if (free) hold(); else frame(); }).observe(view);

  // Elegir a alguien: si no está en este árbol, se pasa al de su familia.
  function pick(e) {
    const K = ui.data(); if (!K.p[e]) return; sel = e; families(K);
    if (!T || !T.nodes.some(n => n.e === e) || !cur()) { const f = homeOf(K, e); if (f) { fam = f.root; if (town != null && !f.towns.has(town)) town = null; } }
    draw(true); show(e);
  }
  const wipe = () => { hunt = find.value = ''; };
  find.addEventListener('input', () => { hunt = norm(find.value); strip.scrollTop = 0; list(ui.data()); });
  find.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Escape' && !find.value) find.blur(); });
  box.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || view.contains(b)) return;
    if (b.dataset.fam) { const K = ui.data(); fam = +b.dataset.fam; sel = hunt ? folkOf(cur()).find(e => called(K, e)) ?? null : null; free = false; picking(false); draw(true); if (sel != null) show(sel); }
    else if (b.dataset.town != null) { town = b.dataset.town === '' ? null : +b.dataset.town; strip.scrollTop = 0; draw(true); }
    else if (b.dataset.all != null) { wipe(); town = null; draw(true); }
    else if (b.dataset.pickfam != null) { picking(!box.classList.contains('picking')); if (!box.classList.contains('picking')) frame(); }
    else if (b.dataset.e) pick(+b.dataset.e);
    else if (b.dataset.go) { api.close(); ui.go(+b.dataset.go); }
    else if (b.dataset.zoom) { if (b.dataset.zoom === 'fit') frame(true); else zoom(b.dataset.zoom === 'in' ? 1.24 : 1 / 1.24); }
  });
  const api = {
    get isOpen() { return !box.hidden; }, draw,
    open(e = null) { ui.onOpen(); box.hidden = false; town = null; T = null; wipe(); picking(false); if (e != null) { fam = null; pick(e); } else { sel = null; draw(true); } },
    close() { box.hidden = true; down.clear(); holding = false; },
    reset() { fam = sel = town = T = null; drawn = ''; api.close(); },
  };
  return api;
}
