// Las secuelas de la radiación en los animales, como las que se vieron en Chernóbil: golondrinas con plumas blancas (una de cada siete),
// ranas mucho más oscuras (la melanina las protege), crías más chicas. Los raros viven menos, y la mayoría de las crías nace normal.
// · mut (en los genes de los grandes, en la criatura si es de las chicas): con qué nació. Se hereda a veces.
// · scar: lo que le quedó a uno que se enfermó fuerte y se salvó: mechones blancos donde se le había caído el pelo.
// La gente se enferma, pero no lleva estas marcas.
import { hash } from '../core/rng.js';

const NEW = 0.4, KEEP = 0.4, KINDS = [['spots', 0.52], ['dark', 0.76], ['small', 0.94], ['white', 1]];
const PLAIN = new Set(['bee', 'ant', 'termite', 'fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'caterpillar', 'maggot', 'wriggler', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm', 'krill', 'whale']);   // de estos no se notaría
let seq = 0;
const roll = s => hash(++seq, s, 87);
// Cuánto pesa en las crías lo que juntó un padre: 0 a 1.
export const taint = o => Math.min(1, Math.max((o?.dose ?? 0) > 0.12 ? 0.35 + o.dose * 0.6 : 0, (o?.scar ?? 0) * 0.7));
export const tough = mut => (mut?.k === 'dark' ? 0.55 : 1);               // la melanina frena parte de la radiación
function draw(a, b, ta, tb, frog, seed) {
  for (const m of [a, b]) if (m && roll(seed) < KEEP) return { k: m.k, gen: (m.gen ?? 0) + 1 };
  if (roll(seed + 1) >= NEW * (1 - (1 - ta) * (1 - tb))) return null;
  const r = roll(seed + 2);
  return { k: frog && r < 0.8 ? 'dark' : KINDS.find(q => r < q[1])[0], gen: 0 };
}
// Genes de una cría de animal grande. dad: los genes del padre; dadH: su salud, si sigue vivo.
export function radGenes(id, genes, mom, dad, momH, dadH) {
  const ta = taint(momH), tb = taint(dadH);
  if (id === 'human' || !(ta || tb || mom?.mut || dad?.mut)) return genes;
  const m = draw(mom?.mut, dad?.mut, ta, tb, false, 5);
  if (!m) return genes;
  genes.mut = m;
  if (m.k === 'small') genes.size *= 0.78;
  if (m.k !== 'dark') genes.frail = 0.7;                                  // vive menos
  return genes;
}
// Lo mismo para una criatura chica recién nacida. ps: los padres.
export function radBorn(c, ps) {
  const [a, b] = ps, ta = taint(a), tb = taint(b);
  if (PLAIN.has(c.k) || c.mut || !(ta || tb || a.mut || b.mut)) return;
  const m = draw(a.mut, b === a ? null : b.mut, ta, b === a ? 0 : tb, c.k === 'frog', c.e);
  if (!m) return;
  c.mut = m;
  if (m.k === 'small') c.sz = (c.sz ?? 1) * 0.78;
  if (m.k !== 'dark' && c.agemax) c.agemax = Math.round(c.agemax * 0.7);
}
// No todas llegan a nacer. ¿Esta se pierde?
export const lost = (momH, seed) => { const t = taint(momH); return t > 0 && roll(seed) < t * 0.4; };
// De los que se salvaron, cuatro de cada diez no pueden tener crías (lo que se vio en los machos de las aves de las zonas peores).
export const sterile = (H, e) => (H?.scar ?? 0) > 0 && hash(e, 6, 88) < 0.4;
// Para la ficha.
export function radText(mut, scar, fem) {
  const g = (m, f) => (fem ? f : m), out = [];
  if (mut) out.push(`${mut.gen ? `Heredó una secuela de la radiación` : 'Secuela de la radiación'}: ${mut.k === 'spots' ? 'nació con manchas blancas' : mut.k === 'white' ? `nació ${g('blanco', 'blanca')}` : mut.k === 'dark' ? `nació más ${g('oscuro', 'oscura')}, y eso ${g('lo', 'la')} protege un poco` : `nació más ${g('chico', 'chica')} que los demás`}`);
  if (scar > 0) out.push('Se salvó de la radiación: ve menos que antes y le cuesta tener crías');
  return out.join(' · ');
}
