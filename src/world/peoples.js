// Cómo ve cada pueblo a los demás cuando hay razas distintas de por medio. Acá se mira y se opina; lo que hace quien guía está en envoy.js.
// · Los orcos respetan la fuerza y a quien peleó a su lado. · Los enanos miden a los demás por los tratos cumplidos, y no olvidan lo que les sacaron.
// · Los elfos se fijan en cómo tratan al bosque. · Los aliens tienen curiosidad por todos, y desconfían de quien vive peleando.
// · Entre la gente depende del carácter de quien manda. (Todo esto lo decidimos nosotros.)
// Que un regalo abra la puerta y que comerciar seguido haga confiar pasa de verdad: el kula de las islas Trobriand (en.wikipedia.org/wiki/Kula_ring).
import { custom } from './customs.js?v=905';
import { sayLife, viewOf } from './life.js?v=905';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { armedOf } from './armed.js';
import { nameOf } from './family.js';
import { factionOf } from './kingdoms.js';
import { headOf, headTitle } from './race-lore.js?v=905';
import { rankLabel } from './realm.js?v=905';
import { temperOf } from './society.js?v=905';
import { stumpsNear } from './elf-folk.js?v=905';

const id = v => v.id ?? 0, name = v => factionOf(v).name, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mixed = (a, b) => !!(a?.race || b?.race);                     // entre pueblos de la gente siguen las reglas de siempre (diplomacy.js)
export const adultsOf = (w, v) => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === id(v) && !w.has(e, 'Carcass') && lifeStage(w, e) !== 'young');

// Quién decide por el pueblo, y cómo se lo nombra: «el jefe del clan Urgash».
export const rulerOf = (w, v) => (v?.race ? headOf(w, v) : v?.leader != null && w.has(v.leader, 'Person') && w.has(v.leader, 'Health') && !w.has(v.leader, 'Carcass') ? v.leader : null);
export function rulerText(w, v, e = rulerOf(w, v)) {
  if (e == null) return '';
  const F = w.get(e, 'Sex')?.sex === 'F', t = v.race ? headTitle(w, v, e).toLowerCase() : rankLabel(w, e); if (/^(el|la) /.test(t)) return nameOf(w, e); return `${F || t === 'primera luz' ? 'la' : 'el'} ${t} ${nameOf(w, e)}`;
}
// La fuerza de un pueblo a ojo: cuántos adultos, cómo están y con qué se defienden.
export const mightOf = (w, v) => adultsOf(w, v).reduce((n, e) => { const h = w.get(e, 'Health'); return n + h.hp / h.max * (0.7 + armedOf(w, e) * 0.5); }, 0);
const wars = v => Object.values(v.relations ?? {}).filter(r => r.state === 'war').length;
const takenBy = r => Object.values(r?.taken ?? {}).reduce((a, b) => a + b, 0);

