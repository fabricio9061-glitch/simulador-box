// El Mutágeno (pestaña Divinidad): un químico que hace mutar a algunas criaturas. Solo muta: a como era la devuelve el Antídoto (revert).
// · El que muta sigue siendo EL MISMO: su memoria, su familia, sus miedos y sus recuerdos. Lo que cambia es la especie (Species.id), y con ella el cuerpo, la
//   fuerza y lo que hace. En Brain.mutant queda qué era antes.
// · Nadie cambia de golpe: en Brain.morph está cuándo empezó y para qué lado va, y stature() dice de qué tamaño se lo ve en cada momento.
// · Para que otra criatura mute: su especie nueva en src/data (con mutant: la de antes), una línea en MUTATIONS, su cuerpo en render y su mente en ai.
// No tiene que ver con las secuelas de la tierra radiactiva (mutants.js).
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { burst, floatText } from '../core/fx.js';

export const MUTATIONS = { gorilla: 'coloso' };
export const GROW = 170, SHRINK = 110;                                    // cuánto tarda, en ticks (10 por segundo)
const eased = u => { const n = 4, s = Math.min(n - 1, Math.floor(u * n)), f = u * n - s; return (s + Math.min(1, Math.max(0, f * 1.7 - 0.35)) ** 1.5) / n; };   // crece a tirones, con cada espasmo
// Cuánto mide ahora respecto de lo que va a medir. En escalones, porque cada tamaño es un cuerpo que se arma y se guarda.
export function stature(b, tick) {
  const M = b?.morph; if (!M) return 1;
  const u = Math.min(1, Math.max(0, (tick - M.at) / (M.dir > 0 ? GROW : SHRINK))), k = M.k0 + (1 - M.k0) * (M.dir > 0 ? eased(u) : 1 - eased(u));
  return Math.round(k * 24) / 24;
}
export const mutantOf = b => b?.mutant?.from ?? null;

// Lo que pasa al tocar a uno. 'ok', 'mutante' (ya mutó), 'ya' (está cambiando), 'cria', 'espera' (está preñada), 'zombie' o 'nada'.
export function mutate(w, grid, o, tick) {
  const e = o?.e; if (e == null || !w.has(e, 'Species') || w.has(e, 'Carcass')) return 'nada';
  const S = w.get(e, 'Species'), b = w.get(e, 'Brain'), to = MUTATIONS[S.id]; if (!b || !to && !b.mutant) return 'nada';
  if (b.mad?.z || b.zv) return 'zombie';
  if (b.morph) return 'ya';
  if (b.mutant) return 'mutante';
  if (lifeStage(w, e) === 'young') return 'cria';
  if (w.has(e, 'Pregnancy')) return 'espera';
  const p = w.get(e, 'Position'), H = w.get(e, 'Health'), was = S.id, A = SPECIES[was], Z = SPECIES[to], fem = w.get(e, 'Sex')?.sex === 'F', k = Z.maxHp / A.maxHp * (fem ? (Z.femHp ?? 1) / (A.femHp ?? 1) : 1);
  b.mutant = { from: was, at: tick, max: H.max }; H.max *= k; H.hp = Math.max(H.hp * k, H.max * 0.6); seen(w, e, H.hp);
  S.id = to; b.morph = { at: tick, dir: 1, k0: A.scale * (fem ? A.fem ?? 1 : 1) / (Z.scale * (fem ? Z.fem ?? 1 : 1)) };
  wake(w, e, b, tick);
  for (let n = 0; n < 7; n++) burst(p.x + (n % 3 - 1) * 0.35, p.y - 0.2 - n * 0.12, 'mutagen');
  return 'ok';
}
// El Antídoto: el mutante vuelve a ser lo que era. Al que todavía está creciendo lo agarra del tamaño que tenga y de ahí se achica.
// 'vuelve', 'ya' (ya está volviendo) o 'nada' (no es un mutante).
export function revert(w, grid, o, tick) {
  const e = o?.e, b = e != null && w.has(e, 'Species') && !w.has(e, 'Carcass') ? w.get(e, 'Brain') : null; if (!b?.mutant) return 'nada';
  if (b.morph?.dir < 0) return 'ya';
  const A = SPECIES[b.mutant.from], Z = SPECIES[w.get(e, 'Species').id], fem = w.get(e, 'Sex')?.sex === 'F', now = stature(b, tick);
  const M = b.morph = { at: tick, dir: -1, k0: A.scale * (fem ? A.fem ?? 1 : 1) / (Z.scale * (fem ? Z.fem ?? 1 : 1)) };
  while (M.at > tick - SHRINK && stature(b, tick) > now) M.at--;
  wake(w, e, b, tick);
  return 'vuelve';
}
const seen = (w, e, hp) => { const v = w.get(e, 'Vital'); if (v) v.hpSeen = hp; };                                                         // que al cambiar la vida que tiene no crea que lo lastimaron (ai/vitality.js)
function wake(w, e, b, tick) {                                            // suelta lo que hacía
  const m = w.get(e, 'Mover'); b.job = null; b.asleep = b.resting = false; b.ire = null; b.retreat = null; b.nextThink = tick; if (m) { m.path.length = 0; m.run = m.sneak = false; }
}
// Cada tick, para los que están cambiando: el vapor, y el final. Devuelve { news }.
export function morphTick(w, e, tick, rng) {
  const b = w.get(e, 'Brain'), M = b.morph; if (!M) return null;
  const p = w.get(e, 'Position'), t = tick - M.at, k = stature(b, tick) * (SPECIES[w.get(e, 'Species').id].scale ?? 1);
  if (t % 7 === 0) burst(p.x + (rng() - 0.5) * k * 0.45, p.y + 0.2 - rng() * k * 0.4, M.dir > 0 ? 'mutagen' : 'antidote');
  if (t < (M.dir > 0 ? GROW : SHRINK)) return null;
  b.morph = null; b.nextThink = tick;
  if (M.dir > 0) return { grown: true };
  const S = w.get(e, 'Species'), H = w.get(e, 'Health'), frac = H.hp / H.max, X = b.eth ?? {}; S.id = b.mutant.from; H.max = b.mutant.max; H.hp = H.max * Math.max(0.3, frac); seen(w, e, H.hp); b.mutant = null; b.ire = null;
  for (const q of ['rage', 'town', 'hp', 'goal']) delete X[q];
  wake(w, e, b, tick); floatText(p.x, p.y - 1.2, 'Mmmh...'); return { back: true };
}
