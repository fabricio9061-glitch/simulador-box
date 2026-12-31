// Qué hay debajo del puntero (v444). Se elige lo que está DIBUJADO ahí, punto por punto, y no lo que tiene su centro cerca: el topo que
// va bajo tierra o el que quedó tapado por un árbol no se tocan, porque no se ven.
//
// Cómo funciona: al tocar, main.js vuelve a pasar el dibujo de los seres, pero con un pincel de mentira (Spy) que no pinta la pantalla.
// Cada uno que dibuja avisa antes de quién es (`owns`), y lo que cae cerca del puntero se copia en un cuadradito. Lo último que se
// dibujó en cada punto es lo que se ve. Fuera de ese momento, `owns` no hace nada.
//
// Un dibujo nuevo que se pueda tocar tiene que llamar a `owns(tipo, quién)` antes de pintarse: owns('e', id) una entidad,
// owns('critter', c), owns('bug', b), u otra cosa con ficha. owns(COVER) es lo que tapa pero se busca aparte (árboles, muros, matas),
// y owns(null), lo que no cuenta.
import { readPixels } from './read-pixels.js';

export const COVER = { k: 'cover' };
const REACH = 26, SIDE = REACH * 2 + 1, SOLID = 200;                          // hasta dónde se mira alrededor (un dedo), y desde qué opacidad un punto es cuerpo y no sombra ni espuma
let look = null, pad = null, told = null;
export const tellOwner = f => { told = f; };                                   // a quién más avisarle de quién es lo que sigue: el pincel de la placa, para moverlo después (relay.js)
export const pointing = () => !!look;                                          // ¿se está repasando el dibujo para el puntero?
const nothing = () => {};

// low: además es algo a ras del suelo (la plaza, el lomo de tierra del topo): solo si no hay otra cosa.
export function owns(kind, o, low = false) {
  if (!look) { told?.(kind, o); return; }
  flush(); look.low = low;
  look.who = kind === 'e' ? { e: o } : typeof kind === 'string' ? { k: kind, o } : kind;
}
function flush() {
  if (!look.dirty) return;
  const d = readPixels(pad).data, map = look.low ? look.under : look.top;
  for (let i = 0; i < map.length; i++) if (d[i * 4 + 3] >= SOLID) map[i] = look.who;
  pad.setTransform(1, 0, 0, 1, 0, 0); pad.clearRect(0, 0, SIDE, SIDE); look.dirty = false;
}

// El pincel de mentira: lleva la cuenta de dónde caería cada cosa. Las curvas y los degradés (sombras, brillos) no cuentan.
class Spy {
  constructor(w, h) { this.canvas = { width: w, height: h, clientWidth: w, clientHeight: h }; this.m = new DOMMatrix(); this.globalAlpha = 1; this.fillStyle = '#000'; this.old = []; }
  save() { this.old.push([DOMMatrix.fromMatrix(this.m), this.globalAlpha, this.fillStyle]); }
  restore() { const s = this.old.pop(); if (s) [this.m, this.globalAlpha, this.fillStyle] = s; }
  getTransform() { return DOMMatrix.fromMatrix(this.m); }
  setTransform(a, b, c, d, e, f) { this.m = typeof a === 'object' ? DOMMatrix.fromMatrix(a) : new DOMMatrix([a, b, c, d, e, f]); }
  resetTransform() { this.m = new DOMMatrix(); }
  transform(a, b, c, d, e, f) { this.m.multiplySelf(new DOMMatrix([a, b, c, d, e, f])); }
  translate(x, y) { this.m.translateSelf(x, y); }
  scale(x, y = x) { this.m.scaleSelf(x, y); }
  rotate(a) { this.m.rotateSelf(a * 180 / Math.PI); }
  createRadialGradient() { return { addColorStop: nothing }; }
  createLinearGradient() { return { addColorStop: nothing }; }
  createConicGradient() { return { addColorStop: nothing }; }
  createPattern() { return { setTransform: nothing }; }
  measureText() { return { width: 0 }; }
  getImageData(x, y, w, h) { return new ImageData(w, h); }
  near(x, y, w, h) {                                                       // ¿cae cerca del puntero? Deja el cuadradito listo para pintarlo
    if (!look?.who) return false;
    const m = this.m, X = [0, w, 0, w].map((u, i) => m.a * (x + u) + m.c * (y + (i > 1 ? h : 0)) + m.e - look.x), Y = [0, w, 0, w].map((u, i) => m.b * (x + u) + m.d * (y + (i > 1 ? h : 0)) + m.f - look.y);
    if (Math.max(...X) < 0 || Math.min(...X) > SIDE || Math.max(...Y) < 0 || Math.min(...Y) > SIDE) return false;
    pad.setTransform(m.a, m.b, m.c, m.d, m.e - look.x, m.f - look.y); pad.imageSmoothingEnabled = false; look.dirty = true;
    return true;
  }
  drawImage(img, ...a) {
    if (this.globalAlpha < (look?.who === COVER || look?.who?.k === 'anthill' ? 0.9 : 0.1)) return;   // la copa que se aclaró para que se vea al de atrás no lo tapa; el que nada hondo se ve apagado, pero se ve
    const [x, y, w, h] = a.length > 4 ? a.slice(4) : [a[0], a[1], a[2] ?? img.width, a[3] ?? img.height];
    if (this.near(x, y, w, h)) pad.drawImage(img, ...a);
  }
  fillRect(x, y, w, h) {
    if (typeof this.fillStyle !== 'string' || !this.near(x, y, w, h)) return;
    pad.globalAlpha = this.globalAlpha; pad.fillStyle = look.who.o?.k === 'krill' ? '#000' : this.fillStyle;   // (el kril es medio transparente entero)
    pad.fillRect(x, y, w, h); pad.globalAlpha = 1;
  }
}
for (const k of Object.getOwnPropertyNames(CanvasRenderingContext2D.prototype)) {
  if (k in Spy.prototype || typeof Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k).value !== 'function') continue;
  Spy.prototype[k] = nothing;
}

// (sx, sy): el puntero, en píxeles de la página. paint(ctx): dibuja a todos. Devuelve cómo preguntar:
//   exact: lo que se ve justo ahí (COVER o null si es un árbol o el suelo); low: lo que hay al ras del suelo;
//   near(r, ok): de lo que se ve a no más de r píxeles, lo más cercano que cumpla ok.
export function pointed(sx, sy, w, h, paint) {
  pad ??= Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }).getContext('2d', { willReadFrequently: true });
  pad.setTransform(1, 0, 0, 1, 0, 0); pad.clearRect(0, 0, SIDE, SIDE);
  const me = look = { x: Math.round(sx) - REACH, y: Math.round(sy) - REACH, who: null, low: false, dirty: false, top: new Array(SIDE * SIDE).fill(null), under: new Array(SIDE * SIDE).fill(null) };
  try { paint(new Spy(w, h)); flush(); } finally { look = null; }
  const mid = REACH * SIDE + REACH;
  return {
    exact: me.top[mid], low: me.under[mid],
    near(r, ok = () => true) {
      let best = null, bd = r * r + 0.01;
      for (let i = 0; i < me.top.length; i++) {
        const o = me.top[i]; if (!o || o === COVER) continue;
        const d = (i % SIDE - REACH) ** 2 + (((i / SIDE) | 0) - REACH) ** 2;
        if (d < bd && ok(o)) { bd = d; best = o; }
      }
      return best;
    },
  };
}
