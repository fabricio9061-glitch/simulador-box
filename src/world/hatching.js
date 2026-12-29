import { burst, floatText } from '../core/fx.js';
import { hash } from '../core/rng.js';

// Los que salen de un huevo. Antes, al cumplirse el tiempo, el huevo desaparecía y en su lugar estaba la cría lista. Ahora:
// · Aves y cocodrilo: el huevo se mueve, aparece una rajadura en la punta ancha (la cría la hace con un pinchito que tiene en el pico o el hocico),
//   la rajadura da la vuelta, salta la tapa, la cría se empuja para afuera, queda rendida y mojada al lado de la cáscara y se seca.
//   Los pichones de nido (búho, águila, garza, loro…) ahí se quedan; los patitos y los cocodrilitos, ya secos, siguen a su madre.
// · Tortugas, camaleón y lagartija: rompieron el huevo bajo tierra. Arriba se ve temblar el suelo, y salen escarbando: las del mar, todas casi juntas.
// · Gallinas y serpientes son animales grandes: su huevo es una entidad (systems/reproduction.js) y usan los mismos tiempos (PIP, OUT).
// c.egg: [cuándo empezó, cuándo se raja, cuándo salta la tapa, cuándo está afuera, cuándo se secó]
const SOIL = new Set(['turtle', 'tortoise', 'chameleon', 'lizard']);
const K = { heron: [40, 150, 60, 260], owl: [60, 190, 60, 300], eagle: [60, 200, 70, 300], vulture: [60, 200, 70, 300], swallow: [30, 110, 40, 200], parrot: [40, 140, 50, 260], toucan: [40, 140, 50, 260],
  duck: [40, 170, 60, 420], penguin: [60, 210, 70, 420], caiman: [90, 90, 40, 160] };   // hasta la primera rajadura; dando la vuelta; saliendo; secándose
const GAP = { duck: 34, caiman: 26, penguin: 260, swallow: 90 };           // entre un hermano y el otro
export const PIP = 190, OUT = { snake: 150, chicken: 60 };
export const fromSoil = c => SOIL.has(c.k);
export function hatch(c, tick, k = 0) {
  const r = hash(k * 7 + 1, Math.floor(c.x * 13) + Math.floor(c.y * 7), tick % 9973);
  if (SOIL.has(c.k)) { const a = tick + 30 + Math.floor(k * (c.k === 'turtle' ? 9 : 70) + r * 40); c.egg = [tick, tick, a, a + 34, a + 34]; return c; }
  const [a, b, d, e] = K[c.k], t = tick + Math.floor(k * (GAP[c.k] ?? 170) + r * 50); c.egg = [tick, t + a, t + a + b, t + a + b + d, t + a + b + d + e];
  return c;
}
// En qué está: ['egg' | 'crack' | 'out' | 'dry', cuánto (0 a 1)], o null.
export function eggStage(c, now) {
  const E = c.egg; if (!E || now >= E[4]) return null;
  return now < E[1] ? ['egg', (now - E[0]) / Math.max(1, E[1] - E[0])] : now < E[2] ? ['crack', (now - E[1]) / Math.max(1, E[2] - E[1])] : now < E[3] ? ['out', (now - E[2]) / (E[3] - E[2])] : ['dry', (now - E[3]) / Math.max(1, E[4] - E[3])];
}
export const inEgg = (c, tick) => !!c.egg && tick < c.egg[3];
export const eggDamp = (c, now) => (!c.egg || SOIL.has(c.k) ? 0 : now < c.egg[3] ? 1 : Math.max(0, 1 - (now - c.egg[3]) / (c.egg[4] - c.egg[3])));
const shells = new WeakMap();                                              // las cáscaras rotas que quedan un rato en el suelo (no se guardan)
export const shellsOf = grid => shells.get(grid) ?? [];
export function leaveShell(grid, x, y, z, k, tick) { const L = shellsOf(grid).filter(s => s.until > tick); L.push({ x, y, z, k, at: tick, until: tick + 1500 }); shells.set(grid, L); }
const CHIRP = { heron: '¡Kek!', owl: '¡Iii!', eagle: '¡Pii!', vulture: '¡Jss!', swallow: '¡Pii!', parrot: '¡Aah!', toucan: '¡Aah!', duck: '¡Pii!', penguin: '¡Pii!', caiman: '¡Ñac!' };
// true: todavía no hace otra cosa.
export function hatchStep(grid, c, tick) {
  const E = c.egg; if (!E) return false;
  if (tick >= E[4] || tick < E[0] || c.aloft) { c.egg = null; return false; }
  if (SOIL.has(c.k)) { const few = c.k === 'turtle' && (E[2] & 3); if (!few && (tick === E[2] || (tick < E[2] && (tick - E[0]) % 31 === 7))) burst(c.x, c.y, c.k === 'turtle' ? 'dust' : 'soil'); return true; }   // son muchas: no todas levantan polvo
  if (tick === E[1] || tick === E[1] + ((E[2] - E[1]) >> 1)) floatText(c.x, c.y - (c.z ?? 0) - 0.5, CHIRP[c.k], '#f4ecd8');   // pían desde adentro
  if (tick === E[3] && !((c.z ?? 0) > 0.3)) leaveShell(grid, c.x, c.y, 0, c.k, tick);
  return true;
}
// El que cuida la nidada se queda mirando hasta que estén secos. m.tend: hasta cuándo.
const AFTER = {};
export const onTended = (kind, fn) => { AFTER[kind] = fn; };
export function tendStep(grid, rng, m, tick) {
  if (!m.tend) return false;
  if (m.s === 'flee' || m.aloft) { m.tend = tick >= m.tend ? null : m.tend; return false; }
  if (tick < m.tend) { if ((m.t ?? 0) < 20) m.t = 20; return true; }
  m.tend = null; AFTER[m.k]?.(grid, rng, m, tick); return true;
}
export const lastDry = kids => Math.max(...kids.map(c => c.egg?.[4] ?? 0));
export function hatchText(c, tick) {
  if (c.tend > tick) return 'mirando nacer a sus crías';
  const S = eggStage(c, tick); if (!S) return null;
  if (SOIL.has(c.k)) return S[0] === 'out' ? 'asomando de abajo de la tierra' : 'escarbando hacia arriba, todavía bajo la tierra';
  return S[0] === 'egg' ? 'todavía en el huevo: se mueve' : S[0] === 'crack' ? 'rompiendo el huevo desde adentro' : S[0] === 'out' ? 'saliendo del huevo' : 'recién salido del huevo: mojado y rendido';
}
export function hatchThought(c, tick) {
  if (c.tend > tick) return 'Los oigo piar desde adentro. Ya salen.';
  const S = eggStage(c, tick); if (!S) return null;
  if (SOIL.has(c.k)) return 'Arriba, arriba. La tierra se afloja.';
  return S[0] === 'egg' ? 'Acá adentro ya no entro.' : S[0] === 'crack' ? 'Pico y pico. ¡Se abrió un agujerito!' : S[0] === 'out' ? '¡Empujo con todo!' : 'Qué cansancio. Hace frío acá afuera.';
}
