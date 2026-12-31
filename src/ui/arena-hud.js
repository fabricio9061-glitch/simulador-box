// Lo que se ve durante una pelea (world/arena.js): el tanteador de arriba, el resultado al terminar y la ficha del que se toca.
import { BANDS as SIDES, PEOPLE } from '../world/arena.js?v=793';
import { aName } from '../ai/mind.js';
import { FOODWEB } from '../data/foodweb.js';
import { shieldLeft } from '../world/shield.js';
import { ORDERS, orderText, ZOMBIES } from '../world/arena-god.js?v=793';
import { res } from './card.js?v=793';

const FOLK = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
const LOOSE = { fish: 'Pez' };                                              // el que en el mundo es de varias especies y no tiene un nombre solo en FOODWEB
export const unitName = (id, label) => FOLK[id]?.label ?? LOOSE[id] ?? FOODWEB[id]?.name ?? label ?? id;
export const ownName = n => `<span data-nolang>${n}</span>`;                   // un nombre propio no se traduce
const asOwn = n => `\u2060${n}\u2060`;                                         // y adentro de una frase va entre estas marcas (core/lang.js)
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const span = ticks => { const s = Math.round(ticks / 10); return s < 60 ? plural(s, 'segundo', 'segundos') : `${Math.floor(s / 60)} min ${s % 60} s`; };

