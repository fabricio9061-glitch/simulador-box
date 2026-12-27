// Lo que está en un árbol, metido en el árbol (v366): nidos, perezosos, monos, loros, tucanes, búhos, águilas, garzas y el jaguar echado.
// Antes se dibujaban al final, encima de todo el bosque, y parecían pegados. Ahora cada uno va justo después de su árbol, así las copas
// de adelante lo tapan como a cualquier cosa, y por delante le pasan hojas de ese mismo árbol: son sus propios puntos, en su lugar,
// que se mecen con él. Detrás queda un hueco en sombra entre las hojas.
//
// De quién es cada uno: si la copa de otro árbol de más adelante lo taparía casi entero, se lo dibuja entre las hojas de ese. Así
// siempre se ve y siempre está metido en la copa que uno tiene a la vista.
import { TILE } from './terrain-render.js?v=444';
import { owns, COVER } from './pointed.js?v=444';
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { hueShade } from './pixel-light.js?v=444';
import { pixelsOf, treeFrame, barkTones, isBare, VARIANTS } from './plants.js?v=444';
import { nestsNow, drawNest, nestKey, KIND } from './bird-nests.js?v=444';
import * as CRITTERS from './critters.js?v=444';

const shade = (c, k) => { const [r, g, b] = hueShade(c & 255, (c >>> 8) & 255, (c >>> 16) & 255, k, 0.7); return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; };
const canvasOf = (px, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0); return c; };
const kept = new WeakMap();                                                // por dibujo de árbol: sus hojas de adelante y sus huecos ya hechos
function memo(img, key, make) {
  let m = kept.get(img); if (!m) kept.set(img, m = new Map());
  let c = m.get(key); if (!c) { if (m.size > 60) m.clear(); m.set(key, c = make()); } return c;
}
// La medida de cada árbol, en casillas: dónde cae la esquina de su dibujo. Un punto del árbol es 1/16 de casilla.
const imgOf = it => it.art ??= treeFrame(it.k[0], it.k[1], Math.floor(hash(it.x, it.y | 0, 91) * VARIANTS), !!it.hv, false, it.much);
const spot = (it, X, Y) => { const g = imgOf(it), jit = (hash(it.x, it.y | 0, 77) - 0.5) * 5 / 16; return [(X - it.x - 0.5 - jit) * 16 + g.width / 2, (Y - it.y - 0.15) * 16 + g.height - 2]; };
const solid = (it, X, Y) => { const p = pixelsOf(imgOf(it)); if (!p) return false; const [a, b] = spot(it, X, Y), x = Math.floor(a) - 1, y = Math.floor(b) - 1; return x >= 0 && y >= 0 && x < p.w && y < p.h && p.px[y * p.w + x] >>> 24 > 200; };

