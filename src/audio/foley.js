// Los ruidos de las cosas: el hacha en el tronco, el pico en la piedra, el agua, el fuego, el trueno, los pasos.
// Y los fondos que no paran (mar, viento, lluvia, hojas, lava...), hechos para repetirse sin que se note la costura.
import { SR, dice, voice, tone, hiss, strike, mix, level, env, spread, loop } from './dsp.js';

const scatter = (r, dur, rate, f) => { const out = []; let t = 0; while ((t += -Math.log(1 - r()) / rate) < dur - 0.12) { const [b, g] = f(t); out.push([t, b, g]); } return out; };
const tick = (r, f, d = 0.012, q = 1.4) => hiss({ dur: d, amp: env(d, 0.001, d * 0.8), bands: [[f, q, 1]] }, r);
const drip = (r, f, d = 0.05) => tone({ dur: d, f0: [[0, f], [d, f * 1.5]], amp: env(d, 0.003, d * 0.8) }, r);

const ONE = {
  chop: r => mix([[0, strike({ dur: 0.3, modes: [[165, 0.09, 1], [410, 0.05, 0.6], [880, 0.025, 0.3]], bend: 0.25, click: [2300, 0.8, 0.012, 1.4] }, r)], ...scatter(r, 0.35, 14, () => [tick(r, r.in(1800, 4200)), r.in(0.1, 0.3)])]),
  knock: r => strike({ dur: 0.22, modes: [[230, 0.06, 1], [560, 0.035, 0.5]], bend: 0.2, click: [1500, 0.9, 0.01, 0.9] }, r),          // con piedra o hueso, más sordo
  pick: r => mix([[0, strike({ dur: 0.45, modes: [[1850, 0.12, 0.35], [2930, 0.09, 0.3], [4700, 0.05, 0.2], [310, 0.03, 0.7]], click: [3400, 0.7, 0.01, 1.3] }, r)], ...scatter(r, 0.4, 16, () => [tick(r, r.in(1500, 5200), 0.02), r.in(0.12, 0.35)])]),
  hammer: r => mix([[0, strike({ dur: 0.2, modes: [[290, 0.05, 1], [720, 0.03, 0.6], [1650, 0.015, 0.35]], click: [2600, 0.8, 0.008, 1.1] }, r)]]),
  anvil: r => strike({ dur: 1.1, modes: [[1080, 0.5, 0.5], [2210, 0.75, 0.6], [3370, 0.45, 0.4], [5120, 0.25, 0.25], [190, 0.03, 0.5]], click: [4200, 0.7, 0.008, 0.9] }, r),
  dig: r => mix([[0, hiss({ dur: 0.24, amp: env(0.24, 0.01, 0.18), bands: [[520, 0.8, 1], [1700, 0.9, 0.45]] }, r)], [0, strike({ dur: 0.15, modes: [[105, 0.05, 0.6]], bend: 0.4 }, r)], ...scatter(r, 0.45, 25, () => [tick(r, r.in(900, 2600), 0.02), r.in(0.08, 0.2)])]),
  cut: r => hiss({ dur: 0.26, amp: spread(0.26, [0, 0.35, 1, 0]), bands: [[[[0, 2600], [0.26, 5200]], 0.9, 1], [8200, 1, 0.4]] }, r),
  rustle: r => mix(scatter(r, 0.6, 60, t => [tick(r, r.in(2400, 7000), 0.03, 1), r.in(0.2, 1) * Math.sin(Math.PI * t / 0.6)])),
  treefall: r => {                                                        // cruje, se quiebra, cae y retumba
    const crack = scatter(r, 0.9, 13, t => [strike({ dur: 0.09, modes: [[r.in(300, 900), 0.02, 0.8]], click: [r.in(1200, 3000), 1, 0.01, 1] }, r), r.in(0.2, 0.6) * (0.4 + t)]);
    return mix([...crack, [0.55, hiss({ dur: 1.0, amp: spread(1, [0, 0.4, 1, 0.1, 0]), bands: [[1900, 0.6, 0.6], [5200, 0.7, 0.4]] }, r)], [1.32, strike({ dur: 0.9, modes: [[58, 0.35, 1.4], [97, 0.2, 0.7]], bend: 0.5, click: [420, 0.6, 0.12, 1.4] }, r)]]);
  },
  splash: r => mix([[0, hiss({ dur: 0.45, amp: [[0, 0], [0.02, 1], [0.12, 0.45], [0.45, 0]], bands: [[1300, 0.6, 1], [4300, 0.7, 0.5]] }, r)], ...scatter(r, 0.6, 16, () => [drip(r, r.in(500, 1500)), r.in(0.1, 0.35)])]),
  bigsplash: r => mix([[0, strike({ dur: 0.5, modes: [[62, 0.2, 1]], bend: 0.6 }, r)], [0.02, hiss({ dur: 1.5, amp: [[0, 0], [0.05, 1], [0.4, 0.55], [1.5, 0]], bands: [[700, 0.5, 1], [2900, 0.6, 0.6]] }, r)], ...scatter(r, 1.6, 12, () => [drip(r, r.in(350, 1200), 0.07), r.in(0.1, 0.3)])]),
  sip: r => mix(scatter(r, 0.9, 11, () => [drip(r, r.in(420, 950), 0.045), r.in(0.4, 1)])),
  munch: r => mix([0, 0.27, 0.55].map(t => [t, hiss({ dur: 0.1, amp: env(0.1, 0.01, 0.07), bands: [[1500 * r.in(0.8, 1.2), 0.9, 1], [3600, 1, 0.4]] }, r), r.in(0.6, 1)])),
  bowstring: r => mix([[0, strike({ dur: 0.3, modes: [[196, 0.07, 1], [392, 0.045, 0.6], [590, 0.03, 0.35]], bend: 0.25, click: [2300, 0.8, 0.008, 1] }, r)], [0.03, hiss({ dur: 0.2, amp: env(0.2, 0.02, 0.14), bands: [[[[0, 5200], [0.2, 2400]], 1.4, 1]] }, r), 0.45]]),   // la cuerda del arco y el silbido de la flecha
  thump: r => strike({ dur: 0.35, modes: [[70, 0.12, 1], [128, 0.06, 0.5]], bend: 0.5, click: [500, 0.7, 0.03, 0.8] }, r),
  punch: r => strike({ dur: 0.22, modes: [[120, 0.05, 1]], bend: 0.7, click: [900, 0.7, 0.025, 1.2] }, r),
  slap: r => mix([[0, strike({ dur: 0.1, modes: [[900 * r.in(0.9, 1.1), 0.012, 0.6]], click: [1900 * r.in(0.9, 1.1), 0.8, 0.012, 1.2] }, r)], [0.002, hiss({ dur: 0.07, amp: env(0.07, 0.003, 0.05), bands: [[1600, 0.7, 1], [4200, 0.8, 0.5]] }, r), 0.7]]),   // la mano abierta
  antlers: r => mix([0, 0.06, 0.21].map((t, i) => [t, strike({ dur: 0.2, modes: [[620 * r.in(0.9, 1.1), 0.045, 1], [1410, 0.03, 0.6], [2300, 0.02, 0.3]], click: [2600, 1, 0.006, 0.8] }, r), 1 - i * 0.25])),
  shell: r => mix([0, 0.19].map(t => [t, strike({ dur: 0.18, modes: [[390, 0.045, 1], [830, 0.03, 0.6]], click: [1500, 1, 0.008, 0.6] }, r)])),
  flap: r => mix([0, 0.11, 0.22, 0.34].map((t, i) => [t, hiss({ dur: 0.09, amp: env(0.09, 0.025, 0.05), bands: [[620, 0.7, 1], [1900, 0.8, 0.4]] }, r), 1 - i * 0.18])),
  sizzle: r => hiss({ dur: 0.9, amp: [[0, 0], [0.03, 1], [0.9, 0]], bands: [[4800, 0.7, 1], [8500, 0.8, 0.7]] }, r),
  pour: r => mix(scatter(r, 0.9, 30, () => [drip(r, r.in(420, 1100), 0.05), r.in(0.3, 1)])),
  milk: r => mix([0, 0.42].map(t => [t, hiss({ dur: 0.24, amp: spread(0.24, [0, 1, 0]), bands: [[[[0, 2400], [0.24, 3600]], 2, 1]] }, r)])),
  door: r => mix([[0, voice({ dur: 0.32, f0: [[0, 60], [0.32, 105]], formants: [[720, 90, 1], [1500, 200, 0.5]], rough: 0.8, amp: env(0.32, 0.04, 0.1, 0.5, 0.5) }, r), 0.4], [0.34, strike({ dur: 0.2, modes: [[135, 0.06, 1], [320, 0.03, 0.5]], click: [900, 0.8, 0.012, 0.6] }, r)]]),
  coin: r => mix([0, 0.08, 0.19].map(t => [t, strike({ dur: 0.35, modes: [[3150 * r.in(0.94, 1.06), 0.12, 0.6], [5230, 0.08, 0.4]], click: [5200, 1, 0.004, 0.4] }, r)])),
  thunder: (r, v) => {                                                    // v 0: lejos (rueda); 1: encima (estalla y rueda)
    const roll = (dur, a) => hiss({ dur, brown: 1, amp: spread(dur, [0, 1, 0.45, 0.85, 0.35, 0.5, 0.2, 0].map(x => x * a * r.in(0.7, 1))), bands: [[75, 0.6, 1.6], [210, 0.6, 0.8]] }, r);
    return v ? mix([[0, hiss({ dur: 0.5, amp: [[0, 0], [0.004, 1], [0.08, 0.5], [0.14, 0.8], [0.5, 0]], bands: [[1500, 0.5, 1], [4200, 0.6, 0.7]] }, r), 0.8], [0.05, roll(4.6, 1.5)]]) : roll(5.2, 1);
  },
  boom: r => mix([[0, strike({ dur: 1.6, modes: [[38, 0.7, 1.4], [61, 0.45, 0.8]], bend: 0.8, click: [260, 0.6, 0.25, 2] }, r)], [0.05, hiss({ dur: 1.5, brown: 1, amp: [[0, 0], [0.05, 1], [1.5, 0]], bands: [[130, 0.6, 1.4], [480, 0.7, 0.5]] }, r)], ...scatter(r, 1.5, 12, () => [tick(r, r.in(700, 2600), 0.04), r.in(0.1, 0.3)])]),
  blast: (r, v) => {                                                      // una explosión. v 0: dinamita; 1: bomba o meteorito; 2: la gigante, que retumba largo
    const dur = [1.1, 2.4, 6.5][v], roll = hiss({ dur, brown: 1, amp: spread(dur, [0, 1, 0.6, 0.7, 0.35, 0.4, 0.15, 0]), bands: [[70, 0.6, 1.8], [190, 0.6, 0.8]] }, r);
    return mix([[0, hiss({ dur: 0.4, amp: [[0, 0], [0.003, 1], [0.07, 0.4], [0.4, 0]], bands: [[1100, 0.5, 1], [3600, 0.6, 0.6]] }, r), 0.8],
      [0, strike({ dur: Math.min(2, dur), modes: [[v ? 34 : 58, 0.5 + v * 0.3, 1.6], [v ? 57 : 96, 0.3, 0.8]], bend: 0.9, click: [240, 0.6, 0.2, 2] }, r)], [0.04, roll, 0.7 + v * 0.3],
      ...scatter(r, 0.6 + v * 0.8, 14, () => [tick(r, r.in(600, 2600), 0.03), r.in(0.05, 0.22)]).map(([t, b, g]) => [t + 0.35, b, g])]);
  },
  whistle: r => tone({ dur: 1.9, f0: [[0, 1500], [1.9, 420]], amp: [[0, 0], [0.4, 0.25], [1.7, 0.6], [1.9, 0]] }, r),       // algo pesado que cae
  beam: r => mix([[0, tone({ dur: 2.6, f0: [[0, 210], [1.4, 420], [2.6, 640]], amp: [[0, 0], [0.4, 0.5], [2, 0.6], [2.6, 0]], harm: [1, 0.2, 0.3] }, r), 0.6], [0, tone({ dur: 2.6, f0: [[0, 317], [1.4, 633], [2.6, 965]], amp: [[0, 0], [0.8, 0.3], [2, 0.4], [2.6, 0]], harm: [1, 0.1] }, r), 0.4]]),   // la luz que levanta a alguien
  fuse: r => hiss({ dur: 2.4, amp: [[0, 0], [0.05, 0.6], [2.2, 0.8], [2.4, 0]], bands: [[5200, 0.9, 1], [8600, 1, 0.5]] }, r),   // la mecha
  steps: (r, v) => {                                                      // v: 0 pasto, 1 arena, 2 nieve, 3 piedra, 4 agua
    if (v === 3) return strike({ dur: 0.1, modes: [[210, 0.025, 0.6]], click: [1500, 0.8, 0.012, 0.8] }, r);
    if (v === 4) return hiss({ dur: 0.18, amp: env(0.18, 0.02, 0.12), bands: [[950, 0.8, 1], [2600, 1, 0.4]] }, r);
    if (v === 2) return mix(scatter(r, 0.26, 90, () => [tick(r, r.in(1200, 3000), 0.018), r.in(0.4, 1)]));
    return hiss({ dur: 0.12, amp: env(0.12, 0.015, 0.08), bands: v ? [[1900, 0.6, 1]] : [[820, 0.8, 1], [3300, 0.8, 0.35]] }, r);
  },
  hoof: r => strike({ dur: 0.16, modes: [[92, 0.05, 1], [185, 0.03, 0.5]], bend: 0.4, click: [650, 0.8, 0.02, 0.7] }, r),
  wave: (r, v) => {                                                       // una ola: se encrespa, rompe, corre por la arena y se retira
    const d = 4.6 + v * 0.9, b = 0.9 + v * 0.15;
    return mix([[0, hiss({ dur: d, brown: 0.35, amp: [[0, 0], [b, 0.35], [b + 0.25, 1], [b + 1.1, 0.55], [d * 0.7, 0.2], [d, 0]], bands: [[[[0, 260], [b, 420], [b + 0.3, 900], [d, 600]], 0.5, 1], [[[0, 900], [b + 0.3, 2600], [d, 3600]], 0.5, [[0, 0], [b, 0.1], [b + 0.3, 0.5], [d * 0.6, 0.3], [d, 0.1]]]] }, r)], ...scatter(r, d * 0.4, 45, () => [tick(r, r.in(3000, 7500), 0.02), r.in(0.02, 0.08)]).map(([t, x, g]) => [t + d * 0.5, x, g])]);
  },
  lap: r => mix([[0, hiss({ dur: 0.8, amp: spread(0.8, [0, 1, 0.4, 0]), bands: [[480, 0.9, 1], [1300, 1, 0.3]] }, r)], ...scatter(r, 0.8, 7, () => [drip(r, r.in(300, 700), 0.07), r.in(0.15, 0.4)])]),
  crackle: r => mix(scatter(r, 0.5, 9, () => [strike({ dur: 0.05, modes: [[r.in(500, 1600), 0.01, 0.5]], click: [r.in(1500, 5000), 0.9, 0.006, 1.2] }, r), r.in(0.2, 1)])),
  creak: r => voice({ dur: 0.9, f0: spread(0.9, [38, 62, 45, 70]), formants: [[540, 70, 1], [1250, 160, 0.4]], rough: 0.5, amp: spread(0.9, [0, 0.7, 0.4, 1, 0]) }, r),   // un tronco que se hamaca con el viento
  // la interfaz y los avisos
  click: r => strike({ dur: 0.08, modes: [[740, 0.018, 0.8], [1480, 0.01, 0.4]], click: [2600, 1, 0.003, 0.3] }, r),
  place: r => mix([[0, strike({ dur: 0.16, modes: [[330, 0.04, 1], [500, 0.03, 0.5]], bend: 0.35 }, r)], [0.03, hiss({ dur: 0.14, amp: env(0.14, 0.01, 0.1), bands: [[1500, 0.8, 0.5]] }, r)]]),
  earth: r => hiss({ dur: 0.35, brown: 0.5, amp: env(0.35, 0.03, 0.25), bands: [[320, 0.6, 1], [1200, 0.8, 0.35]] }, r),
};

