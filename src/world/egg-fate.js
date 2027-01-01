// Por qué no nacen todos los huevos. Cada uno tiene su suerte, y casi toda depende de quien lo cuida: el que pasó frío se pudre, al que está echado
// encima uno nervioso a veces se le rompe, y algunos nunca estuvieron fecundados. Los que no nacen quedan un tiempo en el nido y se ven.
// Lo leído: en las aves silvestres no nace uno de cada seis (phys.org/news/2023-02-hatching-failure-birds-high-previously: 16,8 %, 241 especies), pero en
// un nido de pato que llega a término nace el 94 % (usgs.gov, mallards in New Zealand); gallina, dos de cada diez fallan: sin fecundar, enfriados,
// rajados o podridos (extension.missouri.edu g8353); cocodrilo, 12 % aplastados y 4 % con hongos (scielo.br, Crocodylus moreletii); lagartija, todos a
// 25 °C y de 53 a 76 % a 29 °C (conservationevidencejournal.com 9952); mosquito Culex, 68 % (parasitesandvectors 13071-022-05252-4); rana: más huevos
// muertos donde hace más frío (peerj.com/articles/17901). Lo que no encontramos medido para una especie se estimó por la más parecida.
import { hash } from '../core/rng.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { mindOfC } from './critter-mind.js';

// dud: sin fecundar; rot: el embrión se muere aunque lo cuiden bien; crack: se rompe con alguien encima en toda la empollada.
const ODDS = {
  heron: [0.04, 0.07, 0.05], owl: [0.05, 0.07, 0.03], eagle: [0.08, 0.1, 0.04], vulture: [0.08, 0.1, 0.03], swallow: [0.03, 0.04, 0.03], parrot: [0.07, 0.08, 0.03], toucan: [0.06, 0.08, 0.03],
  duck: [0.02, 0.03, 0.03], penguin: [0.05, 0.07, 0.05], chicken: [0.07, 0.09, 0.04],
  caiman: [0.06, 0.06, 0.12], tortoise: [0.06, 0.08, 0], chameleon: [0.08, 0.1, 0], lizard: [0.04, 0.07, 0], snake: [0.07, 0.1, 0],
  frog: [0.04, 0.08, 0], fish: [0.04, 0.08, 0], axolotl: [0.05, 0.08, 0], octopus: [0.02, 0.05, 0], spider: [0.03, 0.05, 0],
  fly: [0.04, 0.06, 0], mosquito: [0.08, 0.14, 0], dragonfly: [0.04, 0.06, 0], beetle: [0.04, 0.06, 0], hopper: [0.04, 0.1, 0], cricket: [0.04, 0.1, 0], caterpillar: [0.05, 0.07, 0], isoca: [0.04, 0.07, 0], worm: [0.04, 0.08, 0],
};
const clamp = v => Math.max(0, Math.min(1, v));
// Al final de la empollada: null si nace; si no, 'dud' o 'rot'. bad: qué parte del tiempo estuvo mal (destapado, con frío, cocinándose), de 0 a 1.
// Un rato a comer no le hace nada: recién desde una quinta parte del tiempo se empieza a notar.
export function spoil(rng, k, bad = 0) {
  const [dud, rot] = ODDS[k], r = rng(); if (r < dud) return 'dud';
  return r < dud + (1 - dud) * (rot + (1 - rot) * clamp((bad - 0.2) * 1.1)) ? 'rot' : null;
}
// Cuántos de n llegan a nacer (los enterrados y los bichos, que nadie mira de a uno).
export function hatchable(rng, k, n, bad = 0) { let live = 0; for (let j = 0; j < n; j++) if (!spoil(rng, k, bad)) live++; return live; }
// Uno echado encima durante `part` de la empollada (de 0 a 1): ¿pisó uno? La nerviosa se levanta a los saltos y rompe más que la tranquila.
export const cracks = (rng, k, mom, part) => rng() < ODDS[k][2] * part * (0.5 + (mom ? mindOfC(mom).nervous : 0.5));
// Los de rana, pez y ajolote se ven de a uno: el que no va a nacer es siempre el mismo, y se va poniendo blanco. o.dud: qué parte de la puesta.
export const layOdds = (k, mom, bad = 0) => { const [d, r] = ODDS[k]; return Math.round(Math.min(0.9, d + r * (1.6 - (mom?.vf ?? 0.6)) + bad) * 100) / 100; };
export const deadEgg = (o, k) => hash((o.at ?? 0) + k * 131, 77, 5) < (o.dud ?? 0);
export const deadIn = (o, n) => { let d = 0; for (let k = 0; k < n; k++) if (deadEgg(o, k)) d++; return d; };
// Como en el dibujo, la edad se mide en días para peces y ranas, y en fracción de la incubación para el ajolote.
export const PALE = 0.6;
export const paleEggs = (o, n, tick, unit = DAY) => ((tick - o.at) / unit > PALE ? deadIn(o, n) : 0);