// Las hojas que pasan por delante. nests: [x, y, medio ancho, boca, panza]; clear: [x, y, rx, ry] donde no van (la cara, el cuerpo);
// tufts: [x, y] donde van seguro (las puntas de la rama). Todo en puntos del árbol.
function leavesOver(img, nests, clear, tufts, bare) {
  const p = pixelsOf(img), { w, h } = p, on = new Uint8Array(w * h);
  const tuft = (cx, cy, rx, ry, sd) => { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) if (x >= 0 && y >= 0 && x < w && y < h && Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (hash(x, y, sd) - 0.5) * 0.45 < 1) on[y * w + x] = 1; };
  if (!bare) for (let j = 0; j * 4 < h; j++) for (let i = 0; i * 5 < w + 5; i++) {   // penachos sueltos por toda la copa
    if (hash(i, j, 401) > 0.42) continue;
    const cx = (i + hash(i, j, 402)) * 5 - 2, cy = (j + hash(i, j, 403)) * 4;
    if (!clear.some(([x, y, rx, ry]) => Math.hypot((cx - x) / (rx + 0.6), (cy - y) / (ry + 0.4)) < 1) && !nests.some(([x, y, hw, ry]) => Math.abs(cx - x) < hw * 0.8 && Math.abs(cy - y) < ry + 2)) tuft(cx, cy, 2.4, 1.8, 404 + i);
  }
  if (!bare) for (const [cx, cy, hw, ry, deep] of nests) { const d = hash(cx, cy, 8) < 0.5 ? -0.36 : 0.36; tuft(cx + d * hw, cy + ry + deep * 0.6, 2.3, 1.9, 432); }   // un gajo que sube por delante: también en un pino flaco
  for (const [x, y, r = 2.6] of tufts) tuft(x, y, r, r * 0.75, 431);
  for (const [cx, cy, hw, ry, deep] of nests) for (let y = Math.max(0, Math.floor(cy - 4)); y < Math.min(h, cy + ry + deep + 3); y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5 - cx) / hw, a = Math.abs(u); if (a > 1.45) continue;   // el nido se hunde en las hojas: suben por los costados y al medio dejan ver la pared
    const rise = a < 0.55 ? 0 : (a - 0.55) / 0.9, line = cy + ry + deep * 0.68 - rise * (ry + deep * 0.68 + 3.5) + (vnoise(x / 2.4, cy, 7) - 0.5) * 4 + (u > 0 ? 0.5 : 0);
    if (y >= line && (!bare || hash(x >> 1, y >> 1, 9) < 0.6)) on[y * w + x] = 1;
  }
  const o = new Uint32Array((w + 2) * (h + 2)), at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? on[y * w + x] && p.px[y * w + x] >>> 24 > 200 : 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) {
    const c = p.px[y * w + x]; o[(y + 1) * (w + 2) + x + 1] = bare ? c : !at(x, y - 1) || !at(x - 1, y) ? shade(c, 1.1) : !at(x, y + 1) || !at(x + 1, y) ? shade(c, 0.76) : c;   // cada penacho, con su luz arriba y su sombra abajo
  }
  return canvasOf(o, w + 2, h + 2);
}
// El hueco entre las hojas: los mismos puntos del árbol, en sombra.
function gap(img, cx, cy, rx, ry, k) {
  const p = pixelsOf(img), { w, h } = p, o = new Uint32Array((w + 2) * (h + 2));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = p.px[y * w + x]; if (c >>> 24 < 200) continue;
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (vnoise(x / 2.2, y / 1.8, 23) - 0.5) * 0.55;
    if (d < 1) o[(y + 1) * (w + 2) + x + 1] = shade(c, d < 0.72 ? k : (1 + k) / 2);
  }
  return canvasOf(o, w + 2, h + 2);
}
// La rama de donde cuelga el perezoso (v367). Nace en la horqueta del tronco, sube curvándose por adentro de la copa, se afina, pasa por
// arriba de él y termina cayendo entre las hojas. Va en los mismos puntos que el árbol, con su corteza a la sombra. (X, Y): de dónde se
// agarra. Devuelve su dibujo y por dónde la tapan las hojas: solo se ve donde cuelga él, y el resto queda adentro de la copa.
function boughIn(img, bark, X, Y) {
  const { w, h } = pixelsOf(img), mid = w / 2, side = X < mid ? -1 : 1, y0 = Math.max(h * 0.66, Y + 5), o = new Uint32Array((w + 2) * (h + 2)), dim = bark.map(c => shade(c, 0.86));
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) o[(y + 1) * (w + 2) + x + 1] = c; };
  const A = [mid, y0], B = [mid - side * 2, Y + (y0 - Y) * 0.35], C = [X - side * 5.5, Y + 0.6], D = [X, Y - 1.4], E = [X + side * 5.5, Y - 0.2], F = [X + side * 10, Y + 3.4];
  const curve = (p, q, r, t) => [0, 1].map(k => p[k] * (1 - t) ** 2 + 2 * q[k] * t * (1 - t) + r[k] * t * t), at = t => (t < 0.5 ? curve(A, B, C, t * 2) : curve(C, D, E, (t - 0.5) * 2.6)), end = t => curve(E, [X + side * 8, Y + 0.8], F, t), pts = [];
  for (let t = 0; t < 0.884; t += 0.004) pts.push([...at(t), 3.4 - t * 1.9]);
  for (let t = 0; t <= 1; t += 0.05) pts.push([...end(t), 1.7 - t * 0.8]);
  for (const pass of [0, 1]) for (const [k, [x, y, W]] of pts.entries()) {
    const n = pts[Math.min(pts.length - 1, k + 3)], p = pts[Math.max(0, k - 3)], steep = Math.abs(n[1] - p[1]) > Math.abs(n[0] - p[0]), T = Math.max(1, Math.round(W)), a = Math.round(x - (steep ? T / 2 : 0)), b = Math.round(y);
    if (!pass) { put(steep ? a + T : a, steep ? b : b + T, dim[0]); continue; }   // la sombra de abajo
    for (let q = 0; q < T; q++) put(a + (steep ? q : 0), b + (steep ? 0 : q), dim[T === 1 ? 2 : q === 0 ? (hash(a >> 1, b >> 2, 5) < 0.3 ? 2 : 3) : q === T - 1 ? 1 : 2]);
  }
  const on = (t, dy = 0) => { const [x, y] = at(t); return [x, y + dy]; };
  return { art: canvasOf(o, w + 2, h + 2), tufts: [...[0, 0.07, 0.14, 0.21, 0.28, 0.35].map((t, k) => [...on(t), 3.3 - k * 0.22]), [X - side * 7.2, Y + 1.2, 2.7], [X + side * 0.3, Y - 2.2, 1.5], [X + side * 7.6, Y + 0.6, 2.8], [F[0], F[1] + 0.8, 2.6]] };
}

