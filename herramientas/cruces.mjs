// Dos o tres botes que se cruzan en mar abierto, sin abrir el juego: que no se encimen ni queden trabados (dodge, en src/world/fishing.js). node herramientas/cruces.mjs [cuántos]
import { boatSystem } from '../src/world/fishing.js'; import { B } from '../src/world/biomes.js';
const N = +(process.argv[2] ?? 400), W = 80, bio = new Uint8Array(W * W).fill(B.ocean), grid = { w: W, h: W, map: { bio }, built: new Uint8Array(W * W), inside: (x, y) => x >= 0 && y >= 0 && x < W && y < W };
let malos = 0, largo = 0, trabados = 0; const R = n => Math.round((Math.random() - 0.5) * n);
for (let t = 0; t < N; t++) {
  const E = [], w = { query: () => E.map((_, i) => i), get: (i, k) => E[i][k], has: () => false }, k = t % 4 === 3 ? 3 : 2;
  const pone = (a, c) => { const path = []; let [x, y] = a; while (x !== c[0] || y !== c[1]) { x += Math.sign(c[0] - x); y += Math.sign(c[1] - y); path.push([x, y]); } E.push({ a, c, Position: { x: a[0] + 0.5, y: a[1] + 0.5, face: 1 }, Boat: { kind: 'umiak', berth: true, hull: 'wood', war: !!(t % 2), rowers: 1 + t % 3, path } }); };
  for (let q = 0; q < k; q++) { const g = Math.random() * 6.283, c = [40 + Math.round(Math.cos(g) * 18), 40 + Math.round(Math.sin(g) * 18)]; if (q === 1 && t % 5 === 0) pone(E[0].c, E[0].a); else pone(c, [80 - c[0] + R(4), 80 - c[1] + R(4)]); }
  let i = 0, n = 0; for (; i < 3000 && E.some(e => e.Boat.path.length); i++) { boatSystem(w, grid); for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) { const P = E[a].Position, Q = E[b].Position; if (i > 60 && E[a].Boat.path.length && E[b].Boat.path.length && Math.abs(P.x - Q.x) < 1.6 && Math.abs(P.y - Q.y) < 0.6) n++; } }
  largo = Math.max(largo, i); if (i >= 3000) trabados++; if (n > 3) malos++;
}
console.log(`${N} cruces: ${malos} encimados, ${trabados} trabados, el más largo ${largo} pasos (solo, unos 900)`); process.exit(malos + trabados ? 1 : 0);
