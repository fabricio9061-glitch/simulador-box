// Toca las piezas de music.js: reparte las notas un par de segundos antes de que suenen (así no se cortan aunque el juego
// se trabe un momento), baja de a poco cuando cambia la situación y deja silencios entre pieza y pieza.
import { PIECES, score } from './music.js';
import { isDrum } from './instruments.js';
const PAN = { kalimba: 0.15, flute: -0.2, harp: 0.28, piano: -0.12, bell: 0.35, strings: 0, hand: -0.1, tap: 0.3, shaker: 0.4, war: 0 };
const HELD = { flute: 0.14, strings: 0.9 };                              // los que sostienen la nota: cuánto tardan en soltarla

export class Player {
  now = null; quietUntil = 0; recent = [];
  constructor(eng) { this.e = eng; }
  get id() { return this.now?.id ?? null; }
  start(id) {
    const e = this.e, s = score(id), g = e.ctx.createGain(); g.gain.value = 1; g.connect(e.bus.music);
    const cur = this.now = { id, notes: s.notes, dur: s.dur, g, i: 0, t0: 0, wait: 0 };
    this.recent = [id, ...this.recent].slice(0, 2);
    const need = new Map(); for (const n of s.notes) { const q = this.#note(n); need.set(q.midi + q.id, q); }
    cur.wait = need.size; const from = e.now;                            // primero se fabrican todas las notas de la pieza
    for (const q of need.values()) e.ready(q, () => { if (--cur.wait === 0) cur.t0 = Math.max(e.now, from) + 0.4; });
  }
  #note([, id, midi]) { const m = isDrum(id) ? midi : Math.round(midi / 2) * 2; return { t: 'note', id, midi: m, rate: 2 ** ((midi - m) / 12) }; }   // una muestra cada dos teclas; la del medio se estira
  stop(fade = 3) {
    const c = this.now; if (!c) return; this.now = null;
    c.g.gain.setTargetAtTime(0, this.e.now, fade / 3); setTimeout(() => c.g.disconnect(), fade * 1000 + 4000);
  }
  // want: qué piezas vienen bien ahora; urgent: si hay que cortar lo que suena; gap: segundos de silencio entre piezas.
  update({ want, urgent, gap }) {
    const e = this.e, c = this.now;
    if (!e.on) return;
    if (!e.vol?.music || !e.vol.master) { this.stop(0.3); return; }
    if (c && urgent && !want.includes(c.id)) { this.stop(2.5); this.quietUntil = e.now + 1.5; return; }
    if (!c) {
      if (e.now < this.quietUntil || !want.length) return;
      const pool = want.filter(x => !this.recent.includes(x)); this.start((pool.length ? pool : want)[Math.floor(Math.random() * (pool.length || want.length))]); return;
    }
    if (c.wait) return;
    const t = e.now - c.t0;
    while (c.i < c.notes.length && c.notes[c.i][0] < t + 2.2) {
      const n = c.notes[c.i++], [at, id, , v, d] = n, q = this.#note(n), h = HELD[id];
      if (at < t - 0.15) continue;                                       // quedó atrás (la pestaña estuvo dormida)
      e.play(q, { at: c.t0 + at, gain: v, pan: PAN[id], rate: q.rate, to: c.g, send: e.bus.echoMusic, echo: id === 'strings' ? 0.35 : isDrum(id) ? 0.15 : 0.45, free: true, late: 3, must: true, ...(h ? { stop: Math.min(d, (id === 'flute' ? 2.55 : 5.5) / q.rate) + h * 0.2, release: h, fade: id === 'strings' ? 0.7 : 0.04 } : {}) });
    }
    if (t > c.dur) { this.now = null; setTimeout(() => c.g.disconnect(), 5000); this.quietUntil = e.now + gap; }
  }
}
export { PIECES };