// ui: { onAgain, onEdit, onExit, img(unidad) }
export function buildArenaHud(el, end, ui) {
  let shown = '', told = null;
  end.addEventListener('click', e => { const k = e.target.closest('[data-do]')?.dataset.do; if (!k) return; if (k === 'watch') { end.hidden = true; return; } ({ again: ui.onAgain, edit: ui.onEdit, exit: ui.onExit })[k](); });
  // Al apretar y no al soltar: el tanteador se vuelve a escribir mientras pelean y el botón podría cambiar en el medio.
  el.addEventListener('pointerdown', e => { if (e.target.closest('[data-do=stop]')) ui.onStop(); });
  el.addEventListener('click', e => { if (e.detail === 0 && e.target.closest('[data-do=stop]')) ui.onStop(); });
  const side = (T, s, stop) => `<div class="ds s${s}" data-side="${s}" style="--c:${SIDES[s].color}"><b>${SIDES[s].name}</b><span class="dn"><strong>${T.live}</strong> / ${T.all}</span><i class="db"><u style="width:${Math.round(T.hp * 100)}%"></u></i>${T.fled ? `<small>${T.fled} huyendo</small>` : ''}${stop ? '<button class="dstop" data-do="stop">Terminar</button>' : ''}</div>`;
  const verdict = (w, A) => {
    const O = A.over, W = O.won < 0 ? null : A.tally[O.won], best = O.best, who = best && (best.name ?? w.get(best.e, 'Person')?.name ?? w.get(best.e, 'Carcass')?.who?.name), alone = W?.all === 1 && A.list.find(f => f.side === O.won)?.name;
    const title = O.cut ? 'Pelea terminada' : !W ? 'Empate' : alone ? `Ganó ${asOwn(alone)}` : O.won === ZOMBIES ? 'Ganaron los zombies' : `Ganó el bando ${SIDES[O.won].name.toLowerCase()}`;
    // Los que tienen nombre puesto: primero los que quedaron en pie, después los que huyeron y los que cayeron, tachados.
    const known = s => { const l = A.list.filter(f => f.side === s && f.name).sort((a, b) => a.dead - b.dead || a.flee - b.flee); return l.length ? `<span class="known" data-nolang>${l.map(f => f.dead ? `<s>${f.name}</s>` : f.name).join(', ')}</span>` : ''; };
    const row = s => { const T = A.tally[s], dead = T.all - T.live; return `<li style="--c:${SIDES[s].color}"><b>${SIDES[s].name}</b><span>${T.live} de ${T.all} en pie</span><span>${plural(dead, 'baja', 'bajas')}${T.fled ? ` · ${plural(T.fled, 'huyó', 'huyeron')}` : ''}</span>${known(s)}</li>`; };
    return `<h2${W ? ` style="--c:${SIDES[O.won].color}"` : ''}>${title}</h2><p>Duró ${span(O.took)}</p><ul>${A.tally.map((T, s) => T.all ? row(s) : '').join('')}</ul>${best && best.downs > 0 ? `<div class="dbest"><img src="${ui.img(best.unit, best.side)}" alt=""><span><small>El que más derribó</small><b><span>${unitName(best.unit)}</span>${who ? `, ${ownName(who)}` : ''}</b><i>${plural(best.downs, 'rival', 'rivales')} · ${SIDES[best.side].name}</i></span></div>` : ''}
      <div class="dact"><button class="mbtn main" data-do="again"><b>Otra vez</b></button><button class="mb" data-do="edit">Cambiar los bandos</button><button class="mb" data-do="watch">Mirar el campo</button><button class="mb" data-do="exit">Salir</button></div>`;
  };
  return {
    draw(w, grid, tick) {
      const A = grid?.arena; el.hidden = !A; if (!A) { end.hidden = true; told = null; shown = ''; return; }
      const last = A.tally.findLastIndex(T => T.all), html = A.tally.map((T, s) => T.all ? side(T, s, s === last && !A.over && (tick - A.hitAt > 600 || tick - A.from > 6000 || A.tally.some(t => t.live && !t.up))) : '').join(''); if (html !== shown) { shown = html; el.innerHTML = html; el.classList.toggle('many', el.children.length > 2); }
      if (A.over && told !== A.over && tick - A.over.at > 25) { told = A.over; end.innerHTML = verdict(w, A); end.hidden = false; }
      if (!A.over) end.hidden = true;
    },
    hide() { el.hidden = end.hidden = true; told = null; shown = ''; },
  };
}
// La ficha de uno que está peleando. dead: ya cayó.
// voice: 'ask' (tiene el Susurro en la mano: las órdenes), 'go' o 'hit' (falta tocar dónde o a quién).
export function fighterCard(w, f, img, voice = null) {
  const V = orderText(f), said = V ? `<p class="voice yes"><b>«${V.say}»</b> <span>${V.text}</span></p>` : '';
  const top = !voice || f.dead ? said : f.zed ? '<p class="voice no"><span>Es un zombie: ya no escucha</span></p>' : voice === 'ask' ? `${said}<div class="ideas">${Object.entries(ORDERS).filter(([k]) => k !== 'free' || f.order).map(([k, t]) => `<button data-whisper="${k}">${t}</button>`).join('')}</div>`
    : `${said}<p class="voice think"><span>${voice === 'go' ? 'Tocá en el mapa el lugar adonde querés que vaya' : 'Tocá al rival que querés que ataque'}</span></p><div class="ideas"><button data-whisper="no">Mejor otra cosa</button></div>`;
  const S = SIDES[f.side], name = f.name ?? w.get(f.e, 'Person')?.name, hp = Math.max(0, f.dead ? 0 : f.c ? f.c.vh ?? 1 : (w.get(f.e, 'Health')?.hp ?? 0) / f.max), sol = f.c ? null : w.get(f.e, 'Soldier'), bow = f.c ? null : w.get(f.e, 'Bow');
  const foe = f.foe && (f.foe.name ? asOwn(f.foe.name) : w.get(f.foe.e, 'Person')?.name ?? aName(f.foe.kind)), busy = f.foe && !f.dead;
  const ill = [f.ill ? 'Con la peste' : null, f.tox ? 'Enfermo por el Mutágeno' : null, !f.zed && (f.c ? f.c : w.get(f.e, 'Brain'))?.zv ? 'Infectado' : null, f.morph ? 'Está mutando' : null].filter(Boolean).map(t => `<span class="tag">${t}</span>`);
  return { img, top, title: name ? ownName(name) : unitName(f.unit), sub: name ? unitName(f.unit) : '', tags: [`<span class="tag" style="background:${S.color};color:${S.ink}">${f.side === ZOMBIES ? 'Zombie' : `Bando ${S.name.toLowerCase()}`}</span>`, ...ill],
    act: f.dead ? 'Cayó en la pelea' : f.tox && f.stun > (w.arenaNow ?? 0) ? 'Se retuerce por el Mutágeno' : f.stun > (w.arenaNow ?? 0) && f.how !== 'swim' && f.unit !== 'tortoise' ? 'Lo tiraron al suelo y se está levantando' : f.under ? 'Va por abajo de la tierra: ahí nadie le pega' : f.ride && f.foe ? `Se le subió a ${foe} y lo muerde` : f.stun > (w.arenaNow ?? 0) ? 'Quedó panza arriba y no se puede mover' : f.how === 'stuck' ? 'Varado: fuera del agua casi no se mueve' : f.mode === 'perch' && f.how === 'fly' && !f.flee ? 'Se posó a recuperar el aire' : f.hide ? 'Se escapó y está recuperando el aliento' : f.flee ? 'No aguantó más: se está escapando' : busy && f.seek ? `Buscando a ${foe}` : busy && f.after ? `Corriendo a ${foe}, que se escapa` : busy ? f.spot || f.bow || f.how === 'swim' || f.how === 'fly' ? `Peleando con ${foe}` : `Esperando un hueco para atacar a ${foe}` : 'Sin rivales a la vista',
    tiles: [res('hp', 'Salud', hp, hp > 0.5 ? '#8fd45f' : hp > 0.25 ? '#f2c94c' : '#e05d5d', null, 'lo que le queda de vida.', 'Salud', hp < 0.45), res('nrg', 'Aliento', 1 - f.tired, '#f2c94c', null, 'cada golpe cansa. Sin aliento pega más despacio y más flojo, y corre menos.', 'Aliento', f.tired > 0.6),
      res('sword', 'Derribó', null, '#f2a65a', f.downs, 'a cuántos rivales tiró.'), sol?.shield != null ? res('shield', 'Escudo', sol.shield / 130, '#9fd7ff', shieldLeft(sol), 'lo que aguanta el escudo antes de partirse.') : null, bow ? res('dig', 'Flechas', null, '#d9c08a', bow.arrows, 'las que le quedan. Sin flechas pelea a las piñas.') : null] };
}
