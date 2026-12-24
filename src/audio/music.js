// La música del juego: ocho piezas propias, escritas acá en grados de la escala, que se tocan en vivo con los instrumentos de
// instruments.js. Cada una suena distinta cada vez (entran y salen instrumentos, cambian algunas notas) y entre una y otra
// hay un rato de silencio, para que se oiga el mundo. Qué pieza toca lo decide life.js según lo que pasa.
//
// tune: 'grado:pulsos' (1 es la nota principal, 8 una octava arriba, 0 y negativos por debajo, - es silencio) y | separa compases.
import { isDrum } from './instruments.js';
const MODE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10] };
export const PIECES = {
  isla: { name: 'La isla', key: 62, mode: 'major', bpm: 68, bar: 4, chords: [1, 5, 6, 4, 1, 3, 4, 5], lead: 'kalimba', lead2: 'flute', arp: 'harp', pad: 'strings', pat: [0, 2, 4, 7, 4, 2, 4, 2],
    A: '5:1.5 3:.5 5:1 8:1|7:1.5 5:.5 2:2|6:1.5 8:.5 10:1 8:1|9:1 8:1 6:2|5:1.5 3:.5 5:1 8:1|7:1 8:1 9:1 7:1|6:1.5 5:.5 4:1 6:1|5:3 -:1',
    B: '10:2 9:1 8:1|7:2 9:2|8:1.5 7:.5 6:1 8:1|6:3 5:1|3:1 5:1 8:1 10:1|10:1 9:1 7:2|6:1 8:1 9:1 11:1|9:3 -:1' },
  brote: { name: 'Brotes', key: 67, mode: 'major', bpm: 78, bar: 4, chords: [1, 4, 6, 5, 1, 4, 2, 5], lead: 'flute', lead2: 'kalimba', arp: 'harp', pad: 'strings', pat: [0, 4, 2, 4, 7, 4, 2, 4],
    A: '3:1 5:1 8:1.5 7:.5|6:2 4:1 6:1|8:1 7:1 6:1 3:1|5:3 -:1|3:1 5:1 8:1.5 9:.5|10:1 8:1 6:2|4:1 6:1 9:1 8:1|7:3 -:1',
    B: '5:2 8:2|6:1 8:1 6:1 4:1|3:2 6:2|2:3 5:1|5:1 6:1 8:1 5:1|4:2 6:2|6:1 4:1 2:2|2:1 5:2 -:1' },
  siesta: { name: 'Siesta', key: 60, mode: 'major', bpm: 88, bar: 3, chords: [1, 6, 4, 5, 1, 3, 4, 1], lead: 'harp', lead2: 'flute', arp: 'harp', pad: 'strings', pat: [0, 4, 7, 4, 7, 4],
    A: '5:2 3:1|6:2 8:1|6:1 5:1 4:1|2:3|3:2 5:1|7:2 5:1|6:1 5:1 4:1|3:3', B: '8:2 10:1|8:2 6:1|4:1 6:1 8:1|9:3|10:2 8:1|7:2 5:1|4:1 5:1 6:1|5:3' },
  hojas: { name: 'Hojas', key: 57, mode: 'minor', bpm: 72, bar: 4, chords: [1, 7, 6, 7, 1, 4, 6, 5], lead: 'piano', lead2: 'flute', arp: 'harp', pad: 'strings', pat: [0, 2, 4, 2, 7, 4, 2, 4],
    A: '5:1.5 4:.5 3:1 1:1|2:2 4:1 2:1|3:1.5 4:.5 6:1 5:1|4:2 2:2|5:1 8:1 7:1 5:1|6:1.5 5:.5 4:2|3:1 4:1 6:1 8:1|7:3 -:1',
    B: '8:2 10:1 8:1|9:1.5 7:.5 4:2|8:2 6:1 3:1|4:3 -:1|5:1 3:1 5:1 8:1|6:2 8:2|6:1 5:1 3:2|2:3 -:1' },
  nieve: { name: 'Nieve', key: 62, mode: 'major', bpm: 56, bar: 4, chords: [4, 1, 5, 6, 4, 1, 2, 5], lead: 'piano', lead2: 'bell', arp: 'bell', pad: 'strings', pat: [0, null, 4, null, 7, null, null, null],
    A: '6:2 5:2|3:3 -:1|2:2 5:2|3:3 -:1|8:2 6:2|5:3 -:1|4:2 6:2|5:3 -:1', B: '8:3 9:1|10:2 8:2|9:2 7:2|8:3 -:1|6:2 8:2|5:3 3:1|4:1 6:1 9:2|7:3 -:1' },
  luna: { name: 'Luna', key: 64, mode: 'minor', bpm: 58, bar: 4, chords: [1, 6, 3, 7, 1, 6, 4, 5], lead: 'kalimba', lead2: 'bell', arp: 'harp', pad: 'strings', pat: [0, null, 4, null, 2, null, 4, null],
    A: '5:3 3:1|1:3 -:1|7:3 5:1|4:3 -:1|5:2 8:2|10:3 8:1|6:2 4:2|5:3 -:1', B: '8:2 7:1 5:1|6:2 3:2|5:2 7:2|9:3 -:1|8:3 5:1|6:1 5:1 3:2|4:2 1:2|2:3 -:1' },
  fogon: { name: 'El fogón', key: 62, mode: 'mixo', bpm: 176, bar: 6, chords: [1, 7, 4, 1, 1, 7, 4, 1], lead: 'flute', lead2: 'harp', arp: 'harp', pad: null, pat: [0, 4, 7, 4, 2, 4], drums: ['hand', null, 'shaker', 'tap', null, 'shaker'],
    A: '1:2 3:1 5:2 3:1|4:2 2:1 7:3|6:2 4:1 8:2 6:1|5:5 -:1|1:2 3:1 5:2 8:1|9:2 7:1 4:3|6:1 5:1 4:1 6:2 4:1|3:2 2:1 1:3',
    B: '8:2 8:1 10:2 8:1|9:2 7:1 9:3|8:2 6:1 4:2 6:1|5:5 5:1|8:2 10:1 12:2 10:1|11:2 9:1 7:3|6:2 8:1 6:2 4:1|1:5 -:1' },
  peligro: { name: 'Cenizas', key: 50, mode: 'phryg', bpm: 92, bar: 4, chords: [1, 1, 2, 1, 1, 7, 2, 1], lead: 'strings', lead2: 'piano', arp: 'piano', pad: 'strings', pat: [0, null, 0, 4, 0, null, 2, 0], drums: ['war', null, null, 'tap', 'war', 'tap', null, null], short: true,
    A: '8:4|8:3 9:1|11:4|10:2 8:2|12:4|11:3 9:1|9:4|8:4', B: '5:4|8:4|9:3 8:1|8:4|10:4|9:2 7:2|6:4|5:4' },
};
const parse = s => s.split('|').map(b => { let t = 0; return b.trim().split(/\s+/).map(q => { const [g, d] = q.split(':'), n = { g: g === '-' ? null : +g, d: +d, t }; t += n.d; return n; }); });
export const barsOk = p => ['A', 'B'].every(k => { const b = parse(p[k]); return b.length === p.chords.length && b.every(x => Math.abs(x.reduce((a, n) => a + n.d, 0) - p.bar) < 1e-9); });
export const midiOf = (p, g) => { const s = MODE[p.mode], o = Math.floor((g - 1) / 7); return p.key + 12 * o + s[((g - 1) % 7 + 7) % 7]; };
const FORM = ['i', 'A', 'A2', 'B', 'A', 'B2', 'A2', 'o'];