// Lugar que ocupa cada uno: medio ancho, alto para arriba y para abajo de donde se agarra (en puntos del árbol).
const BODY = { owl: [3, 6, 0], eagle: [4, 6.5, 0], heron: [3.5, 7, 0], swallow: [2, 2.5, 0], parrot: [2.6, 4, 2], toucan: [3, 4, 1], monkey: [3, 5, 1], sloth: [5.2, 0, 8.5], jaguar: [7, 5, 0] };
// Busca quién va en cada árbol y suma a la lista de dibujo un grupo por árbol, justo después de él.
export function treeGuests(grid, cam, vw, vh, list) {
  CRITTERS.hosted.clear();
  const trees = new Map(); for (const it of list) if (typeof it === 'object' && it.k && !it.stump && !it.snag) trees.set(Math.floor(it.y) * grid.w + it.x, it);
  if (!trees.size) return;
  const t = TILE * cam.z, seen = (X, Y) => { const x = cam.x + X * t, y = cam.y + Y * t; return x > -2 * t && y > -2 * t && x < vw + 2 * t && y < vh + 2 * t; }, groups = new Map();
  // La copa que se ve en esos puntos: la del árbol de más adelante que tape a más de un tercio.
  const hostOf = (pts, X, Y) => {
    for (let ty = Math.floor(Y) + 4; ty >= Math.floor(Y) - 1; ty--) for (const dx of [0, -1, 1, -2, 2]) {
      const it = trees.get(ty * grid.w + Math.floor(X) + dx); if (!it || !it.k) continue;
      let n = 0; for (const [a, b] of pts) if (solid(it, X + a, Y + b)) n++;
      if (n > pts.length * 0.38) return it;
    }
    return null;
  };
  const join = it => { let g = groups.get(it); if (!g) { groups.set(it, g = { host: it, x: it.x, y: it.y + 0.0005, nests: [], who: [] }); list.push(g); } return g; };
  for (const n of nestsNow(grid, CRITTERS.nestMid)) {
    const [kind, X, Y] = n; if (!seen(X, Y) || !(KIND[kind] || kind === 'swallow') || kind === 'vulture' || (kind === 'swallow' && !n[5])) continue;
    const hw = (KIND[kind]?.rx ?? 10.4) / 32, it = hostOf([-0.8, -0.4, 0, 0.4, 0.8].flatMap(a => [[a * hw, -0.06], [a * hw, 0.12]]), X, Y) ?? trees.get(n[6]); if (!it) continue;   // sin hojas atrás (un pino flaco): con el suyo
   
    join(it).nests.push(n); CRITTERS.hosted.add(nestKey(n));
  }
  for (const c of grid.critters ?? []) {
    if (!CRITTERS.inTree(grid, c)) continue;
    const X = c.x + (c.ox ?? 0), Y = c.y - c.z - (c.oz ?? 0); if (!seen(X, Y)) continue;
    const [hw, up, down] = BODY[c.k], nest = c.home >= 0 && c.home != null && [...groups.values()].find(g => g.nests.some(n => n[0] === c.k && Math.abs(n[1] - X) < 0.6 && Math.abs(n[2] - Y) < 0.35));   // en su nido: con él
    const it = nest ? nest.host : hostOf([-0.7, 0, 0.7].flatMap(a => [[a * hw / 16, -up / 16], [a * hw / 16, (down - up) / 32], [a * hw / 16, down / 16]]), X, Y); if (!it) continue;
    join(it).who.push(c); CRITTERS.hosted.add(c);
  }
}
// put(dibujo): lo pone igual que a su árbol, con el mismo viento. lean(fila): cuánto se corrió esa fila, en píxeles.
export function drawGuests(ctx, grid, cam, vw, vh, g, timeMs, put, lean) {
  const it = g.host, img = imgOf(it), bare = isBare(it.k[1]), t = TILE * cam.z, u = t / 16, bark = barkTones(it.k[0], it.k[1]), nests = [], clear = [], tufts = [];
  const moved = b => ({ ...cam, x: cam.x + lean(b) }), Q = v => Math.round(v), fa = it.fa ?? 1, leaves = (o, k = 1) => { ctx.globalAlpha = fa * k; put(o); ctx.globalAlpha = 1; };   // si la copa se aclara porque pasa alguien por detrás, el nido y los que están en ella no
  for (const n of g.nests) {
    const [a, b] = spot(it, n[1], n[2]).map(v => v - 1), { rx, ry, deep } = KIND[n[0]] ?? { rx: 10.4, ry: 2.7, deep: 9 };
    nests.push([Q(a), Q(b), rx / 2, ry / 2, deep / 2]);
    leaves(memo(img, `g${Q(a)},${Q(b)},${rx}`, () => gap(img, Q(a), Q(b) - 0.5, rx / 2 + 4, ry / 2 + deep / 2 + 2.5, 0.6)));
  }
  for (const c of g.who) {
    const [a, b] = spot(it, c.rx ?? c.x, (c.ry ?? c.y) - (c.rz ?? c.z)).map(v => v - 1), [hw, up, down] = BODY[c.k], rest = timeMs - (c._mt ?? 0) - 400, two = v => Math.round(v / 2) * 2;
    if (rest > 0 || c.k === 'sloth') clear.push([two(a), two(b + (down - up) / 2), hw, (up + down) / 2]);
    if (rest > 0 && !nests.some(n => Math.abs(n[0] - a) < n[2] && Math.abs(n[1] - b) < 6)) {
      leaves(memo(img, `w${c.k}${two(a)},${two(b)}`, () => gap(img, two(a), two(b) + (down - up) / 2, hw + 2.5, (up + down) / 2 + 2, 0.72)), Math.min(1, rest / 700));
    }
    if (rest > 0 && (c.k === 'toucan' || c.k === 'monkey') && !bare) tufts.push([two(a) + (hash(two(a), 5, 3) < 0.5 ? -1 : 1), two(b) + 1, 1.7]);   // unas hojas le tapan las patas
    c._bough = c.k === 'sloth' && !c.climb && c.s !== 'poo';
    if (c._bough) {                                                          // su rama
      const X = Math.round(a / 3) * 3, Y = Q(b), r = memo(img, `b${X},${Y}`, () => boughIn(img, bark, X, Y));
      ctx.globalAlpha = Math.max(fa, 0.75); put(r.art); ctx.globalAlpha = 1; tufts.push(...r.tufts);
    }
  }
  for (const [i, n] of g.nests.entries()) drawNest(ctx, moved(nests[i][1]), vw, vh, n, false);
  for (const c of g.who) CRITTERS.drawCritters(ctx, grid, moved(spot(it, c.x, c.y - c.z)[1]), vw, vh, timeMs, 0, 'air', null, c);
  for (const [i, n] of g.nests.entries()) drawNest(ctx, moved(nests[i][1]), vw, vh, n, true);
  owns(COVER); leaves(memo(img, 'l' + [nests, clear, tufts].map(l => l.map(v => v.map(Math.round).join()).join(';')).join('|'), () => leavesOver(img, nests, clear, tufts, bare))); owns(null);
}
