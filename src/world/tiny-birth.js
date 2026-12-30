import { burst } from '../core/fx.js';
import { hash } from '../core/rng.js';

// Cómo nacen los más chicos. Antes aparecían de golpe, ya nadando o caminando. Ahora:
// · Renacuajos y peces: el huevo tiembla, la cría sale con la cola primero y se queda pegada a la gelatina o echada al lado, comiendo de su bolsita de yema,
//   hasta que junta fuerza y nada.
// · Larvas (mosca, libélula, escarabajo) y oruga: rompen el huevo y salen a los tirones; la oruga se come la cáscara, que es su primera comida.
// · Saltamontes y grillos: suben por la tierra como un gusanito, uno atrás del otro, y arriba se sacan la primera piel.
// · Mariposa: raja el capullo, sale con las alas arrugadas, se cuelga y las infla. Recién seca, vuela.
// · Mosca: empuja la punta de su capullito marrón y sale caminando, pálida; espera a que se le estiren las alas.
// · Pulpo, erizo y almeja: vivieron flotando con la corriente; bajan al fondo y se quedan. El cangrejito sale caminando del mar.
// c.em: [cuándo empezó, cuándo se abre el huevo, cuándo está afuera, cuándo sigue con su vida] (y en el cangrejo, de dónde sale y a dónde va)
const K = { tadpole: [70, 45, 280, 24], pfish: [70, 35, 220, 20], nymph: [40, 30, 70, 14], maggot: [30, 35, 40, 9], wriggler: [30, 35, 40, 9], beetle: [50, 45, 130, 40], caterpillar: [40, 50, 200, 26],
  hopper: [20, 45, 110, 17], cricket: [20, 45, 110, 19], butterfly: [0, 150, 480, 0], axolotl: [70, 45, 240, 22], octopus: [0, 280, 60, 0], urchin: [0, 300, 60, 0], clam: [0, 260, 60, 0], crab: [0, 190, 30, 0], fly: [10, 30, 50, 0], mosquito: [10, 30, 50, 0] };
export function hatchTiny(c, tick, k = 0) {
  const [a, b, d, gap] = K[c.k], t = tick + Math.floor(k * gap + hash(k * 5 + 3, Math.floor(c.x * 31) + Math.floor(c.y * 17), tick % 9973) * gap); c.em = [tick, t + a, t + a + b, t + a + b + d]; return c;
}
export function tinyStage(c, now) {
  const E = c.em; if (!E || now >= E[3]) return null;
  return now < E[1] ? ['in', (now - E[0]) / Math.max(1, E[1] - E[0])] : now < E[2] ? ['out', (now - E[1]) / (E[2] - E[1])] : ['rest', (now - E[2]) / Math.max(1, E[3] - E[2])];
}
// Sale caminando del agua a la arena.
export function fromSea(c, tick, sea, k = 0) { hatchTiny(c, tick, 0); c.em = [tick, tick + k * 25, tick + k * 25 + 190, tick + k * 25 + 220, sea[0], sea[1], c.x, c.y]; c.x = sea[0]; c.y = sea[1]; return c; }
// true: todavía no hace otra cosa. foe (o un susto): alguien se le viene encima; el que ya salió huye como puede.
// La mosca tarda poco a propósito: posada ahí se la comían las ranas (con 24 segundos, una de cada cinco no llegaba a volar).
export function tinyStep(c, tick, foe = false) {
  const E = c.em; if (!E) return false;
  if (tick >= E[3] || tick < E[0] || c.aloft || c.net != null || ((foe || (c.scareAt ?? -9) >= tick - 1) && tick >= E[2])) { c.em = null; return false; }
  if (c.k === 'crab') { const u = Math.max(0, Math.min(1, (tick - E[1]) / (E[2] - E[1]))); c.x = E[4] + (E[6] - E[4]) * u; c.y = E[5] + (E[7] - E[5]) * u; if (E[6] !== E[4]) c.face = E[6] > E[4] ? 1 : -1; }
  if ((c.k === 'hopper' || c.k === 'cricket') && tick === E[1]) burst(c.x, c.y, 'soil');
  return true;
}
// Dónde estaba el huevo k de una puesta de rana o de pez: el mismo lugar en que se lo dibujó (render/critters.js y render/fish-nests.js).
export const frogEggAt = (s, si, id, k) => { const a = hash(si + id * 7, k, 41) * 6.28, r = Math.sqrt(hash(si + id * 7, k, 42)) * 4 / 32; return [s.x + Math.cos(a) * r * 1.6, s.y + Math.sin(a) * r]; };
export const roeAt = (r, id, k, sea) => { const seed = Math.floor(r.x * 31 + r.y * 57) + +id, a = k * 2.4 + hash(seed, k, 47) * 0.5, d = Math.sqrt(k + 0.4) * (sea ? 10.5 : 4.8) / 64; return [r.x + Math.cos(a) * d, r.y + Math.sin(a) * d * 0.8]; };
// Las larvas que se van con la corriente (del pulpo y del cangrejo): una nube de puntitos vivos que sale nadando y se abre. Cada una ya está anotada en su lista; esto es solo su salida.
const clouds = new WeakMap();
export const cloudsOf = grid => clouds.get(grid) ?? [];
export function cloud(grid, x, y, n, tick) { const L = cloudsOf(grid).filter(c => c.until > tick); L.push({ x, y, n: Math.min(60, n), at: tick, until: tick + 420 }); clouds.set(grid, L); }

