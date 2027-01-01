// Renacuajos: cada uno es un individuo, con su mente, y cambia de cuerpo mientras crece.
// · Recién salido: chiquito, con las branquias afuera como plumitas. Solo raspa algas.
// · Cabezón: cuerpo redondo y cola larga. Sigue con las algas; cuando le entra una larva en la boca empieza a animarse.
// · Con patas de atrás: ya es grande y además de algas caza larvas de mosquito. Se arrima planeando, con la cola quieta para que no lo sientan, y al final
//   pega el coletazo. Cuanto más grande, mejor le sale; el chico casi siempre las espanta.
// · Con las cuatro patas: la cola se le va achicando y vive de ella. No come, porque la boca le está cambiando. Después sale a la orilla: es una ranita.
// Crece según lo que come: con la panza floja tarda más, y cada larva lo adelanta un poco. También sube a tomar aire: el chico chupa una burbuja
// desde abajo, porque no tiene fuerza para romper la superficie; el grande asoma la boca.
// Lo leído: tadpoles.wp.st-andrews.ac.uk/kids/life-cycles, nhm.ac.uk (frogspawn, tadpoles and froglets), connectsci.au ZO19065 (cazan larvas planeando) y
// pmc.ncbi.nlm.nih.gov/articles/PMC7062013 (cómo respiran). No todas las especies cazan larvas; las de esta isla, sí.
import { newKind } from './kinds.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=883';
import { hash } from '../core/rng.js';
import { decide } from '../ai/critter-brain.js';
import { fed } from './vitals.js';
import { die } from './critter-mind.js';
import { squirm } from './mosquitoes.js';
import { swimTo, coastOn, spot, wriggler, refuge, len, BITE } from './pond-life.js';

const DAY = TICKS_PER_DAY, META = 5 * DAY;                               // días de renacuajo hasta salir rana, si come bien
const ROUND = 0.12, LEGS = 0.55, FOUR = 0.82;                            // cuánto creció (0 a 1) al pasar a cada etapa
const HUNTS = 0.3;                                                      // desde acá le entra una larva en la boca
export const tadG = c => c.g ?? Math.min(1, (c.age ?? 0) / META);        // (en las partidas de antes crecía solo con la edad)
export const tadStage = c => { const g = tadG(c); return g < ROUND ? 0 : g < LEGS ? 1 : g < FOUR ? 2 : 3; };
export const changing = c => tadG(c) >= FOUR;                            // vive de su cola: gasta poco y no come
const skill = g => Math.max(0, Math.min(1, (g - HUNTS) / 0.45));          // qué tan bien caza

