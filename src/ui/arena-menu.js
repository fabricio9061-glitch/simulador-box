// La pantalla de «Pelea» (Mundo nuevo): los bandos (de dos a seis), a quién sumar, dónde y cómo pelean. Dibuja y guarda lo elegido; la pelea la arma main.js.
import { SIDES, PLACES, PEOPLE, MUTANTS, LOTS, canFight } from '../world/arena.js?v=835';
import { KIN } from '../world/arena-kin.js?v=835';
import { SEAGOING } from '../world/arena-free.js?v=835';
import { RACES } from '../data/races.js?v=835';
import { TOOLS, ROLES } from './tools.js?v=835';
import { unitName, ownName } from './arena-hud.js?v=835';
import { PEN } from './card.js?v=835';
import { iconURL } from './icons.js?v=835';
import { NAME, tidyName } from '../world/own-name.js?v=835';

const BATCH = 200;                                                         // casillas de nombre que se dibujan por vez: con miles, el resto aparece al ir bajando
const DIGITS = 99999;                                                      // lo que entra en el casillero; tope no hay
const KEEP = 'simuladorbox.pelea', HAS = new Set([...PEOPLE.map(p => p.id), ...MUTANTS, ...TOOLS.filter(canFight).map(t => t.spawn ?? t.bug)]);
const STAR = HAS.has('gorilla') ? ['100 hombres contra un gorila', [['man', 100]], [['gorilla', 1]]] : ['100 hombres contra un oso', [['man', 100]], [['bear', 1]]];
// Las de un toque: [texto, bando rojo, bando azul, …].
const READY = [STAR, ['12 lobos contra un oso', [['wolf', 12]], [['bear', 1]]], ['León contra jaguar', [['lion', 1]], [['jaguar', 1]]], ['Un elefante contra 30 lanceros', [['elephant', 1]], [['spear', 30]]], ['Dos ejércitos', [['sword', 30], ['spear', 40], ['bow', 20]], [['sword', 30], ['spear', 40], ['bow', 20]]],
  ['Cuatro ejércitos', ...Array(4).fill([['sword', 15], ['spear', 20], ['bow', 10]])], ['León, oso, jaguar y lobos', [['lion', 1]], [['bear', 1]], [['jaguar', 1]], [['wolf', 4]]],
  ['Una orca contra 5 tiburones', [['orca', 1]], [['shark', 5]]], ['Un tiburón contra 10 focas', [['shark', 1]], [['seal', 10]]], ['Un águila contra un zorro', [['eagle', 1]], [['fox', 1]]],
  ['20 orcos contra 20 enanos', [['orc', 20]], [['dwarf', 20]]], ['Elfos contra aliens', [['elf', 15]], [['alien', 15]]], ['Coloso contra atomosaurio', [['coloso', 1]], [['atomo', 1]]], ['Socavón contra 20 enanos', [['socavon', 1]], [['dwarf', 20]]], ['Encono contra 20 orcos', [['encono', 1]], [['orc', 20]]], ['Raigón contra 20 elfos', [['raigon', 1]], [['elf', 20]]], ['Amasijo contra 20 aliens', [['amasijo', 1]], [['alien', 20]]], ['Engendro contra 20 personas', [['engendro', 1]], [['man', 20]]], ['Camazotz contra 15 lanceros', [['camazotz', 1]], [['spear', 15]]], ['Un Kraken contra 5 orcas', [['kraken', 1]], [['orca', 5]]], ['Sobek contra 80 lanceros', [['sobek', 1]], [['spear', 80]]], ['Un lobizón contra 20 lanceros', [['lobizon', 1]], [['spear', 20]]], ['Aracne contra 12 lanceros', [['aracne', 1]], [['spear', 12]]], ['Sobek contra coloso', [['sobek', 1]], [['coloso', 1]]], ['Un atomosaurio contra 200 guerreros', [['atomo', 1]], [['spear', 100], ['sword', 50], ['bow', 50]]], ['Guerreros de todas las razas', [['orcclub', 10], ['orcspear', 10]], [['dwarfhammer', 10], ['dwarfcross', 10]], [['elfblades', 10], ['elfglaive', 10]], [['alienray', 20]]], ['Un hombre contra 100 abejas', [['man', 1]], [['bee', 100]]], ['100 hormigas contra 5 arañas', [['ant', 100]], [['spider', 5]]], ['60 pirañas contra un cocodrilo', [['piranha', 60]], [['caiman', 1]]]];
