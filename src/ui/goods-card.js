// La ficha «Recursos» (botón en Civilizaciones): todo lo que tiene un reino, por grupos; al tocar una cosa dice en qué pueblo está, en qué lugar y quién la lleva.
// Y la bolsa de cada persona: la fila de casilleros de su ficha y su hoja. Los datos los junta world/goods.js.
import { chev, doorsOf, link, pair, res } from './card.js?v=952';
import { cap, head, pix, row, thingIcon } from './card-bits.js?v=952';
import { cardIcon } from './icons-card.js?v=952';
import { ITEM_NAMES } from '../world/build.js';
import { called, grouped } from '../world/goods.js?v=952';
import { flags } from './town-card.js?v=952';

const flag = c => cardIcon('flag', c), folk = n => `${n} ${n === 1 ? 'persona' : 'personas'}`, big = n => (n >= 10000 ? `${Math.floor(n / 1000)} mil` : n);
// Lo guardado, por grupos y en casilleros parejos: dibujo, cuántas y qué es. tap: cada uno abre su página.
export function goodsGrid(items, tap = false) {
  const cell = ([k, n]) => `<${tap ? `button data-tab="g-${k}"` : 'div'} class="gcell">${pix(thingIcon(k))}<span><b>${big(n)}</b><small>${called(k, n)}</small></span></${tap ? 'button' : 'div'}>`;
  return grouped(items).map(g => `<section class="ggroup"><h4 class="bh">${g.name}${g.k === 'food' && g.list.length > 1 ? `<em>${big(g.n)} en total</em>` : ''}</h4><div class="ggrid">${g.list.map(cell).join('')}</div></section>`).join('');
}
// G: realmGoods; who(e): { face, name } de quien lleva algo;
export function goodsCard(G, { img, who }) {
  const have = k => G.items[k] ?? 0, L = G.lacks, several = G.towns.length > 1;
  const lack = L[0], need = ([icon, text, , t]) => row(icon, several ? text : cap(text), several ? `${t.name}:` : ''), days = G.days >= 10 ? '+10 d' : G.days < 1 ? '<1 d' : `${Math.floor(G.days)} d`;
  const inHand = Object.entries(G.held).filter(([k]) => !have(k));
  return { civ: true, kind: 'goods', img: img ?? flag(G.color), title: 'Recursos', sub: `${G.name} · ${several ? `${G.towns.length} pueblos · ` : ''}${folk(G.n)}`, line: lack ? cap(lack[1]) : `Comida para ${days}`, top: flags(G.caps, G, 'goods'),
    tiles: [res('food', 'Comida', G.days / 6, '#c69735', days, 'los días que aguantan con lo guardado, si nadie trae más.', 'Comida', G.days < 2), ...[['wood', 'wood', 'Madera', '#b07a45', 40, 'para casas, herramientas y leña.'], ['stone', 'stone', 'Piedra', '#9aa0a8', 30, 'para casas de piedra, caminos y murallas.'], ['rock', 'iron', 'Hierro', '#c08a6a', 20, 'para herramientas y armas mejores. Sale de las vetas.']].map(([ic, k, name, c, full, why]) => res(ic, name, have(k) / (full * G.towns.length), c, big(have(k)), why))],
    front: (lack ? `<div class="cfeel">${head('Lo que les falta')}${L.slice(0, 4).map(need).join('')}</div>` : '') + (goodsGrid(G.items, true) || '<p class="cnone">Todavía no guardaron nada</p>')
      + (inHand.length ? `<section class="ggroup"><h4 class="bh">Solo lo tiene alguien encima</h4><div class="ggrid">${inHand.map(([k, n]) => `<button data-tab="g-${k}" class="gcell">${pix(thingIcon(k))}<span><b>${n}</b><small>${called(k, n)}</small></span></button>`).join('')}</div></section>` : ''),
    links: pair(link(`data-realm="${G.id}"`, 'realms', 'Reino'), G.towns.length === 1 ? link(`data-town="${G.towns[0].id}"`, 'home', 'Pueblo') : link('data-towns', 'home', 'Pueblos')),
    pages: k => { const q = k.startsWith('g-') && k.slice(2); return q && ITEM_NAMES[q] ? itemPage(G, q, who, several) : null; } };   // si se gastó mientras la mirabas, la página queda y dice que no hay
}
function itemPage(G, k, who, several) {
  const S = G.spots[k] ?? [], kept = S.filter(s => s.who == null), by = S.filter(s => s.who != null), C = G.common(k), need = G.lacks.filter(q => q[1].includes(` de ${ITEM_NAMES[k]} `));
  const place = s => `<div class="gline">${pix(several ? flag(s.t.color) : 'chest')}<span><b>${s.place}</b>${several ? `<small>${s.t.name}</small>` : ''}</span><em>${big(s.n)}</em></div>`;
  return { img: thingIcon(k), title: cap(ITEM_NAMES[k]), sub: G.name, head: '',
    html: `<h3 class="ctask">Guardado: ${big(G.items[k] ?? 0)}${G.held[k] ? ` · La gente lleva ${big(G.held[k])}` : ''}</h3>`
      + need.map(([icon, text, , t]) => row(icon, several ? text : cap(text), several ? `${t.name}:` : '')).join('')
      + `<div class="cfeel">${head('Dónde está')}${kept.map(place).join('') || row('chest', 'No queda nada guardado')}</div>`
      + (C ? `<div class="cfeel">${head('De quién es')}${row('pals', C.free ? `${big(C.free)}` : 'nada', 'De todos:')}${row('sack', C.all > C.free ? `${big(C.all - C.free)}` : 'nada', 'Con dueño:')}</div>` : '')
      + (by.length ? `<div class="cfolk">${by.slice(0, 8).map(s => { const q = who(s.who); return `<button class="crow" data-id="${s.who}"><img class="cface" src="${q.face}" alt=""><span><b data-nolang>${q.name}</b><small>${several ? s.t.name : 'Lo lleva encima'}</small></span><em>${big(s.n)}</em>${chev}</button>`; }).join('')}</div>${by.length > 8 ? `<p class="cnone">Y ${by.length - 8} más lo llevan encima</p>` : ''}` : '') };
}

