// Parir: cómo nace la cría de los animales grandes y de la gente (los que tienen Pregnancy). Las criaturas chicas: world/critter-birth.js.
// · Antes, al cumplirse la gestación aparecía la camada entera de golpe en la casilla de la madre. Ahora la madre deja lo que hacía, se
//   aparta, se echa y hace fuerza (ai/jobs/birth-jobs.js); las crías salen de a una, de atrás de ella, mojadas, y cada una tarda lo suyo
//   en moverse. Un susto antes de la primera la hace levantarse y esperar, como las de verdad.
// · Todo lo que hay que recordar son datos sueltos, para que la partida se guarde en medio de un parto: Pregnancy.lab en la madre y
//   Brain.nb en la recién nacida.
import { SPECIES } from '../data/species.js';
import { halfLong } from './bodies-apart.js';
import { openWay } from './height.js';
import { FEET } from '../ai/reach.js';

// lead: cuánto antes de tiempo se aparta; push: cuánto hace fuerza hasta la primera; out: lo que tarda en salir cada una; gap: entre una y otra;
// up: lo que tarda en pararse (0: nace ciega o débil y se arrastra hasta la panza); how: echada, parada (la elefanta) o sentada (la gorila);
// dry: la lame hasta secarla (la chancha y la jabalina no). Todo en pasos: diez por segundo.
const HOOF = { lead: 420, push: 170, out: 90, gap: 90, up: 260, how: 'lie', dry: true }, CUB = { lead: 360, push: 130, out: 45, gap: 60, up: 0, how: 'lie', dry: true };
const FARROW = { ...HOOF, push: 110, out: 34, gap: 40, up: 70, dry: false }, TINY = { ...CUB, lead: 200, push: 70, out: 26, gap: 24 };
export const BIRTH = {
  cow: HOOF, moose: { ...HOOF, up: 300 }, unicorn: { ...HOOF, up: 260 }, deer: { ...HOOF, push: 140, out: 70, up: 210 }, sheep: { ...HOOF, push: 140, out: 65, up: 190 }, goat: { ...HOOF, push: 140, out: 60, up: 170 },
  elephant: { ...HOOF, lead: 480, push: 230, out: 56, up: 330, how: 'stand' }, gorilla: { ...CUB, push: 150, out: 60, how: 'sit' },
  human: { ...CUB, lead: 520, push: 260, out: 0, gap: 60 }, pig: FARROW, boar: FARROW, cerdoli: FARROW,
  lion: CUB, wolf: CUB, dog: CUB, cat: { ...CUB, out: 34, gap: 46 }, bear: CUB, fox: { ...CUB, out: 34, gap: 46 }, otter: TINY, ratel: TINY, meerkat: TINY, aardvark: { ...CUB, up: 0 }, rabbit: TINY, mouse: TINY,
};
export const birthOf = id => BIRTH[id] ?? CUB;
export const MILK = 220;                                                  // lo que la madre se queda con las que nacen ciegas, mamando por primera vez
const LATE = 1200, GRACE = 420;                                          // si no la dejan tranquila, nacen igual; y lo que se le da a la que tiene cueva para llegar
const denned = b => b.warren != null || b.osera != null;

// Las que están pariendo o recién parieron: lo miran los suyos (la manada de la elefanta, la familia). No se guarda: se arma solo.
const around = new Map();
export const seen = (mom, tick, born = false) => around.set(mom, { tick, born });
export function laboring(w, tick) { const out = []; for (const [m, v] of around) { if (tick - v.tick > 15 || !w.has(m, 'Health')) around.delete(m); else out.push([m, v.born]); } return out; }

// ¿Ya siente que le toca? La que cavó su cueva para parir ahí tiene un rato más para meterse.
export function inLabor(w, e, tick) {
  const preg = w.get(e, 'Pregnancy'); if (!preg) return false;
  const id = w.get(e, 'Species').id, sp = SPECIES[id]; if (sp.eggs || sp.eggLayer) return false;
  return tick >= (denned(w.get(e, 'Brain')) && !(preg.lab?.k > 0) ? preg.dueAt + GRACE : preg.dueAt - birthOf(id).lead);
}