const packOf = ([, ...L]) => { const ids = L.flat().map(q => q[0]); return ids.some(id => MUTANTS.includes(id)) ? 'mutants' : ids.some(id => isFolk(id)) ? 'folk' : 'beasts'; };   // en qué pestaña va cada una
const PACKS = [['folk', 'Gente y razas'], ['beasts', 'Animales'], ['mutants', 'Mutantes']];
const wet = sides => sides.some(L => L?.some(q => SEAGOING.has(q[0])));      // hay alguien que solo vale algo en el agua
const units = () => [{ role: 'people', label: 'Gente', ids: PEOPLE.filter(p => !p.race).map(p => p.id) }, { role: 'races', label: 'Otras razas', ids: Object.keys(RACES).flatMap(r => PEOPLE.filter(p => p.race === r).map(p => p.id)) }, { role: 'mutants', label: 'Mutantes', ids: MUTANTS }, ...ROLES.filter(r => r.id !== 'all').map(r => ({ role: r.id, label: r.id === 'tame' ? 'Ganado' : r.label, ids: TOOLS.filter(t => t.role === r.id && canFight(t)).map(t => t.spawn ?? t.bug) }))].filter(g => g.ids.length);
const isFolk = id => PEOPLE.some(p => p.id === id), total = L => L.reduce((s, [, n]) => s + n, 0);
const clean = L => (Array.isArray(L) ? L : []).filter(q => HAS.has(q?.[0]) && q[1] > 0).map(([id, n, own]) => { const names = tidyNames(own); return [id, Math.min(DIGITS, Math.round(n)), ...(names.length ? [names] : [])]; });
function tidyNames(own) { const l = Array.from(Array.isArray(own) ? own : [], tidyName); while (l.length && !l.at(-1)) l.pop(); return l; }
// Un bando que no juega es null: así, al sacar uno del medio, los demás no cambian de color. Siempre quedan dos por lo menos.
function tidy(sides) { const out = SIDES.map((_, s) => sides[s] ? clean(sides[s]) : null); for (let s = 0; out.filter(Boolean).length < 2; s++) out[s] ??= []; while (!out.at(-1)) out.pop(); return out; }
export function lastSetup() {
  try { const s = JSON.parse(localStorage.getItem(KEEP)); if (s && s.sides) return { sides: tidy(s.sides), place: PLACES.some(p => p[0] === s.place) ? s.place : 'meadow', mode: s.mode === 'own' ? 'own' : 'end' }; } catch {}
  return { sides: [clean(STAR[1]), clean(STAR[2])], place: 'meadow', mode: 'end' };
}
const keep = s => { try { localStorage.setItem(KEEP, JSON.stringify(s)); } catch {} };

