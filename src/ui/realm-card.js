// La ficha «Reinos» (botón en Civilizaciones, tecla R): se elige un reino y muestra con quién está en guerra, quién es su aliado y qué tratos tiene.
// Es la misma ficha de siempre (ui/card.js), con un renglón por cada uno de los otros reinos, que abre su hoja. Los datos los junta world/ties.js.
import { chev, link, pair, res, sec } from './card.js?v=891';
import { head, pole, row, cap } from './card-bits.js?v=891';
import { cardIcon } from './icons-card.js?v=891';
import { factionOf } from '../world/kingdoms.js';
import { realmName } from '../world/realm.js?v=891';

const flag = c => cardIcon('flag', c), STATE = { war: 'en guerra', ally: 'aliado', neutral: 'neutral' };
const list = L => L.join(', ').replace(/, ([^,]*)$/, ' y $1'), rows = L => L.map(([icon, text, title]) => row(icon, title ? text : cap(text), title)).join('');
const go = (id, text) => `<button class="dip" data-goto="${id}">${text}</button>`;

// d: lo que devuelve realmTies; img: el retrato de quien manda; ruler: «Rey Fulano»; need: qué le falta (needText).
export function realmCard(d, { img, ruler, need, root, trips = [] }) {
  const { cap: me, others } = d, rid = me.id ?? 0, by = s => others.filter(o => o.state === s), war = by('war'), ally = by('ally'), short = L => list(L.map(o => factionOf(o.c).name));
  const mark = c => others.find(o => o.c === c)?.state ?? '';
  const top = d.caps.length > 1 ? `<div class="flags${d.caps.length === 2 ? ' two' : ''}" role="group" aria-label="Elegir un reino">${d.caps.map(c => `<button data-realm="${c.id ?? 0}" class="${mark(c)}" aria-pressed="${c === me}" title="${realmName(c)}${mark(c) ? `: ${STATE[mark(c)]}` : ''}"><img class="pix" src="${flag(factionOf(c).color)}" alt=""><span>${factionOf(c).name}</span></button>`).join('')}</div>` : '';
  const act = !others.length ? 'Es el único reino del mundo' : [war.length ? `En guerra con ${short(war)}` : '', ally.length ? `Aliado de ${short(ally)}` : ''].filter(Boolean).join(' · ') || 'En paz con todos, sin aliados';
  return {
    civ: true, img, face: !!ruler, title: realmName(me), sub: [ruler, `${d.towns.length} ${d.towns.length === 1 ? 'pueblo' : 'pueblos'}`].filter(Boolean).join(' · '), top, act,
    tiles: [res('pals', 'Habitantes', null, '#9fd7ff', d.people, 'cuánta gente vive en todos sus pueblos.'), res('sword', 'Soldados', null, '#c8d2dc', d.soldiers, 'los que pelean si hay guerra.'),
      res('calm', 'Aliados', null, '#8fd45f', ally.length, ally.length ? `${short(ally)}. Entre aliados se dejan sacar cosas en la tierra del otro.` : 'todavía no tiene. Dos reinos se alían cuando se llevan muy bien.'),
      res('fire', 'Guerras', null, '#ff8a80', war.length, war.length ? `pelea con ${short(war)}.` : 'no pelea con nadie.', 'Guerras', war.length > 0)],
    kind: 'realm', line: act,
    front: `<div class="cties${others.length > 3 ? ' many' : ''}">${others.map(tieLink).join('')}</div><div class="ctrips"><h4 class="bh">Comercio en camino</h4>${trips.length ? trips.map(tripRow).join('') : '<p class="cnone">Nadie está de viaje ahora</p>'}</div>`,
    links: (need ? row('chest', need, 'Qué le falta:') : '')
      + `<h4 class="bh">${d.towns.length === 1 ? 'Su pueblo' : 'Sus pueblos'}</h4>${d.towns.map(t => `<button class="crow" data-town="${t.v.id ?? 0}"><img class="pix" src="${flag(factionOf(t.v).color)}" alt=""><span><b>${factionOf(t.v).name}${t.v === me && d.towns.length > 1 ? `<img class="pix" src="${cardIcon('crown')}" alt="Capital" title="Capital">` : ''}</b><small>${t.n} ${t.n === 1 ? 'persona' : 'personas'} · ${t.houses} ${t.houses === 1 ? 'casa' : 'casas'}</small></span>${chev}</button>`).join('')}`,
    pages: k => { const q = k.startsWith('v-') && trips.find(q => `v-${q.who}` === k); return q ? tripPage(q) : null; },
    secs: others.map(o => sec(`reino${o.id}`, o.name, o.state === 'war' ? o.cause : '', tieHtml(o, rid, root), flag(o.color))),
    body: others.length ? null : 'Para que haya con quién aliarse o pelearse hace falta otro reino. Poné aldeanos lejos de este pueblo y van a fundar el suyo.',
  };
}
const warmth = o => (o.opinion + 1) / 2, tone = w => (w >= 0.56 ? '#8fd45f' : w >= 0.44 ? '#f2c94c' : '#ff6b6b');
// Un cuadro por cada uno de los otros: cómo están y cómo se llevan (el puntito, de enemigos a amigos). Al tocarlo, su hoja. Con más de tres reinos van más bajos.
const tieLink = o => `<button class="ctie" data-tab="reino${o.id}"><span class="cth"><img class="pix" src="${flag(o.color)}" alt=""><b>${o.name}</b><em class="rel ${o.state}">${cap(STATE[o.state])}</em></span>${o.met ? `<span class="cscale"><small>Enemigos</small><i style="--v:${warmth(o).toFixed(2)}"></i><small>Amigos</small></span>` : `<small class="cmood">${o.mood}</small>`}</button>`;
// Los que están de viaje para comerciar: quién, a dónde va y qué lleva. trips: lo de realmTies más { face, name, now }, que lo sabe main.js.
const far = q => (q.home ? q.from : q.to), cargo = q => (q.move ? 'Se va a vivir allá' : q.home ? (q.load ? `Vuelve con ${q.load}` : 'Vuelve con las manos vacías') : q.load ? cap(q.load) : q.want ? `Va a buscar ${q.want}` : q.start ? 'Prepara el viaje' : 'Va con las manos vacías');
const arrow = '<svg class="cgo" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="hacia"><path d="M3 12h18m-6-6 6 6-6 6"/></svg>';
const tripRow = q => `<button class="crow" data-tab="v-${q.who}"><img class="cface" src="${q.face}" alt=""><span><b><span data-nolang>${q.name}</span>${arrow}<span>${factionOf(far(q)).name}</span></b><small>${cargo(q)}</small></span>${chev}</button>`;
const tripPage = q => { const [a, b] = q.home ? [q.to, q.from] : [q.from, q.to]; return { img: q.face, face: true, title: `<span data-nolang>${q.name}</span>`, sub: q.sea ? 'Viaje de comercio, en barco' : 'Viaje de comercio',
  html: `<h3 class="ctask">${[a, b].map(v => `<span><img class="pix" src="${flag(factionOf(v).color)}" alt="">${factionOf(v).name}</span>`).join(arrow)}</h3><p class="cread">${cargo(q)}.</p><p class="cread">Ahora: ${q.now}.</p>${pair(link(`data-id="${q.who}"`, 'self', 'Ver su ficha'), link(`data-kin="${q.who}"`, 'kin', 'Ver en el árbol'))}` }; };
