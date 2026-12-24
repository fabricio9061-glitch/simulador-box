import { hash } from '../core/rng.js';
import { seasonLeaves } from '../world/seasons.js';
import { B, RGB, FIRST_LAND } from '../world/biomes.js';
import { rockAt, nearRock, footBiome, isRock } from './mountain.js';
import { treeAt, SAPLING_TICKS, ROT_TICKS } from '../world/trees.js';

export const TILE = 6;   // píxeles por casilla
// Árboles más grandes que una casilla (se dibujan encima, ordenados de arriba abajo).
// L luz, c copa, d sombra de la copa, t tronco, w corteza blanca, k marca de la corteza, o contorno.
const TREES = {
  oak: ['...occo...', '..oLLLco..', '.oLLLcccco', 'oLLccccccdo', 'oLcccccccdo', 'occcccccddo', '.occccddddo', '..oddoddo..', '....ott....', '....ott....', '...ottto...'],
  birch: ['...oco...', '..oLLco..', '.oLLccco.', '.oLcccdo.', 'oLLccccdo', 'oLcccccdo', '.occcddo.', '..odwdo..', '...owko..', '...owwo..', '...okwo..', '...owwo..'],
  pine: ['...oo...', '..oLco..', '..oLco..', '.oLccdo.', '..oLco..', '.oLcccdo', 'oLcccccdo', '.oLcccdo.', 'oLcccccddo', 'oddddddddo', '....tt....', '....tt....'],
  acacia: ['..occLLcco..', '.oLLLcccccco', 'occcccccdddo', '.oddddddddo.', '....ot.ot...', '.....otto...', '.....ot.....', '.....ot.....', '....ottto...'],
  palm: ['.oo...oo..', 'oLco.oLco.', '.ooLccdoo.', 'oLccccccdo', 'oco.ot.oco', '.o..ot..o.', '....ot....', '.....ot...', '.....ot...', '....ottto.'],
  bush: ['.occo.', 'oLccdo', 'occcdo', '.oddo.'],
};
export const LEAVES = {
  green: { L: [99, 179, 74], c: [63, 138, 52], d: [42, 97, 40] },
  autumn: { L: [242, 166, 90], c: [210, 120, 46], d: [156, 79, 34] },
  gold: { L: [236, 200, 92], c: [205, 160, 56], d: [150, 112, 40] },
  birch: { L: [154, 212, 104], c: [111, 176, 74], d: [75, 138, 53] },
  pine: { L: [72, 136, 80], c: [47, 107, 58], d: [31, 77, 43] },
  acacia: { L: [166, 189, 82], c: [127, 154, 58], d: [93, 116, 41] },
  palm: { L: [111, 196, 84], c: [79, 158, 53], d: [52, 112, 40] },
  bare: { L: [226, 232, 240], c: [128, 106, 86], d: [94, 76, 60] },          // invierno: ramas peladas con escarcha
  snowpine: { L: [240, 244, 250], c: [47, 107, 58], d: [31, 77, 43] },      // invierno: pino con nieve
  scorch: { L: [176, 104, 44], c: [110, 64, 34], d: [64, 40, 28] },         // árbol que arde: hojas tostadas
  char: { L: [84, 70, 62], c: [52, 42, 38], d: [30, 25, 24] },              // árbol que arde: casi carbón
};
const BARK = { t: [107, 74, 42], w: [232, 228, 218], k: [58, 53, 48], o: [24, 32, 24] };
// Agua de lo profundo a la orilla: #1c4686 #2662a6 #3a8ccc #5cbae0
const WATER = [[28, 70, 134], [38, 98, 166], [58, 140, 204], [92, 186, 224]];   // de lo hondo a la orilla
const FOAM = [233, 246, 255];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);   // tramado 4x4
const WAVE_FRAMES = 8, PATTERN = 64;
// Las olas se ven de cerca; de lejos se apagan y el mar queda liso.
const waveAlpha = cam => Math.max(0, Math.min(1, (cam.z - 1) / 1.5));