// Toda la pieza como lista de notas [segundo, instrumento, nota, fuerza, segundos]. rnd: lo que la hace distinta cada vez.
export function score(id, rnd = Math.random) {
  const p = PIECES[id], beat = 60 / p.bpm, out = [], form = p.short ? ['i', 'A', 'B', 'A2', 'o'] : FORM, tunes = { A: parse(p.A), B: parse(p.B) }; let t = 0.3;
  const add = (at, i, g, v, d) => out.push([Math.max(0, at + (rnd() - 0.5) * 0.018), i, isDrum(i) ? 60 : midiOf(p, g), v * (0.88 + rnd() * 0.2), d]);
  const step = p.bar === 6 ? 1 : 0.5, swap = rnd() < 0.4 && p.lead2;       // a veces los dos que cantan se cambian el lugar
  for (const part of form) {
    const quiet = part === 'i' || part === 'o', bars = quiet ? 4 : p.chords.length, tune = quiet ? null : tunes[part[0]], two = part.endsWith('2');
    for (let b = 0; b < bars; b++) {
      const c = p.chords[part === 'o' ? (b === 3 ? 0 : b) : b], at = t + b * p.bar * beat, root = c > 4 ? c - 7 : c, len = p.bar * beat;
      if (p.pad) for (const [k, g] of [root, root + 2, root + 4].entries()) add(at, p.pad, g - (k ? 0 : 7), quiet ? 0.13 : 0.1, len + 0.6);
      add(at, p.arp === 'bell' ? 'harp' : p.arp, root - 7, 0.4, len);
      if (part !== 'i' || b > 1 || !p.pad) p.pat.forEach((g, k) => { if (g != null && !(part === 'o' && b === 3 && k) && rnd() > 0.06 && k * step < p.bar) add(at + k * step * beat, p.arp, root + g, k ? 0.19 : 0.25, step * beat * 2); });
      if (p.drums && !(quiet && b < 2)) p.drums.forEach((d, k) => { if (d && rnd() > 0.05) add(at + k * step * beat, d, 1, k ? 0.24 : 0.42, 1); });
      if (tune) for (const n of tune[b]) {
        if (n.g == null) continue;
        const who = (two !== !!swap) && p.lead2 ? p.lead2 : p.lead, nt = at + n.t * beat, up = p.lead2 === 'bell' && who === 'bell' ? 7 : 0;
        add(nt, who, n.g + up, who === 'strings' ? 0.24 : who === 'flute' ? 0.2 : 0.5, n.d * beat);
        if (two && n.d >= 1 && rnd() < 0.55) add(nt, p.pad && who === 'flute' ? 'kalimba' : 'harp', n.g - 2, 0.2, n.d * beat);   // la segunda voz, una tercera abajo
        if (n.d >= 2 && rnd() < 0.25) add(nt + beat * n.d * 0.75, who, n.g + up + 1, 0.16, beat * 0.5);                            // un adorno
      }
    }
    t += bars * p.bar * beat;
  }
  return { notes: out.sort((a, b) => a[0] - b[0]), dur: t + 3 };
}