export function tadStep(grid, rng, c, tick, env, L, P) {
  const g = c.g = tadG(c) + (0.72 + 0.4 * (c.vf ?? 0.6)) / META, stage = tadStage(c), can = skill(g);
  if (g >= 1) { metamorph(grid, rng, c, L, env); return; }
  if (P && c.s !== 'flee') {                                              // un pez que lo persigue o un pato que mete la cabeza cerca
    let fear = null;
    { const o = P.hunted?.get(c); if (o && o.prey === c && Math.hypot(o.x - c.x, o.y - c.y) < 1) fear = o; }
    if (!fear) for (const o of P.ducks) if (o.s === 'dabble' && Math.hypot(o.x - c.x, o.y - c.y) < 0.8) { fear = o; break; }
    if (fear && rng() < 0.4) { const a = Math.atan2(c.y - fear.y, c.x - fear.x) + (rng() - 0.5); c.s = 'flee'; c.prey = null; c.tx = c.x + Math.cos(a); c.ty = c.y + Math.sin(a); c.t = 30; }
  }
  if (c.s === 'flee') { if (swimTo(grid, L, c, c.tx, c.ty, 0.03, true) || --c.t <= 0) c.s = 'swim'; return; }
  if (c.s === 'stalk' || c.s === 'nab') { hunt(grid, rng, c, tick, L, can); return; }
  if (c.s === 'gulp') {                                                  // arriba, tomando aire
    coastOn(grid, L, c); if (--c.t > 0) return;
    c.airAt = tick; c.s = 'swim'; c.t = 0; if (g > 0.45) env.rings?.push([c.x, c.y]);
  }
  if (c.s === 'graze') { coastOn(grid, L, c); if (--c.t <= 0) c.s = 'swim'; return; }
  if (c.s === 'rest') { coastOn(grid, L, c); if (--c.t > 0) return; c.s = 'swim'; }
  if (!swimTo(grid, L, c, c.tx, c.ty, stage === 0 ? 0.007 : 0.01) && --c.t > 0) return;
  c.t = 40 + Math.floor(rng() * 80);
  // Qué siente cerca: un pez grande, los suyos, una larva que le entra en la boca.
  let threat = 0, kin = 0, kx = 0, ky = 0, kd = 9;
  for (const o of P?.fish ?? []) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (len(o) > 0.3 && d < 1.6) threat = Math.max(threat, 1 - d / 1.6); }
  for (const o of P?.tad ?? []) { if (o === c) continue; const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < 3) { kin++; kx += o.x; ky += o.y; kd = Math.min(kd, d); } }
  const eats = stage < 3, sees = 0.7 + 0.7 * can, prey = eats && can > 0 ? wriggler(grid, P, c, L, sees) : null;
  const food = env.cs.food[L.id] ?? 0, bite = BITE * (0.15 + 0.4 * g), algae = eats && food > bite;
  if (c.airAt == null) c.airAt = tick - Math.floor(rng() * 400);
  const air = stage ? (tick - c.airAt) / (stage === 3 ? 260 : 900 - 350 * g) : 0;   // de recién nacido le alcanza con las branquias
  const want = decide(c, tick, rng, {
    can: eats ? ['Graze', 'Hunt', 'Hide', 'Social', 'Rest', 'Explore', 'Breathe'] : ['Hide', 'Social', 'Rest', 'Explore', 'Breathe'], night: env.hour < 5 || env.hour >= 21,
    food: algae ? 1 : 0, fear: refuge(grid, c) ? threat * 0.3 : threat, alone: kin ? Math.min(1, kd / 2) : 0.7,
    prey: prey ? Math.max(0.1, 1 - Math.hypot(prey.x - c.x, prey.y - c.y) / 2) : 0, huntBelow: 0.95,   // un bocadito siempre entra
    extra: { ...(algae ? {} : { Graze: 0 }), Breathe: air > 0.6 ? (air - 0.6) * 1.3 : 0 }, add: prey ? { Hunt: 0.45 * can } : {},   // de chico le tira más la lama; de grande, la carne
  });
  if (want === 'Breathe') { c.s = 'gulp'; c.t = g > 0.45 ? 14 : 20; return; }
  if (want === 'Hunt' && prey) { c.s = 'stalk'; c.prey = prey; c.t = 200; return; }
  if (want === 'Graze' && algae) { env.cs.food[L.id] = food - bite; c.s = 'graze'; c.t = 40 + Math.floor(rng() * 30); return; }   // raspa la lama verde de las piedras y el fondo
  if (want === 'Rest') { c.s = 'rest'; c.t = 60 + Math.floor(rng() * 80); return; }
  const p = want === 'Hide' ? spot(grid, L, rng, c.x, c.y, 1.5, true) : want === 'Social' && kin ? spot(grid, L, rng, kx / kin, ky / kin, 0.5, true) : spot(grid, L, rng, c.x, c.y, 1, true);   // siempre en el agua baja de la orilla
  if (p) { c.tx = p[0]; c.ty = p[1]; }
}
// Se arrima planeando; cuando la tiene a tiro, el coletazo. La larva que lo siente se retuerce para otro lado.
function hunt(grid, rng, c, tick, L, can) {
  const p = c.prey, d = p ? Math.hypot(p.x - c.x, p.y - c.y) : 9, lost = () => { c.prey = null; c.s = 'swim'; c.t = 30 + Math.floor(rng() * 40); c.tx = c.x; c.ty = c.y; };
  if (!p || p.gone || p.L !== c.L || d > 1.8 || --c.t <= 0) { lost(); return; }
  if (c.s === 'stalk') {
    if (d > 0.38) { swimTo(grid, L, c, p.x, p.y, 0.007 + 0.005 * can); return; }
    c.s = 'nab'; c.t = 30; if (rng() < 1.1 - 0.6 * can) squirm(p, c.x, c.y, rng);
  }
  swimTo(grid, L, c, p.x, p.y, 0.02 + 0.014 * can, true);
  if (Math.hypot(p.x - c.x, p.y - c.y) > 0.16) return;
  if (rng() < 0.3 + 0.6 * can) { die(p, 'renacuajo'); fed(c, 0.12); c.g = Math.min(1, c.g + 0.012); c.prey = null; c.s = 'rest'; c.t = 15; c.nabAt = tick; }
  else { squirm(p, c.x, c.y, () => 0.2); lost(); }                       // cerró la boca en el agua
}
// Ya tiene las cuatro patas y casi nada de cola: sale a la orilla convertido en ranita.
function metamorph(grid, rng, c, L, env) {
  const ring = env.ring(L);
  let best = null, bd = 3;
  for (let k = 0; k < 16 && ring.length; k++) {
    const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - c.x, y - c.y);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  if (!best) { c.t = 30; return; }
  const full = env.frogs(L) >= env.room(L);
  c.k = 'frog'; newKind(); c.x = best[0]; c.y = best[1]; c.z = 0; c.young = true; c.s = 'sit'; c.t = full ? 40 : 60 + Math.floor(rng() * 100);
  if (full) c.leave = true;                                              // la orilla ya está llena: se va a buscar otra laguna
  c.voice = c.sex === 'M'; c.face = c.tx >= c.x ? -1 : 1;
  c.agemax = Math.round((3 + hash(c.e ?? 0, 5, 77) * 1.5) * YEAR);      // ahora vive lo que vive una rana
  c.tx = undefined; c.ty = undefined; c.hx = undefined; c.hy = undefined; c.g = undefined; c.prey = undefined; c.airAt = undefined;
  env.cs.metaToday = (env.cs.metaToday ?? 0) + 1; env.cs.metaLake = L.name;
}

