// El equipo de sonido: abre la salida de audio, pide los sonidos al hilo aparte, los guarda un rato y los toca con su lugar
// (izquierda o derecha, cerca o lejos). No sabe nada del juego: qué suena y cuándo lo deciden life.js y music.js.
//
// Los navegadores no dejan sonar nada hasta el primer toque o tecla: unlock() se llama ahí.
import { SR } from './dsp.js';
import { render } from './render.js';
const KEEP = 48e6;                                                       // memoria para sonidos ya hechos: unos 48 MB; los que más hace que no suenan se tiran
const MAX = 30;                                                          // sonidos a la vez

export class Engine {
  ctx = null; bus = {}; cache = new Map(); bytes = 0; loops = new Map(); live = 0; busy = {}; jobs = new Map(); n = 0; worker = null;
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return false; }
      this.#wire();
      try {
        this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
        this.worker.onmessage = e => { const f = this.jobs.get(e.data.n); this.jobs.delete(e.data.n); f?.(e.data.b); };
        this.worker.onerror = () => { this.worker = null; const all = [...this.jobs.values()]; this.jobs.clear(); for (const f of all) f(null); };   // sin hilo aparte: se calcula acá mismo
      } catch { this.worker = null; }
    }
    if (this.ctx.state !== 'running' && !document.hidden && !this.off) this.ctx.resume?.().catch(() => {});
    return true;
  }
  get on() { return this.ctx?.state === 'running'; }
  get now() { return this.ctx.currentTime; }
  #wire() {
    const c = this.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    const lim = c.createDynamicsCompressor();                            // si suenan muchos juntos, no satura
    lim.threshold.value = -14; lim.knee.value = 12; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.22;
    lim.connect(c.destination); this.out = lim;
    this.bus.master = g(0, lim);
    this.bus.music = g(0, this.bus.master);
    this.bus.nature = g(0, this.bus.master);
    this.bus.life = g(0, this.bus.master);
    this.bus.ui = g(0.8, this.bus.master);
    this.snow = c.createBiquadFilter(); this.snow.type = 'lowpass'; this.snow.frequency.value = 18000; this.snow.connect(this.bus.nature);   // la nieve apaga los agudos
    const rev = c.createConvolver(), n = Math.floor(c.sampleRate * 2.2), ir = c.createBuffer(2, n, c.sampleRate);   // el aire libre: un eco difuso que se apaga
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.42 * u); d[i] = lp * (1 - u) ** 3.2 * (i < 500 ? i / 500 : 1); } }
    rev.buffer = ir;
    this.bus.echoMusic = g(0.5, rev); this.bus.echoLife = g(0.6, rev);
    // el eco de cada grupo sigue a su volumen: sale por el general, y quien lo alimenta ya viene medido
    rev.connect(this.bus.echo = g(1, this.bus.master));
  }
  // Volúmenes de 0 a 1. El oído no es parejo: al cuadrado, el medio se siente como la mitad.
  volumes({ master, music, nature, life }) {
    this.off = !master;                                                  // apagado del todo: el equipo descansa (y no gasta batería)
    if (!this.ctx) return;
    clearTimeout(this.offT); if (this.off) this.offT = setTimeout(() => this.sleep(), 400); else this.unlock();
    this.vol = { master, music, nature, life };
    const set = (b, v) => this.bus[b].gain.setTargetAtTime(v * v, this.now, 0.05);
    set('master', master * 2); set('music', music); set('nature', nature); set('life', life);   // (al cuadrado: el general sale 4 veces más fuerte, antes del limitador)
    this.bus.echoMusic.gain.setTargetAtTime(0.5 * music * music, this.now, 0.05); this.bus.echoLife.gain.setTargetAtTime(0.6 * life * life, this.now, 0.05);
  }
  // El sonido ya hecho, o null si todavía se está haciendo (y lo pide).
  get(q) {
    const key = q.key ??= `${q.t}|${q.id}|${q.call ?? ''}|${q.midi ?? ''}|${q.v ?? 0}|${q.who ? `${q.who.seed}${q.who.sex}${q.who.young ? 'y' : ''}${q.who.old ? 'o' : ''}` : ''}`, hit = this.cache.get(key);
    if (hit) { if (hit.buf) { this.cache.delete(key); this.cache.set(key, hit); } return hit.buf; }
    const slot = { buf: null, wait: [] }; this.cache.set(key, slot);
    const done = b => {
      b ??= render(q);
      const a = this.ctx.createBuffer(1, Math.max(1, b.length), SR); a.getChannelData(0).set(b);
      slot.buf = a; this.bytes += b.length * 4;
      for (const f of slot.wait) f(a); slot.wait = null;
      if (this.bytes > KEEP) for (const [k, s] of this.cache) { if (this.bytes <= KEEP * 0.8) break; if (!s.buf || k.startsWith('loop')) continue; this.bytes -= s.buf.length * 4; this.cache.delete(k); }
    };
    if (this.worker) { const n = ++this.n; this.jobs.set(n, done); this.worker.postMessage({ n, q }); } else setTimeout(() => done(null), 0);
    return null;
  }
  ready(q, f) { const b = this.get(q); if (b) f(b); else this.cache.get(q.key).wait.push(f); }
  // Toca un sonido una vez. o: { gain, pan, rate, lp, echo, bus, at, stop, late, kind }. kind: de qué grupo es; busy dice cuántos de cada grupo suenan ahora
  play(q, o = {}) {
    if (!this.on || this.live >= MAX && !o.must) return;
    const asked = this.now;
    this.ready(q, buf => {
      if (!this.on || this.now - asked > (o.late ?? 0.6)) return;        // tardó demasiado en hacerse: ya no viene a cuento (la próxima estará lista)
      const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), at = Math.max(this.now, o.at ?? 0);
      s.buffer = buf; s.playbackRate.value = o.rate ?? 1;
      let last = s, end = 0;
      if (o.lp && o.lp < 14000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.4; last.connect(f); last = f; }
      last.connect(g); g.gain.value = o.gain ?? 1;
      if (o.fade) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(o.gain, at + o.fade); }
      if (o.stop) { const e = at + o.stop; g.gain.setValueAtTime(o.gain, Math.max(at + (o.fade ?? 0), e - (o.release ?? 0.12))); g.gain.linearRampToValueAtTime(0, e); end = e + 0.02; }
      const p = this.#pan(o.pan); g.connect(p); p.connect(o.to ?? this.bus[o.bus ?? 'life']);
      let e = null; if (o.echo && o.send) { e = c.createGain(); e.gain.value = o.echo; p.connect(e); e.connect(o.send); }
      if (!o.free) this.live++; if (o.kind) this.busy[o.kind] = (this.busy[o.kind] ?? 0) + 1;
      s.onended = () => { if (!o.free) this.live--; if (o.kind) this.busy[o.kind]--; p.disconnect(); e?.disconnect(); };
      s.start(at); if (end) s.stop(end);
    });
  }
  #pan(v = 0) {
    const c = this.ctx;
    if (!c.createStereoPanner) return c.createGain();                    // Safari viejo: al medio
    const p = c.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, v)); return p;
  }
  // Un fondo que sigue sonando: se le va diciendo cuánto y de qué lado. Con 0 se apaga y se suelta.
  loop(id, gain, pan = 0, soft = 0.7) {
    if (!this.on) return;
    let l = this.loops.get(id);
    if (!l) {
      if (gain < 0.004) return;
      l = { g: this.ctx.createGain(), p: this.#pan(pan), want: gain, src: null, idle: 0 }; l.g.gain.value = 0; l.g.connect(l.p); l.p.connect(this.snow); this.loops.set(id, l);
      this.ready({ t: 'loop', id }, buf => { if (this.loops.get(id) !== l) return; const s = l.src = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(l.g); s.start(0, Math.random() * buf.duration); l.g.gain.setTargetAtTime(l.want, this.now, soft); });
      return;
    }
    if (Math.abs(l.want - gain) > 0.002 || !gain) { l.want = gain; if (l.src) l.g.gain.setTargetAtTime(gain, this.now, soft); }
    if (l.p.pan) l.p.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, pan)), this.now, 0.4);
    if (gain < 0.004) { l.idle ||= this.now; if (this.now - l.idle > 6) { try { l.src?.stop(); } catch {} l.p.disconnect(); this.loops.delete(id); } } else l.idle = 0;
  }
  sleep() { this.ctx?.suspend?.().catch(() => {}); }
}
