// La ficha «Reinos» (botón en Civilizaciones, tecla R): se elige un reino y muestra con quién está en guerra, quién es su aliado y qué tratos tiene.
// Es la misma ficha de siempre (ui/card.js), con una sección por cada uno de los otros reinos. Los datos los junta world/ties.js.
import { res, sec } from './card.js?v=708';
import { chips, head, pole, row, cap } from './card-bits.js?v=708';
import { cardIcon } from './icons-card.js?v=708';
import { factionOf } from '../world/kingdoms.js';
import { realmName } from '../world/realm.js?v=708';

const flag = c => cardIcon('flag', c), STATE = { war: 'en guerra', ally: 'aliado', neutral: 'neutral' };
const list = L => L.join(', ').replace(/, ([^,]*)$/, ' y $1'), rows = L => L.map(([icon, text, title]) => row(icon, title ? text : cap(text), title)).join('');
const go = (id, text) => `<button class="dip" data-goto="${id}">${text}</button>`;

// d: lo que devuelve realmTies; img: el retrato de quien manda; ruler: «Rey Fulano»; need: qué le falta (needText).
export function realmCard(d, { img, ruler, need, root }) {
  const { cap: me, others } = d, rid = me.id ?? 0, by = s => others.filter(o => o.state === s), war = by('war'), ally = by('ally'), short = L => list(L.map(o => factionOf(o.c).name));
  const mark = c => others.find(o => o.c === c)?.state ?? '';
  const top = d.caps.length > 1 ? `<div class="flags" role="group" aria-label="Elegir un reino">${d.caps.map(c => `<button data-realm="${c.id ?? 0}" class="${mark(c)}" aria-pressed="${c === me}" title="${realmName(c)}${mark(c) ? `: ${STATE[mark(c)]}` : ''}"><img class="pix" src="${flag(factionOf(c).color)}" alt="">${factionOf(c).name}</button>`).join('')}</div>` : '';
  const act = !others.length ? 'Es el único reino del mundo' : [war.length ? `En guerra con ${short(war)}` : '', ally.length ? `Aliado de ${short(ally)}` : ''].filter(Boolean).join(' · ') || 'En paz con todos, sin aliados';
  return {
    img, face: !!ruler, title: realmName(me), sub: [ruler, `${d.towns.length} ${d.towns.length === 1 ? 'pueblo' : 'pueblos'}`].filter(Boolean).join(' · '), top, act,
    tiles: [res('pals', 'Habitantes', null, '#9fd7ff', d.people, 'cuánta gente vive en todos sus pueblos.'), res('sword', 'Soldados', null, '#c8d2dc', d.soldiers, 'los que pelean si hay guerra.'),
      res('calm', 'Aliados', null, '#8fd45f', ally.length, ally.length ? `${short(ally)}. Entre aliados se dejan sacar cosas en la tierra del otro.` : 'todavía no tiene. Dos reinos se alían cuando se llevan muy bien.'),
      res('fire', 'Guerras', null, '#ff8a80', war.length, war.length ? `pelea con ${short(war)}.` : 'no pelea con nadie.', 'Guerras', war.length > 0)],
    secs: [
      ...others.map(o => sec(`reino${o.id}`, `${o.name} <span class="rel ${o.state}">${STATE[o.state]}</span>`, [o.mood, o.state === 'war' ? o.cause : '', o.deals.length ? `${o.deals.length} ${o.deals.length === 1 ? 'trato' : 'tratos'}` : ''].filter(Boolean).join(' · '), tieHtml(o, rid, root), flag(o.color))),
      need ? sec('falta', 'Qué le falta', need, row('chest', need), 'chest') : null,
      sec('pueblos', d.towns.length === 1 ? 'Su pueblo' : 'Sus pueblos', list(d.towns.map(t => factionOf(t.v).name)), chips(d.towns.map(t => ['home', factionOf(t.v).name, `${t.n} hab. · ${t.houses} ${t.houses === 1 ? 'casa' : 'casas'}`, t.v === me && d.towns.length > 1])) + `<div>${d.towns.map(t => go(t.v.id ?? 0, `Ir a ${factionOf(t.v).name}`)).join('')}</div>`, 'home'),
    ],
    body: others.length ? null : '<p>Para que haya con quién aliarse o pelearse hace falta otro reino. Poné aldeanos lejos de este pueblo y van a fundar el suyo.</p>',
  };
}
// Regalos: los manda el primer pueblo del mundo (root), que es el que pone la comida; el botón sale en su ficha.
function tieHtml(o, me, root) {
  const w = (o.opinion + 1) / 2, color = w >= 0.56 ? '#8fd45f' : w >= 0.44 ? '#f2c94c' : '#ff6b6b';
  return (o.since ? row(o.state === 'war' ? 'sword' : 'pals', o.since, o.state === 'war' ? 'En guerra' : 'Aliados') : '') + (o.met ? pole('Enemigos', 'Amigos', w, color) : '')
    + head('Tratos') + (o.deals.length ? rows(o.deals) : row('scroll', o.state === 'war' ? 'Ninguno: en guerra no comercian' : 'Ninguno por ahora'))
    + head('Por qué se llevan así') + (o.why.length ? rows(o.why) : row('think', 'Todavía no pasó nada importante entre ellos'))
    + (o.past.length ? head('Lo que ya pasó') + rows(o.past) : '')
    + `<div><button class="dip${o.state === 'war' ? '' : ' war'}" data-dip="${o.state === 'war' ? 'peace' : 'war'}:${o.id}:${me}" title="${o.state === 'war' ? 'Los manda a hacer las paces' : `Empieza una guerra entre los dos`}">${o.state === 'war' ? 'Pedirles que hagan la paz' : `Declararle la guerra a ${factionOf(o.c).name}`}</button>${me === root && o.state !== 'war' ? `<button class="dip" data-dip="gift:${o.id}" title="Sale del almacén y hace que se lleven mejor">Regalo (10 comida)</button>` : ''}<button class="dip" data-realm="${o.id}">Ver cómo le va a ${factionOf(o.c).name}</button>${go(o.id, 'Ir en el mapa')}</div>`;
}
