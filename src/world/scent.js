// Olores del mundo. Cada criatura deja olor por donde pasa (un rastro: gotitas de olor cada tantos pasos), y también
// huelen la carroña, las marcas de territorio (los lobos, los zorros, el jaguar y el oso marcan su zona), el humo de
// los incendios y los aldeanos. Nada es inventado: cada olor sale de alguien o de algo que está (o estuvo) ahí.
// · El olor se apaga con el tiempo; la lluvia lo lava (rápido) y en el agua casi no queda.
// · El viento lo lleva: el olor llega lejos a favor del viento y casi nada en contra. Por eso el que se acerca con el
//   viento en la cara no es olido, y la bruma de olor se corre con el viento.
// · Quién lo huele y qué hace con eso: ai/smell.js.
// Los rastros viven en dos anillos de tamaño fijo (los más viejos se pisan con los nuevos) y un índice por zonas para
// buscar rápido. No se guardan con la partida: al cargar, el mundo vuelve a oler en unas horas.
import { hash } from '../core/rng.js';
import { B } from './biomes.js';

// Tipos de olor y cuánto dura cada uno (en ticks, hasta bajar a un tercio).
export const BODY = 0, MARK = 1, CARRION = 2, SMOKE = 3, NEST = 4, HEAT = 5;   // HEAT: el olor de una hembra en celo
const LIFE = [1100, 4200, 700, 260, 2600, 1500];
const CELL = 4;                                                          // zonas de 4x4 casillas

class Ring {
  constructor(n) {
    this.n = n; this.head = 0; this.used = 0;
    this.X = new Float32Array(n); this.Y = new Float32Array(n); this.S = new Float32Array(n); this.R = new Float32Array(n);
    this.AT = new Int32Array(n); this.ID = new Int32Array(n).fill(-1); this.K = new Uint8Array(n); this.T = new Uint8Array(n); this.W = new Uint8Array(n);
    this.builtAt = -1e9; this.dirty = true; this.start = null; this.order = new Int32Array(n);
  }
  put(x, y, s, at, rain, id, k, t, wet) {
    const i = this.head;
    this.X[i] = x; this.Y[i] = y; this.S[i] = s; this.AT[i] = at; this.R[i] = rain; this.ID[i] = id; this.K[i] = k; this.T[i] = t; this.W[i] = wet;
    this.head = (i + 1) % this.n; if (this.used < this.n) this.used++;
    this.dirty = true;
    return i;
  }
  // Índice por zonas (orden por conteo): se rehace como mucho cada 4 ticks, y solo si alguien busca.
  index(cw, ch, tick) {
    if (!this.dirty || (tick - this.builtAt < 4 && this.start)) return;
    const nc = cw * ch;
    if (!this.start || this.start.length !== nc + 1) this.start = new Int32Array(nc + 1);
    const st = this.start; st.fill(0);
    const cellOf = i => Math.min(ch - 1, Math.max(0, (this.Y[i] / CELL) | 0)) * cw + Math.min(cw - 1, Math.max(0, (this.X[i] / CELL) | 0));
    for (let i = 0; i < this.used; i++) st[cellOf(i) + 1]++;
    for (let c = 0; c < nc; c++) st[c + 1] += st[c];
    const fill = st.slice(0, nc);
    for (let i = 0; i < this.used; i++) this.order[fill[cellOf(i)]++] = i;
    this.builtAt = tick; this.dirty = false;
  }
}

let trails = null, marks = null, W = 0, H = 0, CW = 0, CH = 0, rainT = 0, rainAtTick = -1;
const KIND = [], KIDX = new Map(), LAST = new Map();
export const kindIdx = k => { let i = KIDX.get(k); if (i == null) { i = KIND.length; KIND.push(k); KIDX.set(k, i); } return i; };
export const kindOf = i => KIND[i];

export function initScent(grid) {
  W = grid.w; H = grid.h; CW = Math.ceil(W / CELL); CH = Math.ceil(H / CELL);
  trails = new Ring(12288); marks = new Ring(3072); rainT = 0; rainAtTick = -1; LAST.clear();
  owner = grid;                                                          // (para saber si este mapa ya tiene olores)
}
let owner = null;
export const scentReady = grid => !!trails && owner === grid;