const L = 9;                                                             // segundos de cada fondo
const bed = (r, bands, wob = 0.25, brown = 0) => hiss({ dur: L, brown, bands, amp: spread(L, Array.from({ length: 9 }, () => 1 - wob * r())) }, r);
const LOOP = {
  sea: r => bed(r, [[190, 0.5, 1.2], [620, 0.5, 0.5], [2200, 0.5, 0.12]], 0.5, 0.6),
  wind: r => bed(r, [[spread(L, Array.from({ length: 10 }, () => r.in(280, 560))), 1.6, 1], [spread(L, Array.from({ length: 8 }, () => r.in(700, 1150))), 3.5, 0.35], [160, 0.6, 0.6]], 0.6, 0.3),
  leaves: r => mix([[0, bed(r, [[3600, 0.5, 1], [6800, 0.6, 0.7]], 0.75), 0.5], ...scatter(r, L, 26, () => [tick(r, r.in(2500, 7000), 0.03, 1), r.in(0.05, 0.3)])]),
  rain: r => mix([[0, bed(r, [[1300, 0.4, 0.5], [5200, 0.4, 1]], 0.12), 0.55], ...scatter(r, L, 120, () => [tick(r, r.in(1600, 6500), 0.009, 1.2), r.in(0.1, 0.7)]), ...scatter(r, L, 5, () => [drip(r, r.in(700, 1700), 0.035), r.in(0.05, 0.16)])]),
  fire: r => mix([[0, bed(r, [[210, 0.6, 1], [900, 0.5, 0.35]], 0.5, 0.4), 0.55], ...scatter(r, L, 11, () => [strike({ dur: 0.05, modes: [[r.in(400, 1500), 0.012, 0.5]], click: [r.in(1200, 5200), 0.9, 0.007, 1.3] }, r), r.in(0.15, 1) ** 2])]),
  blaze: r => mix([[0, bed(r, [[120, 0.5, 1.3], [480, 0.5, 0.7], [1700, 0.5, 0.25]], 0.55, 0.4), 1], ...scatter(r, L, 16, () => [strike({ dur: 0.08, modes: [[r.in(250, 900), 0.02, 0.7]], click: [r.in(900, 3500), 0.8, 0.012, 1.2] }, r), r.in(0.15, 0.8)])]),
  lava: r => mix([[0, bed(r, [[85, 0.7, 1.3], [260, 0.7, 0.5]], 0.5, 0.8)], ...scatter(r, L, 3.2, () => { const f = r.in(70, 170), d = r.in(0.12, 0.28); return [tone({ dur: d, f0: [[0, f], [d, f * 1.9]], amp: env(d, 0.02, d * 0.5), harm: [1, 0.4, 0.15] }, r), r.in(0.3, 0.9)]; }), ...scatter(r, L, 5, () => [tick(r, r.in(2500, 5500), 0.06), r.in(0.03, 0.12)])]),
  rumble: r => bed(r, [[34, 0.8, 2], [58, 0.8, 1.4], [115, 0.7, 0.5]], 0.55, 1),
  hum: r => mix([[0, tone({ dur: L, f0: spread(L, [62, 63, 61.5, 62.5, 62]), amp: spread(L, [0.8, 1, 0.75, 1, 0.8]), harm: [1, 0.5, 0.12, 0.22] }, r), 0.8], [0, tone({ dur: L, f0: spread(L, [186, 189, 185, 188, 186]), amp: spread(L, [0.2, 0.6, 0.25, 0.7, 0.2]), harm: [1, 0.1] }, r), 0.25]]),   // la nave nodriza: un zumbido grave que late
  chatter: r => {                                                         // la taberna, oída desde afuera: voces que no se entienden
    const P = Array.from({ length: 5 }, (_, i) => ({ f: i % 2 ? r.in(180, 230) : r.in(100, 140), k: i % 2 ? 1.17 : 1 }));
    return mix(P.map(p => [0, voice({ dur: L, f0: spread(L, Array.from({ length: 40 }, () => p.f * r.in(0.85, 1.25))), amp: spread(L, Array.from({ length: 90 }, () => (r() < 0.35 ? 0 : r()))), formants: [[spread(L, Array.from({ length: 60 }, () => r.in(320, 720) * p.k)), 100, 1], [spread(L, Array.from({ length: 60 }, () => r.in(900, 1900) * p.k)), 140, 0.4]], breath: 0.1 }, r)]));
  },
};
export const FOLEY = Object.keys(ONE), LOOPS = Object.keys(LOOP);
export const renderFoley = (id, v = 0) => { let h = 5; for (const c of id) h = h * 31 + c.charCodeAt(0) & 0xffffff; return level(ONE[id](dice(h + v * 977), v)); };
export const renderLoop = id => { let h = 9; for (const c of id) h = h * 31 + c.charCodeAt(0) & 0xffffff; const b = LOOP[id](dice(h)); return level(loop(b.length > L * SR ? b.slice(0, L * SR) : b, 1.2), 0.14, 0.9); };
