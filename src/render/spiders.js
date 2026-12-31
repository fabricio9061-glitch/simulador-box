// Las telas de araña y lo que hay en ellas: la dueña, el macho que la corteja, las crías amontonadas, la bolsa de huevos y las presas
// envueltas (world/spiders.js). Van en el orden de quienes caminan, para que el que pasa adelante las tape. La araña que anda por el suelo o
// vuela con su hilo la dibuja insects.js, con spiderBody. La tela está a 32 píxeles por casilla, como los demás insectos.
import { hourOf } from '../core/calendar.js?v=851';
import { owns } from './pointed.js?v=851';
import { TILE } from './terrain-render.js?v=851';
import { outlined } from './sprites.js';
import { hash } from '../core/rng.js';
import { spiderFrame, sacFrame, packetFrame } from './bug-frames.js?v=851';
import { bulk } from '../world/spiders.js';

const PICK = '#f2c94c', P = 32;
const ON = new Set(['hub', 'nook', 'spin', 'run', 'wrap', 'eat', 'lay', 'guard', 'mate', 'court', 'duel', 'ball', 'drop']);
const home = b => (b.s === 'court' || b.s === 'duel' ? b.cw : b.web);
let have = new Set();
// ¿La dibuja su tela?
export const withWeb = b => b.k === 'spider' && b.net == null && ON.has(b.s) && have.has(home(b));
// Quiénes hay en cada tela: se reparten una vez por cuadro. Recorrer los mil bichos de la isla para cada tela a la vista tardaba.
let homes = new Map(), homesAt = -1, homesOf = null;
function living(grid, q, now) {
  if (homesAt !== now || homesOf !== grid) {
    homes = new Map(); homesAt = now; homesOf = grid;
    for (const b of grid.bugs ?? []) {
      if (b.gone) continue;
      const id = b.wrap && b.net != null ? b.net : withWeb(b) ? home(b) : null; if (id == null) continue;
      const l = homes.get(id); if (l) l.push(b); else homes.set(id, [b]);
    }
  }
  return homes.get(q.id) ?? [];
}
export function webItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z; have = new Set();
  for (const q of grid.webs ?? []) {
    if (q.gone) continue;
    const x = cam.x + q.x * t, y = cam.y + q.y * t; have.add(q.id);
    if (x > -2 * t && y > -t && x < vw + 2 * t && y < vh + 2 * t) list.push({ web: q, x: q.x, y: q.ty + 0.9 });
  }
}