// Cómo ve a (con quien lo guía) a b. Devuelve { k: de -1 a 1, why: [[dibujo, texto, cuánto]] }.
export function regard(w, grid, a, b, tick) {
  const r = a.relations?.[id(b)] ?? {}, B = name(b), A = name(a), why = [], add = (icon, k, text) => { if (Math.abs(k) >= 0.03) why.push([icon, text, k]); };
  const trades = r.trades ?? 0, took = takenBy(r), R = rulerOf(w, a), m = R != null ? mindOf(w, R) : null, fresh = at => at != null && tick - at < 10 * TPD;
  if (R != null) { const V = viewOf(w, R, b.race ?? null, id(b), tick); if (V.m) add(V.k < 0 ? 'tense' : 'heart', clamp(V.k * 0.5, -0.4, 0.35), `${nameOf(w, R)}, que decide en ${A}, no se olvida: ${sayLife(V.m)}`); }   // lo que vivió el que decide
  switch (a.race) {
    case 'orc': {
      const q = mightOf(w, b) / Math.max(1, mightOf(w, a)); r.ratio = q;
      add('sword', clamp((q - 0.75) * 0.5, -0.3, 0.3), q > 0.75 ? `en ${A} respetan a ${B}: los ven fuertes` : `en ${A} no respetan a ${B}: los ven débiles`);
      break;
    }
    case 'dwarf':
      add('scroll', Math.min(0.4, trades * 0.08), `en ${A} cuentan los tratos: ${B} cumplió ${trades === 1 ? 'uno' : trades}`);
      add('danger', -Math.min(0.7, took * 0.07), `en ${A} no se olvidan de lo que les sacó gente de ${B}`);
      break;
    case 'elf': {
      const n = b.race === 'elf' ? 0 : stumpsNear(grid, b, tick).length; r.stumps = n;
      add('axe', -Math.min(0.5, n * 0.016), `a ${A} le duele el bosque: alrededor de ${B} hay ${n} ${n === 1 ? 'tocón' : 'tocones'}`);
      if (n < 4) add('leaf', 0.18, `en ${A} ven que alrededor de ${B} el bosque sigue en pie`);
      if (b.sparing?.for === id(a) && b.sparing.until > tick) add('leaf', 0.25, `${B} prometió cuidar los árboles, y en ${A} lo valoran`);
      break;
    }
    case 'alien':
      add('think', 0.2, `en ${A} sienten curiosidad por ${B}`);
      if (trades) add('chest', Math.min(0.2, trades * 0.07), `en ${A} estudian todo lo que les cambió ${B}`);
      if (wars(b)) add('tense', -0.35, `en ${A} no entienden por qué ${B} vive peleando`);
      break;
    default: {
      const t = R != null ? temperOf(w, R) : 'justo';
      add(t === 'tirano' ? 'tense' : 'calm', t === 'tirano' ? -0.22 : t === 'generoso' ? 0.18 : 0.04, t === 'tirano' ? `${nameOf(w, R)}, que manda en ${A}, no se fía de nadie de afuera` : t === 'generoso' ? `${nameOf(w, R)}, que manda en ${A}, quiere llevarse bien con todos` : `en ${A} les dan una oportunidad`);
      if (b.race && !trades) add('think', -0.1, `en ${A} todavía les parecen raros los de ${B}`);
    }
  }
  if (a.race !== 'dwarf') { add('chest', Math.min(0.2, trades * 0.05), `a ${A} le sirve comerciar con ${B}`); add('danger', -Math.min(0.35, took * 0.045), `en ${A} se ofendieron: gente de ${B} sacó cosas en su tierra`); }
  { const T = custom(a, 'trade'), G = custom(a, 'arms'), H = custom(a, 'host');   // lo que le quedó de costumbre al pueblo (customs.js)
    add('chest', 0.28 * Math.max(0, T), `en ${A} ya es costumbre tratar con los de afuera`); if (!(trades >= 3) && r.state !== 'ally') add('sword', -0.25 * Math.max(0, G), `en ${A} viven en guardia, y a ${B} casi no lo conocen`);
    add(H > 0 ? 'heart' : 'tense', 0.18 * H, H > 0 ? `en ${A} reciben bien al que llega` : `en ${A} miran mal a los de afuera`); }
  if (fresh(r.aidAt)) add('heart', 0.25, `${B} les dio comida cuando pasaban hambre`);
  if (fresh(r.foughtAt)) add('pals', a.race === 'orc' ? 0.4 : 0.25, `${B} peleó al lado de ${A}`);
  if (fresh(r.deafAt)) add('tense', -0.15, `${B} no quiso escuchar lo que le pidieron desde ${A}`);
  if (Object.entries(a.relations ?? {}).some(([k, q]) => q.state === 'war' && b.relations?.[k]?.state === 'war')) add('sword', 0.2, `${A} y ${B} tienen un enemigo en común`);
  if (m) { const k = (m.social - 0.5) * 0.3; add(k > 0 ? 'pals' : 'tense', Math.abs(k) < 0.05 ? 0 : k, k > 0 ? `a ${nameOf(w, R)}, de ${A}, le gusta tratar con los de afuera` : `${nameOf(w, R)}, de ${A}, prefiere no tratar con los de afuera`); }
  return { k: clamp(why.reduce((n, q) => n + q[2], 0), -1, 1), why };
}
export const worstOf = G => G.why.filter(q => q[2] < 0).sort((x, y) => x[2] - y[2])[0]?.[1] ?? null;
