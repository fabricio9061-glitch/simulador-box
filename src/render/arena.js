// El color de cada bando, en el suelo a los pies de los que pelean (world/arena.js). Va antes que los seres, así nadie queda tapado.
import { TILE } from './terrain-render.js?v=706';
import { HD_Z, pxOval } from './hd.js';
import { bodyNow } from './entity-render.js?v=706';
import { owns } from './pointed.js?v=706';
import { indoors } from '../world/indoors.js';
import { lifeStage } from '../entities/spawn.js';
import { BANDS as SIDES } from '../world/arena.js?v=706';

const FEET = 0.35;                                                         // los grandes se dibujan con los pies un poco más abajo que su punto
export function drawSides(ctx, w, grid, cam, vw, vh, alpha) {
  const t = TILE * cam.z, P = cam.z < HD_Z ? Math.max(1, t / 16) : t / 32;
  for (const f of grid.arena.list) {
    if (f.dead) continue;
    const c = f.c, q = c ? [c.rx ?? c.x, c.ry ?? c.y] : bodyNow(w, f.e, alpha); if (!q || (c ? c.aloft : w.get(f.e, 'Mover')?.aloft)) continue;
    const x = cam.x + q[0] * t, y = cam.y + (q[1] + (c ? 0 : FEET)) * t; if (x < -60 || y < -60 || x > vw + 60 || y > vh + 60) continue;
    owns(f.bug ? 'bug' : c ? 'critter' : 'e', c ?? f.e);
    if (f.ride) continue;                                                // está subida a otro
    const swim = f.how === 'swim', rx = Math.max(f.bug ? 0.1 : 0.2, f.a * (swim ? 0.8 : 0.95)) * t, ry = Math.max(f.bug ? 0.05 : 0.09, swim ? f.a * 0.62 : f.b * 0.8) * t; ctx.fillStyle = SIDES[f.side].color;   // el que nada apunta para cualquier lado: el redondel lo encierra
    const dot = f.bug || c?.k === 'pfish';   // a los chiquitos el redondel lleno los tapaba
    ctx.globalAlpha = f.flee || dot ? 0.12 : swim ? 0.16 : 0.32; pxOval(ctx, x, y, rx, ry, P); ctx.globalAlpha = f.flee ? 0.35 : dot ? 0.55 : 0.95; pxOval(ctx, x, y, rx, ry, P, false);
    if (f.bug && cam.z < HD_Z * 0.8) { ctx.fillStyle = '#241a14'; ctx.fillRect(Math.round(x - P / 2), Math.round(y - P / 2 - (c.z ?? 0) * t), P, P); }   // de lejos el insecto no se dibuja: un puntito
  }
  owns(null); ctx.globalAlpha = 1;
}

