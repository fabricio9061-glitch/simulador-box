// Lo que las fichas cuentan de cómo crece una raza (world/race-lore.js): quién la guía, en qué etapa está y qué saberes tiene.
// Vale para las cuatro. kin(e): el botón con la cara y el nombre, que lo sabe armar main.js; order: qué mandó hacer quien guía, en una frase.
import { sec } from './card.js?v=920';
import { cap, head, row } from './card-bits.js?v=920';
import { nameOf } from '../world/family.js';
import { headOf, headTitle, keptIn, LEAD, loreOf, STAGES, stageOf } from '../world/race-lore.js?v=920';

const pct = x => `${Math.min(99, Math.round(x * 100))}%`;
export function headSec(w, v, people, kin, order = '') {
  const L = LEAD[v?.race]; if (!L) return null; const e = headOf(w, v), past = (v.heads ?? []).slice(-5).reverse();
  if (e == null) return sec('guia', 'Quién los guía', 'Todavía nadie', row('star', 'Todavía nadie') + row('scroll', L.how), 'star');
  const with_ = people.filter(o => o !== e && w.get(o, 'Brain')?.follows === e).length;
  return sec('guia', 'Quién los guía', nameOf(w, e), `<div class="gen">${kin(e)}</div>${row('star', headTitle(w, v, e))}${people.length > 1 ? row('pals', with_ === 1 ? 'Lo sigue 1 de los suyos' : `Lo siguen ${with_} de los suyos`) : ''}${order ? row('pick', order) : ''}${row('scroll', L.how)}`
    + (past.length > 1 ? head('Antes de ahora') + past.slice(1).map(q => row('book', q.name, `Día ${q.day}:`)).join('') : ''), 'star');
}
export function stageSec(v) {
  const R = STAGES[v?.race], S = stageOf(v); if (!S) return null; const at = v.stage ?? 0;
  return sec('etapa', 'Etapa', S.name, `${row('flag', S.name, `${at + 1} de ${R.length}:`)}${S.next ? row('up', cap(S.next), 'Para crecer les falta:') : ''}`
    + (Object.keys(v.stages ?? {}).length ? head('Cómo fueron creciendo') + Object.entries(v.stages).reverse().map(([i, d]) => row('scroll', R[i].name, `Día ${d}:`)).join('') : ''), 'flag');
}
// Los saberes del pueblo: los que están vivos, los perdidos y los que faltan (de esos no se cuenta cuáles son: hay que descubrirlos).
export function loreSec(v, people) {
  const T = loreOf(v), ks = Object.keys(T); if (!ks.length) return null; const L = v.lore ?? {}, live = ks.filter(k => L[k]?.n > 0), lost = ks.filter(k => L[k] && !L[k].n && L[k].by), left = ks.length - live.length - lost.length;
  return sec('saberes', 'Saberes', live.map(k => T[k].name).join(', ') || 'Todavía ninguno',
    live.map(k => row('book', `${cap(T[k].does)}. Lo descubrió ${L[k].by} el día ${L[k].day}. Lo ${L[k].n === 1 ? 'sabe' : 'saben'} ${L[k].n} de ${people}${L[k].carved ? `, y está ${keptIn(v.race).is}` : ''}`, `${cap(T[k].name)}:`)).join('')
    + lost.map(k => row('skull', L[k].carved ? `se perdió, pero quedó ${keptIn(v.race).is}: alguien puede ${keptIn(v.race).go}` : 'se perdió con quien lo sabía', `${cap(T[k].name)}:`)).join('')
    + (left ? row('think', left === 1 ? 'Queda 1 por descubrir. Se le ocurre a quien más lo practica' : `Quedan ${left} por descubrir. Se le ocurren a quien más practica`) : ''), 'book');
}
// Lo que sabe uno, lo que está aprendiendo y a quién sigue.
export function mindSec(w, v, e) {
  const T = loreOf(v), b = w.get(e, 'Brain'), ks = Object.keys(T); if (!ks.length) return null; const has = ks.filter(k => b.lore?.[k]), now = Object.entries(b.studying ?? {}).filter(([k, x]) => T[k] && x > 0.02);
  return sec('losabe', 'Los saberes que tiene', has.map(k => T[k].name).join(', ') || 'Todavía ninguno',
    has.map(k => row('book', b.lore[k].own ? 'lo descubrió por su cuenta' : b.lore[k].from ? `se lo enseñó ${b.lore[k].from}` : 'lo aprendió mirando y leyendo', `${cap(T[k].name)}:`)).join('')
    + now.map(([k, x]) => row('think', `lo está aprendiendo (${pct(x)})`, `${cap(T[k].name)}:`)).join('') || row('book', 'Va a aprender de los que saben, o a descubrir algo trabajando'), 'book');
}
export function followText(w, v, e) {
  const o = w.get(e, 'Brain').follows; if (o == null || !w.has(o, 'Person')) return ''; return o === e ? (headOf(w, v) === e ? '' : 'No sigue a nadie: cree que tendría que guiar') : `Sigue a ${nameOf(w, o)}`;
}
