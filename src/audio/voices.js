// La voz de cada especie, sacada de cómo suena de verdad (tono, duración y resonancia medidos en animales reales).
// Cada sonido recibe a QUIÉN lo hace: { seed, sex, young, old }. Con eso salen su tono, el largo de su garganta y su
// aspereza: dos ovejas distintas balan distinto, y la misma oveja siempre se reconoce. v: cuál de sus variantes.
//
// Llamados: call (el de todos los días), alarm (peligro), love (pareja), angry (pelea o amenaza), hurt (dolor),
// baby (la cría que pide), happy, sleep. Si una especie no tiene uno, se usa otro parecido (FALL).
import { SR, dice, voice, tone, hiss, strike, mix, level, env, spread, filter } from './dsp.js';

// Lo propio de cada individuo. pr: cuánto varía el tono entre individuos de la especie.
function who(I, pr = 0.1) {
  const r = dice((I.seed ?? 1) * 31 + 7), g = r() + r() - 1;
  return { p: Math.exp(g * pr * 1.6) * (I.old ? 0.94 : 1), v: 1 + (r() - 0.5) * 0.14, rasp: r() * 0.25 + (I.old ? 0.12 : 0), slow: 0.88 + r() * 0.26, r };
}
const F = (list, k = 1) => list.map(([f, bw, g]) => [Array.isArray(f) ? f.map(([t, x]) => [t, x * k]) : f * k, bw * Math.sqrt(k), g]);
const series = (n, gap, f) => { const out = []; let t = 0; for (let i = 0; i < n; i++) { const b = f(i); out.push([t, b[0], b[1] ?? 1]); t += b[0].length / SR + (typeof gap === 'function' ? gap(i) : gap); } return mix(out); };

// ---- mamíferos ----
function moo(I, r, dur, opens = 0.55) {                                 // boca cerrada (mmm) que se abre (uuuu)
  const w = who(I, 0.1), k = I.young ? 1.55 : 1, b = (I.sex === 'M' ? 78 : 98) * w.p * (I.young ? 1.75 : 1); dur *= w.slow * (I.young ? 0.75 : 1);
  const o = dur * opens;
  return voice({ dur, f0: [[0, b * 0.86], [o * 0.8, b], [o + 0.12, b * 1.42], [dur * 0.82, b * 1.36], [dur, b * 0.95]], amp: [[0, 0], [0.12, 0.4], [o, 0.55], [o + 0.15, 1], [dur * 0.8, 0.85], [dur, 0]],
    formants: F([[[[0, 210], [o, 240], [o + 0.2, 420], [dur, 330]], 90, 1], [[[0, 620], [o, 640], [o + 0.2, 830], [dur, 700]], 120, [[0, 0.12], [o, 0.15], [o + 0.2, 0.7], [dur, 0.4]]], [1350, 200, [[0, 0.03], [o + 0.2, 0.3], [dur, 0.1]]], [2300, 300, [[0, 0], [o + 0.2, 0.12], [dur, 0]]]], k * w.v),
    tilt: 900, rough: 0.12 + w.rasp * 0.6, breath: 0.08, vib: [4.2, 0.008] }, r);
}
function bleat(I, r, { f, k, dur, trem, nasal = 0, rough = 0.1 }) {       // beee / meee: la voz tiembla
  const w = who(I, 0.13), y = I.young ? 1.7 : 1; f *= w.p * y * (I.sex === 'M' ? 0.72 : 1); dur *= w.slow * (I.young ? 0.8 : 1);
  return voice({ dur, f0: spread(dur, [f * 0.9, f * 1.1, f * 1.06, f * 0.88]), amp: [[0, 0], [0.05 + nasal, 0.55], [0.1 + nasal, 1], [dur * 0.7, 0.8], [dur, 0]],
    formants: F([[[[0, 330], [nasal + 0.08, 690], [dur, 600]], 110, 0.8], [[[0, 1100], [nasal + 0.08, 1750], [dur, 1600]], 160, 0.75], [2750, 220, 0.4], [3900, 300, 0.18]], k * w.v * (I.young ? 1.3 : 1)),
    tilt: 2600, trem: [trem * (0.9 + r() * 0.2), 0.62], vib: [trem, 0.03], rough: rough + w.rasp * 0.5, breath: 0.1 }, r);
}
function grunt(I, r, f, dur, k = 1, bright = 0.5) {                       // cerdo, jabalí: golpes de glotis por la nariz
  const w = who(I, 0.12), y = I.young ? 2.6 : 1; f *= w.p * y; dur *= (I.young ? 0.6 : 1) * (0.85 + r() * 0.3);
  return voice({ dur, f0: spread(dur, [f, f * 1.25, f * 0.8]), amp: env(dur, 0.02, dur * 0.6), formants: F([[330, 120, 1], [1050, 220, 0.6 * bright + 0.1], [2300, 500, 0.5 * bright]], k * w.v * (I.young ? 1.5 : 1)), tilt: 2200, rough: 0.6, breath: 0.45, jitter: 0.06 }, r);
}
function squeal(I, r, f, dur) {
  const w = who(I, 0.1);  f *= w.p * (I.young ? 1.35 : 1);
  return voice({ dur, f0: spread(dur, [f * 0.7, f * 1.15, f, f * 1.2, f * 0.75]), amp: env(dur, 0.04, 0.12), formants: F([[1300, 300, 0.7], [2700, 400, 0.8], [4200, 600, 0.4]], w.v), tilt: 6000, rough: 0.5, breath: 0.2, vib: [11, 0.04] }, r);
}
function growl(I, r, f, dur, k, { roar = 0, open = 0 } = {}) {           // gruñido o rugido: grave, áspero, con mucho aire
  const w = who(I, 0.08), y = I.young ? 2.2 : 1; f *= w.p * y; const m = 1 + roar;
  return voice({ dur, f0: spread(dur, [f * 0.85, f * (1.05 + roar * 0.5), f * (1 + roar * 0.45), f * 0.75]), amp: roar ? [[0, 0], [dur * 0.18, 0.7], [dur * 0.35, 1], [dur * 0.7, 0.8], [dur, 0]] : env(dur, dur * 0.25, dur * 0.35),
    formants: F([[[[0, 260], [dur * 0.35, 330 * m], [dur, 260]], 130, 1], [[[0, 720], [dur * 0.35, 800 * m], [dur, 650]], 220, 0.55 + open], [1700 * m, 420, 0.25 + open + roar * 0.25], [3000, 700, 0.08 + roar * 0.2]], k * w.v * (I.young ? 1.5 : 1)),
    tilt: 1500 + roar * 1800, rough: 0.75, breath: 0.35 + roar * 0.15, jitter: 0.05, trem: [22 + r() * 8, 0.3], low: 35 }, r);
}
function howl(I, r, dur) {                                                // sube, se sostiene y cae
  const w = who(I, 0.14), y = I.young ? 1.75 : 1, f = 390 * w.p * y * (I.sex === 'M' ? 0.86 : 1.06); dur *= w.slow * (I.young ? 0.55 : 1);
  const jump = r() < 0.5 ? 1.0 : 1.18;
  return voice({ dur, f0: [[0, f * 0.62], [dur * 0.12, f * 1.02], [dur * 0.35, f * 1.1], [dur * 0.5, f * 1.08 * jump], [dur * 0.8, f * 0.98], [dur, f * 0.68]], amp: [[0, 0], [dur * 0.1, 0.55], [dur * 0.3, 1], [dur * 0.75, 0.8], [dur, 0]],
    formants: F([[[[0, 420], [dur * 0.3, 620], [dur, 430]], 130, 1], [[[0, 900], [dur * 0.4, 1080], [dur, 850]], 170, 0.4], [2500, 400, 0.08]], w.v * (I.young ? 1.3 : 1)), tilt: 900, breath: 0.07, vib: [5, 0.012], rough: 0.02, jitter: 0.004, direct: 0.12 }, r);
}
function bark(I, r, f, dur, k, rough = 0.5) {
  const w = who(I, 0.12); f *= w.p * (I.young ? 1.6 : 1);
  return voice({ dur, f0: spread(dur, [f * 0.8, f * 1.25, f * 0.7]), amp: env(dur, 0.012, dur * 0.65), formants: F([[620, 180, 1], [1350, 260, 0.7], [2700, 420, 0.4]], k * w.v), tilt: 3200, rough: rough + w.rasp, breath: 0.3 }, r);
}
function mew(I, r, dur) {                                                 // miau: la boca se abre y se cierra
  const w = who(I, 0.14), f = 520 * w.p * (I.young ? 1.7 : 1) * (I.sex === 'M' ? 0.88 : 1); dur *= w.slow;
  return voice({ dur, f0: spread(dur, [f * 0.85, f * 1.25, f * 1.2, f * 0.8]), amp: [[0, 0], [dur * 0.15, 0.6], [dur * 0.4, 1], [dur * 0.75, 0.6], [dur, 0]],
    formants: F([[[[0, 500], [dur * 0.4, 1050], [dur, 480]], 130, 1], [[[0, 2300], [dur * 0.4, 1900], [dur, 1100]], 200, 0.6], [3600, 400, 0.25]], w.v * (I.young ? 1.2 : 1)), tilt: 3000, breath: 0.08, rough: 0.05, vib: [6, 0.01] }, r);
}
function trumpet(I, r, dur) {                                             // el barrito: aire a presión por la trompa, áspero y brillante
  const w = who(I, 0.1), f = (I.young ? 620 : 370) * w.p;
  return voice({ dur, f0: spread(dur, [f * 0.8, f * 1.35, f * 1.5, f * 1.3, f * 0.9]), amp: spread(dur, [0, 0.9, 1, 0.85, 0]), formants: F([[850, 220, 1], [1900, 340, 0.8], [3300, 500, 0.5]], w.v), tilt: 6000, rough: 0.6 + w.rasp, jitter: 0.02, breath: 0.35, direct: 0.2 }, r);
}
const sniffs = (I, r, n, f = 1700) => series(n, 0.07, () => [hiss({ dur: 0.09, amp: env(0.09, 0.02, 0.05), bands: [[f * r.in(0.8, 1.2), 1.1, 1], [f * 2.3, 1.5, 0.4]] }, r)]);
const breathOf = (I, r, dur, f) => mix([[0, hiss({ dur: dur * 0.45, amp: spread(dur * 0.45, [0, 1, 0]), bands: [[f, 1, 1], [f * 2.4, 1.4, 0.35]] }, r)], [dur * 0.52, hiss({ dur: dur * 0.48, amp: spread(dur * 0.48, [0, 0.8, 0.5, 0]), bands: [[f * 0.72, 1, 1], [f * 1.7, 1.4, 0.25]] }, r)]]);
const peep = (r, f, dur, drop = 0.7) => tone({ dur, f0: [[0, f * 0.9], [dur * 0.25, f * 1.08], [dur, f * drop]], amp: env(dur, 0.012, dur * 0.5), harm: [1, 0.16, 0.05], fuzz: 0.004 }, r);
const chirps = (I, r, n, f, dur, gap) => { const w = who(I, 0.08); return series(n, () => gap * r.in(0.8, 1.3), () => [peep(r, f * w.p * r.in(0.95, 1.05), dur * r.in(0.85, 1.15))]); };