// ---- viento ----
// Cambia solo y de a poco: hay un viento que suele soplar en cada isla, que gira unas horas y vuelve; con lluvia sopla más.
const smooth = (u, k) => { const i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f); return hash(i, k, 313) * (1 - s) + hash(i + 1, k, 313) * s; };
export function windAt(grid, tick) {
  const seed = (grid.map?.seed ?? 0) | 0, base = hash(seed, 1, 977) * Math.PI * 2;
  const u = tick / 1500;
  const a = base + (smooth(u * 0.7, seed + 11) - 0.5) * 3.4 + (smooth(u * 2.3, seed + 23) - 0.5) * 0.8;
  let s = 0.12 + 0.7 * smooth(u * 1.3, seed + 37) ** 1.3;
  if (grid.weather === 'rain' || grid.weather === 'snow') s = Math.min(1, s + 0.2);
  if (grid.storm) s = Math.min(1, s + 0.35);
  return { a, s, x: Math.cos(a) * s, y: Math.sin(a) * s };                // a: hacia dónde sopla
}
// "del norte", "del sudeste"... (de dónde viene) y qué tan fuerte, para la ficha y la capa.
const DIRS = ['el este', 'el sudeste', 'el sur', 'el sudoeste', 'el oeste', 'el noroeste', 'el norte', 'el noreste'];
export const dirWord = a => DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];   // hacia dónde (y crece hacia abajo = sur)
export function windText(wd) {
  const from = dirWord(wd.a + Math.PI).replace(/^el /, '');
  const f = wd.s < 0.25 ? 'brisa suave' : wd.s < 0.55 ? 'viento' : wd.s < 0.8 ? 'viento fuerte' : 'ventarrón';
  return `${f} del ${from}`;
}

// ---- dejar olor ----
// id: quién (su número), k: qué es (especie), s: qué tan fuerte, t: tipo. Si el último olor de ese mismo individuo quedó
// pegado (se quedó quieto), se refresca en vez de dejar otro: así uno echado no llena el mapa.
export function deposit(grid, x, y, s, tick, id, k, t = BODY) {
  if (!trails || x < 0 || y < 0 || x >= W || y >= H) return;
  const ring = t === BODY || t === HEAT ? trails : marks, key = id * 8 + t;
  const li = LAST.get(key);
  if (li != null && ring.ID[li] === id && ring.T[li] === t && Math.abs(ring.X[li] - x) + Math.abs(ring.Y[li] - y) < 0.8) {
    ring.AT[li] = tick; ring.S[li] = Math.max(ring.S[li], s); ring.R[li] = rainT; return;
  }
  const i = Math.floor(y) * W + Math.floor(x), bio = grid.map.bio[i];
  const wet = bio <= B.shallow || (grid.lakeId?.[i] >= 0 && grid.lakeWet?.[i]) ? 1 : 0;
  LAST.set(key, ring.put(x, y, s, tick, rainT, id, kindIdx(k), t, wet));
  if (LAST.size > 6000) LAST.clear();
}
// La lluvia suma "tiempo de lavado": cada tick de lluvia borra como si pasaran 7 (la nieve tapa: 3).
export function scentWeather(grid, tick) {
  if (rainAtTick === tick) return;
  rainAtTick = tick;
  if (grid.weather === 'rain') rainT += 6; else if (grid.weather === 'snow') rainT += 2;
}