export function tinyText(c, tick) {
  const S = tinyStage(c, tick); if (!S) return null; const [s] = S;
  if (c.k === 'crab') return 'saliendo del mar por primera vez';
  if (c.k === 'octopus' || c.k === 'urchin' || c.k === 'clam') return s === 'out' ? 'bajando al fondo: hasta hoy vivió flotando' : 'recién llegado al fondo';
  if (c.k === 'butterfly') return s === 'out' ? 'saliendo del capullo' : 'inflando las alas, que salieron arrugadas';
  if (c.k === 'hopper' || c.k === 'cricket') return s === 'in' ? 'saliendo del huevo, bajo la tierra' : s === 'out' ? 'subiendo por la tierra' : 'sacándose la primera piel';
  if (c.k === 'mosquito') return s === 'rest' ? 'parado sobre su piel vacía, que flota: espera a que se le estiren las alas' : 'saliendo de la pupa';
  if (c.k === 'fly') return s === 'rest' ? 'recién salida: espera a que se le estiren las alas' : 'saliendo de su capullito';
  if (s === 'in') return 'todavía en el huevo: tiembla'; if (s === 'out') return 'saliendo del huevo';
  return c.k === 'tadpole' ? 'recién nacido: pegado a la gelatina, junta fuerza' : c.k === 'pfish' ? 'recién nacido: come de su bolsita de yema' : c.k === 'caterpillar' ? 'comiéndose la cáscara de su huevo' : 'recién salido del huevo';
}
export function tinyThought(c, tick) {
  const S = tinyStage(c, tick); if (!S) return null; const [s] = S;
  if (c.k === 'crab') return 'Se acabó el agua. ¡Hay suelo!';
  if (c.k === 'octopus' || c.k === 'urchin' || c.k === 'clam') return 'Abajo hay algo firme. Me quedo ahí.';
  if (c.k === 'butterfly') return s === 'out' ? 'Antes caminaba. Ahora me sobra espalda.' : 'Las siento crecer. Todavía no puedo volar.';
  if (s === 'in') return 'Me muevo y esto cede.'; if (s === 'out') return '¡Ya casi!';
  return c.k === 'caterpillar' ? 'Esto se come.' : c.k === 'hopper' || c.k === 'cricket' ? 'Me aprieta. ¡Afuera esta piel!' : 'Descanso un poco y sigo.';
}