// ---- la persona ----
// Habla inventada: sílabas de verdad (consonante y vocal con la boca que se mueve), sin palabras de ningún idioma.
const VOWEL = { a: [740, 1320, 2550], e: [470, 1880, 2550], i: [310, 2200, 2950], o: [490, 920, 2450], u: [330, 760, 2350] };
const SYL = ['ma', 'no', 'la', 'te', 'ri', 'pa', 'ko', 'se', 'lu', 'ne', 'mi', 'to', 'ra', 'be', 'do', 'ka', 'li', 'po', 'na', 'su', 'e', 'o', 'a', 'ye', 'gu', 'me', 'ti', 'sa'];
export function person(I) {
  const w = who(I, 0.17), base = I.young ? 300 : I.sex === 'M' ? 118 : 205;
  return { ...w, f: base * w.p * (I.old && I.sex === 'M' ? 1.08 : 1), k: (I.young ? 1.36 : I.sex === 'M' ? 1 : 1.17) * w.v, air: 0.05 + w.r() * 0.16, rate: 0.85 + w.r() * 0.35, song: 0.6 + w.r() * 0.9, shake: I.old ? 0.03 : 0.006 };
}
// syl: ['ma', ...], cada una con su largo; tune: el tono de cada una (1 = su tono normal).
export function speak(P, r, syl, o = {}) {
  const f1 = [], f2 = [], f3 = [], a = [[0, 0]], f0 = [], br = [], extra = []; let t = 0.02;
  syl.forEach((s, i) => {
    if (s === ' ') { a.push([t, 0]); t += o.pause ?? 0.13; a.push([t, 0]); return; }
    const c = s.length > 1 ? s[0] : '', v = VOWEL[s[s.length - 1]] ?? VOWEL.a, len = (o.len?.[i] ?? r.in(0.11, 0.17)) / P.rate, g = o.loud?.[i] ?? r.in(0.8, 1), tu = (o.tune?.[i] ?? 1) * P.f;
    const nasal = c === 'm' || c === 'n', stop = 'ptk'.includes(c) && c, soft = 'bdgrly'.includes(c) && c, cd = c ? (stop ? 0.055 : c === 's' ? 0.1 : 0.05) : 0;
    if (c) {
      const lo = nasal ? 0.42 : soft ? 0.3 : 0, F2 = 'mpb'.includes(c) ? 900 : 'kg'.includes(c) ? 1900 : 1700;
      f1.push([t + cd * 0.5, 270]); f2.push([t + cd * 0.5, F2]); f3.push([t + cd * 0.5, 2500]); a.push([t + 0.012, lo], [t + cd * 0.8, lo]);
      if (stop) extra.push([t + cd - 0.012, hiss({ dur: 0.035, amp: env(0.035, 0.003, 0.028), bands: [[c === 'p' ? 900 : c === 't' ? 4200 : 2100, 1.2, 1]] }, r), 0.25 * g]);
      if (c === 's') extra.push([t, hiss({ dur: cd + 0.02, amp: env(cd + 0.02, 0.025, 0.04), bands: [[6200, 1.4, 1], [8500, 1.5, 0.6]] }, r), 0.16 * g]);
    }
    const s0 = t + cd, s1 = s0 + len;
    f1.push([s0 + 0.035, v[0]], [s1 - 0.02, v[0]]); f2.push([s0 + 0.04, v[1]], [s1 - 0.02, v[1]]); f3.push([s0 + 0.04, v[2]], [s1, v[2]]);
    a.push([s0 + 0.025, g], [s1 - 0.03, g * 0.85]); f0.push([t, tu * 0.98], [s0 + len * 0.4, tu * r.in(1, 1.05)], [s1, tu * 0.96]);
    if (o.legato) a.push([s1, g * 0.75]); else a.push([s1, 0.25]);
    t = s1;
  });
  a.push([t + 0.06, 0]); const dur = t + 0.08, up = list => list.map(([x, f]) => [x, f * P.k]);
  const body = voice({ dur, f0, amp: a, formants: [[up(f1), 85 * P.k, 1], [up(f2), 110 * P.k, o.shout ? 0.75 : 0.5], [up(f3), 170 * P.k, o.shout ? 0.5 : 0.25], [3600 * P.k, 260, 0.12]], tilt: o.shout ? 3600 : 1700, breath: P.air + (o.air ?? 0), rough: (o.rough ?? 0.02) + P.rasp * 0.25, vib: [o.vib ?? 5.4, o.shake ?? P.shake], jitter: 0.008 }, r);
  return mix([[0, body], ...extra.map(([x, b, g]) => [x, b, g * 0.5])]);
}
const phrase = (r, n) => Array.from({ length: n }, (_, i) => (i && i < n - 1 && r() < 0.22 ? ' ' : r.pick(SYL)));
// La entonación: baja de a poco; si pregunta, sube al final. Cada uno tiene la suya (P.song: cantarín o parejo).
const melody = (P, r, n, ask) => Array.from({ length: n }, (_, i) => (1.12 - 0.2 * i / n) * (1 + (r() - 0.5) * 0.28 * P.song) * (ask && i >= n - 2 ? 1.18 + 0.2 * (i - n + 2) : 1));

