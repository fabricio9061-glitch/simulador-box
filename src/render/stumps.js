// El tocón de cada árbol: la corteza, el corte y las raíces de su especie. La luz viene de arriba a la izquierda, como en plants.js.
// Qué se ve en el corte (y por qué no son todos iguales):
// · Los de madera tienen albura clara por fuera y duramen por dentro, con anillos: chocolate en el nogal, rojizo en el cerezo, el manzano, la acacia, el espinillo
//   y la caoba; casi todo pálido en el abedul, la ceiba y el naranjo. El pino larga gotas de resina y el olivo viejo queda hueco y retorcido.
// · Las palmeras no tienen anillos: son puntos oscuros (los haces) sobre fibra clara, más apretados hacia afuera (ask.ifas.ufl.edu/publication/ep473).
// · El bananero no tiene tronco: son vainas de hojas, una adentro de otra. El helecho tiene cintas negras alrededor de la médula. El baobab es esponja con agua.
const P = s => s.split(' ').map(h => { const n = parseInt(h, 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; });
const fract = v => v - Math.floor(v), nz = (x, y, s) => fract(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453), cl = (v, a, b) => Math.max(a, Math.min(b, v));

const PALE = P('a08058 c8a674 e2c898 f4e4be'), CREAM = P('b0a080 d2c4a0 e8dec0 f8f2dc');
const W = {                                                                // albura y duramen, de la raya oscura a la luz
  oak: [P('a8845a c8a470 e0c490 f0dcb0'), P('84583a a87448 c4925e d8ac76')], birch: [P('c0a07c dcc49c eedcb8 faf0d8'), P('b8906c d4b48c e6cca4 f4e2c4')],
  pine: [P('c49a50 e4c070 f4dc98 fcf0c4'), P('b07038 d09048 e4ac60 f2c884')], apple: [P('b48a64 d8b48c eccca4 f8e4c4'), P('7c4030 a05c40 bc7852 d4966c')],
  cherry: [P('c49468 e4bc8c f2d6ac fcecd0'), P('8e4630 b46440 ce8052 e29e6c')], orange: [P('c0a048 e0c468 f2de8c fcf2bc'), P('b89040 d8b45c ecd07c f8e8a4')],
  walnut: [P('b09470 d4bc94 e8d6b0 f6ead0'), P('362226 543630 70493c 8c604c')], olive: [P('b89c5c d8be7c ecd89c f8ecc0'), P('62462c 8c6838 b08c4c ccac68')],
  acacia: [P('c4a04c e4c470 f4dc94 fcf0c0'), P('7e3424 a44c2c c0683a d88850')], mesquite: [P('ccaa58 e8cc80 f6e4a8 fef4cc'), P('5a2222 7e342a 9c4a36 b86448')],
  mahogany: [P('c09070 deb490 eecdac fae4cc'), P('742c28 984032 b45842 cc7658')], ceiba: [CREAM, P('b49878 d0b892 e4d2b0 f4e8d0')], baobab: [P('b89c78 d8c09c eadabc f8eedc'), P('a88868 ccac88 e2caa8 f2e2c8')],
  bush: [PALE, P('8a6844 b08a5c ccaa78 e2c698')],
};
const PITH = P('7a5636 b48c5c f0dcb0 fcf0d0'), FIBER = P('6a4c34 9c7850 c8a878 e8d0a0'), SHEATH = P('6e8a4a a4ba74 d8e2ac f6f6d8'), DARK = P('1a1216 2c2022')[0], RESIN = P('b0661c e89a30 ffd880'), LENT = P('2e2a32 5a525c');
const LEAFY = P('1d4a34 2f7040 52994a 8cc45c'), SILVER = P('4a604a 74906a a0b68c d0dcb4'), MOSS = P('2c5a38 4a8240 7cb050');

// La forma: rx, ry del corte; h: alto; flare: cuánto se abre al pie; heart: hasta dónde llega el duramen; rings: cuántos anillos; roots: raíces a la vista [hacia dónde, cuánto].
const R1 = [[-1, 5], [1, 5], [-0.35, 3], [0.4, 3]];
const FORM = {
  oak: { rx: 6.9, ry: 4.2, h: 8, flare: 1.8, heart: 0.72, rings: 5, roots: [[-1, 7], [1, 7], [-0.5, 4], [0.45, 4]], skin: 'furrow' },
  birch: { rx: 4.6, ry: 2.9, h: 10, flare: 0.6, heart: 0.4, rings: 3, roots: R1, skin: 'paper' },
  pine: { rx: 5.9, ry: 3.6, h: 9, flare: 1.1, heart: 0.45, rings: 3, roots: R1, skin: 'plates' },
  acacia: { rx: 5.3, ry: 3.2, h: 7, flare: 1.2, heart: 0.76, rings: 3, roots: [[-1, 6], [1, 6]], skin: 'furrow' },
  apple: { rx: 5.7, ry: 3.6, h: 6, flare: 1, heart: 0.66, rings: 3, roots: R1, skin: 'flake', shoots: [[7, 5]] },
  cherry: { rx: 5.7, ry: 3.5, h: 8, flare: 0.7, heart: 0.74, rings: 3, roots: R1, skin: 'bands' },
  orange: { rx: 4.8, ry: 2.9, h: 6, flare: 0.6, heart: 0.3, rings: 3, roots: [[-1, 4], [1, 4]], skin: 'smooth', shoots: [[-6, 6], [6, 5]] },
  walnut: { rx: 6.6, ry: 4.2, h: 9, flare: 1.4, heart: 0.76, rings: 4, roots: R1, skin: 'diamond' },
  olive: { rx: 7.3, ry: 4.5, h: 7, flare: 2, heart: 0.8, rings: 3, roots: [[-1, 6], [1, 5], [-0.4, 4]], skin: 'twist', lobes: 0.2, hollow: 0.36, shoots: [[-9, 5], [8, 6]], silver: 1 },
  mahogany: { rx: 6.9, ry: 4.2, h: 10, flare: 2.2, heart: 0.82, rings: 4, roots: [], skin: 'flake', fins: [[-1, 5, 7], [1, 5, 7], [0.1, 4, 5]] },
  ceiba: { rx: 7.6, ry: 5, h: 11, flare: 1.6, heart: 0.3, rings: 4, roots: [], skin: 'thorns', fins: [[-1, 7, 9], [1, 7, 9], [0.2, 6, 7]] },
  baobab: { rx: 10.9, ry: 5.8, h: 10, flare: 1.6, heart: 0.5, rings: 5, roots: [[-1, 5], [1, 5]], skin: 'folds', lobes: 0.07, sponge: 1 },
  palm: { rx: 4.8, ry: 2.9, h: 9, flare: 1, roots: [], skin: 'scars', cut: 'dots', hair: 1 },
  date: { rx: 5.3, ry: 3.2, h: 8, flare: 0.5, roots: [], skin: 'bases', cut: 'dots' },
  fern: { rx: 4.7, ry: 2.9, h: 8, flare: 1.4, roots: [], skin: 'mantle', cut: 'ribbons' },
  banana: { rx: 5.3, ry: 3.4, h: 6, flare: 0.8, roots: [], skin: 'sheath', cut: 'sheaths' },
};
const TWIGS = { mesquite: [[-5, 3.9, 2.6, 8], [4.6, 4, 2.7, 6], [-0.4, 3, 2, 3]], bush: [[-1, 2.4, 1.7, 8], [-5, 2.4, 1.6, 6], [4, 2.4, 1.7, 6], [0.5, 2.3, 1.6, 3]] };   // los que salen con varios pies de la misma raíz

// Cuánto sube o baja el tono de la corteza en cada punto. u: de -1 (izquierda) a 1; y: filas desde el corte.
const SKIN = {
  furrow: (x, y) => (nz(x, y >> 2, 21) < 0.38 ? -1.3 : 0.1), smooth: (x, y) => (nz(x >> 1, y >> 1, 9) < 0.2 ? -0.4 : 0.1),
  plates: (x, y) => ((y + (x >> 1) % 2 * 2) % 4 === 0 || (x + (y >> 2)) % 4 === 0 ? -1.3 : 0.5), flake: (x, y) => (nz(x >> 1, y >> 1, 17) < 0.3 ? -1 : nz(x >> 1, y >> 1, 18) > 0.8 ? 0.8 : 0),
  diamond: (x, y) => ((x + y) % 5 === 0 || (x - y + 60) % 5 === 0 ? -1.4 : 0.3), twist: (x, y) => Math.sin((x + y * 0.8) * 1.5) * 1.1, folds: (x, y) => Math.sin(x * 0.95 + Math.sin(y * 0.4)) * 0.6 - (nz(x >> 1, y >> 1, 6) < 0.12 ? 0.6 : 0),
  scars: (x, y) => (y % 3 === 2 ? -1.4 : y % 3 === 0 ? 0.6 : 0), bases: (x, y) => ((x + (y >> 1) % 2 * 2) % 4 === 0 ? -1.5 : y % 2 ? -0.3 : 0.8), mantle: (x, y) => (nz(x, y, 5) - 0.5) * 2.4,
  bands: (x, y) => (y % 3 === 1 && nz(x >> 1, y, 4) < 0.6 ? 1.2 : 0), sheath: x => (x % 3 === 0 ? -1 : 0.3), paper: (x, y) => (nz(x >> 1, y, 8) < 0.1 ? -1 : 0.2), thorns: (x, y) => (nz(x, y >> 2, 3) < 0.18 ? -0.6 : 0.1),
};

export function stumpArt({ pic, spill, DIRT, bark, SNOW }, shape, snow) {
  const F = FORM[shape] ?? (TWIGS[shape] ? null : FORM.oak), wide = shape === 'ceiba' || shape === 'baobab' || shape === 'mahogany', p = pic(wide ? 46 : 36, 24), cx = p.w / 2 + 0.5, foot = 20, top = [], wood = W[shape] ?? W.oak;
  const shade = (u, t) => bark[cl(Math.round(2.5 - u * 1.5 + t), 0, bark.length - 1)], mark = (x, y, c) => { p.put(x, y, c); top.push([x, y]); };
  const disc = (X, cy, rx, ry, f) => {                                     // el corte, con el borde de corteza
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(X - rx - 2); x <= X + rx + 2; x++) {
      const dx = (x + 0.5 - X) / rx, dy = (y + 0.5 - cy) / ry, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) / (1 + (f.lobes ?? 0) * Math.sin(a * 5 + 1)); if (d > 1 || Math.abs(dy) > 0.97) continue;
      const rim = 1 - 0.95 / Math.min(rx, ry * 1.5), lit = x < X - rx * 0.15 ? 1 : 0; if (d > rim) { mark(x, y, bark[f.cut === 'dots' ? (dx + dy * 0.6 < 0 ? 2 : 0) : dx + dy * 0.6 < 0 ? bark.length - 1 : 2]); continue; }
      const e = d / rim; let c;
      if (f.cut === 'dots') c = (e > 0.62 ? (x + y) % 2 : (x * 2 + y * 3) % 5) === 0 ? PITH[e > 0.62 ? 0 : 1] : PITH[2 + lit];                                    // haces sueltos, más juntos hacia afuera
      else if (f.cut === 'ribbons') c = e > 0.42 && e < 0.8 ? DARK : PITH[e < 0.42 ? 2 + lit : 1];     // las cintas negras del helecho
      else if (f.cut === 'sheaths') c = Math.floor(e * 4.4 + a * 0.16) % 2 ? SHEATH[0] : SHEATH[2 + lit];                                      // vaina adentro de vaina
      else if (f.hollow && e < f.hollow) c = e < f.hollow * 0.7 ? DARK : bark[0];
      else { const C = e < f.heart ? wood[1] : wood[0], ring = Math.floor(e * f.rings + nz(Math.round(a * 2), 0, 3) * 0.25) % 2; c = C[cl(2 - ring + lit - (e < 0.12 ? 1 : 0) - (f.sponge && nz(x, y, 12) < 0.16 ? 1 : 0), 0, 3)]; }
      mark(x, y, c);
    }
  };
  const post = (X, cy, rx, ry, f, ft) => {
    const at = y => rx + (f.flare ?? 0) * Math.max(0, (y - cy) / (ft - cy)) ** 2.4;
    for (let y = Math.round(cy); y <= ft; y++) { const r = at(y); for (let x = Math.round(X - r); x < X + r; x++) { const u = (x + 0.5 - X) / r; if (y > ft - u * u * 2 || Math.abs(u) > 1) continue; p.put(x, y, f.skin === 'paper' && nz(x >> 1, y, 8) < 0.17 ? LENT[u > 0.3 ? 0 : 1] : shade(u, SKIN[f.skin](x, y - Math.round(cy)) - (y > ft - 1 ? 0.6 : 0))); } }
  };
  const root = (X, y0, dx, len, w = 2) => { for (let t = 0; t <= len; t += 0.5) { const x = Math.round(X + dx * t), y = Math.round(y0 + t / len * 3 * (1 - Math.abs(dx) * 0.35)); for (let q = 0; q < (t < len * 0.55 ? w : 1); q++) p.put(x, y + q, bark[q ? 0 : dx < 0 ? 3 : 2]); } };
  const shoot = (x, y, h, C) => { for (let q = 0; q < h; q++) p.put(x, y - q, C[q < h - 2 ? 0 : 1]); for (let q = 2; q <= h; q += 2) { const s = q % 4 ? -1 : 1; p.put(x + s, y - q, C[s < 0 ? 3 : 2]); p.put(x + s * 2, y - q - 1, C[2]); } p.put(x, y - h, C[3]); };
  if (!F) {                                                                // varios pies que salen de la misma raíz
    const T = TWIGS[shape], f = { heart: shape === 'bush' ? 0.4 : 0.74, rings: 3, skin: shape === 'bush' ? 'smooth' : 'furrow', flare: 0.5 }; spill(p, cx, foot, 11, 2.2, DIRT);
    for (const [a, b] of [[-1, 6], [1, 6]]) root(cx + a * 4, foot - 2, a, b, 2);
    T.forEach(([dx, rx, ry, h], k) => { const ft = foot - 2 + Math.min(2, k); post(cx + dx, ft - h, rx, ry, f, ft); disc(cx + dx, ft - h, rx, ry, f); });
  } else {
    const cy = foot - F.h - 0.5; spill(p, cx, foot, F.rx + F.flare + (F.fins ? 9 : 5), 2.2, DIRT);
    for (const [dx, len] of F.roots) root(cx + dx * (F.rx + F.flare * 0.4), foot - 2.5, dx, len, 2);
    for (const [dx, len, h] of F.fins ?? []) if (Math.abs(dx) > 0.5) for (let t = 0; t <= len; t++) { const x = Math.round(cx + dx * (F.rx + t) - (dx < 0 ? 1 : 0)), y0 = foot - Math.round(h * (1 - t / len) ** 1.6) - 1; for (let y = y0; y <= foot; y++) p.put(x, y, bark[y === y0 ? 4 : dx < 0 ? 3 - (y > foot - 2 ? 1 : 0) : y > foot - 2 ? 0 : 1]); }   // contrafuertes: tablas que bajan del tronco al suelo
    post(cx, cy, F.rx, F.ry, F, foot);
    for (const [dx, len, h] of F.fins ?? []) if (Math.abs(dx) <= 0.5) for (let t = 0; t <= h; t++) { const x = Math.round(cx + dx * F.rx * (1 + t / h * 0.7)), y = foot - h + t + 1; p.put(x - 1, y, bark[4]); p.put(x, y, bark[3]); p.put(x + 1, y, bark[0]); if (t > h * 0.6) p.put(x + 2, y, bark[1]); }
    disc(cx, cy, F.rx, F.ry, F);
    const X = Math.round(cx), Y = Math.round(cy), at = L => { for (const [x, y, c] of L) p.put(X + x, Y + y, c); };
    if (shape === 'oak') { at([[1, 0, W.oak[1][0]], [2, 0, W.oak[1][0]], [3, -1, W.oak[1][0]], [4, -1, W.oak[0][0]], [-1, 1, W.oak[1][0]], [-2, 1, W.oak[1][0]]]); if (!snow) at([[4, 5, MOSS[1]], [5, 6, MOSS[2]], [4, 6, MOSS[1]], [5, 7, MOSS[0]], [3, 7, MOSS[1]], [6, 8, MOSS[1]]]); }   // rajado al secarse, y musgo del lado de la sombra
    if (shape === 'birch') at([[-5, 4, bark[4]], [-5, 5, bark[4]], [-6, 5, bark[3]], [-4, 4, wood[1][1]], [-4, 5, wood[1][1]], [1, 6, LENT[0]], [2, 6, LENT[0]], [1, 7, LENT[0]]]);   // la corteza se despega como papel
    if (shape === 'pine') at([[-3, 3, RESIN[2]], [-3, 4, RESIN[1]], [-3, 5, RESIN[1]], [1, 4, RESIN[2]], [1, 5, RESIN[1]], [1, 6, RESIN[1]], [1, 7, RESIN[0]], [4, 3, RESIN[1]], [4, 4, RESIN[0]]]);   // resina que chorrea del corte
    if (shape === 'cherry') at([[2, 5, RESIN[2]], [2, 6, RESIN[1]], [3, 6, RESIN[0]]]);                                              // la goma del cerezo
    if (shape === 'acacia') at([[-6, 3, bark[4]], [-7, 2, bark[4]], [6, 5, bark[3]], [7, 4, bark[4]]]);
    if (shape === 'olive') at([[-3, -1, W.olive[1][0]], [-4, 0, W.olive[1][0]], [3, -1, W.olive[1][0]], [4, 0, W.olive[1][1]]]);
    if (shape === 'ceiba') for (const [x, y] of [[-6, 6], [-2, 6], [6, 6], [-4, 9], [-9, 9], [8, 9]]) at([[x, y, bark[4]], [x + 1, y, bark[2]], [x, y + 1, bark[1]], [x + 1, y + 1, bark[0]]]);   // aguijones como conos
    if (shape === 'baobab') for (const [a, r] of [[0.4, 0.8], [2.2, 0.7], [3.9, 0.75], [5.3, 0.6]]) for (let t = 0.15; t < r; t += 0.08) p.put(Math.round(cx + Math.cos(a) * F.rx * t), Math.round(cy + Math.sin(a) * F.ry * t), W.baobab[1][0]);   // se raja desde el medio al perder el agua
    if (F.hair) for (let x = -6; x <= 6; x++) { const y = foot - Y + (Math.abs(x) > 4 ? 0 : -1); if (nz(x, 1, 7) < 0.75) at([[x, y, FIBER[x < 0 ? 1 : 0]]]); if (nz(x, 2, 7) < 0.4) at([[x, y - 1, FIBER[1]]]); }   // la mata de raicitas
    if (shape === 'date') for (const [x, y] of [[-6, 2], [-6, 5], [5, 3], [5, 6]]) at([[x, y, bark[4]], [x, y + 1, bark[2]], [x + (x < 0 ? -1 : 1), y, bark[3]]]);   // las bases de las hojas cortadas
    if (shape === 'fern') at([[5, 7, LEAFY[1]], [6, 6, LEAFY[1]], [6, 5, LEAFY[2]], [6, 4, LEAFY[2]], [7, 3, LEAFY[3]], [8, 3, LEAFY[3]], [9, 4, LEAFY[2]], [8, 5, LEAFY[2]], [8, 4, LEAFY[0]]]);   // una hoja nueva, enroscada
    if (shape === 'banana') { at([[-5, 2, FIBER[1]], [-6, 3, FIBER[1]], [-6, 4, FIBER[0]], [-7, 5, FIBER[1]], [-7, 6, FIBER[0]], [5, 2, FIBER[2]], [5, 3, FIBER[1]], [6, 4, FIBER[0]]]); for (let q = 0; q < 8; q++) at([[9, 6 - q, LEAFY[q < 3 ? 1 : 2]], [10 + (q > 4 ? 1 : 0), 6 - q, LEAFY[3]], ...(q > 3 && q < 7 ? [[8, 6 - q, LEAFY[2]]] : [])]); }   // vainas secas que cuelgan, y el hijo que sale al lado
    if (!snow) for (const [dx, h] of F.shoots ?? []) shoot(X + dx, foot - 1, h, F.silver ? SILVER : LEAFY);   // rebrotes del pie
  }
  if (snow) {                                                              // un montoncito de nieve en una punta del corte y las raíces. El borde de corteza queda a la vista: tapado del todo, sobre el suelo nevado se confundía con el fondo y el tocón parecía de vidrio
    const S = new Set(top.map(q => q[0] * 100 + q[1])), col = {}; for (const [x, y] of top) if (!S.has(x * 100 + y - 1)) (col[x] ??= []).push(y);
    for (const x in col) for (const y of col[x]) { let t = 0; while (S.has(x * 100 + y + t)) t++; const x0 = cx - (F?.rx ?? 0) * 0.35, u = Math.abs(+x + 0.5 - x0) / ((F?.rx ?? 8) * 0.62), n = u < 1 ? Math.round(t * 0.5 * Math.sqrt(1 - u * u)) : 0; if (!S.has((+x - 1) * 100 + y + 1) || !S.has((+x + 1) * 100 + y + 1)) continue; for (let q = 1; q <= n; q++) p.put(+x, y + q, SNOW[q === n ? 2 : 4]); }
    for (let x = 0; x < p.w; x++) if (Math.abs(x - cx) > (F?.rx ?? 8) + 1 && nz(x >> 1, 5, 4) < 0.6) for (let y = 6; y < foot + 1; y++) if ((p.at(x, y) >>> 24) === 255) { p.put(x, y, SNOW[x > cx ? 3 : 4]); break; }
    return p;
  }
  const C = F?.cut === 'sheaths' ? SHEATH : F?.cut ? FIBER : wood[(F?.heart ?? 1) > 0.6 ? 1 : 0], m = p.w / 2 - 12; for (const [a, b, n] of [[m + 3, foot + 1, 2], [p.w - m - 7, foot + 1, 1]]) for (let q = 0; q < n; q++) if (!p.at(a + q, b) || (p.at(a + q, b) >>> 24) < 255) p.put(a + q, b, C[2]);   // astillas, del color de su madera
  return p;
}