// ---- los hilos ----
const kept = new Map();
// Un lienzo de 2,6 x 1,5 casillas con el centro de la tela en (CX, CY). part: 0 a 24, cuánto lleva tejido; torn: 0 a 6, cuánto está rota.
const CX = 42, CY = 26, CW = 84, CH = 50;
function threads(q, part, torn, pick) {
  const key = `${q.id}|${part}|${torn}|${pick ? 1 : 0}`; let c = kept.get(key); if (c) return c;
  if (kept.size > 240) kept.clear();
  c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), h = (a, b) => hash(a, b, q.id + 31);
  const line = (x0, y0, x1, y1, a, col = '238,244,252') => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); g.fillStyle = `rgba(${col},${a})`; g.clearRect(x, y, 1, 1); g.fillRect(x, y, 1, 1); } };
  const R = q.r * P, N = 13, at = Array.from({ length: N }, (_, k) => { const a = (k + (h(k, 1) - 0.5) * 0.35) / N * Math.PI * 2; return [a, R * (0.93 + h(k, 2) * 0.14)]; }), pt = (k, f) => { const [a, r] = at[(k + N) % N]; return [CX + Math.cos(a) * r * f, CY + Math.sin(a) * r * f]; };
  const p = part / 24, col = pick ? '242,201,76' : undefined;
  q.ties.forEach(([x, z], k) => {                                         // los hilos que la sostienen, hasta el tronco o la mata, con el borde que los une
    if (p * 24 < k) return;
    const X = CX + (x - q.x) * P, Y = CY - (z - q.z) * P, a = Math.atan2(Y - CY, X - CX); let bi = 0, bd = 9; at.forEach(([b], j) => { const d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (d < bd) { bd = d; bi = j; } });
    line(X, Y, ...pt(bi, 1), 0.5, col);
  });
  const rays = Math.min(N, Math.floor((p - 0.08) / 0.27 * N));
  for (let k = 0; k < rays; k++) if (h(k, 7) > torn / 9) { const q0 = pt(k, 0), q1 = pt(k, 1); line(...q0, ...q1, 0.36, col); }
  if (p > 0.3) for (let k = 0; k < N; k++) if (h(k, 5) > torn / 8) line(...pt(k, 1), ...pt(k + 1, 1), 0.46, col);
  const turns = Math.max(3, Math.round(R / 2.3)), done = Math.floor((p - 0.35) / 0.65 * turns * N);
  for (let j = 0; j < done; j++) {                                       // la espiral pegajosa, de afuera hacia el centro
    const k = j % N, f = 0.92 - 0.72 * j / (turns * N), f2 = 0.92 - 0.72 * (j + 1) / (turns * N);
    if (h(Math.floor(k / 2), Math.floor(j / N / 2) + 20) < torn / 7) continue;
    const [x0, y0] = pt(k, f), [x1, y1] = pt(k + 1, f2); line(x0, y0, x1, y1, y0 + y1 < 2 * CY ? 0.44 : 0.3, col);
  }
  if (p > 0.35) { g.fillStyle = `rgba(${col ?? '250,252,255'},0.6)`; g.fillRect(CX - 1, CY - 1, 2, 2); }
  kept.set(key, c); return c;
}
// Las gotas de rocío del amanecer, sobre los hilos.
function dew(ctx, q, x, y, s, now) {
  for (let k = 0; k < 16; k++) { const a = hash(k, 3, q.id) * 6.283, r = Math.sqrt(hash(k, 4, q.id)) * q.r * P * 0.95, tw = Math.sin(now / 500 + k * 2.1); ctx.fillStyle = tw > 0.7 ? '#ffffff' : 'rgba(206,230,246,0.75)'; ctx.fillRect(Math.round(x + Math.cos(a) * r * s), Math.round(y + Math.sin(a) * r * s), Math.ceil(s), Math.ceil(s)); }
}