// ---- la ficha ----
const ABOUT = [
  'Recién salió del huevo: respira por unas branquias que le asoman como plumitas, y solo come algas',
  'Pura cabeza y cola. Come algas; cuando sea más grande también va a cazar larvas de mosquito',
  'Ya le salieron las patas de atrás. Además de algas caza larvas de mosquito, y cuanto más grande, mejor le sale',
  'Ya tiene las cuatro patas y la cola se le achica: vive de ella y no come. En cualquier momento sale a la orilla convertido en ranita',
];
export function tadInfo(grid, c, lake) {
  const g = tadG(c), S = tadStage(c), tick = grid.tickNow ?? 0;
  const doing = c.s === 'graze' ? 'raspando la lama verde del fondo con su boquita' : c.s === 'flee' ? '¡escapando de alguien que se lo quiere comer!' : c.s === 'stalk' ? 'planeando hacia una larva de mosquito, con la cola quieta para que no lo sienta' : c.s === 'nab' ? '¡a los coletazos detrás de una larva!'
    : c.s === 'gulp' ? (g > 0.45 ? 'asomando la boca para tomar aire' : 'chupando una burbuja de aire desde abajo') : c.nabAt > tick - 40 ? 'tragándose una larva de mosquito' : c.s === 'rest' ? 'quieto en el fondo, descansando' : c.want === 'Hide' ? 'escondiéndose entre las plantas de la orilla' : 'nadando en el agua baja de la orilla';
  return `<strong>Renacuajo</strong>${lake} · ${doing} · Creció ${Math.round(g * 100)}%. ${ABOUT[S]}. Se lo comen los peces, los patos y las garzas: de cada puesta llegan a rana unos pocos`;
}
// Lo que come ahora, si no es lo de siempre: [en dos palabras, el detalle].
export const tadFood = c => (changing(c) ? ['Nada: vive de su cola', 'Le está cambiando la boca. Hasta que sea ranita vive de la cola, que se le va achicando'] : tadG(c) < HUNTS ? ['Algas', 'Todavía es chico y raspa la lama verde del fondo. Cuando crezca también va a cazar larvas de mosquito'] : null);
export function tadThought(c) {
  const g = tadG(c), S = tadStage(c);
  if (c.s === 'stalk') return 'Quieta la cola… que no me sienta.';
  if (c.s === 'nab') return '¡Ahora!';
  if (c.s === 'gulp') return g > 0.45 ? 'Una bocanada y bajo.' : 'No puedo romper el techo del agua: chupo una burbuja.';
  if (c.s === 'flee') return '¡Algo grande! ¡A las plantas!';
  if (S === 3) return 'Tengo brazos. La cola ya casi no la uso.';
  if (S === 2 && (c.vf ?? 1) < 0.6) return 'Tengo hambre de algo que se mueva.';
  return null;
}