// El nombre que le puso quien juega, arriba de la cabeza, con el color de su bando o de su reino. HEAD: a cuántas casillas de su punto le llega la cabeza.
const HEAD = { camazotz: 2.6, socavon: 1.55, encono: 1.75, engendro: 1.75, lobizon: 1.15, aracne: 1.55, sobek: 1.7, kraken: 3, bigfoot: 1.05, coloso: 3.4, atomo: 3, orcspear: 0.95, elfglaive: 0.95, spear: 0.85, sword: 0.78, elephant: 1.1, moose: 0.8, whale: 0.9, orca: 0.7, shark: 0.45, eagle: 0.45, vulture: 0.45, heron: 0.55, owl: 0.4, parrot: 0.4, polar: 0.75, bear: 0.62, gorilla: 0.62, penguin: 0.55, jaguar: 0.55, deer: 0.52, lion: 0.48, monkey: 0.45, caiman: 0.4, seal: 0.4, anteater: 0.48, sloth: 0.41, cow: 0.36, cobra: 0.3, boar: 0.28, wolf: 0.28, crab: 0.24, chameleon: 0.24, lizard: 0.12, hedgehog: 0.24, scorpion: 0.24 };
const FONT = '600 12px Inter, system-ui, sans-serif', HIGH = 18, wide = new Map();
const SPOTS = [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, 2]];     // si se pisa con otro, prueba un poco al costado y después más arriba
// Los que se ven en la pantalla con nombre puesto: en una pelea, los que pelean; en el mundo, la gente a la que quien juega le cambió el nombre.
// Cada uno con su punto (el de la cabeza), su color y quién es. colorOf(e): el del reino de una persona.
const seats = new Map();                                                   // el lugar que tenía el cartel de cada persona
export function namesNow(w, grid, cam, vw, vh, alpha, colorOf) {
  const t = TILE * cam.z, out = [];
  const add = (o, q, high) => { const x = cam.x + q[0] * t, y = cam.y + (q[1] - high) * t - 5; if (x > -80 && y > -10 && x < vw + 80 && y < vh + 60) out.push({ ...o, x, y }); };
  if (grid.arena) for (const f of grid.arena.list) {
    if (!f.name || f.dead) continue;
    const c = f.c, q = c ? [c.rx ?? c.x, c.ry ?? c.y] : bodyNow(w, f.e, alpha);
    if (q && c?.rz && f.how === 'fly') q[1] -= c.rz;
    if (q) add({ e: f.e, c, name: f.name, dim: f.flee || f.gone, color: SIDES[f.side].color }, q, HEAD[f.unit] ?? (f.arm ? 0.7 : 0.24));
  } else for (const e of w.query('Person', 'Health')) {
    const P = w.get(e, 'Person'); if (!P.own || indoors(w, grid, e)) continue;
    const q = bodyNow(w, e, alpha); if (q) add({ e, name: P.name, color: colorOf(e) }, q, lifeStage(w, e) === 'young' ? 0.45 : 0.72);
  }
  if (!out.length) seats.clear();
  return out;
}
// first: el elegido. Va primero, así su nombre se ve siempre. Los demás, si están tan juntos que no hay lugar, esperan a que lo haya.
export function drawNames(ctx, list, first) {
  const put = [], L = list.sort((a, b) => (first(b) ? 1 : 0) - (first(a) ? 1 : 0) || a.e - b.e);
  ctx.save(); ctx.font = FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 1;
  for (const f of L) {
    const { x, y } = f;
    let W = wide.get(f.name); if (W == null) { if (wide.size > 600) wide.clear(); wide.set(f.name, W = Math.ceil(ctx.measureText(f.name).width) + 17); }
    const at = k => [Math.round(x - W / 2 + SPOTS[k][0] * Math.min(24, W * 0.4)), Math.round(y) - HIGH - SPOTS[k][1] * (HIGH + 2)];
    const free = k => { const [bx, by] = at(k); return put.every(p => bx >= p[0] + p[2] + 2 || bx + W + 2 <= p[0] || by >= p[1] + HIGH + 1 || by + HIGH + 1 <= p[1]); };
    let k = seats.get(f.e) ?? 0; if (k > 0 && free(0)) k = 0; else if (!free(k)) for (k = 0; k < SPOTS.length && !free(k); k++);   // se queda en el lugar que tenía mientras pueda: si no, saltaría
    if (k === SPOTS.length) { seats.delete(f.e); continue; } seats.set(f.e, k);
    const [bx, by] = at(k); put.push([bx, by, W]);
    if (SPOTS[k][1]) { ctx.globalAlpha = 0.8; ctx.fillStyle = f.color; ctx.fillRect(Math.round(x) - 1, by + HIGH, 2, Math.round(y) - by - HIGH + 3); }   // el que tuvo que subir lleva un hilo hasta su dueño
    f.at = [bx, by, W];
  }
  for (const f of L) {                                                     // los carteles, encima de los hilos
    if (!f.at) continue; const [bx, by, W] = f.at;
    ctx.globalAlpha = f.dim ? 0.65 : 1;
    ctx.fillStyle = 'rgba(20,29,24,.84)'; ctx.beginPath(); ctx.roundRect(bx, by, W, HIGH, 5); ctx.fill();
    if (first(f)) { ctx.strokeStyle = '#e7b35a'; ctx.beginPath(); ctx.roundRect(bx + 0.5, by + 0.5, W - 1, HIGH - 1, 5); ctx.stroke(); }
    ctx.fillStyle = f.color; ctx.fillRect(bx + 5, by + 4, 3, HIGH - 8);
    ctx.fillStyle = '#eef3e4'; ctx.fillText(f.name, bx + 12, by + HIGH / 2 + 0.5);
  }
  ctx.restore();
}