// Un paso del parto. count(): cuántas vienen; bear(): nace una; done(): terminó. Lo llama systems/reproduction.js.
export function laborTick(ctx, mom, preg, { count, bear, done }) {
  const { w, tick } = ctx, b = w.get(mom, 'Brain'), id = w.get(mom, 'Species').id, B = birthOf(id);
  if (tick < preg.dueAt - B.lead) return;
  const lab = preg.lab ??= { t: 0, k: 0, n: -1, next: 0 }, aloft = !!w.get(mom, 'Mover')?.aloft;
  const hid = !!(b.inDen || b.inside), set = !aloft && (hid || b.job?.type === 'Labor' && !!b.job.down);   // bajo tierra o en su casa no se la ve, pero pasa lo mismo
  if (set) seen(mom, tick);
  if (!lab.k) {
    if (set) lab.t++; else if (lab.t > 0 && tick % 3 === 0) lab.t--;     // un susto la corta: los dolores aflojan
    if (tick < preg.dueAt || aloft || (lab.t < B.push && tick < preg.dueAt + LATE)) return;
    if (lab.n < 0) lab.n = count();
  } else if (tick < lab.next || (!set && tick < lab.next + 400)) return;
  if (lab.k >= lab.n) { done(); return; }
  const kid = bear();
  lay(ctx, mom, kid, B, lab.k++, hid);
  lab.next = tick + (hid ? 24 : B.out + (lab.k < lab.n ? B.gap : 25));
}

// Dónde queda la recién nacida: detrás de la madre, en suelo firme; en la cueva o en la casa, con ella.
const firm = (grid, x, y) => grid.passable(Math.floor(x), Math.floor(y), false) && !(grid.built?.[Math.floor(y) * grid.w + Math.floor(x)]);
export function roomBehind(w, grid, e, face) {
  const p = w.get(e, 'Position'), x = p.x - face * (halfLong(w, e) * 1.65 + 0.08);
  return Math.floor(x) === Math.floor(p.x) || (grid.inside(Math.floor(x), Math.floor(p.y)) && firm(grid, x, p.y) && openWay(grid, p.x, p.y + FEET, x, p.y + FEET));
}
function lay(ctx, mom, kid, B, k, hid) {
  const { w, grid, tick } = ctx, p = w.get(mom, 'Position'), q = w.get(kid, 'Position'), b = w.get(mom, 'Brain'), kb = w.get(kid, 'Brain'), face = p.face ?? 1;
  kb.nb = { at: tick, out: hid ? 0 : B.out, k, face, hid: hid ? 1 : 0 }; kb.nextThink = tick;
  q.x = p.x; q.y = p.y; q.face = -face;                                  // sale de cabeza: mira para el otro lado que la madre
  if (hid) { if (b.inDen) { kb.inDen = true; kb.burrow = b.burrow ?? null; kb.den = b.den ?? null; } else kb.inside = true; return; }
  const x = p.x - face * (halfLong(w, mom) + halfLong(w, kid) * 0.9);
  if (roomBehind(w, grid, mom, face)) q.x = x; else q.x = Math.max(Math.floor(p.x) + 0.04, Math.min(Math.floor(p.x) + 0.96, x));
  q.y = p.y + 0.02;
}
// Cuánto salió ya (0 a 1), de a empujones.
export function outBy(nb, now) { const u = nb.out ? Math.max(0, Math.min(1, (now - nb.at) / nb.out)) : 1; return u - Math.sin(u * Math.PI * 6) / (Math.PI * 6) * 0.95; }
// Cuánto le falta secarse (1: recién salida).
export const WET = 520;
export const damp = (nb, now) => Math.max(0, Math.min(1, 1 - (now - nb.at - nb.out - 60) / WET));
export const kidsBeside = (w, mom, tick) => { const out = []; for (const o of w.query('Family', 'Brain', 'Health')) if (w.get(o, 'Family').mother === mom && w.get(o, 'Brain').nb && tick - w.get(o, 'Brain').nb.at < 900) out.push(o); return out; };
