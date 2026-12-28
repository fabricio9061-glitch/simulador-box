// Lo que se ve durante una pelea (world/arena.js): el tanteador de arriba, el resultado al terminar y la ficha del que se toca.
import { SIDES, PEOPLE } from '../world/arena.js?v=541';
import { aName } from '../ai/mind.js';
import { FOODWEB } from '../data/foodweb.js';
import { shieldLeft } from '../world/shield.js';
import { res } from './card.js?v=541';

const FOLK = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
export const unitName = (id, label) => FOLK[id]?.label ?? FOODWEB[id]?.name ?? label ?? id;
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const span = ticks => { const s = Math.round(ticks / 10); return s < 60 ? plural(s, 'segundo', 'segundos') : `${Math.floor(s / 60)} min ${s % 60} s`; };

// ui: { onAgain, onEdit, onExit, img(unidad) }
export function buildArenaHud(el, end, ui) {
  let shown = '', told = null;
  end.addEventListener('click', e => { const k = e.target.closest('[data-do]')?.dataset.do; if (!k) return; if (k === 'watch') { end.hidden = true; return; } ({ again: ui.onAgain, edit: ui.onEdit, exit: ui.onExit })[k](); });
  const side = (T, s, over) => `<div class="ds s${s}" data-side="${s}" style="--c:${SIDES[s].color}"><b>${SIDES[s].name}</b><span class="dn"><strong>${T.up}</strong> / ${T.all}</span><i class="db"><u style="width:${Math.round(T.hp * 100)}%"></u></i>${T.fled ? `<small>${T.loose && !over ? `${T.loose} huyendo` : plural(T.fled, 'huyó', 'huyeron')}</small>` : ''}</div>`;
  const verdict = (w, A) => {
    const O = A.over, W = O.won < 0 ? null : A.tally[O.won], best = O.best, who = best && (w.get(best.e, 'Person')?.name ?? w.get(best.e, 'Carcass')?.who?.name);
    const title = !W ? 'Empate' : `Ganó el bando ${SIDES[O.won].name.toLowerCase()}`;
    const row = s => { const T = A.tally[s], dead = T.all - T.up - T.fled; return `<li style="--c:${SIDES[s].color}"><b>${SIDES[s].name}</b><span>${T.up} de ${T.all} en pie</span><span>${plural(dead, 'baja', 'bajas')}${T.fled ? ` · ${plural(T.fled, 'huyó', 'huyeron')}` : ''}</span></li>`; };
    return `<h2${W ? ` style="--c:${SIDES[O.won].color}"` : ''}>${title}</h2><p>Duró ${span(O.took)}</p><ul>${A.tally.map((T, s) => T.all ? row(s) : '').join('')}</ul>${best && best.downs > 0 ? `<div class="dbest"><img src="${ui.img(best.unit, best.side)}" alt=""><span><small>El que más derribó</small><b>${unitName(best.unit)}${who ? `, ${who}` : ''}</b><i>${plural(best.downs, 'rival', 'rivales')} · ${SIDES[best.side].name}</i></span></div>` : ''}
      <div class="dact"><button class="mbtn main" data-do="again"><b>Otra vez</b></button><button class="mb" data-do="edit">Cambiar los bandos</button><button class="mb" data-do="watch">Mirar el campo</button><button class="mb" data-do="exit">Salir</button></div>`;
  };
  return {
    draw(w, grid, tick) {
      const A = grid?.arena; el.hidden = !A; if (!A) { end.hidden = true; told = null; shown = ''; return; }
      const html = A.tally.map((T, s) => T.all ? side(T, s, A.over) : '').join(''); if (html !== shown) { shown = html; el.innerHTML = html; el.classList.toggle('many', el.children.length > 2); }
      if (A.over && told !== A && tick - A.over.at > 25) { told = A; end.innerHTML = verdict(w, A); end.hidden = false; }
      if (!A.over && told !== A) end.hidden = true;
    },
    hide() { el.hidden = end.hidden = true; told = null; shown = ''; },
  };
}
// La ficha de uno que está peleando. dead: ya cayó.
export function fighterCard(w, f, img) {
  const S = SIDES[f.side], name = w.get(f.e, 'Person')?.name, hp = Math.max(0, f.dead ? 0 : f.c ? f.c.vh ?? 1 : (w.get(f.e, 'Health')?.hp ?? 0) / f.max), sol = f.c ? null : w.get(f.e, 'Soldier'), bow = f.c ? null : w.get(f.e, 'Bow');
  const foe = f.foe && (w.get(f.foe.e, 'Person')?.name ?? aName(f.foe.kind)), busy = f.foe && !f.dead;
  return { img, title: name ?? unitName(f.unit), sub: name ? unitName(f.unit) : '', tags: [`<span class="tag" style="background:${S.color};color:${S.ink}">Bando ${S.name.toLowerCase()}</span>`],
    act: f.dead ? 'Cayó en la pelea' : f.gone ? 'Se escapó del campo' : f.flee ? 'No aguantó más: se está escapando' : busy && f.after ? `Corriendo a ${foe}, que se escapa` : busy ? f.spot || f.bow ? `Peleando con ${foe}` : `Esperando un hueco para atacar a ${foe}` : 'Sin rivales a la vista',
    tiles: [res('hp', 'Salud', hp, hp > 0.5 ? '#8fd45f' : hp > 0.25 ? '#f2c94c' : '#e05d5d', null, 'lo que le queda de vida.', 'Salud', hp < 0.45), res('nrg', 'Aliento', 1 - f.tired, '#f2c94c', null, 'cada golpe cansa. Sin aliento pega más despacio y más flojo, y corre menos.', 'Aliento', f.tired > 0.6),
      res('sword', 'Derribó', null, '#f2a65a', f.downs, 'a cuántos rivales tiró.'), sol?.shield != null ? res('shield', 'Escudo', sol.shield / 130, '#9fd7ff', shieldLeft(sol), 'lo que aguanta el escudo antes de partirse.') : null, bow ? res('dig', 'Flechas', null, '#d9c08a', bow.arrows, 'las que le quedan. Sin flechas pelea a las piñas.') : null] };
}