const V = {
  human: {
    call(I, r) { const P = person(I), n = 4 + Math.floor(r() * 5), s = phrase(r, n); return speak(P, r, s, { tune: melody(P, r, n, r() < 0.3) }); },
    hello(I, r) { const P = person(I), s = r.pick([['o', 'la'], ['e', 'e'], ['bo', 'na'], ['a', 'yo']]); return speak(P, r, s, { tune: [1.05, 1.35], len: [0.12, 0.24] }); },
    alarm(I, r) { const P = person(I); return speak(P, r, r() < 0.5 ? ['a', 'e'] : ['a', 'u', 'a'], { tune: [1.7, 2.05, 1.5], len: [0.26, 0.42, 0.3], shout: 1, rough: 0.25, legato: 1 }); },
    shout(I, r) { const P = person(I); return speak(P, r, ['e', 'o'], { tune: [1.45, 1.6], len: [0.14, 0.34], shout: 1, rough: 0.12, legato: 1 }); },
    hurt(I, r) { const P = person(I); return speak(P, r, ['a', 'i'], { tune: [1.6, 1.25], len: [0.16, 0.2], shout: 1, rough: 0.2, legato: 1 }); },
    laugh(I, r) { const P = person(I), n = 4 + Math.floor(r() * 3), v = r.pick(['a', 'e', 'a', 'i']); return series(n, 0.045, i => [speak(P, r, [v], { tune: [1.55 - i * 0.09], len: [0.075], air: 0.35 }), 1 - i * 0.1]); },
    cry(I, r) { const P = person(I); return series(3, 0.12, i => [speak(P, r, [r.pick(['u', 'a', 'o'])], { tune: [1.35 - i * 0.12], len: [i === 2 ? 0.5 : 0.18], shake: 0.045, vib: 8, air: 0.3 }), 0.9]); },
    sad(I, r) { const P = person(I); return mix([[0, breathOf(I, r, 0.8, 1300), 0.5], [0.45, speak(P, r, ['a', 'o'], { tune: [1.0, 0.78], len: [0.2, 0.42], air: 0.45, legato: 1 }), 0.8]]); },
    effort(I, r) { const P = person(I); return speak(P, r, [r.pick(['u', 'o', 'a'])], { tune: [0.95], len: [0.12], air: 0.3, rough: 0.2 }); },
    sing(I, r, v) {                                                       // una tonada de verdad (pentatónica), cada cual en su tono
      const P = person(I), T = [[0, 4, 7, 9, 7, 4], [7, 9, 12, 9, 7, 4], [4, 7, 4, 2, 0, 0], [0, 2, 4, 7, 4, 0]][v % 4], S = r.pick([['la', 'la', 'la', 'le', 'la', 'la'], ['na', 'na', 'no', 'na', 'ne', 'na'], ['o', 'la', 'ri', 'o', 'la', 'e']]);
      return speak(P, r, S, { tune: T.map(x => 1.12 * 2 ** (x / 12)), len: [0.3, 0.3, 0.5, 0.3, 0.3, 0.75], legato: 1, shake: 0.018, loud: [0.9, 0.85, 1, 0.9, 0.85, 1] });
    },
    hum(I, r) { const P = person(I), T = r.pick([[0, 2, 4, 2], [4, 2, 0, 0], [0, 4, 7, 4]]); return speak({ ...P, k: P.k * 0.95 }, r, ['mu', 'mu', 'mu', 'mu'], { tune: T.map(x => 2 ** (x / 12)), len: [0.3, 0.3, 0.45, 0.6], legato: 1, shake: 0.015, loud: [0.5, 0.5, 0.55, 0.45] }); },
    sleep(I, r) {
      const P = person(I), up = voice({ dur: 1.1, f0: I.young ? 60 : 34 * P.v, amp: spread(1.1, [0, 0.7, 1, 0]), formants: [[320, 120, 1], [900 * P.k, 260, 0.4], [1900 * P.k, 500, 0.2]], breath: 0.7, rough: 0.7, jitter: 0.08, tilt: 1500 }, r);
      return mix([[0, up], [1.35, hiss({ dur: 1.1, amp: spread(1.1, [0, 0.7, 0.3, 0]), bands: [[700, 1, 1], [1900, 1.4, 0.3]] }, r), 0.35]]);
    },
    cough(I, r) { const P = person(I); return series(2 + (r() < 0.5 ? 1 : 0), 0.09, i => [mix([[0, hiss({ dur: 0.16, amp: env(0.16, 0.004, 0.13), bands: [[900 * P.k, 0.8, 1], [2400 * P.k, 1, 0.5]] }, r)], [0.01, speak(P, r, ['o'], { tune: [1.05], len: [0.06], rough: 0.7, air: 0.4 }), 0.6]]), 1 - i * 0.2]); },
    cold(I, r) { const P = person(I); return series(5, 0.03, () => [speak(P, r, ['u'], { tune: [1.2], len: [0.05], air: 0.5 }), 0.7]); },
    baby(I, r) { return V.human.laugh({ ...I, young: true }, r); },
  },
  meerkat: { call: (I, r) => chirps(I, r, 2, 1500, 0.09, 0.12), happy: (I, r) => chirps(I, r, 5, 900, 0.05, 0.03), baby: (I, r) => chirps(I, r, 5, 2300, 0.08, 0.05), angry: (I, r) => growl(I, r, 210, 0.4, 1.6),
    alarm: (I, r) => series(4, 0.09, () => [bark(I, r, 820, 0.09, 1.5, 0.3)]) },   // ladriditos cortos
  aardvark: { call: (I, r) => series(2, 0.2, () => [grunt(I, r, 120, 0.16, 0.7)]), angry: (I, r) => growl(I, r, 130, 0.6, 0.9), alarm: (I, r) => grunt(I, r, 110, 0.3, 1), hurt: (I, r) => squeal(I, r, 420, 0.6) },
  dog: { call: (I, r) => series(1 + Math.floor(r() * 2), 0.16, () => [bark(I, r, 330, 0.17, 0.95, 0.35)]), alarm: (I, r) => series(3, 0.13, () => [bark(I, r, 380, 0.16, 0.95, 0.55)]), angry: (I, r) => growl(I, r, 95, 0.9, 1.1), hurt: (I, r) => squeal(I, r, 820, 0.35),
    happy: (I, r) => series(2, 0.12, () => [bark(I, r, 430, 0.12, 1.05, 0.2)]), baby: (I, r) => squeal(I, r, 900, 0.25) },
  cat: { call: (I, r) => mew(I, r, 0.62), baby: (I, r) => mew({ ...I, young: true }, r, 0.4), love: (I, r) => mew(I, r, 1.1), hurt: (I, r) => squeal(I, r, 780, 0.45), happy: (I, r) => growl(I, r, 27, 1.8, 1.5), angry: (I, r) => hiss({ dur: 0.8, amp: spread(0.8, [0, 1, 0.8, 0]), bands: [[3000, 1, 1], [6200, 1, 0.8]] }, r) },   // el maullido que abre y cierra la boca, el ronroneo y el bufido
  ratel: { call: (I, r) => series(3, 0.12, () => [grunt(I, r, 88, 0.12, 1.1)]), angry: (I, r) => growl(I, r, 105, 0.9, 1.15, { roar: 0.4 }), alarm: (I, r) => growl(I, r, 110, 0.5, 1.15), hurt: (I, r) => squeal(I, r, 600, 0.4) },
  elephant: {                                                            // ronca tan grave que casi no se oye; cuando se enoja, barrita
    call: (I, r) => mix([[0, growl(I, r, I.young ? 46 : 27, 2.6, 0.5)], [0.2, growl(I, r, I.young ? 60 : 34, 1.8, 0.55), 0.5]]), alarm: (I, r) => trumpet(I, r, 0.9), angry: (I, r) => mix([[0, trumpet(I, r, 1.3)], [1.35, growl(I, r, 40, 0.9, 0.5), 0.8]]),
    hurt: (I, r) => trumpet(I, r, 0.7), baby: (I, r) => trumpet({ ...I, young: true }, r, 0.4), happy: (I, r) => trumpet(I, r, 0.35), sleep: (I, r) => breathOf(I, r, 3, 260),
  },
  cow: { call: (I, r, v) => moo(I, r, 1.35 + v * 0.35), alarm: (I, r) => moo(I, r, 1.0, 0.2), hurt: (I, r) => moo(I, r, 0.9, 0.12), love: (I, r) => moo(I, r, 2.1, 0.4),
    angry: (I, r) => mix([[0, growl(I, r, 62, 0.9, 0.9)], [0.75, sniffs(I, r, 1, 700), 1.2]]), sleep: (I, r) => breathOf(I, r, 2.4, 420) },
  sheep: { call: (I, r) => bleat(I, r, { f: 205, k: 1, dur: 0.85, trem: 9 }), alarm: (I, r) => bleat(I, r, { f: 235, k: 1.03, dur: 0.5, trem: 10 }) },
  goat: { call: (I, r) => bleat(I, r, { f: 265, k: 1.12, dur: 0.75, trem: 13, nasal: 0.1, rough: 0.2 }), alarm: (I, r) => bleat(I, r, { f: 320, k: 1.15, dur: 0.42, trem: 14, nasal: 0.03 }), love: (I, r) => bleat(I, r, { f: 150, k: 0.95, dur: 1, trem: 17, rough: 0.45 }) },
  pig: { call: (I, r) => series(2 + Math.floor(r() * 3), () => r.in(0.08, 0.2), () => [grunt(I, r, 62, 0.17)]), happy: (I, r) => series(5, 0.07, () => [grunt(I, r, 78, 0.1, 1.05)]), alarm: (I, r) => mix([[0, grunt(I, r, 95, 0.2, 1.1, 0.9)], [0.22, squeal(I, r, 850, 0.45), 0.8]]), hurt: (I, r) => squeal(I, r, 1050, 0.8), sleep: (I, r) => breathOf(I, r, 2, 480) },
  boar: { call: (I, r) => series(2 + Math.floor(r() * 2), 0.16, () => [grunt(I, r, 48, 0.22, 0.84, 0.35)]), alarm: (I, r) => mix([[0, growl(I, r, 58, 0.5, 0.95)], [0.42, grunt(I, r, 70, 0.28, 0.9, 0.9)]]), hurt: (I, r) => squeal(I, r, 720, 0.7) },
  cerdoli: { call: (I, r) => series(2 + Math.floor(r() * 3), () => r.in(0.1, 0.2), () => [grunt(I, r, 54, 0.2, 0.92, 0.42)]), alarm: (I, r) => mix([[0, grunt(I, r, 82, 0.24, 1, 0.9)], [0.24, squeal(I, r, 780, 0.5), 0.8]]), hurt: (I, r) => squeal(I, r, 880, 0.75), sleep: (I, r) => breathOf(I, r, 2.1, 440) },
  unicorn: {                                                              // la voz más fuerte y destemplada de todas (Eliano): un relincho que se quiebra en rebuzno
    call: (I, r) => { const w = who(I), f = (I.young ? 620 : 330) * w.p; return mix([[0, voice({ dur: 1.1, f0: spread(1.1, [f * 0.8, f * 1.7, f * 1.3, f * 1.5, f * 0.6]), amp: env(1.1, 0.05, 0.4), formants: F([[720, 160, 1], [1700, 260, 0.6]], w.v), tilt: 1900, rough: 0.6, breath: 0.15 }, r)], [0.95, voice({ dur: 0.7, f0: spread(0.7, [f * 0.42, f * 0.5, f * 0.34]), amp: env(0.7, 0.04, 0.35), formants: F([[480, 160, 1], [1100, 240, 0.6]], w.v * 0.9), tilt: 1500, rough: 0.9, breath: 0.2 }, r), 0.8]]); },
    alarm: (I, r) => { const w = who(I), f = 210 * w.p; return voice({ dur: 0.5, f0: spread(0.5, [f, f * 1.3, f * 0.6]), amp: env(0.5, 0.02, 0.3), formants: F([[560, 180, 1], [1400, 280, 0.6]], w.v), tilt: 1900, rough: 0.9, breath: 0.35 }, r); },
    hurt: (I, r) => squeal(I, r, 560, 0.6), happy: (I, r) => sniffs(I, r, 2, 620), sleep: (I, r) => breathOf(I, r, 2.6, 380),
  },
  moose: {                                                                // la hembra gime largo; el macho, un gruñido hondo; asustado resopla
    call: (I, r) => { const w = who(I), f = (I.young ? 420 : 130) * w.p; return voice({ dur: 0.7, f0: spread(0.7, [f * 0.8, f * 1.25, f * 0.75]), amp: env(0.7, 0.08, 0.3), formants: F([[420, 140, 1], [1000, 240, 0.4]], w.v * (I.young ? 1.3 : 0.9)), tilt: 1100, breath: 0.18 }, r); },
    alarm: (I, r) => { const w = who(I); return voice({ dur: 0.34, f0: spread(0.34, [70 * w.p, 58 * w.p]), amp: env(0.34, 0.02, 0.2), formants: F([[380, 200, 1], [900, 300, 0.5]], w.v * 0.85), tilt: 1500, breath: 0.7 }, r); },
    angry: (I, r) => { const w = who(I); return voice({ dur: 0.42, f0: spread(0.42, [80 * w.p, 62 * w.p]), amp: env(0.42, 0.02, 0.24), formants: F([[360, 200, 1], [820, 300, 0.5]], w.v * 0.85), tilt: 1300, breath: 0.6 }, r); },
  },
  deer: { call: (I, r) => { const w = who(I), f = (I.young ? 780 : 420) * w.p; return voice({ dur: 0.32, f0: spread(0.32, [f * 0.85, f * 1.15, f * 0.85]), amp: env(0.32, 0.05, 0.14), formants: F([[800, 200, 1], [1900, 300, 0.4]], w.v * (I.young ? 1.3 : 1)), tilt: 1800, breath: 0.12 }, r); },
    alarm: (I, r) => mix([[0, hiss({ dur: 0.22, amp: env(0.22, 0.008, 0.17), bands: [[1500, 0.9, 1], [3600, 1, 0.8]] }, r)], [0.0, bark(I, r, 480, 0.13, 1, 0.3), 0.35]]),
    love: (I, r) => mix([[0, growl(I, r, 105, 1.9, 0.86, { roar: 0.35 })], [2.05, growl(I, r, 92, 0.6, 0.84, { roar: 0.2 }), 0.7]]) },
  wolf: { call: (I, r) => howl(I, r, 3.6), howl: (I, r) => howl(I, r, 4.4), angry: (I, r) => growl(I, r, 72, 1.1, 1.1, { open: 0.15 }), alarm: (I, r) => mix([[0, bark(I, r, 330, 0.16, 0.9)], [0.28, growl(I, r, 76, 0.5, 1.1), 0.6]]), baby: (I, r) => series(3, 0.1, () => [peep(r, 900 * who(I).p, 0.22, 0.75)]), hurt: (I, r) => series(2, 0.08, () => [peep(r, 1150 * who(I).p, 0.2, 0.6)]), sleep: (I, r) => breathOf(I, r, 1.9, 800) },
  fox: { call: (I, r) => series(3, 0.13, i => [bark(I, r, 560 + i * 25, 0.14, 1.15, 0.45)]), love: (I, r) => { const w = who(I), f = 880 * w.p; return voice({ dur: 0.85, f0: spread(0.85, [f * 0.7, f * 1.25, f * 1.1, f * 0.7]), amp: env(0.85, 0.1, 0.3), formants: F([[1150, 260, 1], [2500, 400, 0.6]], w.v), tilt: 5000, rough: 0.65, breath: 0.25 }, r); }, angry: (I, r) => series(9, 0.035, () => [bark(I, r, 420, 0.06, 1.2, 0.6)]), alarm: (I, r) => bark(I, r, 640, 0.2, 1.15, 0.6), baby: (I, r) => chirps(I, r, 3, 1300, 0.13, 0.08) },
  lion: {                                                                 // el rugido: dos o tres largos que suben y bajan, y después varios cortos cada vez más bajos
    call: (I, r) => mix([[0, growl(I, r, 62, 1.5, 0.74, { roar: 0.6, open: 0.25 })], [1.75, growl(I, r, 58, 1.2, 0.72, { roar: 0.5, open: 0.2 }), 0.9], ...[0, 1, 2, 3].map(i => [3.15 + i * 0.5, growl(I, r, 52 - i * 2, 0.34, 0.72, { roar: 0.25 }), 0.75 - i * 0.12])]),
    angry: (I, r) => growl(I, r, 78, 1.2, 0.78, { roar: 0.6, open: 0.3 }), alarm: (I, r) => growl(I, r, 70, 0.7, 0.8), hurt: (I, r) => growl(I, r, 105, 0.6, 0.85, { roar: 0.5, open: 0.3 }), happy: (I, r) => growl(I, r, 44, 0.5, 0.75),
    baby: (I, r) => mew({ ...I, young: true }, r, 0.45), sleep: (I, r) => breathOf(I, r, 2.4, 420) },
  coloso: {                                                               // el gorila, con un pecho del tamaño de una casa
    call: (I, r) => growl(I, r, 32, 1.4, 0.7), happy: (I, r) => growl(I, r, 30, 1.6, 0.6), alarm: (I, r) => growl(I, r, 48, 1.2, 0.9, { roar: 0.6, open: 0.35 }), angry: (I, r) => growl(I, r, 44, 1.6, 0.92, { roar: 0.8, open: 0.45 }), hurt: (I, r) => growl(I, r, 62, 0.8, 0.9, { roar: 0.6, open: 0.3 }), sleep: (I, r) => breathOf(I, r, 2, 220),
    crow: (I, r) => mix([[0, growl(I, r, 40, 2.4, 0.95, { roar: 0.95, open: 0.5 })], [0.25, growl(I, r, 58, 1.8, 0.8, { roar: 0.7, open: 0.4 }), 0.5]]),
  },
  socavon: {                                                              // piedra contra piedra, y abajo una voz de persona muy grave
    call: (I, r) => growl(I, r, 38, 1.2, 0.7), happy: (I, r) => growl(I, r, 34, 1.4, 0.6), alarm: (I, r) => growl(I, r, 48, 1.1, 0.9, { roar: 0.7, open: 0.3 }), sleep: (I, r) => breathOf(I, r, 3, 170),
    hurt: (I, r) => mix([[0, growl(I, r, 58, 0.9, 0.9, { roar: 0.9, open: 0.5 })], [0.05, voice({ dur: 0.9, f0: spread(0.9, [92, 118, 70]), amp: env(0.9, 0.06, 0.5), formants: F([[520, 140, 1], [900, 180, 0.6]], 0.7), tilt: 1100, rough: 0.9, breath: 0.3 }, r), 0.5]]),
    crow: (I, r) => mix([[0, growl(I, r, 32, 2.6, 1, { roar: 1, open: 0.4 })], [0.15, growl(I, r, 44, 2, 0.9, { roar: 0.9, open: 0.6 }), 0.7]]), angry: (I, r) => growl(I, r, 42, 1.4, 0.9, { roar: 0.9, open: 0.5 }),
  },
  encono: {                                                               // un toro que brama, con una voz de persona atrás
    call: (I, r) => growl(I, r, 54, 1, 0.7), happy: (I, r) => growl(I, r, 48, 1.2, 0.6), alarm: (I, r) => growl(I, r, 66, 1, 0.9, { roar: 0.7, open: 0.4 }), sleep: (I, r) => breathOf(I, r, 2.8, 210),
    hurt: (I, r) => mix([[0, growl(I, r, 74, 0.8, 0.9, { roar: 1, open: 0.6 })], [0.04, voice({ dur: 0.8, f0: spread(0.8, [104, 140, 84]), amp: env(0.8, 0.04, 0.45), formants: F([[560, 150, 1], [980, 190, 0.6]], 0.75), tilt: 1300, rough: 0.9, breath: 0.25 }, r), 0.5]]),
    crow: (I, r) => mix([[0, growl(I, r, 46, 2.2, 1, { roar: 1, open: 0.7 })], [0.1, growl(I, r, 92, 1.7, 0.8, { roar: 0.8, open: 0.9 }), 0.6]]), angry: (I, r) => growl(I, r, 58, 1.2, 0.9, { roar: 1, open: 0.6 }),
  },
  raigon: {                                                                // un tronco que cruje al viento, y adentro una voz que alguna vez cantó
    call: (I, r) => mix([[0, voice({ dur: 1.5, f0: spread(1.5, [62, 88, 70, 104, 78]), amp: env(1.5, 0.2, 0.5), formants: F([[420, 90, 1], [1150, 160, 0.7], [2300, 260, 0.3]], 1), tilt: 1900, rough: 1, breath: 0.1 }, r)]]), happy: (I, r) => growl(I, r, 58, 1.6, 0.4), alarm: (I, r) => growl(I, r, 82, 1, 0.8, { roar: 0.5, open: 0.5 }), sleep: (I, r) => breathOf(I, r, 3.6, 170),
    hurt: (I, r) => mix([[0, growl(I, r, 96, 0.7, 0.8, { roar: 0.9, open: 0.6 })], [0.03, voice({ dur: 0.7, f0: spread(0.7, [190, 260, 150]), amp: env(0.7, 0.03, 0.4), formants: F([[620, 130, 1], [1500, 200, 0.6]], 0.95), tilt: 2100, rough: 1, breath: 0.2 }, r), 0.45]]),
    crow: (I, r) => mix([[0, growl(I, r, 52, 2.3, 0.9, { roar: 0.9, open: 0.7 })], [0.15, voice({ dur: 2, f0: spread(2, [110, 164, 146, 98]), amp: env(2, 0.2, 0.7), formants: F([[520, 110, 1], [1240, 180, 0.6]], 1), tilt: 1700, rough: 0.8, breath: 0.2 }, r), 0.5]]), angry: (I, r) => growl(I, r, 66, 1.2, 0.85, { roar: 0.9, open: 0.6 }),
  },
  amasijo: {                                                              // un zumbido hondo y mojado, con el canto de los aliens adentro, desafinado
    call: (I, r) => mix([[0, growl(I, r, 40, 1.4, 0.45)], [0.1, voice({ dur: 1.2, f0: spread(1.2, [150, 190, 140]), amp: env(1.2, 0.3, 0.5), formants: F([[340, 90, 1], [760, 140, 0.4]], 0.9), tilt: 900, rough: 0.3, breath: 0.2 }, r), 0.5]]), happy: (I, r) => growl(I, r, 44, 1.2, 0.4), alarm: (I, r) => growl(I, r, 62, 0.9, 0.7, { roar: 0.4, open: 0.4 }), sleep: (I, r) => breathOf(I, r, 3.6, 160),
    hurt: (I, r) => mix([[0, growl(I, r, 82, 0.6, 0.7, { roar: 0.5, open: 0.6 })], [0.03, voice({ dur: 0.6, f0: spread(0.6, [300, 420, 180]), amp: env(0.6, 0.03, 0.4), formants: F([[420, 120, 1], [900, 190, 0.5]], 0.9), tilt: 1100, rough: 0.6, breath: 0.3 }, r), 0.5]]),
    crow: (I, r) => mix([[0, growl(I, r, 36, 2.4, 0.9, { roar: 0.5, open: 0.4 })], [0.15, voice({ dur: 2, f0: spread(2, [120, 240, 260, 110]), amp: env(2, 0.4, 0.7), formants: F([[380, 90, 1], [820, 140, 0.5]], 0.9), tilt: 1000, rough: 0.5, breath: 0.2 }, r), 0.7]]), angry: (I, r) => growl(I, r, 52, 1.3, 0.8, { roar: 0.6, open: 0.5 }),
  },
  engendro: {                                                             // una voz de persona, pero ronca y demasiado grave: con la garganta tan gruesa ya no puede hablar
    call: (I, r) => voice({ dur: 1.1, f0: spread(1.1, [62, 74, 58]), amp: env(1.1, 0.15, 0.5), formants: F([[340, 110, 1], [760, 160, 0.6], [2100, 260, 0.12]], 0.72), tilt: 900, rough: 0.5, breath: 0.25 }, r), happy: (I, r) => growl(I, r, 50, 0.9, 0.8), alarm: (I, r) => growl(I, r, 70, 1, 0.8, { roar: 0.6, open: 0.4 }),
    hurt: (I, r) => voice({ dur: 1.3, f0: spread(1.3, [96, 132, 104, 72]), amp: env(1.3, 0.08, 0.6), formants: F([[620, 150, 1], [1050, 180, 0.7], [2400, 300, 0.2]], 0.72), tilt: 1600, rough: 0.75, breath: 0.3 }, r), sleep: (I, r) => breathOf(I, r, 2.6, 240),
    crow: (I, r) => mix([[0, voice({ dur: 2.3, f0: spread(2.3, [84, 128, 140, 118, 76]), amp: env(2.3, 0.1, 0.9), formants: F([[700, 150, 1], [1120, 190, 0.8], [2500, 300, 0.25]], 0.72), tilt: 2000, rough: 0.9, breath: 0.3 }, r)], [0.05, growl(I, r, 46, 2, 0.85, { roar: 0.9, open: 0.5 }), 0.6]]), angry: (I, r) => growl(I, r, 58, 1.4, 0.8, { roar: 0.8, open: 0.5 }),
  },
  lobizon: {                                                              // el aullido del lobo, pero de un pecho mucho más grande, y con un gruñido debajo
    call: (I, r) => growl(I, r, 44, 1.2, 0.9), happy: (I, r) => growl(I, r, 40, 1, 0.8), alarm: (I, r) => growl(I, r, 62, 0.9, 0.95, { roar: 0.6, open: 0.3 }), hurt: (I, r) => growl(I, r, 96, 0.7, 0.9, { roar: 0.6, open: 0.4 }), sleep: (I, r) => breathOf(I, r, 2.6, 330),
    howl: (I, r) => { const f = 128 * who(I, 0.06).p; return mix([[0, voice({ dur: 5, f0: spread(5, [f * 0.7, f * 1.5, f * 2.05, f * 2.1, f * 2, f * 1.1]), amp: env(5, 0.5, 1.3), formants: F([[430, 120, 1], [820, 180, 0.5], [2300, 260, 0.1]], 0.8), tilt: 900, breath: 0.12 }, r)], [0, growl(I, r, 42, 1.4, 0.7, { roar: 0.6, open: 0.3 }), 0.5]]); },
    crow: (I, r) => mix([[0, growl(I, r, 50, 1.7, 0.98, { roar: 0.85, open: 0.5 })], [0.05, growl(I, r, 88, 1.1, 0.8, { roar: 0.9, open: 0.5 }), 0.5]]), angry: (I, r) => growl(I, r, 54, 1.4, 0.95, { roar: 0.8, open: 0.4 }),
  },
  aracne: {                                                               // frota las patas contra la panza, como las arañas grandes de verdad: un chirrido seco, y el chistido
    call: (I, r) => series(4 + Math.floor(r() * 3), 0.07, i => [hiss({ dur: 0.05, amp: env(0.05, 0.004, 0.04), bands: [[2100, 2, 1], [4300, 1.6, 0.5]] }, r), 0.5 + (i % 2) * 0.2]), happy: (I, r) => series(6, 0.05, () => [hiss({ dur: 0.04, amp: env(0.04, 0.004, 0.03), bands: [[1700, 2, 1]] }, r), 0.4]),
    alarm: (I, r) => hiss({ dur: 0.9, amp: spread(0.9, [0, 1, 0.7, 0.2, 0]), bands: [[1700, 1, 1], [4600, 1, 0.6]] }, r), hurt: (I, r) => mix([[0, hiss({ dur: 0.5, amp: env(0.5, 0.01, 0.4), bands: [[2600, 1.4, 1]] }, r)], [0, squeal(I, r, 980, 0.35), 0.35]]), sleep: (I, r) => breathOf(I, r, 2, 520),
    crow: (I, r) => mix([[0, series(26, 0.012, i => [hiss({ dur: 0.045, amp: env(0.045, 0.003, 0.035), bands: [[1100 + i * 40, 2.2, 1], [3400, 1.6, 0.6]] }, r), 0.6 + i * 0.015])], [0.1, growl(I, r, 88, 1.5, 0.7, { roar: 0.8, open: 0.5 }), 0.6], [0.2, hiss({ dur: 1.4, amp: spread(1.4, [0, 1, 0.9, 0.4, 0]), bands: [[2300, 1, 1], [5200, 1, 0.6]] }, r), 0.6]]),
    angry: (I, r) => mix([[0, series(12, 0.02, () => [hiss({ dur: 0.05, amp: env(0.05, 0.003, 0.04), bands: [[1500, 2, 1]] }, r), 0.7])], [0.05, hiss({ dur: 0.9, amp: env(0.9, 0.04, 0.7), bands: [[2100, 1, 1], [5000, 1, 0.5]] }, r), 0.6]]),
  },
  sobek: {                                                                // el bramido del cocodrilo: tan grave que hace saltar el agua, con el borboteo adentro
    call: (I, r) => growl(I, r, 26, 1.8, 0.8), happy: (I, r) => growl(I, r, 24, 1.6, 0.6), alarm: (I, r) => hiss({ dur: 1.2, amp: spread(1.2, [0, 1, 0.8, 0.3, 0]), bands: [[430, 0.8, 1], [1500, 0.9, 0.5]], brown: 0.4 }, r), hurt: (I, r) => growl(I, r, 58, 0.8, 0.9, { roar: 0.6, open: 0.3 }), sleep: (I, r) => breathOf(I, r, 2.4, 200),
    crow: (I, r) => mix([[0, growl(I, r, 30, 2.8, 0.98, { roar: 0.7, open: 0.3 })], [0.1, growl(I, r, 44, 2.2, 0.8, { roar: 0.9, open: 0.4 }), 0.5]]), angry: (I, r) => mix([[0, growl(I, r, 38, 1.6, 0.95, { roar: 0.8, open: 0.4 })], [0, hiss({ dur: 1, amp: env(1, 0.05, 0.7), bands: [[700, 0.9, 1]] }, r), 0.4]]),
  },
  atomo: {                                                                // un chistido de reptil adentro de un rugido; el aliento, un soplete agudo
    call: (I, r) => hiss({ dur: 1.1, amp: spread(1.1, [0, 0.7, 1, 0.4, 0]), bands: [[520, 0.7, 1], [1900, 0.9, 0.4]], brown: 0.4 }, r), alarm: (I, r) => growl(I, r, 66, 1, 0.9, { roar: 0.7, open: 0.4 }), hurt: (I, r) => growl(I, r, 84, 0.8, 0.9, { roar: 0.6, open: 0.3 }), sleep: (I, r) => breathOf(I, r, 2.1, 260),
    crow: (I, r) => mix([[0, growl(I, r, 52, 2.2, 0.95, { roar: 0.95, open: 0.6 })], [0.05, hiss({ dur: 2, amp: spread(2, [0, 1, 0.8, 0.5, 0]), bands: [[1300, 1.2, 1], [2900, 1, 0.5]] }, r), 0.55]]),
    angry: (I, r) => mix([[0, hiss({ dur: 2.8, amp: spread(2.8, [0, 1, 1, 0.9, 0]), bands: [[900, 1.4, 1], [2400, 1.6, 0.8], [5200, 1, 0.4]] }, r)], [0, growl(I, r, 40, 2.6, 0.6, { roar: 0.6, open: 0.4 }), 0.6]]),
  },
  gorilla: {                                                              // tranquilo, un gruñido largo de panza; enojado, un ladrido ronco; ulula cada vez más rápido, y el pecho suena a tambor
    call: (I, r) => series(1 + Math.floor(r() * 2), 0.3, () => [growl(I, r, 50, 0.9, 0.82), 0.7]), happy: (I, r) => growl(I, r, 46, 1.1, 0.8),
    love: (I, r) => series(9, i => 0.2 - i * 0.015, i => { const w = who(I, 0.1), f = (250 + i * 16) * w.p; return [voice({ dur: 0.13, f0: spread(0.13, [f * 0.9, f * 1.12, f * 0.92]), amp: env(0.13, 0.02, 0.07), formants: F([[400, 110, 1], [860, 190, 0.35]], w.v), tilt: 1100, breath: 0.2 }, r), 0.45 + i * 0.06]; }),
    crow: (I, r) => { const n = I.young ? 6 : 13, p = I.young ? 1.7 : 1; return series(n, () => r.in(0.02, 0.035), i => [strike({ dur: 0.13, modes: [[(210 + (i % 2) * 26) * p, 0.075, 1], [430 * p, 0.03, 0.35]], bend: 0.25, click: [900, 0.7, 0.012, 0.5] }, r), 0.75 + 0.25 * Math.sin(Math.PI * (i + 1) / (n + 1))]); },
    alarm: (I, r) => series(2, 0.16, () => [bark(I, r, 150, 0.24, 0.8, 0.55)]), angry: (I, r) => mix([[0, bark(I, r, 165, 0.22, 0.8, 0.6)], [0.3, growl(I, r, 95, 1, 0.8, { roar: 0.5, open: 0.3 })]]), hurt: (I, r) => growl(I, r, 135, 0.6, 0.9, { roar: 0.5, open: 0.3 }),
    baby: (I, r) => chirps(I, r, 3, 900, 0.14, 0.09), sleep: (I, r) => breathOf(I, r, 2.3, 430) },
  bigfoot: {                                                              // un aullido largo que sube, se sostiene y se quiebra; de cerca, un gruñido hondo
    call: (I, r) => growl(I, r, 54, 0.8, 0.8), happy: (I, r) => growl(I, r, 48, 0.9, 0.8), alarm: (I, r) => growl(I, r, 78, 0.7, 0.8, { roar: 0.35 }), hurt: (I, r) => growl(I, r, 120, 0.7, 0.85, { roar: 0.5, open: 0.3 }), angry: (I, r) => growl(I, r, 74, 1.4, 0.76, { roar: 0.65, open: 0.35 }), sleep: (I, r) => breathOf(I, r, 2.6, 400),
    howl: (I, r) => { const f = 190 * who(I, 0.08).p; return voice({ dur: 2.6, f0: spread(2.6, [f * 0.8, f * 1.7, f * 2.1, f * 2, f * 1.2]), amp: env(2.6, 0.35, 0.9), formants: F([[560, 130, 1], [1050, 220, 0.45]], who(I).v * 0.85), tilt: 1700, rough: 0.28, breath: 0.16 }, r); },
  },
  bear: { call: (I, r) => mix([[0, breathOf(I, r, 0.8, 520), 1.1], [0.15, growl(I, r, 58, 0.7, 0.78), 0.7]]), angry: (I, r) => growl(I, r, 82, 1.7, 0.72, { roar: 0.55 }), alarm: (I, r) => mix([[0, hiss({ dur: 0.3, amp: env(0.3, 0.02, 0.2), bands: [[600, 0.8, 1], [1500, 1, 0.5]] }, r)], [0.32, growl(I, r, 70, 0.8, 0.76, { roar: 0.25 })]]),
    baby: (I, r) => { const w = who(I), f = 430 * w.p; return voice({ dur: 0.7, f0: spread(0.7, [f * 0.85, f * 1.2, f]), amp: env(0.7, 0.08, 0.25), formants: F([[700, 180, 1], [1500, 260, 0.6]], w.v * 1.2), rough: 0.35, trem: [16, 0.4], breath: 0.15 }, r); }, sleep: (I, r) => mix([[0, growl(I, r, 36, 1.4, 0.7), 0.6], [1.6, breathOf(I, r, 1.5, 380), 0.8]]) },
  rabbit: { call: (I, r) => series(4, 0.07, () => [hiss({ dur: 0.05, amp: env(0.05, 0.01, 0.03), bands: [[2600, 1.5, 1]] }, r)]), alarm: (I, r) => series(2, 0.16, () => [strike({ dur: 0.18, modes: [[92, 0.1, 1], [160, 0.05, 0.4]], bend: 0.5, click: [500, 0.8, 0.02, 0.6] }, r)]), hurt: (I, r) => { const f = 1150 * who(I).p; return voice({ dur: 0.55, f0: spread(0.55, [f, f * 1.25, f * 0.95]), amp: env(0.55, 0.02, 0.2), formants: [[1900, 400, 1], [3600, 600, 0.6]], tilt: 6000, rough: 0.3, trem: [14, 0.4] }, r); } },
  mouse: { call: (I, r) => chirps(I, r, 2 + Math.floor(r() * 3), 5600, 0.045, 0.06), alarm: (I, r) => chirps(I, r, 3, 6600, 0.07, 0.03) },
  snake: { call: (I, r) => hiss({ dur: 0.9, amp: [[0, 0], [0.08, 0.9], [0.5, 0.7], [0.9, 0]], bands: [[5200, 0.8, 1], [8200, 1, 0.8]] }, r), angry: (I, r) => hiss({ dur: 1.4, amp: spread(1.4, [0, 1, 0.8, 0.9, 0]), bands: [[4600, 0.7, 1], [8600, 1, 0.9]] }, r) },
  monkey: {
    call(I, r) { const w = who(I, 0.12), y = I.young ? 1.5 : 1; return series(3 + Math.floor(r() * 3), 0.09, i => { const f = (360 + i * 45) * w.p * y; return [voice({ dur: 0.17, f0: spread(0.17, [f * 0.85, f * 1.2, f * 0.95]), amp: env(0.17, 0.03, 0.08), formants: F([[430 + i * 60, 110, 1], [950 + i * 90, 180, 0.4]], w.v * 1.15), tilt: 1300, breath: 0.14, direct: 0.25 }, r)]; }); },
    alarm(I, r) { const w = who(I, 0.1); return series(5, 0.05, i => [voice({ dur: 0.12, f0: spread(0.12, [900 * w.p, 1500 * w.p, 1000 * w.p]), amp: env(0.12, 0.01, 0.06), formants: F([[1300, 260, 1], [2700, 400, 0.8]], w.v), tilt: 5000, rough: 0.35 + (i % 2) * 0.2 }, r)]); },
    angry: (I, r) => squeal(I, r, 1300, 0.6), baby: (I, r) => chirps(I, r, 3, 1700, 0.12, 0.07), happy: (I, r) => series(6, 0.05, () => [bark(I, r, 380, 0.07, 1.3, 0.2), 0.8]),
  },
  jaguar: { call: (I, r) => series(6, i => 0.2 - i * 0.012, i => [growl(I, r, 66 - i * 1.5, 0.3, 0.8, { open: 0.25 }), 0.65 + Math.min(0.35, i * 0.12)]), angry: (I, r) => growl(I, r, 92, 1.1, 0.88, { roar: 0.4, open: 0.2 }), alarm: (I, r) => growl(I, r, 80, 0.7, 0.9), baby: (I, r) => { const f = 620 * who(I).p; return voice({ dur: 0.4, f0: spread(0.4, [f * 0.8, f * 1.2, f * 0.8]), amp: env(0.4, 0.06, 0.18), formants: [[950, 220, 1], [2100, 350, 0.6]], tilt: 2600, rough: 0.12 }, r); }, sleep: (I, r) => breathOf(I, r, 2.1, 520) },
  dragon: { call: (I, r) => growl(I, r, 34, 1.6, 0.6, { open: 0.25 }), angry: (I, r) => mix([[0, growl(I, r, 44, 2.1, 0.92, { roar: 0.9, open: 0.5 })], [0.1, hiss({ dur: 1.8, amp: spread(1.8, [0, 0.8, 1, 0.5, 0]), bands: [[700, 0.7, 1], [2100, 0.9, 0.4]], brown: 0.4 }, r), 0.5]]),
    alarm: (I, r) => hiss({ dur: 1.4, amp: spread(1.4, [0, 1, 0.9, 0.7, 0]), bands: [[420, 0.6, 1], [1500, 0.8, 0.6]], brown: 0.6 }, r), sleep: (I, r) => breathOf(I, r, 2.2, 240) },   // la garganta más grande de la isla; al largar fuego, un soplete
  polar: { call: (I, r) => breathOf(I, r, 0.8, 420), angry: (I, r) => growl(I, r, 62, 1.3, 0.7, { roar: 0.6, open: 0.35 }), alarm: (I, r) => growl(I, r, 58, 0.8, 0.75), baby: (I, r) => peep(r, 420 * who(I).p, 0.4, 0.8) },   // el grande sopla por la nariz; ruge solo enojado
  seal: { call: (I, r, v) => series(2 + v % 3, 0.16, () => [bark(I, r, 210, 0.2, 0.9, 0.5)]), alarm: (I, r) => series(4, 0.08, () => [bark(I, r, 260, 0.15, 0.95, 0.6)]), angry: (I, r) => growl(I, r, 110, 0.8, 0.95), baby: (I, r) => { const f = 470 * who(I).p; return voice({ dur: 0.7, f0: spread(0.7, [f * 0.9, f * 1.15, f * 0.8]), amp: env(0.7, 0.08, 0.25), formants: [[900, 200, 1], [1700, 300, 0.5]], tilt: 2600, breath: 0.12 }, r); } },   // la cría llama como un bebé
  leopard: {                                                             // trinos graves y quejidos largos: así canta la de verdad en verano, cabeza abajo
    call(I, r, v) { const w = who(I, 0.1), b = 250 * w.p * (I.young ? 1.6 : 1), up = v % 2; return mix([[0, tone({ dur: 1.5, f0: spread(1.5, up ? [b, b * 1.05, b * 0.95, b] : [b * 1.3, b * 1.1, b * 0.8, b * 0.7]), amp: spread(1.5, [0, 0.8, 1, 0.7, 0]), harm: [1, 0.5, 0.25, 0.1], vib: [13, up ? 0.09 : 0.05], fuzz: 0.006 }, r)], [1.7, tone({ dur: 1.1, f0: spread(1.1, [b * 0.62, b * 0.7, b * 0.5]), amp: spread(1.1, [0, 0.9, 0.7, 0]), harm: [1, 0.6, 0.3, 0.15], vib: [5, 0.02] }, r), 0.7]]); },
    alarm: (I, r) => growl(I, r, 74, 0.7, 0.85, { roar: 0.3, open: 0.3 }), angry: (I, r) => growl(I, r, 68, 1.2, 0.8, { roar: 0.5, open: 0.35 }), baby: (I, r) => bark(I, r, 380, 0.4, 1.1, 0.3),
  },
  penguin: {                                                             // trompeta: inspira y espira, una y otra vez, con la cabeza para arriba
    call(I, r, v) { const w = who(I, 0.1); return series(3 + v % 3, 0.05, i => { const up = i % 2, f = (up ? 420 : 300) * w.p; return [voice({ dur: up ? 0.18 : 0.34, f0: spread(up ? 0.18 : 0.34, [f * 0.9, f * 1.12, f * 0.95]), amp: env(up ? 0.18 : 0.34, 0.03, 0.08), formants: [[1100, 240, 1], [2300, 380, 0.7]], tilt: 4200, rough: 0.75, breath: up ? 0.5 : 0.2 }, r), up ? 0.5 : 1]; }); },
    alarm: (I, r) => voice({ dur: 0.4, f0: spread(0.4, [360, 430, 330]), amp: env(0.4, 0.02, 0.15), formants: [[1200, 260, 1], [2500, 400, 0.8]], tilt: 5000, rough: 0.9, breath: 0.3 }, r), baby: (I, r) => chirps(I, r, 4, 2300, 0.11, 0.09),
  },
  anteater: { call: (I, r) => sniffs(I, r, 4, 1300), alarm: (I, r) => growl(I, r, 95, 0.6, 1.2) },
  bat: { call: (I, r) => series(5 + Math.floor(r() * 5), () => r.in(0.03, 0.07), () => [tone({ dur: 0.022, f0: [[0, 12500], [0.022, 7200]], amp: env(0.022, 0.002, 0.014), harm: [1, 0.2] }, r)]), alarm: (I, r) => chirps(I, r, 5, 7800, 0.05, 0.02) },
  orca: {
    call(I, r, v) {                                                       // silbidos y quejidos agudos: cada familia tiene los suyos
      const w = who(I, 0.1), b = 760 * w.p * (I.young ? 1.3 : 1), P = [[1, 1.5, 2.3, 1.9], [2.2, 1.4, 1.2, 2.4], [1.1, 1.15, 1.9, 1.05]][v % 3], one = (d, k) => tone({ dur: d, f0: spread(d, P.map(x => x * b * k)), amp: spread(d, [0, 0.9, 1, 0.7, 0]), harm: [1, 0.5, 0.32, 0.2, 0.1, 0.06], vib: [9, 0.012], fuzz: 0.006 }, r);
      return mix([[0, one(0.75, 1), 0.7], [0.95, one(0.5, 1.12), 0.5]]);
    },
    click: (I, r) => series(16, k => 0.075 - k * 0.0036, () => [tone({ dur: 0.012, f0: [[0, 5200], [0.012, 2300]], amp: env(0.012, 0.001, 0.009), harm: [1, 0.4, 0.2] }, r)]),   // los chasquidos: escucha el eco y así ve lo que hay adelante
    blow: (I, r) => hiss({ dur: 0.9, amp: [[0, 0], [0.03, 1], [0.2, 0.6], [0.9, 0]], bands: [[[[0, 1300], [0.25, 1900], [0.9, 900]], 0.7, 1], [4800, 0.8, 0.5]] }, r),
  },
  whale: {
    call(I, r, v) {                                                       // quejidos largos que suben y bajan, con mucha agua en medio
      const w = who(I, 0.12), y = I.young ? 1.8 : 1, b = 170 * w.p * y, P = [[1, 1.6, 1.2, 2.3], [2.4, 1.9, 1.1, 0.9], [0.8, 0.85, 1.9, 1.5]][v % 3];
      return mix([[0, tone({ dur: 2.8, f0: spread(2.8, P.map(x => x * b)), amp: spread(2.8, [0, 0.8, 1, 0.8, 0]), harm: [1, 0.42, 0.2, 0.1, 0.05], vib: [3.1, 0.012], fuzz: 0.003 }, r)], [3.1, tone({ dur: 1.7, f0: spread(1.7, [b * 2.8, b * 3.5, b * 1.9]), amp: spread(1.7, [0, 0.7, 0.5, 0]), harm: [1, 0.3, 0.1], vib: [6, 0.02] }, r), 0.55]]);
    },
    blow: (I, r) => hiss({ dur: 1.7, amp: [[0, 0], [0.05, 1], [0.35, 0.7], [1.7, 0]], bands: [[[[0, 900], [0.4, 1500], [1.7, 700]], 0.6, 1], [4200, 0.8, 0.45], [260, 1, 0.5]] }, r),
  },
  caiman: { call: (I, r) => mix([[0, growl(I, r, 44, 1.9, 0.62, { roar: 0.12 })], [0, hiss({ dur: 1.9, amp: spread(1.9, [0, 0.6, 0.4, 0]), bands: [[180, 1, 1], [520, 1, 0.4]], brown: 0.5 }, r), 0.5]]), angry: (I, r) => mix([[0, hiss({ dur: 1.2, amp: spread(1.2, [0, 1, 0.8, 0]), bands: [[2300, 0.7, 1], [5200, 0.9, 0.5]] }, r), 0.7], [0.1, growl(I, r, 50, 1, 0.65), 0.8]]),
    baby: (I, r) => { const p = who(I).p; return series(3, 0.12, () => [tone({ dur: 0.13, f0: [[0, 760 * p], [0.03, 900 * p], [0.13, 230 * p]], amp: env(0.13, 0.008, 0.08), harm: [1, 0.6, 0.35, 0.2, 0.1] }, r)]); } },
  // ---- aves ----
  chicken: {
    call(I, r) { const w = who(I, 0.09); return series(3 + Math.floor(r() * 3), () => r.in(0.09, 0.22), () => [cluck(I, r, 390 * w.p, 0.075)]); },
    alarm(I, r) { const w = who(I, 0.09); return mix([[0, series(3, 0.1, () => [cluck(I, r, 430 * w.p, 0.08)])], [0.62, cluck(I, r, 640 * w.p, 0.36, 1.35)]]); },
    happy: (I, r) => series(4, 0.12, () => [cluck(I, r, 340 * who(I).p, 0.06), 0.8]), baby: (I, r) => chirps(I, r, 3, 3900, 0.1, 0.12), sleep: (I, r) => voice({ dur: 0.7, f0: spread(0.7, [420, 470, 380]), amp: env(0.7, 0.1, 0.3), formants: [[900, 200, 1]], trem: [24, 0.6], breath: 0.1 }, r),
    crow(I, r) {                                                           // ki-ki-ri-kiiii
      const w = who(I, 0.08), S = [[0.15, 0.82, 1.05], [0.13, 1.0, 1.08], [0.2, 1.12, 1.25], [1.05, 1.2, 0.66]];
      return series(4, i => [0.05, 0.035, 0.03][i] ?? 0, i => { const [d, a, b] = S[i], f = 560 * w.p; return [voice({ dur: d, f0: i === 3 ? [[0, f * a], [0.14, f * 1.36], [0.65, f * 1.22], [d, f * b]] : spread(d, [f * a, f * b]), amp: i === 3 ? [[0, 0], [0.05, 1], [0.7, 0.85], [d, 0]] : env(d, 0.02, 0.05), formants: F([[1250, 260, 1], [2550, 380, 0.75], [4100, 600, 0.3]], w.v), tilt: 5200, rough: 0.14 + w.rasp * 0.5, breath: 0.12 }, r)]; });
    },
  },
  duck: { call: (I, r) => { const n = 3 + Math.floor(r() * 4); return series(n, 0.075, i => [quack(I, r, 0.19 - i * 0.012), 1 - i * 0.11]); }, alarm: (I, r) => series(3, 0.06, () => [quack(I, r, 0.16, 1.15)]), love: (I, r) => series(4, 0.1, () => [quack({ ...I, sex: 'M' }, r, 0.15, 0.95), 0.8]), baby: (I, r) => chirps(I, r, 4, 3500, 0.09, 0.09) },
  owl: { call: (I, r) => { const w = who(I, 0.1), f = 380 * w.p * (I.sex === 'F' ? 1.18 : 1), h = (d, a) => tone({ dur: d, f0: spread(d, [f * 0.94, f * 1.03, f * 0.93]), amp: spread(d, [0, a, a, 0]), harm: [1, 0.12, 0.03], vib: d > 0.4 ? [9, 0.012] : [0, 0], air: 0.08 }, r); return mix([[0, h(0.28, 0.8)], [0.75, h(0.12, 0.6)], [0.95, h(0.85, 1)]]); }, baby: (I, r) => hiss({ dur: 0.5, amp: env(0.5, 0.1, 0.2), bands: [[3300, 4, 1]] }, r), alarm: (I, r) => series(6, 0.03, () => [strike({ dur: 0.04, modes: [[1900, 0.01, 0.6]], click: [2600, 1.5, 0.008, 1] }, r)]) },
  eagle: { call: (I, r) => { const f = 2750 * who(I, 0.07).p; return tone({ dur: 0.95, f0: [[0, f * 0.85], [0.1, f * 1.15], [0.4, f], [0.95, f * 0.72]], amp: [[0, 0], [0.05, 1], [0.6, 0.7], [0.95, 0]], harm: [1, 0.5, 0.2, 0.08], fuzz: 0.028, vib: [26, 0.012] }, r); }, baby: (I, r) => chirps(I, r, 3, 2900, 0.14, 0.09) },
  vulture: { call: (I, r) => mix([[0, hiss({ dur: 0.8, amp: spread(0.8, [0, 1, 0.6, 0]), bands: [[1500, 0.8, 1], [3200, 1, 0.6]] }, r), 0.7], [0.1, grunt(I, r, 85, 0.5, 1.3), 0.6]]) },
  parrot: {                                                              // graznido ronco, y parloteo cuando está tranquilo
    call(I, r, v) { const w = who(I, 0.1), n = v % 3 === 0 ? 1 : 3; return series(n, 0.09, i => { const f = (n === 1 ? 520 : 640 + i * 70) * w.p, d = n === 1 ? 0.5 : 0.14; return [voice({ dur: d, f0: spread(d, [f * 0.85, f * 1.15, f * 0.8]), amp: env(d, 0.02, d * 0.4), formants: F([[1400, 300, 1], [2700, 420, 0.8], [4200, 650, 0.35]], w.v), tilt: 6000, rough: 0.7, breath: 0.25 }, r), n === 1 ? 1 : 0.7]; }); },
    alarm(I, r) { const w = who(I, 0.1), f = 700 * w.p; return series(3, 0.08, () => [voice({ dur: 0.38, f0: spread(0.38, [f, f * 1.25, f * 0.8]), amp: env(0.38, 0.015, 0.16), formants: F([[1600, 320, 1], [3000, 450, 0.9], [4600, 700, 0.4]], w.v), tilt: 6500, rough: 0.85, breath: 0.3 }, r)]); },
    baby: (I, r) => chirps(I, r, 4, 1900, 0.12, 0.1),
  },
  toucan: {                                                              // un croar seco y repetido, como de rana grande
    call(I, r, v) { const w = who(I, 0.1); return series(4 + v % 3, 0.16, () => { const f = 210 * w.p; return [voice({ dur: 0.2, f0: spread(0.2, [f * 0.9, f * 1.15, f * 0.85]), amp: env(0.2, 0.015, 0.1), formants: F([[820, 200, 1], [1650, 300, 0.6]], w.v), tilt: 3200, rough: 0.6, breath: 0.12 }, r)]; }); },
    alarm(I, r) { return series(6, 0.05, () => [strike({ dur: 0.05, modes: [[1000, 0.016, 0.7], [1750, 0.01, 0.4]], click: [1500, 1, 0.01, 0.5] }, r)]); },
    baby: (I, r) => chirps(I, r, 4, 1500, 0.1, 0.08),
  },
  sloth: { call: (I, r) => breathOf(I, r, 1.1, 700), alarm: (I, r) => peep(r, 1500 * who(I).p, 0.7, 0.8), baby: (I, r) => peep(r, 2100 * who(I).p, 0.45, 0.7) },   // la cría llama con un silbido; el grande, casi nada
  heron: { call: (I, r) => { const w = who(I), f = 250 * w.p; return voice({ dur: 0.42, f0: spread(0.42, [f * 0.9, f * 1.15, f * 0.75]), amp: env(0.42, 0.02, 0.2), formants: F([[1050, 260, 1], [2150, 380, 0.7], [3400, 600, 0.35]], w.v), tilt: 5000, rough: 0.85, breath: 0.4 }, r); }, baby: (I, r) => series(6, 0.05, () => [strike({ dur: 0.05, modes: [[1100, 0.015, 0.6], [1900, 0.01, 0.4]], click: [1500, 1, 0.01, 0.6] }, r)]) },
  swallow: { call: (I, r) => { const w = who(I, 0.06); return series(7 + Math.floor(r() * 6), () => r.in(0.015, 0.05), i => { const f = r.in(3300, 5600) * w.p, d = r.in(0.035, 0.085); return [tone({ dur: d, f0: spread(d, [f, f * r.in(0.75, 1.35), f * r.in(0.8, 1.1)]), amp: env(d, 0.006, d * 0.4), harm: [1, 0.12] }, r), r.in(0.6, 1)]; }); }, alarm: (I, r) => chirps(I, r, 3, 4700, 0.07, 0.05), baby: (I, r) => chirps(I, r, 5, 5200, 0.05, 0.05) },
  // ---- agua, playa ----
  frog: { call: (I, r, v) => { const w = who(I, 0.13); return series(1 + v % 3, 0.16, () => { const f = 95 * w.p; return [voice({ dur: 0.36, f0: spread(0.36, [f * 0.85, f * 1.1, f]), amp: [[0, 0], [0.04, 0.7], [0.24, 1], [0.36, 0]], formants: F([[560, 110, 0.7], [1450, 170, 1], [2500, 300, 0.4]], w.v * (I.young ? 1.5 : 1.0)), trem: [44 * w.slow, 0.75], tilt: 3500, breath: 0.05 }, r)]; }); }, alarm: (I, r) => peep(r, 1500 * who(I).p, 0.16, 1.3) },
  crab: { call: (I, r) => series(6 + Math.floor(r() * 5), () => r.in(0.03, 0.09), () => [strike({ dur: 0.035, modes: [[2300 * r.in(0.8, 1.3), 0.008, 0.5]], click: [3500, 1.4, 0.007, 1] }, r), r.in(0.4, 1)]) },
  scorpion: { call: (I, r) => series(5 + Math.floor(r() * 4), () => r.in(0.03, 0.06), () => [hiss({ dur: 0.03, amp: env(0.03, 0.004, 0.018), bands: [[5600, 1.4, 1], [8600, 2, 0.4]] }, r), r.in(0.4, 1)]) },   // se frota las pinzas: un raspido seco
  lizard: { call: (I, r) => hiss({ dur: 0.16, amp: env(0.16, 0.02, 0.1), bands: [[4600 * r.in(0.9, 1.1), 1, 1]] }, r) },   // casi muda: un chistido finito
  chameleon: { call: (I, r) => hiss({ dur: 0.5, amp: env(0.5, 0.06, 0.3), bands: [[3200 * r.in(0.9, 1.1), 0.8, 1], [1500, 1, 0.3]] }, r) },   // bufa, muy bajito
  squirrel: {                                                            // chasquidos secos y seguidos; el reto termina en un quejido
    call: (I, r) => series(3 + Math.floor(r() * 3), () => r.in(0.09, 0.16), () => [strike({ dur: 0.05, modes: [[1500 * r.in(0.92, 1.08), 0.012, 0.6], [2600, 0.008, 0.35]], click: [2200, 1.2, 0.01, 0.7] }, r), r.in(0.5, 0.9)]),
    alarm: (I, r) => mix([[0, series(5, 0.07, () => [strike({ dur: 0.05, modes: [[1700, 0.014, 0.7], [2900, 0.009, 0.4]], click: [2500, 1.1, 0.01, 0.8] }, r)]), 0.9], [0.6, peep(r, 1900 * who(I).p, 0.4, 0.75), 0.5]]),
    baby: (I, r) => chirps(I, r, 3, 3900, 0.08, 0.09),
  },
  hedgehog: { call: (I, r) => series(5 + Math.floor(r() * 5), () => r.in(0.07, 0.13), () => [hiss({ dur: 0.07, amp: env(0.07, 0.012, 0.045), bands: [[2600 * r.in(0.85, 1.15), 0.9, 1], [1200, 1, 0.4]] }, r), r.in(0.35, 0.8)]) },   // resopla mientras olfatea
  mole: { call: (I, r) => series(4 + Math.floor(r() * 4), () => r.in(0.05, 0.11), () => [hiss({ dur: 0.05, amp: env(0.05, 0.008, 0.03), bands: [[1900 * r.in(0.8, 1.2), 1.1, 1], [700, 0.9, 0.5]] }, r), r.in(0.3, 0.8)]) },   // resopla y remueve la tierra
  turtle: { call: (I, r) => breathOf(I, r, 1.7, 640) },
  tortoise: { call: (I, r) => mix([[0, hiss({ dur: 0.7, amp: env(0.7, 0.05, 0.4), bands: [[1300, 0.9, 1], [2800, 1, 0.4]] }, r), 0.8]]), love: (I, r) => { const f = 190 * who(I).p; return series(3, 0.45, () => [voice({ dur: 0.35, f0: spread(0.35, [f, f * 1.2, f * 0.7]), amp: env(0.35, 0.04, 0.2), formants: [[650, 160, 1], [1500, 260, 0.5]], rough: 0.6, breath: 0.3 }, r)]); } },
  shark: { call: (I, r) => hiss({ dur: 1.1, amp: spread(1.1, [0, 0.5, 1, 0.3, 0]), bands: [[[[0, 260], [0.6, 520], [1.1, 240]], 0.9, 1], [1300, 0.8, 0.15]], brown: 0.3 }, r) },
  pfish: { call: (I, r) => bubbles(r, 3, 700) }, tadpole: { call: (I, r) => bubbles(r, 2, 1300) },
  krill: { call: (I, r) => series(24, () => r.in(0.005, 0.06), () => [hiss({ dur: 0.008, amp: env(0.008, 0.001, 0.006), bands: [[r.in(4000, 9000), 2, 1]] }, r), r.in(0.2, 1)]) },
  // ---- insectos ----
  cricket: { call: (I, r) => { const w = who(I, 0.05); return series(3 + Math.floor(r() * 4), 0.19 * w.slow, () => [series(4, 0.012, i => [tone({ dur: 0.017, f0: 4550 * w.p, amp: env(0.017, 0.004, 0.008), harm: [1, 0.07] }, r), 0.55 + i * 0.15])]); } },
  hopper: { call: (I, r) => series(16, 0.022, i => [hiss({ dur: 0.02, amp: env(0.02, 0.004, 0.01), bands: [[7200, 1.6, 1], [10500, 2, 0.6]] }, r), Math.min(1, 0.4 + i * 0.08)]) },
  bee: { call: (I, r) => buzz(I, r, 232, 1.5) }, fly: { call: (I, r) => buzz(I, r, 196, 1.0, 1.5) },
  dragonfly: { call: (I, r) => series(14, 0.03, i => [hiss({ dur: 0.022, amp: env(0.022, 0.004, 0.012), bands: [[r.in(1900, 2600), 1.4, 1], [5200, 1.2, 0.4]] }, r), 0.35 + 0.45 * Math.sin(i / 13 * Math.PI)]) },   // el aleteo seco, como papel
  butterfly: { call: (I, r) => series(6, 0.07, () => [hiss({ dur: 0.04, amp: env(0.04, 0.012, 0.02), bands: [[1500, 0.8, 1]] }, r)]) },
  beetle: { call: (I, r) => series(7, () => r.in(0.03, 0.09), () => [hiss({ dur: 0.012, amp: env(0.012, 0.002, 0.008), bands: [[r.in(2200, 3600), 1.8, 1]] }, r), r.in(0.4, 1)]) },   // las patas duras contra la tierra y las hojas
  ant: { call: (I, r) => series(26, () => r.in(0.01, 0.05), () => [hiss({ dur: 0.006, amp: env(0.006, 0.001, 0.004), bands: [[r.in(3000, 6500), 1.6, 1]] }, r), r.in(0.2, 0.9)]) },
  termite: { call: (I, r) => series(12, 0.09, i => [hiss({ dur: 0.008, amp: env(0.008, 0.001, 0.005), bands: [[r.in(1500, 2300), 2.2, 1]] }, r), 0.4 + 0.05 * i]) },   // el soldado golpea la cabeza contra el barro: avisa a los de adentro
  caterpillar: { call: (I, r) => series(9, () => r.in(0.05, 0.12), () => [hiss({ dur: 0.035, amp: env(0.035, 0.003, 0.025), bands: [[r.in(2600, 4200), 1.3, 1]] }, r), r.in(0.5, 1)]) },
};
function cluck(I, r, f, dur, open = 1) { const w = who(I, 0.09); return voice({ dur, f0: spread(dur, [f * 0.9, f * 1.18, f * 0.85]), amp: env(dur, 0.008, dur * 0.6), formants: F([[880 * open, 200, 1], [2100 * open, 380, 0.55], [3500, 600, 0.2]], w.v * (I.sex === 'M' ? 0.9 : 1)), tilt: 3600, rough: 0.28, breath: 0.18 }, r); }
function quack(I, r, dur, up = 1) { const w = who(I, 0.09), m = I.sex === 'M', f = (m ? 175 : 255) * w.p * up; return voice({ dur, f0: spread(dur, [f * 1.05, f * 1.1, f * 0.85]), amp: env(dur, 0.012, dur * 0.45), formants: F([[[[0, 700], [0.04, 1250], [dur, 950]], 200, 1], [2500, 320, m ? 0.35 : 0.8], [3700, 500, 0.35]], w.v), tilt: 5200, rough: m ? 0.55 : 0.18, breath: m ? 0.55 : 0.1 }, r); }
function buzz(I, r, f, dur, whine = 1) {                                  // las alas: pasa cerca y se va
  const w = who(I, 0.07); f *= w.p; const b = voice({ dur, f0: spread(dur, [f * 0.95, f * 1.08, f, f * 1.12, f * 0.9]), amp: spread(dur, [0, 0.6, 1, 0.5, 0]), formants: [[f * 2, 160, 0.7], [f * 4.2, 300, 0.5 * whine], [2600, 900, 0.22 * whine]], tilt: 4200, vib: [17, 0.02], breath: 0.06, direct: 0.35, low: 110 }, r); return b;
}
function bubbles(r, n, f) { return series(n, () => r.in(0.04, 0.13), () => { const d = r.in(0.05, 0.1), a = f * r.in(0.7, 1.5); return [tone({ dur: d, f0: [[0, a], [d, a * 1.7]], amp: env(d, 0.006, d * 0.7) }, r), r.in(0.5, 1)]; }); }