// ---- los que quedaron: { k, why: 'dud' | 'rot' | 'broken', at, until, nest } o, en el suelo, { ..., x, y }; en critterState.badEggs ----
const LASTS = { broken: 0.6, dud: 1.5, rot: 1.5 };                          // el roto lo sacan o se lo comen enseguida; el otro tardan en darse cuenta
const listOf = grid => grid.critterState?.badEggs ?? [];
export const nestId = (k, home) => `${k === 'parrot' || k === 'toucan' ? 'h' : k}${home}`;
export const mudId = n => `s${Math.floor(n.x * 50)},${Math.floor(n.y * 50)}`;
export function leaveEgg(grid, k, why, tick, at) {
  const cs = grid.critterState; if (!cs) return;
  (cs.badEggs ??= []).push({ k, why, at: tick, until: tick + Math.round(LASTS[why] * DAY), ...at });
  grid.nestV = (grid.nestV ?? 0) + 1; count(grid, why);
}
export const count = (grid, why, n = 1) => { const e = grid.eth ??= {}, k = { broken: 'huevoRoto', dud: 'huevoSinFecundar', rot: 'huevoPodrido' }[why]; e[k] = (e[k] ?? 0) + n; };
// En qué lugar del suelo queda el número j de un nido, para que no se encimen.
export const besides = (x, y, j) => ({ x: Math.round((x + [-0.26, 0.27, -0.1, 0.12, -0.38, 0.39][j % 6]) * 100) / 100, y: Math.round((y + [0.07, 0.04, 0.13, 0.15, 0.14, 0.12][j % 6]) * 100) / 100 });
export function badEggsTick(grid, tick) {
  const cs = grid.critterState; if (!cs?.badEggs?.length) return;
  const L = cs.badEggs.filter(b => b.until > tick); if (L.length !== cs.badEggs.length) { cs.badEggs = L; grid.nestV = (grid.nestV ?? 0) + 1; }
}
export const badIn = (grid, nest) => listOf(grid).filter(b => b.nest === nest);
export const badMark = (grid, nest) => badIn(grid, nest).slice(0, 3).map(b => (b.why === 'broken' ? 'x' : 'r')).join('');   // para el dibujo del nido
export const badOnGround = grid => listOf(grid).filter(b => b.x != null);
export const WHY = { broken: ['roto', 'Se rompió en el nido, al acomodarse el que empollaba'], dud: ['sin fecundar', 'Nunca tuvo cría adentro, y se echó a perder'], rot: ['podrido', 'La cría no llegó a formarse y se pudrió'] };
export const whyBad = b => b.k === 'caiman' && b.why === 'broken' ? 'Lo aplastaron los de arriba, en el fondo del montículo' : b.cold ? 'Estuvo mucho tiempo destapado: se enfrió y se pudrió' : WHY[b.why][1];