// ---- las arañas ----
// Una araña con el centro del cuerpo en (x, y). u: píxel de pantalla de un insecto; up: colgada cabeza abajo; si no, de costado, caminando.
export function spiderBody(ctx, b, x, y, u, now, hang, pick = false) {
  const g = b.g ?? 1, step = b._d != null ? Math.floor(b._d / 0.05) % 2 : 0, s = u * (0.32 + 0.42 * bulk(b));
  if (g < 0.15) {                                                         // recién nacida: un puntito amarillo con una mancha negra
    const e = Math.max(1, u * 0.7), X = Math.round(x), Y = Math.round(y);
    if (pick) { ctx.fillStyle = PICK; ctx.fillRect(X - 2 * e, Y - 2 * e, 5 * e, 5 * e); }
    ctx.fillStyle = 'rgba(70,46,22,0.6)'; ctx.fillRect(X - e, Y + (step ? 0 : e), 3 * e, e * 0.6);
    ctx.fillStyle = '#e8b63c'; ctx.fillRect(X, Y, Math.ceil(e * 1.4), Math.ceil(e * 1.4)); ctx.fillStyle = '#3a2618'; ctx.fillRect(X, Y, Math.ceil(e * 0.7), Math.ceil(e * 0.7)); return;
  }
  const img0 = spiderFrame(b.c ?? 0, step, b.sex === 'M' && g >= 1 ? 'M' : 'F', !hang), img = pick ? outlined(img0, PICK) : img0;
  const put = i => ctx.drawImage(i, Math.round(-i.width * s / 2), Math.round(-i.height * s / 2), Math.ceil(i.width * s), Math.ceil(i.height * s));
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (!hang && b.face < 0) ctx.scale(-1, 1); if (hang && b.s === 'run') ctx.rotate(b.dirx > 0.5 ? -1.2 : b.dirx < -0.5 ? 1.2 : b.dirz < 0 ? Math.PI : 0);
  put(img); if (pick) put(img0); ctx.restore();
}
function smooth(b, now) {
  const dt = Math.min(200, now - (b._ms ?? now)), k = 1 - Math.exp(-dt / 70); b._ms = now;
  if (b.rx == null || Math.abs(b.rx - b.x) > 2 || Math.abs(b.ry - b.y) > 2) { b.rx = b.x; b.ry = b.y; b.rz = b.z; }
  const x = b.rx, z = b.rz; b.rx += (b.x - b.rx) * k; b.ry += (b.y - b.ry) * k; b.rz += (b.z - b.rz) * k; b._d = (b._d ?? 0) + Math.hypot(b.rx - x, b.rz - z);
}
export function drawWeb(ctx, cam, grid, q, now, picked) {
  const t = TILE * cam.z, u = t / P, tick = grid.tickNow ?? 0, x = cam.x + q.x * t, y = cam.y + (q.y - q.z) * t, jig = (q.shake ?? 0) > tick ? Math.round(Math.sin(now / 28)) * u * 0.6 : 0;
  if (q.built > 0) {
    const part = Math.floor(q.built * 24), torn = Math.round(q.tear * 6), pick = picked?.k === 'web' && picked.o === q;
    ctx.drawImage(threads(q, part, torn, pick), Math.round(x - CX * u + jig), Math.round(y - CY * u), Math.ceil(CW * u), Math.ceil(CH * u));
    const hour = hourOf(tick); if (q.built >= 1 && hour > 5 && hour < 8.5) dew(ctx, q, x + jig, y, u, now);
  }
  const stamp = (img, dx, dz, s) => ctx.drawImage(img, Math.round(x + dx * t - img.width * s / 2 + jig), Math.round(y - dz * t - img.height * s / 2), Math.ceil(img.width * s), Math.ceil(img.height * s));
  for (const p of q.prey) stamp(packetFrame(p.k === 'hopper' || p.k === 'cricket' || p.k === 'butterfly' || p.k === 'dragonfly' || p.k === 'spider'), p.dx, p.dz, u * 0.8);
  if (q.sac && q.built < 0.3) for (let k = 0; k < 7; k++) {               // sin tela, la bolsa sigue agarrada con unas hebras
    const a = k * 0.9 + q.id, X = x + q.sac.dx * t, Y = y - q.sac.dz * t; ctx.fillStyle = 'rgba(238,244,252,0.6)';
    for (let r = 3; r < 7 + k % 3; r++) ctx.fillRect(Math.round(X + Math.cos(a) * r * u), Math.round(Y + Math.sin(a) * r * u), Math.ceil(u), Math.ceil(u));
  }
  if (q.sac) stamp(sacFrame(), q.sac.dx, q.sac.dz, u * 0.95);
  for (const b of living(grid, q, now)) {
    owns('bug', b);
    if (b.wrap && b.net === q.id) { stamp(packetFrame(b.k !== 'fly'), b.x - q.x, b.z - q.z, u * 0.8); continue; }
    if (!withWeb(b) || home(b) !== q.id) continue;
    smooth(b, now); const bx = cam.x + b.rx * t + jig, by = cam.y + (b.ry - b.rz) * t;
    if (b.s === 'drop') { ctx.fillStyle = 'rgba(238,244,252,0.5)'; ctx.fillRect(Math.round(bx), Math.round(y), Math.max(1, Math.round(u * 0.6)), Math.max(0, Math.round(by - y))); }
    spiderBody(ctx, b, bx, by, u, now, true, picked?.k === 'bug' && picked.o === b);
  }
  owns(null);
}