// ---- la bolsa de una persona ----
// ROOM: casilleros a la vista; lo que no entra se cuenta en el último.
// B: carriedBy; W: wornBy. Siempre el mismo alto y los mismos casilleros: al cambiar lo que lleva no se corre nada de la ficha.
export const bagRow = (B, W) => slotRow([...Object.entries(B.items).sort((a, b) => b[1] - a[1]).map(([k, n]) => [thingIcon(k), called(k, n), n]), ...W.map(([k, name]) => [wornIcon(k), name, ''])], 'Lleva', 'bolsa', 'Ver lo que lleva encima');
// Lo mismo para lo guardado en una casa: un casillero menos, porque su nombre es más largo.
export const houseRow = H => slotRow(Object.entries(H.kept).sort((a, b) => b[1] - a[1]).map(([k, n]) => [thingIcon(k), called(k, n), n]), 'Inventario', 'inventario', 'Ver el inventario de la casa', 6);
function slotRow(L, name, tab, hint, ROOM = 7) {
  const over = L.length > ROOM ? L.length - ROOM + 1 : 0, shown = over ? L.slice(0, ROOM - 1) : L;
  const slots = [...shown.map(([ic, name, n]) => `<i class="on" title="${n ? `${n} ${name}` : name}">${pix(ic)}${n ? `<b>${big(n)}</b>` : ''}</i>`), ...(over ? [`<i class="on more">+${over}</i>`] : []), ...Array(Math.max(0, ROOM - shown.length - (over ? 1 : 0))).fill('<i></i>')];
  return `<button class="cbag" style="--slots:${ROOM}" data-tab="${tab}" aria-label="${hint}" title="${hint}"><span>${name}</span>${slots.join('')}${chev}</button>`;
}
const wornIcon = k => (k === 'shield' || k === 'sword' || k === 'water' ? cardIcon(k) : thingIcon(k));
// Su hoja: la bolsa, lo que tiene puesto o en la mano, y lo suyo que está guardado (own: los renglones de ownRows que hablan de sus cosas).
export function bagSheet(B, W, coins, own) {
  const pack = Object.keys(B.pack).length, bag = Object.fromEntries(Object.entries(B.items).map(([k, n]) => [k, n - (B.pack[k] ?? 0)]).filter(q => q[1] > 0)), cells = o => `<div class="ggrid">${Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="gcell">${pix(thingIcon(k))}<span><b>${big(n)}</b><small>${called(k, n)}</small></span></div>`).join('')}</div>`;
  const room = B.cap && B.cap < 999 ? `<em>${B.n} de ${B.cap}</em>` : '';
  return `<section class="ggroup"><h4 class="bh">En la bolsa${room}</h4>${room ? `<span class="meter"><i style="width:${Math.min(100, B.n / B.cap * 100)}%;background:#c69735"></i></span>` : ''}${Object.keys(bag).length ? cells(bag) : row('sack', 'No lleva nada')}</section>`
    + (pack ? `<section class="ggroup"><h4 class="bh">En el fardo, para comerciar</h4>${cells(B.pack)}</section>` : '')
    + `<section class="ggroup"><h4 class="bh">Puesto y en la mano</h4>${W.length ? `<div class="glist">${W.map(([k, name, left]) => `<div class="gline">${pix(wornIcon(k))}<span><b>${name}</b></span>${left ? `<small>${left}</small>` : ''}</div>`).join('')}</div>` : row('axe', 'Ninguna herramienta ni abrigo')}</section>`
    + (coins || own?.length ? `<section class="ggroup"><h4 class="bh">Suyo, guardado en el almacén</h4>${coins ? row('coin', `${coins} ${coins === 1 ? 'moneda' : 'monedas'}`) : ''}${(own ?? []).map(([ic, t]) => row(ic, cap(t))).join('')}</section>` : '');
}

// ---- el inventario de una casa ----
// H: houseGoods; who(e): { face, name }. Lo de la casa, lo suyo del almacén y qué lleva cada uno de los que viven ahí.
const cellsOf = o => `<div class="ggrid">${Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="gcell">${pix(thingIcon(k))}<span><b>${big(n)}</b><small>${called(k, n)}</small></span></div>`).join('')}</div>`;
const any = o => Object.keys(o).length > 0, part = (name, html) => `<section class="ggroup"><h4 class="bh">${name}</h4>${html}</section>`;
export function houseSheet(H, who) {
  const line = ({ e, B, W }) => { const q = who(e), t = [...Object.entries(B.items).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${called(k, n)}${n > 1 ? ` ×${big(n)}` : ''}`), ...W.map(w => w[1].toLowerCase())]; return `<button class="crow" data-id="${e}"><img class="cface" src="${q.face}" alt=""><span><b data-nolang>${q.name}</b><small>${t.length ? `${t.slice(0, 4).join(', ')}${t.length > 4 ? ` y ${t.length - 4} más` : ''}` : 'No lleva nada encima'}</small></span>${chev}</button>`; };
  return '<div style="display:grid;gap:13px">' + part('En la casa', any(H.kept) ? cellsOf(H.kept) : row('home', H.folk.length ? 'Todavía no guardaron nada' : 'No quedó nada'))
    + part('Suyo, en el almacén', H.shared ? row('pals', 'En este pueblo lo del almacén es de todos') : (any(H.yours) ? cellsOf(H.yours) : row('chest', 'Nada guardado')) + (H.coins ? row('coin', `${big(H.coins)} ${H.coins === 1 ? 'moneda' : 'monedas'}`) : ''))
    + part('Lo que lleva cada uno', H.folk.length ? `<div class="cfolk">${H.folk.map(line).join('')}</div>` : row('home', 'No vive nadie'))
    + (any(H.work) ? part('Traído para agrandarla', cellsOf(H.work)) : '') + '</div>';
}
// Quiénes viven en una casa: L: [{ e, face, name, at }], con dónde está cada uno. El último botón lleva a cómo es la casa.
const SEEN = 12;
const mates = (name, L, none, most) => `<div class="cfeel"><h4 class="bh">${name}</h4>${L.length ? `<div class="hmates">${L.slice(0, most).map(q => `<button data-id="${q.e}"><img src="${q.face}" alt=""><span><b data-nolang>${q.name}</b><small class="${q.now ?? q.at !== 'Afuera' ? 'in' : ''}">${q.at}</small></span></button>`).join('')}</div>${L.length > most ? row('pals', `Y ${L.length - most} más`) : ''}` : row('home', none)}</div>`;
export const houseMates = L => mates('Viven', L, 'Todavía no vive nadie', SEEN)
  + `<div class="cdoors wide"><button data-tab="lacasa"><img class="pix" src="${cardIcon('home')}" alt=""><span>Cómo es la casa</span></button></div>`;

// ---- las demás construcciones (placeOf, en main.js) ----
// Lo que guarda o vende, en la misma fila de casilleros que una casa. name: «Guarda», «Vende», «Bodega».
export const storeRow = (name, items) => slotRow(Object.entries(items).filter(q => q[1] >= 1 && ITEM_NAMES[q[0]]).sort((a, b) => b[1] - a[1]).map(([k, n]) => [thingIcon(k), called(k, Math.floor(n)), Math.floor(n)]), name, 'guarda', `Ver todo: ${name.toLowerCase()}`, 6);
// L: quiénes están y qué hace cada uno (null: ahí no va gente); D: sus temas, cada uno un botón.
export const placeFront = (L, D) => (L ? mates('Su gente', L, 'Ahora no hay nadie', 6) : '') + doorsOf(D);