// ---- oler ----
// Qué tan fuerte llega hoy el olor i del anillo (0..): se apaga con el tiempo, la lluvia y el agua.
const lifeOf = (r, i) => LIFE[r.T[i]] * (r.W[i] && r.T[i] !== CARRION ? 0.06 : 1);
function fresh(r, i, tick) {
  const age = tick - r.AT[i] + (rainT - r.R[i]);
  return age <= 0 ? r.S[i] : r.S[i] * Math.exp(-age / lifeOf(r, i));
}
// El centro del olor: con el tiempo, el viento lo corre (una bruma que se va yendo).
const DRIFT = 3.2;
// Recorre los olores que le llegan a alguien parado en (x, y) que huele hasta `reach` casillas (con un olor de fuerza 1 y sin
// viento). visit(info) recibe { x, y, i: intensidad que le llega, id, k, t, at, ring, slot }; devuelve los visitados.
// A favor del viento, el olor llega hasta 2,6 veces más lejos; en contra, casi nada.
const INFO = { x: 0, y: 0, i: 0, id: 0, k: '', t: 0, at: 0, ring: null, slot: 0, d: 0 };
export function smellAround(grid, x, y, reach, tick, wd, visit, min = 0.05, types = null) {
  if (!trails || reach <= 0) return 0;
  const ws = wd.s, ux = ws > 0 ? wd.x / ws : 0, uy = ws > 0 ? wd.y / ws : 0, wx = wd.x * DRIFT, wy = wd.y * DRIFT;
  const far = reach * (1 + 1.6 * ws) + DRIFT;                            // lo más lejos que puede estar algo que se huela (viento arriba)
  const cx = x - ux * reach * 0.8 * ws, cy = y - uy * reach * 0.8 * ws, half = far - reach * 0.8 * ws + 1;
  const c0 = Math.max(0, ((cx - half) / CELL) | 0), c1 = Math.min(CW - 1, ((cx + half) / CELL) | 0);
  const r0 = Math.max(0, ((cy - half) / CELL) | 0), r1 = Math.min(CH - 1, ((cy + half) / CELL) | 0);
  // Son seis tipos fijos. Se decide una sola vez qué rastros busca esta nariz.
  let mask = -1;
  if (types) {
    mask = 0;
    for (const type of types) mask |= 1 << type;
  }
  const far2 = far * far;
  let n = 0;
  for (const ring of [trails, marks]) {
    if (!ring.used || (ring === trails && !(mask & (1 << BODY)))) continue;
    ring.index(CW, CH, tick);
    const st = ring.start, ord = ring.order, X = ring.X, Y = ring.Y, AT = ring.AT, R = ring.R, S = ring.S, T = ring.T, Wt = ring.W;
    // Las celdas de una fila están contiguas en order, incluso cuando algunas están vacías.
    for (let ry = r0; ry <= r1; ry++) {
      const row = ry * CW;
      for (let j = st[row + c0], je = st[row + c1 + 1]; j < je; j++) {
        const i = ord[j], t = T[i];
        if (!(mask & (1 << t))) continue;
        const k = Math.min(1, (tick - AT[i]) / 700), dx = x - X[i] - wx * k, dy = y - Y[i] - wy * k, d2 = dx * dx + dy * dy;
        if (d2 > far2) continue;
        const age = tick - AT[i] + (rainT - R[i]), life = LIFE[t] * (Wt[i] && t !== CARRION ? 0.06 : 1);
        if (age > life * 4) continue;                                    // ya casi no huele
        const f = age <= 0 ? S[i] : S[i] * Math.exp(-age / life);
        if (f < min) continue;
        const d = Math.sqrt(d2);
        const cos = d > 0.01 ? (dx * ux + dy * uy) / d : 0;                // 1: el olor viene con el viento hacia él
        const g = Math.max(0.3, Math.min(2.6, 1 + 1.6 * ws * cos));
        const r = reach * g * Math.sqrt(f);
        if (d >= r) continue;
        const inten = f * (1 - d / r);
        if (inten < min) continue;
        INFO.x = X[i]; INFO.y = Y[i]; INFO.i = inten; INFO.id = ring.ID[i]; INFO.k = KIND[ring.K[i]]; INFO.t = t;
        INFO.at = AT[i]; INFO.ring = ring; INFO.slot = i; INFO.d = d;
        n++; visit(INFO);
      }
    }
  }
  return n;
}
// Hasta dónde le llega el olor a alguien en cada dirección (para dibujar la zona que huele): a favor del viento, lejos.
export function reachAt(reach, wd, ang) {
  const ws = wd.s, ux = ws > 0 ? wd.x / ws : 0, uy = ws > 0 ? wd.y / ws : 0;
  const cos = -(Math.cos(ang) * ux + Math.sin(ang) * uy);               // algo en esa dirección: su olor viaja hacia él
  return reach * Math.max(0.3, Math.min(2.6, 1 + 1.6 * ws * cos));
}

// Para la capa "Olores": cada olor vivo, con su centro corrido por el viento y su fuerza.
export function eachScent(tick, wd, fn, min = 0.06) {
  if (!trails) return;
  const wx = wd.x * DRIFT, wy = wd.y * DRIFT;
  for (const ring of [trails, marks]) for (let i = 0; i < ring.used; i++) {
    const f = fresh(ring, i, tick);
    if (f < min) continue;
    const k = Math.min(1, (tick - ring.AT[i]) / 700);
    fn(ring.X[i] + wx * k, ring.Y[i] + wy * k, f, KIND[ring.K[i]], ring.T[i], ring.ID[i]);
  }
}
export const scentCount = () => (trails?.used ?? 0) + (marks?.used ?? 0);