const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ramp(t) {                       // t de 0 (profundo) a 1 (orilla)
  const x = Math.max(0, Math.min(0.999, t)) * (WATER.length - 1), k = Math.floor(x);
  return mix(WATER[k], WATER[k + 1], x - k);
}
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Lo que queda de pantalla alrededor del mapa, en hasta 4 franjas sin encimarse y en píxeles enteros (se meten menos de un
// píxel debajo del mapa, que se dibuja después). Mucho más barato que recortar con clip.
export function aroundMap(ctx, cam, mw, mh, vw, vh) {
  const k = ctx.getTransform().a || 1, up = v => Math.ceil(v * k) / k, dn = v => Math.floor(v * k) / k, lim = (v, m) => Math.max(0, Math.min(m, v));
  const l = lim(up(cam.x), vw), r = lim(dn(cam.x + mw), vw), t = lim(up(cam.y), vh), b = lim(dn(cam.y + mh), vh);
  if (r <= l || b <= t) return [[0, 0, vw, vh]];
  return [[0, 0, vw, t], [0, b, vw, vh - b], [0, t, l, b - t], [r, t, vw - r, b - t]].filter(([, , w, h]) => w > 0 && h > 0);
}

// Dibuja el mapa completo en un canvas fuera de pantalla, píxel a píxel,
// y prepara las capas del agua animada (brillos y espuma) que se pintan encima en cada cuadro.
export class TerrainRenderer {
  canvas = document.createElement('canvas');
  #ctx = this.canvas.getContext('2d');
  #img = null;
  #waves = null;                  // patrones de brillos (uno por cuadro)
  #mask = null; #foamA = null; #foamB = null;   // agua abierta y dos franjas de espuma
  #fx = null;                     // lienzo de trabajo del tamaño de la pantalla
  #fxKey = ''; #dirty = true;

  render(map, sea) {
    const { W, H, elev, bio, seed } = map, T = TILE, IW = W * T, IH = H * T;
    if (this.canvas.width !== IW || this.canvas.height !== IH || !this.#img) {
      this.canvas.width = IW; this.canvas.height = IH;
      this.#img = this.#ctx.createImageData(IW, IH);
      this.#mask = canvasOf(IW, IH); this.#foamA = canvasOf(IW, IH); this.#foamB = canvasOf(IW, IH);
    }
    const p = this.#img.data, N = IW * IH;
    const elevAt = (px, py) => {           // altura interpolada entre los centros de las casillas
      const fx = Math.max(0, Math.min(W - 1.001, (px + 0.5) / T - 0.5)), fy = Math.max(0, Math.min(H - 1.001, (py + 0.5) / T - 0.5));
      const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, i = y0 * W + x0;
      return (elev[i] * (1 - ax) + elev[i + 1] * ax) * (1 - ay) + (elev[i + W] * (1 - ax) + elev[i + W + 1] * ax) * ay;
    };
    // Distancia en píxeles a la tierra (hasta 4) para la espuma.
    const land = new Uint8Array(N), dist = new Uint8Array(N).fill(255);
    const queue = new Int32Array(N);
    let qh = 0, qt = 0;
    for (let o = 0; o < N; o++) {
      const tx = ((o % IW) / T) | 0, ty = ((o / IW) / T) | 0;
      if (bio[ty * W + tx] >= FIRST_LAND) { land[o] = 1; dist[o] = 0; queue[qt++] = o; }
    }
    while (qh < qt) {
      const o = queue[qh++], d = dist[o];
      if (d >= 4) continue;
      const x = o % IW;
      for (const n of [x > 0 ? o - 1 : -1, x < IW - 1 ? o + 1 : -1, o - IW, o + IW]) {
        if (n < 0 || n >= N || dist[n] !== 255) continue;
        dist[n] = d + 1; queue[qt++] = n;
      }
    }
    const mctx = this.#mask.getContext('2d'), mImg = mctx.createImageData(IW, IH), m = mImg.data;
    const aCtx = this.#foamA.getContext('2d'), aImg = aCtx.createImageData(IW, IH), fa = aImg.data;
    const bCtx = this.#foamB.getContext('2d'), bImg = bCtx.createImageData(IW, IH), fb = bImg.data;

    const rk = { mf: 0 }; let rc;
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx, b = bio[i], e = elev[i], base = RGB[b];
      const ul = elev[Math.max(0, ty - 1) * W + Math.max(0, tx - 1)];
      const shade = b >= FIRST_LAND ? Math.max(-0.28, Math.min(0.22, (e - ul) * 6)) : 0;   // luz del noroeste
      for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
        const X = tx * T + px, Y = ty * T + py, o = Y * IW + X, j = hash(X, Y, seed + 3);
        let r, g, bl, f = 1;
        if (b < FIRST_LAND) {                                      // agua: degradado por profundidad, tramado
          const d = Math.max(0, Math.min(1, (sea - elevAt(X, Y)) / 0.22));
          const t = Math.round((1 - d) * 9 + BAYER[(Y & 3) * 4 + (X & 3)]) / 9;
          [r, g, bl] = ramp(t);
          if (dist[o] === 1) [r, g, bl] = mix([r, g, bl], FOAM, 0.85);              // borde fijo de espuma
          else if (d > 0.12) m[o * 4 + 3] = 255;                                      // aquí brillan las olas
          if (dist[o] === 2 && hash(X, Y, seed + 11) > 0.35) { fa.set(FOAM, o * 4); fa[o * 4 + 3] = 150; }
          if (dist[o] === 3 && hash(X, Y, seed + 12) > 0.5) { fb.set(FOAM, o * 4); fb[o * 4 + 3] = 110; }
        } else if (nearRock(map, tx, ty) && (rc = rockAt(map, sea, (X + 0.5) / T, (Y + 0.5) / T, BAYER[(Y & 3) * 4 + (X & 3)], 1 / T, rk))) {   // sierra con relieve
          [r, g, bl] = rc; f = 1 + (j - 0.5) * 0.04;
        } else {
          // Bordes entre biomas tramados: cada píxel toma el color de una de las 4 casillas vecinas según la cercanía (sin cortes en escalón).
          const fx = (X + 0.5) / T - 0.5, fy = (Y + 0.5) / T - 0.5, ax = fx - Math.floor(fx), ay = fy - Math.floor(fy);
          const nx = Math.min(W - 1, Math.max(0, ax + BAYER[(Y & 3) * 4 + (X & 3)] * 0.9 > 0.5 ? Math.floor(fx) + 1 : Math.floor(fx)));
          const ny = Math.min(H - 1, Math.max(0, ay + BAYER[((X + 2) & 3) * 4 + ((Y + 1) & 3)] * 0.9 > 0.5 ? Math.floor(fy) + 1 : Math.floor(fy)));
          const nb = bio[ny * W + nx], bb0 = nb >= FIRST_LAND && !isRock(nb) ? nb : b, bb = isRock(bb0) ? footBiome(map, i) : bb0;
          [r, g, bl] = RGB[bb];
          // Luz suave por píxel (pendiente hacia el noroeste), en 4 escalones para que siga siendo pixel art.
          const sl = (elevAt(X, Y) - elevAt(X - 3, Y - 3)) * 22, soft = Math.round(Math.max(-0.24, Math.min(0.2, sl)) / 0.06) * 0.06;
          const blot = (hash(X >> 3, Y >> 3, seed + 21) - 0.5) * 0.05 + (hash(X >> 1, Y >> 1, seed + 22) - 0.5) * 0.05;   // manchones de pasto
          f = 1 + soft + blot + (j - 0.5) * 0.04;
          const grassy = bb === B.meadow || bb === B.forest || bb === B.savanna || bb === B.hills;
          if (grassy && j > 0.9 && hash(X, Y - 1, seed + 3) <= 0.9) f *= 0.84;              // briznas oscuras
          else if (grassy && j < 0.025) f *= 1.13;                                             // puntas con luz
          if (bb === B.savanna && j > 0.985) { [r, g, bl] = [214, 190, 92]; f = 1; }           // matas secas
          else if (bb === B.meadow && j > 0.992) { [r, g, bl] = j > 0.996 ? [240, 220, 120] : [236, 150, 160]; f = 1; }   // flores
          else if ((bb === B.hills || bb === B.beach) && j < 0.006) { [r, g, bl] = [150, 146, 136]; f = 1; }   // piedritas
        }
        p[o * 4] = Math.min(255, r * f); p[o * 4 + 1] = Math.min(255, g * f); p[o * 4 + 2] = Math.min(255, bl * f); p[o * 4 + 3] = 255;
      }
    }
    this.#ctx.putImageData(this.#img, 0, 0);
    { let r = 0, g = 0, bl = 0, n = 0;                            // el mar abierto toma el color promedio del borde del mapa: sin costura
      for (let X = 0; X < IW; X += 3) for (const Y of [0, IH - 1]) { const o = (Y * IW + X) * 4; r += p[o]; g += p[o + 1]; bl += p[o + 2]; n++; }
      for (let Y = 0; Y < IH; Y += 3) for (const X of [0, IW - 1]) { const o = (Y * IW + X) * 4; r += p[o]; g += p[o + 1]; bl += p[o + 2]; n++; }
      this.seaRGB = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(bl / n)})`; }
    mctx.putImageData(mImg, 0, 0); aCtx.putImageData(aImg, 0, 0); bCtx.putImageData(bImg, 0, 0);
    this.#dirty = true;
  }


  // Capa de árboles (con sus sombras), aparte del terreno: se rehace cuando se tala o crece uno.
  renderTrees(map, grid) {
    const { W, H, bio, seed } = map, T = TILE, IW = W * T, IH = H * T;
    if (!this.trees || this.trees.width !== IW || this.trees.height !== IH) this.trees = canvasOf(IW, IH);
    const tctx = this.trees.getContext('2d'), img = tctx.createImageData(IW, IH), p = img.data;
    const trees = [];
    for (let i = 0; i < W * H; i++) if (grid.tree[i]) { const k = treeAt(grid, i); if (k) trees.push([i % W, (i / W) | 0, k]); }
    // Árboles: primero todas las sombras (óvalo al sureste), luego los árboles de arriba hacia abajo.
    const put = (x, y, c) => { if (x < 0 || y < 0 || x >= IW || y >= IH) return; const o = (y * IW + x) * 4; p[o] = c[0]; p[o + 1] = c[1]; p[o + 2] = c[2]; p[o + 3] = 255; };
    for (const [tx, ty, [shape]] of trees) {
      const g = TREES[shape], w = g[0].length, h = g.length;
      const bx = tx * T + 3 + Math.round((hash(tx, ty, seed + 13) - 0.5) * 3), by = ty * T + 5;
      for (let y = -1; y <= 1; y++) for (let x = -Math.ceil(w / 2); x <= Math.ceil(w / 2); x++) {
        if ((x * x) / ((w / 2 + 0.5) ** 2) + (y * y) / 2.2 > 1) continue;
        const X = bx + x + 2, Y = by + y + 1;
        if (X < 0 || Y < 0 || X >= IW || Y >= IH || bio[((Y / T) | 0) * W + ((X / T) | 0)] < FIRST_LAND) continue;
        const o = (Y * IW + X) * 4; if (!p[o + 3]) p[o + 3] = 72;
      }
    }
    for (const [tx, ty, [shape, leaves]] of trees) {
      const g = TREES[shape], w = g[0].length, h = g.length, pal = LEAVES[seasonLeaves(leaves, grid.season ?? 0, hash(tx, ty, seed + 5))];
      const bx = tx * T + 3 + Math.round((hash(tx, ty, seed + 13) - 0.5) * 3) - (w >> 1), top = ty * T + 6 - h;
      for (let y = 0; y < h; y++) for (let x = 0; x < g[y].length; x++) {
        const ch = g[y][x];
        if (ch === '.') continue;
        const c = pal[ch] ?? BARK[ch];
        if (c) put(bx + x, top + y, c);
      }
    }
    // Tocones de los árboles talados y, cuando falta poco para que vuelvan, un brote.
    const now = grid.tickNow ?? 0;
    for (let i = 0; i < W * H; i++) {
      const until = grid.treeCutUntil[i];
      if (!until || grid.tree[i] || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.blocked[i] || !treeAt(grid, i)) continue;
      const tx = i % W, ty = (i / W) | 0, bx = tx * T + 2 + Math.round((hash(tx, ty, seed + 13) - 0.5) * 3), by = ty * T + 3;
      if (until - now > SAPLING_TICKS && until - now <= ROT_TICKS) continue;   // tocón podrido: tierra
      if (until - now <= SAPLING_TICKS) {                       // brote: tallito con dos hojas
        put(bx + 1, by, [99, 179, 74]); put(bx, by + 1, [63, 138, 52]); put(bx + 2, by + 1, [63, 138, 52]); put(bx + 1, by + 1, [94, 61, 34]); put(bx + 1, by + 2, [94, 61, 34]);
      } else if (grid.snag?.[i]) {                              // árbol quemado: tronco negro en pie
        for (let k = 0; k < 4; k++) put(bx + 1, by - 1 + k, k === 0 ? [64, 50, 44] : [34, 26, 23]);
        put(bx, by + 1, [34, 26, 23]); put(bx + 2, by, [47, 36, 32]); put(bx - 1, by + 3, [74, 66, 62]); put(bx + 3, by + 3, [74, 66, 62]);
      } else {                                                  // tocón: anillo claro arriba, corteza abajo
        put(bx, by + 1, [214, 170, 110]); put(bx + 1, by + 1, [184, 140, 86]); put(bx + 2, by + 1, [214, 170, 110]);
        put(bx, by + 2, [110, 72, 38]); put(bx + 1, by + 2, [94, 61, 34]); put(bx + 2, by + 2, [110, 72, 38]);
        put(bx - 1, by + 3, [74, 48, 26]); put(bx + 3, by + 3, [74, 48, 26]);
      }
    }
    tctx.putImageData(img, 0, 0);
  }

  // Brillos de las olas: 8 patrones de 64x64 que se repiten sin costura.
  #wavePatterns(ctx) {
    if (this.#waves) return this.#waves;
    this.#waves = [];
    for (let k = 0; k < WAVE_FRAMES; k++) {
      const c = canvasOf(PATTERN, PATTERN), x = c.getContext('2d'), img = x.createImageData(PATTERN, PATTERN);
      for (let py = 0; py < PATTERN; py++) for (let px = 0; px < PATTERN; px++) {
        const cell = hash(px >> 3, py >> 2, 78);                     // solo algunos trozos de ola brillan
        const n = hash(px >> 2, py, 77) * 1.5;
        const w = Math.sin(2 * Math.PI * (px / 64 + py / 16) + k * Math.PI / 4 + n);
        if (w > 0.9 && cell > 0.62) { const o = (py * PATTERN + px) * 4; img.data[o] = 214; img.data[o + 1] = 236; img.data[o + 2] = 255; img.data[o + 3] = 80; }
      }
      x.putImageData(img, 0, 0);
      this.#waves.push(ctx.createPattern(c, 'repeat'));
    }
    return this.#waves;
  }

  // Mar abierto alrededor del mapa: mismo azul hondo y mismas olas, para que el mundo no parezca un rectángulo flotando.
  drawOpenSea(ctx, cam, timeMs, vw, vh) {
    if (!this.canvas.width) return;
    const mw = this.canvas.width * cam.z, mh = this.canvas.height * cam.z;
    const out = aroundMap(ctx, cam, mw, mh, vw, vh);
    if (!out.length) return;                                  // la pantalla está toda adentro del mapa
    ctx.save();
    ctx.fillStyle = this.seaRGB ?? `rgb(${WATER[0].join(',')})`; for (const r of out) ctx.fillRect(...r);
    const wa = waveAlpha(cam);
    if (!wa) { ctx.restore(); return; }
    ctx.globalAlpha = wa;
    const pat = this.#wavePatterns(ctx)[Math.floor(timeMs / 180) % WAVE_FRAMES];
    pat.setTransform?.(new DOMMatrix([cam.z, 0, 0, cam.z, cam.x, cam.y]));
    ctx.fillStyle = pat; for (const r of out) ctx.fillRect(...r);
    ctx.restore();
  }

  // Pinta encima del terreno las olas que se mueven y la espuma que respira. Se arma a la medida del mapa (6 píxeles por
  // casilla, solo la parte que se ve) y se estira al dibujarla: cuesta lo mismo en cualquier pantalla y al mover la cámara
  // no hay que rehacerla.
  drawWater(ctx, cam, timeMs, vw, vh) {
    if (!this.#mask) return;
    const G = 64, mw = this.canvas.width, mh = this.canvas.height;
    const x0 = Math.max(0, Math.floor(-cam.x / cam.z / G) * G), y0 = Math.max(0, Math.floor(-cam.y / cam.z / G) * G);
    const w = Math.min(mw, Math.ceil((vw - cam.x) / cam.z / G) * G) - x0, h = Math.min(mh, Math.ceil((vh - cam.y) / cam.z / G) * G) - y0;
    if (w <= 0 || h <= 0) return;
    if (!this.#fx) this.#fx = canvasOf(w, h);
    if (this.#fx.width < w || this.#fx.height < h) { this.#fx.width = Math.max(w, this.#fx.width); this.#fx.height = Math.max(h, this.#fx.height); this.#dirty = true; }
    const step = Math.floor(timeMs / 90), wa = waveAlpha(cam), key = `${step}|${x0}|${y0}|${w}|${h}|${wa}`;
    if (key !== this.#fxKey || this.#dirty) { this.#fxKey = key; this.#dirty = false; this.#paintWater(step * 90, x0, y0, w, h, wa); }
    ctx.drawImage(this.#fx, 0, 0, w, h, cam.x + x0 * cam.z, cam.y + y0 * cam.z, w * cam.z, h * cam.z);
  }

  #paintWater(timeMs, x0, y0, w, h, wa) {
    const fx = this.#fx.getContext('2d'), k = Math.floor(timeMs / 180) % WAVE_FRAMES;
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over';
    fx.clearRect(0, 0, w, h);
    fx.imageSmoothingEnabled = false;
    if (wa > 0) {
      fx.setTransform(1, 0, 0, 1, -x0, -y0);                  // el dibujo de las olas, siempre pegado al mapa
      fx.fillStyle = this.#wavePatterns(fx)[k]; fx.globalAlpha = wa; fx.fillRect(x0, y0, w, h);
      fx.setTransform(1, 0, 0, 1, 0, 0); fx.globalAlpha = 1;
      fx.globalCompositeOperation = 'destination-in';         // solo sobre el agua abierta
      fx.drawImage(this.#mask, x0, y0, w, h, 0, 0, w, h);
      fx.globalCompositeOperation = 'source-over';
    }
    const s = Math.sin(timeMs / 700);
    fx.globalAlpha = 0.35 + 0.65 * Math.max(0, s); fx.drawImage(this.#foamA, x0, y0, w, h, 0, 0, w, h);
    fx.globalAlpha = 0.35 + 0.65 * Math.max(0, -s); fx.drawImage(this.#foamB, x0, y0, w, h, 0, 0, w, h);
    fx.globalAlpha = 1;
  }
}