// ui: { img(unidad, bando) }. bits: las piezas de menu.js (seg, card).
export function arenaScreen(ui, bits) {
  let S = lastSetup(), to = 0, naming = null, pack = 'folk';                            // naming: de qué renglón se están escribiendo los nombres ('bando:lugar')
  // Lo que dice el renglón: uno solo se llama por su nombre; de varios, los nombres van abajo del tipo.
  const label = ([id, n, own]) => {
    const l = (own ?? []).slice(0, n).filter(Boolean); if (!l.length) return `<b>${unitName(id)}</b>`;
    return n === 1 ? `<b>${ownName(l[0])}</b><small>${unitName(id)}</small>` : `<b>${unitName(id)}</b><small data-nolang>${l.join(', ')}</small>`;
  };
  const boxes = (s, [id, n, own], i, from) => Array.from({ length: Math.max(0, Math.min(BATCH, n - from)) }, (_, j) => { const k = from + j, what = n === 1 ? 'Nombre' : `${unitName(id)} ${k + 1}`; return `<input data-nm="${s}:${i}:${k}" maxlength="${NAME}" value="${own?.[k] ?? ''}" placeholder="${what}" aria-label="${what}" autocomplete="off" spellcheck="false" enterkeyhint="${k < n - 1 ? 'next' : 'done'}">`; }).join('');
  const names = (s, u, i) => `<li class="callnames" data-list="${s}:${i}" role="group" aria-label="Nombres">${boxes(s, u, i, 0)}</li>`;
  const row = (s, u, i, [id, n] = u, open = naming === `${s}:${i}`) => `<li><img src="${ui.img(id, s)}" alt=""><button class="nm" data-ar="names" data-s="${s}" data-i="${i}" aria-expanded="${open}" title="Ponerle nombre"><span data-lb="${s}:${i}">${label(u)}</span>${PEN}</button><span class="step"><button data-ar="less" data-s="${s}" data-i="${i}" aria-label="Menos">−</button><input inputmode="numeric" maxlength="5" class="${n > 999 ? 'long' : ''}" value="${n}" data-n="${s}:${i}" aria-label="Cuántos"><button data-ar="more" data-s="${s}" data-i="${i}" aria-label="Más">+</button></span><button class="mx" data-ar="drop" data-s="${s}" data-i="${i}" aria-label="Sacar" title="Sacar">×</button></li>${open ? names(s, u, i) : ''}`;
  const on = () => S.sides.flatMap((L, s) => L ? [s] : []), all = () => S.sides.reduce((n, L) => n + total(L ?? []), 0);
  const sum = s => total(S.sides[s]) === 1 ? '1 en total' : `${total(S.sides[s])} en total`;
  const side = s => `<section class="aside${to === s ? ' on' : ''}" style="--c:${SIDES[s].color};--k:${SIDES[s].ink}" data-side="${s}"><header><h3>${SIDES[s].name}</h3><small data-sum="${s}">${sum(s)}</small>${on().length > 2 ? `<button class="mx" data-ar="out" data-s="${s}" aria-label="Sacar este bando" title="Sacar este bando">×</button>` : ''}</header>${S.sides[s].length ? `<ul>${S.sides[s].map((u, i) => row(s, u, i)).join('')}</ul>` : '<p class="mempty">Todavía no hay nadie</p>'}<button class="mb pickme" data-ar="to" data-s="${s}" aria-pressed="${to === s}">${to === s ? 'Sumando acá' : 'Sumar acá'}</button></section>`;
  const lots = () => `Son ${all()} entre todos. No hay un máximo, pero con tantos puede tardar en empezar e ir más lento`;
  const ready = () => S.sides.filter(L => L && total(L) > 0).length > 1;   // un bando vacío no juega
  const add = id => { const L = S.sides[to], first = !wet(S.sides), had = L.find(q => q[0] === id), n = isFolk(id) || KIN[id]?.many ? 10 : 1; if (had) had[1] = Math.min(DIGITS, had[1] + n); else L.push([id, n]); if (first && SEAGOING.has(id)) S.place = 'sea'; };   // el primero del mar se lleva la pelea al mar; después se puede cambiar
  return {
    get setup() { return S; }, set setup(v) { S = v; to = 0; naming = null; },
    html() {
      return bits.card('Simulador de peleas', `<div class="afight">
        <div class="mfield"><span>Peleas armadas</span><div class="mseg" role="group" aria-label="Peleas armadas">${PACKS.map(([k, l]) => `<button data-ar="pack" data-i="${k}" aria-pressed="${k === pack}">${l}</button>`).join('')}</div>
        <div class="aready">${READY.map((r, i) => packOf(r) === pack ? `<button data-ar="ready" data-i="${i}"><span class="vs">${r.slice(1).map((L, s) => `<img src="${ui.img(L[0][0], s)}" alt="">`).join('')}</span><b>${r[0]}</b></button>` : '').join('')}<button data-ar="luck"><span class="vs"><img src="${iconURL('dice')}" alt=""></span><b>Al azar</b></button></div></div>
        <div class="asides${on().length > 2 ? ' many' : ''}">${on().map(side).join('')}${on().length < SIDES.length ? '<button class="anew" data-ar="new"><b>+</b> Agregar otro bando</button>' : ''}</div>
        <p class="mnote" data-lots${all() > LOTS ? '' : ' hidden'}>${lots()}</p>
        <div class="aset"><div class="mfield"><span>Dónde</span><div class="aplaces" role="group" aria-label="Dónde">${PLACES.map(([v, l, c]) => `<button data-set="ar.place" data-val="${v}" aria-pressed="${v === S.place}"><i style="background:${c}"></i>${l}</button>`).join('')}</div>${S.place === 'sea' ? '<small class="anote">Mar hondo: los de tierra nadan como pueden, pegan más flojo y el arco no sirve</small>' : wet(S.sides) ? '<small class="anote">En tierra, la orca, el tiburón y la ballena quedan varados y casi no se pueden mover, y el Kraken se arrastra</small>' : ''}</div>
        <div class="mfield"><span>Hasta cuándo</span>${bits.seg('ar.mode', S.mode, [['end', 'Hasta el final'], ['own', 'Cada uno decide']])}<small class="anote">${S.mode === 'own' ? 'El que se asusta puede escaparse, descansar y volver, y cada rival decide si lo busca. Sigue mientras queden vivos dos bandos' : 'Nadie se escapa ni se rinde: pelean hasta que quede un solo bando vivo'}</small></div></div>
        <div class="aroster" style="--c:${SIDES[to].color}"><div class="aim"><p>Tocá a quién sumar al bando</p>${on().map(s => `<button data-ar="aim" data-s="${s}" aria-pressed="${to === s}" style="--c:${SIDES[s].color};--k:${SIDES[s].ink}">${SIDES[s].name}</button>`).join('')}</div>${units().map(g => `<div><h4>${g.label}</h4><div class="aunits">${g.ids.map(id => `<button data-unit="${id}"><img src="${ui.img(id, to)}" alt=""><span>${unitName(id)}</span></button>`).join('')}</div></div>`).join('')}</div></div>`,
      `<button class="mbtn main" data-go="fight"${ready() ? '' : ' disabled'}><b>¡A pelear!</b></button>`, 'new arena');
    },
    // Un toque adentro de la pantalla. Devuelve si hay que volver a dibujarla.
    tap(b) {
      const { ar, s, i, unit } = b.dataset;
      if (['ready', 'luck', 'drop', 'out'].includes(ar)) naming = null;   // los renglones cambian de lugar
      if (ar === 'pack') { pack = i; return true; }
      if (unit) add(unit);
      else if (ar === 'to' || ar === 'aim') to = +s;
      else if (ar === 'new') { to = SIDES.findIndex((_, k) => !S.sides[k]); S.sides[to] = []; }
      else if (ar === 'out') { if (on().length > 2) S.sides[s] = null; S.sides = tidy(S.sides); }
      else if (ar === 'ready') { S.sides = READY[i].slice(1).map(L => L.map(q => [...q])); if (wet(S.sides)) S.place = 'sea'; else if (S.place === 'sea') S.place = 'meadow'; }
      else if (ar === 'luck') { const sea = S.place === 'sea', all = units().filter(g => g.role !== 'small' && (!sea || g.role === 'water')).flatMap(g => g.ids).filter(id => sea || !SEAGOING.has(id)), fit = 60, one = () => { const id = all[Math.floor(Math.random() * all.length)]; return [id, isFolk(id) ? 5 + Math.floor(Math.random() * fit) : 1 + Math.floor(Math.random() ** 2 * 20)]; }; const got = []; while (got.length < on().length) { const c = one(); if (!got.some(q => q[0] === c[0])) got.push(c); } S.sides = S.sides.map(L => L && [got.pop()]); }
      else if (ar === 'names') naming = naming === `${s}:${i}` ? null : `${s}:${i}`;
      else if (ar === 'drop') S.sides[s].splice(i, 1);
      else if (ar === 'less' || ar === 'more') { const q = S.sides[s][i], n = q[1], m = n - (ar === 'less'), k = m >= 1000 ? 100 : m >= 200 ? 50 : m >= 20 ? 10 : m >= 10 ? 5 : 1; q[1] = Math.max(1, Math.min(DIGITS, n + (ar === 'more' ? k : -k))); }
      else return false;
      if (!S.sides[to]) to = on()[0];
      keep(S); return true;
    },
    set(k, v) { S[k] = v; keep(S); },
    // Escribiendo un número: no se redibuja, para no perder el cursor.
    typed(t, el) { const [s, i] = t.dataset.n.split(':').map(Number), n = Math.min(DIGITS, parseInt(t.value, 10) || 0), note = el.querySelector('[data-lots]'); S.sides[s][i][1] = n; t.classList.toggle('long', n > 999); note.hidden = all() <= LOTS; note.textContent = lots(); if (n && String(n) !== t.value) t.value = n; el.querySelector(`[data-sum="${s}"]`).textContent = sum(s); el.querySelector('[data-go=fight]').disabled = !ready(); const list = el.querySelector(`[data-list="${s}:${i}"]`); if (list) { list.innerHTML = boxes(s, S.sides[s][i], i, 0); list.scrollTop = 0; } el.querySelector(`[data-lb="${s}:${i}"]`).innerHTML = label(S.sides[s][i]); keep(S); },
    // Devuelve si se fue algún renglón. Solo entonces se redibuja: si no, al escribir un número y tocar «¡A pelear!» el botón cambiaba en el medio y el toque se perdía.
    settle() { const had = S.sides.flat().length; S.sides = tidy(S.sides); const gone = S.sides.flat().length !== had; if (gone) naming = null; keep(S); return gone; },
    // Escribiendo un nombre: tampoco se redibuja, solo cambia lo que dice el renglón.
    named(t, el) { const [s, i, k] = t.dataset.nm.split(':').map(Number), u = S.sides[s]?.[i]; if (!u) return; const l = Array.from(u[2] ?? []); l[k] = tidyName(t.value); u[2] = tidyNames(l); if (!u[2].length) u.length = 2; el.querySelector(`[data-lb="${s}:${i}"]`).innerHTML = label(u); keep(S); },
    // Bajando por la lista de nombres: agrega las casillas que siguen.
    more(list) { const [s, i] = list.dataset.list.split(':').map(Number), u = S.sides[s]?.[i]; if (u && list.childElementCount < u[1] && list.scrollTop + list.clientHeight > list.scrollHeight - 600) list.insertAdjacentHTML('beforeend', boxes(s, u, i, list.childElementCount)); },
    get ok() { return ready(); },
  };
}