const FALL = { howl: 'call', love: 'call', angry: 'alarm', alarm: 'call', hurt: 'alarm', baby: 'call', happy: 'call' };
V.cobra = V.boa = V.snake;
V.viper = { call: (I, r) => hiss({ dur: 0.7, amp: spread(0.7, [0, 1, 0.3, 1, 0.3, 0.9, 0]), bands: [[3200, 1, 1], [6400, 1, 0.7]] }, r), angry: (I, r) => hiss({ dur: 1.3, amp: spread(1.3, [0, 1, 0.2, 1, 0.2, 1, 0.2, 1, 0]), bands: [[3000, 1, 1], [6200, 1, 0.8]] }, r) };   // raspa las escamas entre sí
V.otter = { call: (I, r) => series(2, () => r.in(0.12, 0.2), () => [squeal(I, r, 2600, 0.13)]), alarm: (I, r) => squeal(I, r, 3100, 0.2), angry: (I, r) => hiss({ dur: 0.6, amp: spread(0.6, [0, 1, 0.6, 0]), bands: [[3600, 1, 1], [6400, 1, 0.7]] }, r) };   // silbidos cortos y agudos; enojada, un bufido
V.fairy = {   // casi no se las oye: unas campanitas; las que bailan, una melodía corta que nunca es la misma
  call: (I, r) => series(2 + Math.floor(r() * 2), () => r.in(0.08, 0.2), () => [strike({ dur: 0.5, modes: [[1760 * r.in(0.94, 1.06), 0.16, 0.5], [3520, 0.09, 0.25], [5270, 0.05, 0.12]], click: [5200, 2, 0.004, 0.15] }, r), r.in(0.35, 0.7)]),
  happy: (I, r) => series(6 + Math.floor(r() * 4), () => r.in(0.1, 0.22), () => { const f = [880, 990, 1175, 1320, 1480, 1760][Math.floor(r() * 6)]; return [strike({ dur: 0.6, modes: [[f, 0.2, 0.5], [f * 2, 0.11, 0.24], [f * 3.01, 0.06, 0.1]], click: [4600, 2, 0.004, 0.1] }, r), r.in(0.4, 0.8)]; }),
  alarm: (I, r) => peep(r, 3300, 0.22, 1.5),
};
V.axolotl = {   // no tiene voz: se oye la burbuja al tragar aire, y el coletazo
  call: (I, r) => series(1 + Math.floor(r() * 2), () => r.in(0.08, 0.2), () => [tone({ dur: 0.06, f0: [[0, r.in(420, 560)], [0.06, r.in(900, 1200)]], amp: env(0.06, 0.004, 0.035), harm: [1, 0.15] }, r)]),
  alarm: (I, r) => hiss({ dur: 0.18, amp: spread(0.18, [0, 1, 0.3, 0]), bands: [[700, 1.2, 1], [1500, 1.4, 0.4]] }, r),
};
V.octopus = {   // no tiene voz: se oyen el chorro de agua, un burbujeo y las ventosas al despegarse
  call: (I, r) => series(3 + Math.floor(r() * 3), () => r.in(0.05, 0.16), () => [tone({ dur: 0.05, f0: [[0, r.in(260, 420)], [0.05, r.in(620, 900)]], amp: env(0.05, 0.004, 0.03), harm: [1, 0.2] }, r)]),
  alarm: (I, r) => hiss({ dur: 0.45, amp: spread(0.45, [0, 1, 0.5, 0.2, 0]), bands: [[520, 1.2, 1], [1300, 1.4, 0.6]] }, r),
};
V.camazotz = {                                                              // un chillido que baja en picada, con chasquidos de eco; enojado, encima, un gruñido hondo
  call: (I, r) => series(5 + Math.floor(r() * 4), () => r.in(0.05, 0.11), () => [squeal(I, r, r.in(2300, 3000), 0.045)]), alarm: (I, r) => mix([[0, squeal(I, r, 1900, 0.4)], [0.05, growl(I, r, 90, 0.5, 0.6, { roar: 0.4, open: 0.4 }), 0.5]]),
  crow: (I, r) => mix([[0, squeal(I, r, 1500, 1.1)], [0.06, squeal(I, r, 2250, 0.8), 0.6], [0, growl(I, r, 62, 1.5, 0.7, { roar: 0.8, open: 0.5 }), 0.8]]),
};
V.kraken = {                                                                // debajo del agua, un rumor con burbujas gordas; al salir, un bramido ahogado
  call: (I, r) => mix([[0, bubbles(r, 7, 130)], [0.1, growl(I, r, 30, 1.6, 0.5), 0.5]]), alarm: (I, r) => mix([[0, growl(I, r, 58, 0.9, 0.7, { roar: 0.5, open: 0.3 })], [0.15, bubbles(r, 6, 220), 0.7]]),
  crow: (I, r) => mix([[0, growl(I, r, 38, 2.6, 0.7, { roar: 0.9, open: 0.6 })], [0, hiss({ dur: 2.4, amp: spread(2.4, [0, 1, 0.6, 0.4, 0]), bands: [[420, 0.7, 1], [1500, 0.9, 0.5]], brown: 0.5 }, r), 0.6], [1.1, bubbles(r, 12, 160), 0.6]]),
};
V.seaotter = { call: (I, r) => series(2, () => r.in(0.2, 0.4), () => [squeal(I, r, 1900, 0.32)]), alarm: (I, r) => squeal(I, r, 2500, 0.45), angry: V.otter.angry, baby: (I, r) => series(3, () => r.in(0.25, 0.5), () => [squeal(I, r, 3000, 0.4)]) };   // más grave y largo que el de la otra nutria; la cría sola llama con un grito agudo
export function hasVoice(id, call) { return !!V[id]?.[call]; }
// ¿Qué llamado hace de verdad esta especie cuando se le pide este?
export function callOf(id, call) { const s = V[id]; if (!s) return null; let c = call; for (let i = 0; i < 3 && c && !s[c]; i++) c = FALL[c]; return s[c] ? c : s.call && call !== 'sleep' ? 'call' : null; }
export const SPECIES_WITH_VOICE = Object.keys(V), callsOf = id => Object.keys(V[id]);
// Que un ratón no tape a un oso: cuánto se oye cada especie (el resto lo hace la distancia, en life.js).
export function renderVoice(id, call, I, v = 0) {
  let h = 0; for (const ch of id + call) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const r = dice((I.seed ?? 1) * 977 + v * 131 + (h & 0xffff)), b = V[id][call](I, r, v);
  if (call === 'sleep') filter(b, 'lp', 1500, 0.7);
  return level(b);
}