// Regalos: los manda el primer pueblo del mundo (root), que es el que pone la comida; el botón sale en su ficha.
function tieHtml(o, me, root) {
  const w = warmth(o), color = tone(w);
  return (o.since ? row(o.state === 'war' ? 'sword' : 'pals', o.since, o.state === 'war' ? 'En guerra' : 'Aliados') : '') + (o.met ? pole('Enemigos', 'Amigos', w, color) : '') + (o.mood ? row('pals', o.mood) : '')
    + head('Tratos') + (o.deals.length ? rows(o.deals) : row('scroll', o.state === 'war' ? 'Ninguno: en guerra no comercian' : 'Ninguno por ahora'))
    + head('Por qué se llevan así') + (o.why.length ? rows(o.why) : row('think', 'Todavía no pasó nada importante entre ellos'))
    + (o.past.length ? head('Lo que ya pasó') + rows(o.past) : '')
    + `<div class="acts"><button class="dip${o.state === 'war' ? '' : ' war'}" data-dip="${o.state === 'war' ? 'peace' : 'war'}:${o.id}:${me}" title="${o.state === 'war' ? 'Los manda a hacer las paces' : `Empieza una guerra entre los dos`}">${o.state === 'war' ? 'Pedirles que hagan la paz' : `Declararle la guerra a ${factionOf(o.c).name}`}</button>${me === root && o.state !== 'war' ? `<button class="dip" data-dip="gift:${o.id}" title="Sale del almacén y hace que se lleven mejor">Regalo (10 comida)</button>` : ''}<button class="dip" data-realm="${o.id}">Ver cómo le va a ${factionOf(o.c).name}</button>${go(o.id, 'Ir en el mapa')}</div>`;
}
