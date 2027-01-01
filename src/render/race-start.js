// La primera obra de cada raza, a medio hacer (world/race-start.js): el mismo dibujo de la terminada, que va subiendo desde el suelo. La semilla de los elfos brota de verdad.
import { Art, M, dye, framed, made } from './build-kit.js?v=877';
import { neanderArt } from './neander-camp.js?v=877';
import { orcArt } from './orc-camp.js?v=877';
import { dwarfArt } from './dwarf-camp.js?v=877';
import { alienArt } from './alien-camp.js?v=877';
import { FIRST } from '../world/race-start.js?v=877';

const kept = new Map(), LEAF = dye('#5f9a4c');
// La semilla del árbol madre: un montoncito de tierra regada, dos hojitas, un tallo y un arbolito, antes de abrirse en el árbol de verdad.
function sprout(n) {
  const A = new Art(40, 46), h = [0, 5, 12, 20, 28][n] ?? 28, blob = (cx, cy, rx, ry) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / (rx + 0.3)) ** 2 + (y / (ry + 0.3)) ** 2 <= 1) A.put(cx + x, cy + y, LEAF, 3.4 - (x + y * 1.6) * 0.8 / ry + ((x * 5 + y * 3 + n) % 4 === 0 ? -0.8 : 0)); };
  for (let y = -3; y <= 3; y++) for (let x = -9; x <= 9; x++) if ((x / 9.4) ** 2 + (y / 3.4) ** 2 <= 1) A.put(20 + x, 41 + y, M.log, 2 - y * 0.35 - x * 0.05 + ((x * 3 + y * 7) % 5 === 0 ? 0.7 : 0));
  if (!n) A.box(19, 38, 3, 2, M.rope, 5);
  for (let k = 0; k < h; k++) { const w = n > 3 && k < 10 ? 3 : n > 2 && k < 12 ? 2 : 1; for (let j = 0; j < w; j++) A.put(20 - (w > 2) + j + (k > h * 0.6 && n === 2), 40 - k, n > 2 ? M.log : M.moss, 4 - j); }
  const top = 40 - h; if (n === 1) { blob(17, top, 2, 1); blob(23, top, 2, 1); } if (n === 2) { blob(17, top + 5, 3, 1); blob(24, top + 3, 3, 1); blob(21, top, 2, 2); }
  if (n === 3) { blob(16, top + 6, 4, 3); blob(24, top + 5, 4, 3); blob(20, top + 1, 5, 4); } if (n > 3) { blob(13, top + 9, 6, 4); blob(27, top + 8, 6, 4); blob(20, top + 3, 8, 6); }
  return A.done(0);
}

function art(race, n) {
  const key = race + n; if (kept.has(key)) return kept.get(key); const k = n / FIRST[race].parts; let c;
  if (race === 'elf') c = sprout(n);
  else {
    const a = race === 'neander' ? neanderArt({ hearth: true }) : race === 'orc' ? orcArt({ totem: true }) : race === 'dwarf' ? dwarfArt({ gate: true, depth: 1 }) : alienArt({ capsule: true }), W = a.width, H = a.height, d = a.getContext('2d').getImageData(0, 0, W, H).data;
    let y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { y0 = Math.min(y0, y); y1 = y; break; }
    const cut = Math.round(y1 - (y1 - y0) * (0.12 + 0.83 * k)); c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(a, 0, cut, W, H - cut, 0, cut, W, H - cut);
  }
  kept.set(key, c); return c;
}
export const riseIcon = race => framed(art(race, Math.ceil(FIRST[race].parts * 0.6)));
const AT = { neander: [59, 66, 24], orc: [87, 88, 16], dwarf: [55, 66, 30], elf: [20, 41, 9], alien: [49, 66, 17] };   // el centro de cada lienzo, y el ancho de la sombra
export function drawRise(ctx, x, y, t, R, sel) {
  const S = t / 32, f = framed(art(R.race, R.n), sel), [cx, cy, r] = AT[R.race], y0 = y + 0.35 * t;
  ctx.fillStyle = 'rgba(40,46,92,0.2)'; ctx.beginPath(); ctx.ellipse(x + 5 * S, y0 + 4 * S, r * S, r * 0.4 * S, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(f, x - (cx + 1) * S, y0 - (cy + 1) * S, f.width * S, f.height * S);
}

// La carga recién llegada, en el suelo (world/arrival-kit.js): un bulto atado, y al lado lo que se reconoce de cada uno.
const CLOTH = { neander: dye('#8a6242'), human: dye('#c8a878'), orc: dye('#8e5c3c'), dwarf: dye('#6f7684'), elf: dye('#6a8f58'), alien: dye('#8c86b8') }, ORB = dye('#6fd0e0'), BONE = dye('#e6dcc0'), RED = dye('#c45a4a');
const pack = race => made(`FARDO|${race}`, () => {
  const A = new Art(26, 22), C = CLOTH[race]; for (let y = -7; y <= 6; y++) for (let x = -9; x <= 9; x++) { const d = (x / 9.4) ** 2 + (y / (y < 0 ? 7.2 : 6.4)) ** 2; if (d <= 1) A.put(11 + x, 13 + y, C, 3.6 - x * 0.12 - y * 0.16 + ((x * 3 + y * 5) % 7 === 0 ? -0.7 : 0)); }   // el bulto
  for (const x of [6, 15]) for (let y = 7; y <= 19; y++) if (A.has(x, y)) A.put(x, y, M.rope, 4 - (y - 7) * 0.18); for (let x = 3; x <= 19; x++) if (A.has(x, 12)) A.put(x, 12, M.rope, 4 - (x - 3) * 0.1); A.box(9, 4, 4, 3, C, 4); A.box(9, 6, 4, 1, M.rope, 3);   // las sogas y el nudo
  if (race === 'human') { A.line(20, 19, 23, 8, M.log, 4, 1, 1); A.box(21, 7, 4, 4, M.stone, 4); A.box(24, 7, 1, 4, M.stone, 5); }   // el hacha
  if (race === 'dwarf') { A.line(20, 19, 22, 7, M.log, 4, 1, 1); for (let x = -3; x <= 3; x++) A.put(22 + x, 6 + Math.round(x * x / 5), M.stone, 4 - x * 0.2); }   // el pico
  if (race === 'neander') { A.line(18, 20, 23, 4, M.log, 4, 1, 1); A.box(22, 1, 2, 4, M.stone, 5); A.box(23, 2, 1, 3, M.stone, 3); for (const y of [16, 18]) A.box(0, y, 8, 2, M.bark, y === 16 ? 4 : 2.6); }   // la lanza de piedra y la leña
  if (race === 'orc') { A.line(18, 20, 24, 3, M.log, 4, 1, 1); A.box(23, 1, 2, 3, BONE, 5); A.box(1, 16, 7, 3, C, 4.6); A.box(1, 17, 7, 1, RED, 3); }   // la lanza y un cuero enrollado
  if (race === 'elf' || race === 'alien') { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) A.put(20 + x, 16 + y, ORB, x + y < -3 ? 5 : 3.4 - (x + y) * 0.18); }   // el agua
  if (race === 'elf') { A.box(18, 11, 4, 1, M.log, 3); A.box(10, 2, 1, 3, M.moss, 4); A.box(11, 1, 2, 2, M.moss, 5); }
  return A.done(0);
});
export const packIcon = race => framed(pack(race));
export function drawPack(ctx, x, y, t, race, side, sel) { const S = t / 20, f = framed(pack(race), sel); ctx.drawImage(f, x - (side ? 27 : 13) * S, y - 13 * S, f.width * S, f.height * S); }
