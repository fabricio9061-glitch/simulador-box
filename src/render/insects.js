// Dibujo de panales e insectos (las flores, en flowers.js; los hormigueros son parte del suelo, en diggings.js), a la misma escala de píxel que el resto del arte (16 píxeles por casilla).
// Los insectos se ven solo de cerca.
import { DUNG_LOW, dungScale } from '../world/dung-room.js';
import { applyWrithe, blush, fitOf, writheAt } from './writhe.js?v=924';
import { toxLook, zombieLook } from '../world/mad.js';
import { marked, markOf } from './marks.js?v=924';
import { biteOfC, smallBite } from './zombie-acts.js?v=924';
import { drawBugBirth } from './tiny-art.js?v=924';
import { tinyStage } from '../world/tiny-birth.js';
import { isTall } from '../world/flower-room.js';
import { owns } from './pointed.js?v=924';
import { TILE } from './terrain-render.js?v=924';
import { HD_Z } from './hd.js';
import { outlined } from './sprites.js';
import { mound, buried } from '../world/toritos.js';
import { wormIn, casts } from '../world/worms.js';
import { beeFrame, flyFrame, wetFlyFrame, wetAntFrame, wetTermiteFrame, queenFrame, butterflyFrame, hopperFrame, cricketFrame, sunkFrame, wetBeeFrame, wetCaterpillarFrame, grubFrame, wrigglerFrame, wrigglerPupaFrame, deepFrame, mosquitoFrame, mosquitoRaftFrame, dungFrame, grubPupaFrame, flyEggFrame, beetleFrame, beetleFlyFrame, beetleGrubFrame, beetleHoleFrame, dragonFrame, nymphFrame, isocaFrame, toritoFrame } from './bug-frames.js?v=924';
import { depthAt } from './water.js?v=924';
import { withWeb, spiderBody } from './spiders.js?v=924';
import { termiteBody } from './termites.js';
import { onWall } from '../world/termites.js';
import { FLOWERS, BUTTERFLIES, HIVE_AT, bloomOf } from '../world/insects.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Panal lleno de miel: una gota que cae de la boca (el panal ya viene dibujado en su árbol). x0, y0: esquina del árbol; sx, sy: escala.
export function drawHoneyDrip(ctx, h, shape, x0, y0, sx, sy, timeMs) {
  if (h.honey < 12) return;
  const [a, b] = HIVE_AT[shape] ?? HIVE_AT.oak, ph = (timeMs / 1400 + h.x * 0.37) % 1;
  ctx.fillStyle = '#f2b632';
  ctx.fillRect(x0 + (a + 0.25) * sx, y0 + (b + 9 + ph * 3) * sy, Math.max(1, sx * 0.6), Math.max(1, sy * (0.6 + ph)));
}
const CRUMB = { carcass: '#c04a3a', berries: '#e0405a', nectar: '#f6dc80', seeds: '#e0c890' };

// De media distancia (árboles en la capa de lejos): un puntito ámbar donde hay un panal.
export function drawHivesFar(ctx, grid, cam) {
  if (!grid.hives || cam.z < 1.3 || cam.z >= HD_Z) return;
  const t = TILE * cam.z, u = Math.max(1, t * 0.18);
  ctx.fillStyle = '#e0a030';
  for (const h of grid.hives) if (!h.kept) ctx.fillRect(Math.round(cam.x + (h.x + 0.62) * t), Math.round(cam.y + (h.y + 0.5) * t), Math.ceil(u), Math.ceil(u * 1.4));
}

// Insectos: de cerca. Se mueven de a ticks; el dibujo los suaviza para que el vuelo no salte.
// layer 'ground': los que van por el suelo (hormigas, saltamontes, mariposas posadas), antes que árboles y animales, que los tapan.
// layer 'air': los que vuelan, encima de todo.
const lastMs = { ground: 0, air: 0 };
const onMeat = b => b.k === 'maggot' && !b.wet && b.s === 'crawl' && b.home?.t === 'carcass';   // encima del cuerpo: va después de dibujarlo
const beetleOn = (b, grid) => b.k === 'beetle' && b.z <= 0.08 && (b.s === 'hunt' || b.s === 'eat' || b.s === 'walk' || b.s === 'rest' || b.s === 'play') && (grid.beetleNose?.list ?? []).some(p => Math.abs(p.x - b.x) < 0.9 && Math.abs(p.y - b.y) < 0.6);   // el escarabajo que camina por el cadáver
const onGround = (b, grid) => (b.k === 'beetle' && (b.z ?? 0) <= 0.08 && !beetleOn(b, grid)) || b.k === 'isoca' || b.k === 'worm' || b.k === 'wriggler' || (b.k === 'torito' && b.s !== 'fly') || b.s === 'float' || b.k === 'nymph' || (b.k === 'dragonfly' && (b.s === 'sit' || b.s === 'rest' || b.s === 'dry')) || (b.k === 'spider' && (b.z ?? 0) < 0.1) || ((b.k === 'maggot' && !onMeat(b)) || (b.k === 'ant' || b.k === 'termite') && b.s !== 'wing') || b.k === 'hopper' || b.k === 'cricket' || b.k === 'caterpillar' || (b.k === 'butterfly' && b.s === 'sit' && !isTall(grid.flower?.[b.f]));   // la posada en un girasol va encima: el girasol se dibuja con los árboles
// Orugas: de qué colores según la mariposa que van a ser (monarca, blanca de la col, azul, ...).
const LARVA = [['#f2e8c8', '#1a1a1a', '#f2c230'], ['#8cc850', '#5a9a30', '#f2e070'], ['#7ab0a0', '#4a7a6a', '#e8f2ff'], ['#c8a060', '#8a6a3a', '#f2e8c8']];
// pick: el insecto elegido por el jugador, que se dibuja con un borde amarillo alrededor (como todas las criaturas).
const PICK = '#f2c94c', AROUND = [[-1, 0], [1, 0], [0, -1], [0, 1]];
// Las que viven en el agua, pegadas a la orilla: la casilla es de agua, pero el barro dibujado entra un poco. Se las corre de a poco hasta que entran enteras.
const inward = new WeakMap(), ROOM = 0.24;
function offBank(b, k) {
  let q = inward.get(b); if (!q) inward.set(b, q = [0, 0, false]);
  const d = depthAt(b.rx, b.ry); let x = 0, y = 0;
  if (d < ROOM) { let best = d; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 4, r = i < 8 ? 0.3 : 0.6, m = depthAt(b.rx + Math.cos(a) * r, b.ry + Math.sin(a) * r); if (m > best + 0.03 && best < ROOM) { best = m; x = Math.cos(a) * r; y = Math.sin(a) * r; } } }
  if (!q[2]) { q[0] = x; q[1] = y; q[2] = true; } else { q[0] += (x - q[0]) * k; q[1] += (y - q[1]) * k; }
  return q;
}
const frac = v => v - Math.floor(v), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// Lo que el cuerpo necesita saber de cómo se movió de verdad: lo que caminó (las patas pisan según eso), cómo sube o baja
// (para inclinar el cuerpo en el salto) y si las patas están estiradas (en el aire) o recogidas (con un resorte al caer).
function gait(b, dt) {
  const x = b.rx ?? b.x, y = b.ry ?? b.y, z = b.rz ?? b.z ?? 0;
  if (b._px == null) { b._px = x; b._py = y; b._pz = z; b._d = 0; }
  const d = Math.hypot(x - b._px, y - b._py);
  if (d < 2) b._d += d;
  b._vz = dt > 0 ? (z - b._pz) / (dt / 1000) * 0.1 : 0;
  const air = z > 0.02;
  b._ext = air ? 1 : Math.max(0, (b._ext ?? 0) - dt / 300);
  b._px = x; b._py = y; b._pz = z;
}
// Dónde va ahora un insecto que ya se dibujó: sigue yendo de a poco hacia su lugar, igual que cuando le toque dibujarse de nuevo (relay.js).
export function bugNow(b, now) {
  if (b.rx == null) return b.k === 'ant' && b.s !== 'wing' ? [b.x, b.y - (b.z ?? 0)] : null;
  const k = 1 - Math.exp(-Math.min(200, Math.max(0, now - Math.max(lastMs.ground, lastMs.air))) / 70);
  return [b.rx + (b.x - b.rx) * k, b.ry + (b.y - b.ry) * k - (b.rz + (b.z - b.rz) * k)];
}
const molds = new Map();
function moldy(col, k) {                                                  // el mismo color, podrido
  if (col[0] !== '#' || col.length !== 7) return col;
  const key = col + (k > 0.5 ? 1 : 0); let c = molds.get(key); if (c) return c;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)), m = r * 0.3 + g * 0.5 + b * 0.2, f = k > 0.5 ? 0.85 : 0.4, mix = (a, z) => Math.round(Math.min(255, a + (z - a) * f)).toString(16).padStart(2, '0');
  c = `#${mix(r, m * 0.75 + 30)}${mix(g, m * 0.9 + 48)}${mix(b, m * 0.45 + 14)}`; molds.set(key, c); return c;
}
export function drawBugs(ctx, grid, cam, vw, vh, timeMs, dark, layer = 'air', pick = null) {
  const bugs = grid.bugs;
  if ((!bugs?.length && !grid.drift?.length && !grid.bugLife?.dung?.length) || cam.z < HD_Z * 0.8) { lastMs[layer] = timeMs; return; }
  const dt = Math.min(200, timeMs - lastMs[layer]); lastMs[layer] = timeMs;
  const k = 1 - Math.exp(-dt / 70), t = TILE * cam.z, S = t / 32, u = Math.max(1, Math.round(S));   // el mismo tamaño de píxel que los demás animales
  let zx = 0, zy = 0, za = 0;                                              // el zombie que muerde: cuánto se tira encima y se inclina (zombie-acts.js)
  const jab = b => { const v = grid.arena && b.hitAt != null ? (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0) - b.hitAt : 99; if (v > -3 && v < 4) zx = Math.cos(v / 4 * Math.PI / 2) * 3 * S * (b.face ?? 1); };   // peleando (world/arena.js): el envión
  const lunge = b => { const u = b.mad?.z ? biteOfC(b, (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0)) : null, z = u != null ? smallBite(b.k, u, 0.7) : null; zx = z ? z.dx * S * (b.face ?? (b.dir < 0 ? -1 : 1)) : 0; zy = z ? z.dy * S : 0; za = z ? z.tilt : 0; };
  let tox = null, fit = null;                                             // enfermo por el Mutágeno, o con su marca; fit: le dio un ataque y patalea panza arriba (writhe.js)
  let rot = 0, rotWho = null;                                            // el que está infectado o es zombie (world/zombie.js)
  let over = null, ox = 0, oy = 0;                                       // over: todo de un color (el borde amarillo), corrido ox, oy
  const R = (a, b, w, h, col) => { ctx.fillStyle = over ?? (rot ? moldy(col, rot) : tox ? blush(col, tox.tox) : col); ctx.fillRect(Math.round(a + ox + zx), Math.round(b + oy + zy), Math.ceil(w), Math.ceil(h)); };
  // un insecto en su lienzo (bug-frames.js): apoyado en (x, y), dado vuelta si mira a la izquierda, inclinado al saltar; elegido, con el borde amarillo
  const show = (img0, x, y, f = 1, s = S, a = 0) => {
    const img = over ? outlined(img0, PICK) : rot ? marked(img0, { rot }, rotWho, 0.3) : tox ? marked(img0, tox, rotWho, 0.3) : img0, m = over ? 1 : 0;
    ctx.save(); ctx.translate(Math.round(x + zx), Math.round(y + zy)); if (f < 0) ctx.scale(-1, 1); if (a || za) ctx.rotate(a + za); if (fit) applyWrithe(ctx, fit, img0.height * 0.8 * s, s);
    ctx.drawImage(img, Math.round(-(img0.width / 2 + m) * s), Math.round(-(img0.height + m) * s), Math.ceil(img.width * s), Math.ceil(img.height * s));
    ctx.restore();
  };
  if (layer === 'ground') for (const d of grid.bugLife?.dung ?? []) {      // la bosta: fresca es oscura y brilla; se aclara, se achica y se deshace (rot.js)
    const x = cam.x + d.x * t, y = cam.y + d.y * t; if (x > -30 && x < vw + 30 && y > -30 && y < vh + 30) show(dungFrame(d.big < 0.5 ? 0 : 1, d.m / d.big > 0.66 ? 0 : d.m / d.big > 0.3 ? 1 : 2), x, y + DUNG_LOW * t, d.id % 2 ? 1 : -1, S * dungScale(d.big));
  }
  for (const b of bugs) {
    if (b.k === 'bee' && b.s === 'in') { b.rx = null; continue; }
    if (b.wrap || (withWeb(b) && cam.z >= HD_Z)) continue;                 // la araña en su tela y lo que ya envolvió: con la tela (spiders.js)
    if ((onGround(b, grid) && !(grid.arena && b.z > 0.02)) !== (layer === 'ground')) continue;   // en una pelea, la que se le subió a otro va encima de él
    if (b.k === 'termite' && onWall(b)) { b.rx = null; gait(b, dt); continue; }   // la que trepa la torre se dibuja con la torre (termites.js)
    { const x = cam.x + b.x * t, y = cam.y + b.y * t; if (b !== pick && (x < -6 * t || y < -6 * t || x > vw + 6 * t || y > vh + 6 * t + (b.z ?? 0) * t)) { b.rx = b._px = null; continue; } }   // lejos de la vista no se calcula nada
    if (!(b.k === 'ant' && b.s !== 'wing')) {
      if (b.rx == null || Math.abs(b.rx - b.x) > 3 || Math.abs(b.ry - b.y) > 3) { b.rx = b.x; b.ry = b.y; b.rz = b.z; }
      else { b.rx += (b.x - b.rx) * k; b.ry += (b.y - b.ry) * k; b.rz += (b.z - b.rz) * k; }
    }
    gait(b, dt); owns('bug', b); rot = b.zv || b.mad?.z ? zombieLook(b).sev : 0; rotWho = b; tox = !rot && (b.tox || b.stain) ? markOf(b.k, null, 0, toxLook(b)) : null; lunge(b); jab(b);
    { const k = b.tox ? fitOf(b, (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0)) : null; fit = k == null ? null : writheAt(k, timeMs / 1000, b.ph ?? 0); if (fit) zx += fit.dx * S * 0.6; }
    if (b.k === 'spider') { strand(b); continue; }
    if (b === pick) {                                                     // elegido: primero la silueta en amarillo, corrida un píxel a cada lado
      over = PICK;
      if (b.k === 'caterpillar' || b.k === 'termite' || (b.k === 'ant' && b.s !== 'wing')) for (const [dx, dy] of AROUND) { ox = dx * u; oy = dy * u; one(b); }   // (los que se arman de a partes)
      else { one(b); over = null; continue; }
      over = null; ox = oy = 0;
    }
    one(b);
  }
  owns(null); rot = 0; tox = fit = null;
  for (const e of grid.bugLife?.flyEggs ?? []) {                          // los huevos: encima de la carne, o en la bosta y la fruta del suelo
    if (e.done || (e.home.t !== 'carcass') !== (layer === 'ground')) continue;
    const x = cam.x + e.x * t, y = cam.y + e.y * t; if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
    show(flyEggFrame(), x, y, 1, S * 0.6);
  }
  if (layer === 'ground') for (const e of grid.bugLife?.mosqEggs ?? []) { const x = cam.x + e.x * t, y = cam.y + e.y * t; if (x > -20 && x < vw + 20 && y > -20 && y < vh + 20) show(mosquitoRaftFrame(), x, y + Math.round(Math.sin(timeMs / 900 + e.x)) * 0.5 * S, 1, S * 0.6); }   // la balsita de huevos de mosquito
  if (layer === 'ground') {                                               // de las libélulas: los huevos en el agua y la piel vacía prendida a su tallo
    for (const e of grid.bugLife?.dfEggs ?? []) { const x = cam.x + e.x * t, y = cam.y + e.y * t; if (x > -20 && x < vw + 20 && y > -20 && y < vh + 20) for (let q = 0; q < 2 + e.n; q++) R(x + (q - e.n / 2) * 1.3 * S, y - (q % 2) * S, S, S, q % 2 ? '#e6ddb0' : '#c8bc84'); }
    for (const q of grid.bugLife?.skins ?? []) {
      const x = cam.x + q.x * t, y = cam.y + q.y * t; if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
      for (let j = 0; j < 14; j++) R(x + (j > 9 ? (j - 9) * 0.5 : 0) * S * q.f, y - (j + 1) * S, S, S, j % 4 === 1 ? '#8fb050' : '#64843c');
      if (!bugs.some(b => b.e === q.e && b.k === 'nymph')) { ctx.save(); ctx.globalAlpha *= 0.75; show(nymphFrame(0), x - S, y - 8 * S, 1, S * 0.6 * (q.sz ?? 1), -Math.PI / 2 * 0.9); ctx.restore(); }
    }
  }
  if (layer === 'ground') for (const d of grid.drift ?? []) if (!d.gone) wet(d, cam.x + d.x * t, cam.y + d.y * t);
  // en el agua: el cuerpo aplastado contra la superficie y las onditas que hace al patalear (las que sienten los peces)
  function wet(b, x, y) {
    if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) return;
    const left = b.dead ? 0 : 1 - Math.min(1, (b.wt ?? 0) / (b.k === 'ant' ? 1100 : b.k === 'termite' ? 9000 : 170)), T = timeMs / 1000 + (b.ph ?? 0), kick = !b.dead && b.k !== 'termite' && Math.sin(T * 2.3) > -0.3 - left * 0.5;
    if (!over && !b.dead) for (let q = 0; q < 2; q++) {
      const p = frac(T * 0.7 + q / 2), r = (3 + p * 9) * S, n = 8 + Math.round(p * 6);
      ctx.fillStyle = `rgba(214,238,248,${((1 - p) * (0.25 + left * 0.35)).toFixed(2)})`;
      for (let j = 0; j < n; j++) { const a = (j + 0.5) / n * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - S + Math.sin(a) * r * 0.5), Math.ceil(S), u); }
    }
    const bob = Math.round(Math.sin(T * 1.7)) * 0.5 * S, jig = kick ? Math.round(Math.sin(timeMs / 60)) * 0.5 * S : 0;
    ctx.save(); if (b.dead) ctx.globalAlpha *= Math.min(0.85, Math.max(0, (b.until - (grid.tickNow ?? 0)) / 100));
    const st = kick ? Math.floor(timeMs / (b.k === 'fly' || b.k === 'bee' ? 70 : 130)) % 2 : 0, [img, s] = soaked(b, st);
    show(img, x + jig, y + bob, b.face ?? 1, S * s);
    ctx.restore();
  }
  // cada uno mojado: [lienzo, tamaño]. Los de alas anchas quedan abiertos sobre la superficie; a los de patas solo les asoma el lomo
  function soaked(b, st) {
    const d = !!b.dead;
    if (b.k === 'bee') return [wetBeeFrame(st, d), 0.62];
    if (b.k === 'butterfly') { const B = BUTTERFLIES[b.c ?? 0]; return [d ? butterflyFrame(B, 3) : butterflyFrame(B, st ? 2 : 3), 0.9]; }
    if (b.k === 'dragonfly') return [dragonFrame(b.sex === 'F' ? 'F' : 'M', st ? 0 : 2), 0.85];
    if (b.k === 'hopper') return [sunkFrame('hop' + !!b.young + st, hopperFrame(!!b.young, st ? 2 : 0), 2, d), b.young ? 0.5 : 0.72];
    if (b.k === 'cricket') return [sunkFrame('cri' + st, cricketFrame(st ? 2 : 0, 0), 2, d), 0.62];
    if (b.k === 'beetle') return [sunkFrame('bee' + st, beetleFrame(st, false), 1, d), 0.75];
    if (b.k === 'torito') return [sunkFrame('tor' + b.sex + st, toritoFrame(b.sex, st), 1, d), 0.8];
    if (b.k === 'ant') return [wetAntFrame(st, d), b.role === 'queen' ? 0.62 : 0.45];
    if (b.k === 'termite') return [wetTermiteFrame(b.role === 'soldier', b.role === 'alate' || !b.a), 0.5];
    if (b.k === 'mosquito') return [mosquitoFrame(st, false), 0.6];
    if (b.k === 'caterpillar') return [wetCaterpillarFrame(LARVA[(b.c ?? 0) % LARVA.length], st), 0.75];
    return [wetFlyFrame(st, d), 0.8];
  }
  // larva de mosca: se arrastra a los empujones; la que cayó al agua flota retorciéndose
  function grub(b, x, y) {
    const g = b.g ?? 0, T = timeMs / 1000 + (b.ph ?? 0) * 3;
    if (b.s === 'pupa') show(grubPupaFrame(), x, y, b.face, S * 0.75); else show(grubFrame(Math.floor(T * (b.wet ? 6 : 2.5)) % 2, g > 0.45 ? 1 : 0), x, y - b.rz * t, b.face, S * (0.5 + 0.22 * g));
  }
  // bajo el agua: el cuerpo teñido y transparente (deepFrame) y unas rayitas de agua que le pasan por arriba, como al ajolote
  function hid(img, deep) { return over ? img : deepFrame(img, deep); }
  function wetHere(b) { return !!grid.lakeWet?.[Math.floor(b.y) * grid.w + Math.floor(b.x)] || depthAt(b.rx, b.ry) > 0.1; }
  function ripple(b, x, y, w) {
    if (over) return; const P = Math.max(1, Math.round(S * 0.8));
    for (let i = 0; i < 2; i++) { const v = frac(timeMs / 4600 + i / 2 + (b.ph ?? 0)), l = Math.round(Math.sin(v * Math.PI) * w / P); if (l < 1) continue; ctx.fillStyle = 'rgba(160,212,228,0.34)'; ctx.fillRect(Math.round(x + (v - 0.5) * w - l * P / 2), Math.round(y - (i ? 2.2 : 4.6) * S), l * P, P); }
  }
  // larva de mosquito: cuelga de la superficie por la cola y nada a los latigazos. La pupa, una coma con dos trompetitas; asustada, baja a los tumbos.
  // Solo la punta por donde respira toca la superficie: ahí se arruga el agua
  function wriggler(b, x, y) {
    const wet = wetHere(b); if (wet) { const q = offBank(b, k * 0.4); x += q[0] * t; y += q[1] * t; }
    const g = b.g ?? 0, T = timeMs / 1000 + (b.ph ?? 0) * 3, pupa = b.s === 'pupa', down = pupa ? b.t > 0 : b.s === 'dive', s = S * (pupa ? 0.62 : 0.36 + 0.28 * g), f = b.face ?? 1;
    const w = down ? 14 : b.s === 'swim' ? 7 : 0, fr = w ? [0, 1, 2, 1][Math.floor(T * w) % 4] : Math.sin(T * 0.9) > 0.85 ? 0 : 1, img = pupa ? wrigglerPupaFrame() : wrigglerFrame(fr), Y = pupa ? y + Math.round(Math.sin(T)) * 0.5 * S : y + 3 * S;
    show(wet ? hid(img, down ? 1 : b.s === 'swim' ? 0.5 : 0) : img, x, Y, f, s, pupa && down ? Math.sin(T * 12) * 0.7 : 0);
    if (wet) ripple(b, x, Y, 5 * s);
    if (wet && !over && !w && !down) { const P = Math.max(1, Math.round(s)), tx = Math.round(x + (pupa ? -1 : [-1, -3, 2][fr]) * s * f), ty = Math.round(Y - img.height * s), o = 1 + Math.round(1 + Math.sin(T * 1.6)); ctx.fillStyle = 'rgba(206,236,244,0.55)'; ctx.fillRect(tx - (o + 1) * P, ty, o * P, P); ctx.fillRect(tx + P, ty, o * P, P); }
  }
  // escarabajo en el suelo: las patas van según lo que caminó; enterrado, solo la tierra removida
  function beetle(b, x, y) {
    const st = Math.floor((b._d ?? 0) / 0.05) % 2;
    if (b.s === 'under' || b.s === 'pupa') return show(beetleHoleFrame(), x, y, 1, S * (b.young ? 0.6 : 0.75));
    if (b.young) return show(beetleGrubFrame(st), x, y, b.face, S * (0.45 + 0.35 * (b.g ?? 0)));
    show(beetleFrame(b.s === 'eat' ? Math.floor(timeMs / 260) % 2 : st, b.s === 'play'), x, y, b.face, S * 0.75);
  }
  // la araña suelta: caminando, colgada de un hilo o volando con él
  function strand(b) {
    const x = cam.x + b.rx * t, y = cam.y + (b.ry - b.rz) * t; if (x < -30 || x > vw + 30 || y < -60 || y > vh + 30) return;
    const w = Math.max(1, Math.round(S * 0.6)), up = b.rz > 0.05;
    if (up && b.net == null) for (let q = 0, n = b.s === 'drift' ? 22 : 12; q < n; q++) { ctx.fillStyle = `rgba(240,245,252,${(0.55 * (1 - q / n)).toFixed(2)})`; ctx.fillRect(Math.round(x + (b.s === 'drift' ? (q * 0.7 + Math.sin(timeMs / 300 + q * 0.4)) * S * b.face : 0)), Math.round(y - q * 1.2 * S), w, Math.ceil(1.2 * S)); }
    spiderBody(ctx, b, x, y - (up ? 0 : S * 1.5), S, timeMs, up && b.s !== 'drift', b === pick);
  }
  // cría de libélula: bajo el agua, o prendida al tallo de donde va a salir
  function nymph(b, x, y) {
    const s = S * (0.4 + 0.35 * (b.g ?? 0)) * (b.sz ?? 1), wet = b.rz < 0.02 && b.s !== 'climb' && b.s !== 'split' && b.s !== 'dry' && wetHere(b); if (wet) { const q = offBank(b, k * 0.4); x += q[0] * t; y += q[1] * t; }
    const go = b.s === 'creep' || b.s === 'climb' || b.s === 'dry';
    if (b.s === 'split' || (b.s === 'climb' && b.rz > 0.02)) show(nymphFrame(0), x + S, y - (b.rz - 0.02) * t, 1, s, -Math.PI / 2 * 0.9);
    else show((wet ? i => hid(i, 1) : i => i)(nymphFrame(b.s === 'strike' ? 2 : go ? Math.floor(frac((b._d ?? 0) / 0.12) * 2) : 0)), x, y + S, b.face ?? 1, s);
    if (wet) ripple(b, x, y + S, 9 * s);
  }
  // el montoncito de tierra con su agujero, que delata a la que vive abajo; y la isoca o el bicho torito cuando están afuera
  function hill(x, y, s) {
    for (const [dx, dy, w, c] of [[-4, 0, 8, '#4e3826'], [-4.5, -1, 9, '#6e5036'], [-3.5, -2, 7, '#8a6846'], [-2, -3, 4, '#a5825a']]) R(x + dx * s, y + dy * s, w * s, s, c);
    R(x - 1.2 * s, y - 2.2 * s, 2.6 * s, 1.4 * s, '#1e140e'); R(x + 2.6 * s, y - 0.4 * s, s, s, '#a5825a'); R(x - 5.6 * s, y + 0.4 * s, s, s, '#6e5036');
  }
  function digger(b, x, y) {
    if (mound(b) && b.hx != null) hill(cam.x + b.hx * t, cam.y + b.hy * t, S * (b.k === 'torito' ? 0.75 : 0.4 + 0.25 * b.g));
    if (buried(b)) return;
    const s = S * 0.8 * (b.sz ?? 1), foot = Math.floor(frac((b._d ?? 0) / 0.12) * 2);
    if (b.k === 'isoca') { show(isocaFrame(foot), x, y + S, b.face ?? 1, S * (0.35 + 0.4 * (b.g ?? 0)) * (b.sz ?? 1)); return; }
    const air = b.s === 'fly'; if (air && !over) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(Math.round(x - u), Math.round(y), 2 * u, u); }
    show(toritoFrame(b.sex, air ? 2 : foot), x, y - (b.rz ?? 0) * t + S, b.face ?? 1, s, b.s === 'still' ? 0 : b.s === 'push' ? -0.12 : 0);
    if (b.load) { const f = b.face ?? 1; for (let q = 0; q < 4; q++) R(x + f * (4 + q * 1.2) * s, y - (2 + (q % 2)) * s, 1.4 * s, 0.7 * s, q % 2 ? '#d8bc6a' : '#b8964a'); }
  }
  // la lombriz: el cuerpo entero es una curva que sale de su agujero (la cola queda agarrada adentro) y se estira y se encoge
  function worm(b, x, y) {
    const hx = cam.x + (b.hx ?? b.x) * t, hy = cam.y + (b.hy ?? b.y) * t, s = S * 0.8;
    if (casts(b)) for (const [dx, dy, w, c] of [[-1.8, 0.4, 3.6, '#4e3826'], [-1.4, -0.4, 2.8, '#6e5036'], [-0.6, -1.1, 1.4, '#8a6846']]) R(hx + dx * s, hy + dy * s, w * s, 0.9 * s, c);   // los montoncitos de tierra que tragó
    if (wormIn(b)) return;
    const loose = b.s === 'roam', f = b.face ?? 1, wave = timeMs / 260 + (b.ph ?? 0), long = (loose ? 9 + Math.sin(wave) * 1.4 : 0) * s * (0.4 + 0.6 * b.g) * (b.sz ?? 1);
    const tx = loose ? x - f * long : hx, ty = loose ? y : hy, n = Math.max(3, Math.ceil(Math.hypot(x - tx, y - ty) / (0.7 * s))), fat = (0.9 + 0.5 * b.g) * s, L = Math.hypot(x - tx, y - ty) || 1, ox = -(y - ty) / L, oy = (x - tx) / L;
    if (!over) for (let q = 0; q <= n; q++) { const u = q / n; R(tx + (x - tx) * u, ty + (y - ty) * u + fat * 0.7, fat, fat * 0.6, 'rgba(0,0,0,0.2)'); }
    for (let q = 0; q <= n; q++) {
      const u = q / n, k = Math.sin(u * 5.2 + wave) * (loose ? 1.1 : 0.7) * s * Math.sin(u * 3.1416), px = tx + (x - tx) * u + ox * k, py = ty + (y - ty) * u + oy * k, band = b.g >= 1 && u > 0.6 && u < 0.76;   // el anillo claro y ancho de la que ya es grande
      const w = fat * (band ? 1.2 : q === n ? 0.75 : 1); R(px - w / 2, py - w / 2, w, w, band ? '#f0b49c' : q === n ? '#a85e54' : q % 2 ? '#d08478' : '#bc6e64'); R(px - w / 2, py - w / 2, w * 0.5, Math.max(1, w * 0.35), band ? '#ffd6c2' : '#e8a698');
    }
    if (b.leaf) { R(x - f * s, y - 1.6 * s, 2.8 * s, 1.5 * s, '#a87c34'); R(x - f * s + 0.4 * s, y - 1.2 * s, 2 * s, 0.4 * s, '#d0a450'); }
  }
  function one(b, raw) {
    if (b.s === 'float' && (b.k === 'ant' || b.k === 'termite')) { const x = cam.x + b.x * t, y = cam.y + b.y * t; return wet(b, x, y); }
    if (b.em && !raw) {                                                   // naciendo (tiny-art.js)
      const st = tinyStage(b, grid.tickNow ?? 0), x = cam.x + b.rx * t, y = cam.y + b.ry * t;
      if (st) { if (x > -40 && x < vw + 40 && y > -40 && y < vh + 40) drawBugBirth(ctx, b, st, x, y, S * 0.8, timeMs, over, () => one(b, 1), () => one({ k: 'caterpillar', s: 'pupa', c: b.c, x: b.x, y: b.y, rx: b.rx, ry: b.ry, rz: 0, ph: b.ph, face: b.face }, 1)); return; }
    }
    if (b.k === 'ant' && b.s !== 'wing') {                                // hormiga: dos puntitos oscuros (sin sombra ni suavizado: van pegadas al suelo)
      const x = cam.x + b.x * t + zx, y = cam.y + (b.y - (grid.arena ? b.z ?? 0 : 0)) * t, s = S * (b.role === 'queen' ? 1.35 : 0.9);
      if (x < -10 || x > vw + 10 || y < -10 || y > vh + 10) return;
      // seis patas de a tres (trípode): unas pisan y quedan quietas mientras las otras se adelantan, según lo que caminó
      const f = b.dir > 0 ? 1 : -1, st = frac(b._d / 0.09), A = st < 0.5;
      for (let i = -1; i <= 1; i++) for (const sd of [-1, 1]) {
        const up = (i === 0 ? sd < 0 : sd > 0) === A, k = A ? st * 2 : st * 2 - 1;
        const dx = up ? (k - 0.5) * 1.4 : (0.5 - k) * 1.4;              // la que pisa va quedando atrás; la que se levanta, adelante
        R(x + (i * 0.9 + dx * 0.5) * s * f, y + (sd < 0 ? -1 : 0.4) * s * (up ? 0.7 : 1), 0.6 * s, 0.6 * s, '#3a2418');
      }
      const seg = (q, h, w, c) => R(x + (f > 0 ? q : -q - w) * s, y - h * s, w * s, 1.1 * s, c);   // panza con brillo, cintura, pecho, cabeza y antena
      seg(-2, 0.8, 1.4, '#40221a'); seg(-1.7, 0.9, 0.6, '#7c4a34'); seg(-0.6, 0.5, 1.1, '#56301f'); seg(0.6, 0.9, 1, '#40221a'); R(x + (f > 0 ? 1.6 : -2.1) * s, y - 1.5 * s, 0.5 * s, 0.6 * s, '#56301f');
      if (b.carry) R(x - 0.5 * s, y - 1.4 * s, s, s, b.grub ? '#f2e8c8' : CRUMB[b.a.target?.kind] ?? '#e0c890');
      return;
    }
    const sx = cam.x + b.rx * t, gy = cam.y + b.ry * t;
    if (sx < -20 || sx > vw + 20 || gy < -40 || gy > vh + 40) return;
    if (b.s === 'float' && b.k !== 'spider') return wet(b, sx, gy);
    if (b.k === 'maggot') return grub(b, sx, gy);
    if (b.k === 'wriggler') return wriggler(b, sx, gy);
    if (b.k === 'isoca' || b.k === 'torito') return digger(b, sx, gy);
    if (b.k === 'worm') return worm(b, sx, gy);
    if (b.k === 'beetle' && b.rz <= 0.08) return beetle(b, sx, gy);
    if (b.k === 'nymph') return nymph(b, sx, gy);
    const flying = b.rz > 0.08, ph = timeMs / 1000 * 6 + (b.ph ?? 0);
    let wx = 0, wz = 0;
    if (flying && b.k !== 'dragonfly' && b.k !== 'hopper' && b.k !== 'cricket') { wx = Math.sin(ph * 1.3) * 0.08; wz = Math.cos(ph * 1.7) * 0.05; }   // vuelo zigzagueante
    const x = sx + wx * t;
    let y = gy - (b.rz + wz) * t;
    if (flying && !over) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(Math.round(sx - u), Math.round(gy), 2 * u, u); }   // sombrita en el suelo
    const flap = b.drying != null ? 0 : Math.floor(timeMs / 45 + (b.ph ?? 0) * 5) % 2;
    if (b.k === 'termite') termiteBody(R, b, x, y, S * 1.1, timeMs);
    else if (b.k === 'bee') {
      show(beeFrame(flap), x, y + 1.5 * S, (b.x - (b._ox ?? b.x)) < -1e-3 ? (b._bf = -1) : (b.x - (b._ox ?? b.x)) > 1e-3 ? (b._bf = 1) : b._bf ?? 1, S * (b.role === 'queen' ? 0.85 : 0.62)); b._ox = b.x;
    } else if (b.k === 'butterfly') {
      const B = BUTTERFLIES[b.c], sit = b.s === 'sit';
      // las alas tienen bisagra: el ángulo va y viene de verdad (en vuelo, rápido; posada, las abre y cierra despacio al sol,
      // cerradas de noche) y el cuerpo sube con cada aletazo hacia abajo
      let want;
      if (sit) want = dark > 0.4 ? 0 : (Math.sin(timeMs / 1400 + (b.ph ?? 0) * 3) > -0.2 ? 1 : 0.15);
      else { b._fl = (b._fl ?? 0) + dt / 1000 * (b.s === 'flee' ? 11 : 7); want = 0.5 + 0.5 * Math.sin(b._fl * Math.PI * 2); }
      b._wa = (b._wa ?? want) + (want - (b._wa ?? want)) * Math.min(1, dt / (sit ? 220 : 25));
      const open = Math.round(b._wa * 3), lift = sit ? 0 : Math.max(0, -Math.cos(b._fl * Math.PI * 2)) * 0.8;
      y -= lift * S;
      show(butterflyFrame(B, open), x, y + 2 * S);
    } else if (b.k === 'ant') {                                           // reina alada en el vuelo nupcial
      show(queenFrame(flap), x, y + S, b.dir < 0 ? -1 : 1);
    } else if (b.k === 'beetle') {                                        // en vuelo: los élitros abiertos y las alas de abajo zumbando
      show(beetleFlyFrame(flap), x, y + S, b.face ?? 1, S * 0.75);
    } else if (b.k === 'mosquito') {                                      // finito, de patas largas; la que picó lleva la panza roja
      const full = b.blood != null && b.goal === 'digest'; show(mosquitoFrame(flying ? flap : 2, full), x, y + (flying ? 2 * S : S * 0.5), b.x < (b._ox ?? b.x) - 1e-3 ? (b._bf = -1) : b.x > (b._ox ?? b.x) + 1e-3 ? (b._bf = 1) : b._bf ?? 1, S * 0.62); b._ox = b.x;
    } else if (b.k === 'fly') {
      show(flyFrame(flying ? 1 : 0, flap), x, y + (flying ? S : 0), b.x < (b._ox ?? b.x) - 1e-3 ? (b._bf = -1) : b.x > (b._ox ?? b.x) + 1e-3 ? (b._bf = 1) : b._bf ?? 1, S * 0.8); b._ox = b.x;
    } else if (b.k === 'dragonfly') {                                     // vuela derecha y se queda suspendida: las alas van tan rápido que se ven dos posiciones
      const still = b.s === 'sit' || b.s === 'rest' || b.s === 'dry', who = b.s === 'dry' || (b.ripe ?? 0) - (grid.tickNow ?? 0) > 2000 ? 'new' : b.sex === 'F' ? 'F' : 'M', s = S * 0.85 * (b.sz ?? 1);
      if (b.s === 'dry') show(dragonFrame(who, 2), x + 2 * S, y + 2 * S, 1, s, -1.35);   // colgada del tallo, con las alas todavía pálidas
      else show(dragonFrame(who, still ? 2 : Math.floor(timeMs / 38 + (b.ph ?? 0) * 5) % 2), x, y + 3 * s, b.face ?? 1, s, still ? 0 : clamp((b.vy ?? 0) * 2.5 * (b.face ?? 1), -0.5, 0.5));
    } else if (b.k === 'caterpillar' && b.s === 'pupa') {                 // el capullo: colgado de un tallo doblado, se mueve apenas con el viento
      const L = LARVA[(b.c ?? 0) % LARVA.length], s = S * 0.75, f = b.face ?? 1, w = Math.sin(timeMs / 900 + (b.ph ?? b.x * 7)) > 0.6 ? s * 0.4 : 0;
      for (let q = 0; q < 11; q++) R(x - f * (3.4 - (q > 6 ? (q - 6) * 0.9 : 0)) * s, y - (q + 1) * s, s, s, q % 4 === 1 ? '#86a850' : '#5f7d3a');
      R(x - f * 0.2 * s, y - 11 * s, s * 1.4, s, '#86a850'); R(x + w * 0.5, y - 10 * s, s * 0.6, s, '#e8e2cc');   // la punta del tallo y el hilo de seda
      const X = x + w - s * 0.9;
      for (let q = 0; q < 6; q++) { const W = [1.4, 2.4, 2.8, 2.6, 2, 1][q] * s; R(X + s * 1.2 - W / 2, y - (9 - q) * s, W, s, q % 2 ? '#8a7a48' : '#a8965a'); R(X + s * 1.2 - W / 2, y - (9 - q) * s, s * 0.7, s, '#d2c080'); }
      R(X + s * 1.4, y - 7 * s, s * 0.7, s, L[0]); R(X + s * 1.4, y - 5 * s, s * 0.6, s, L[0]);   // por adentro ya asoma el color
    } else if (b.k === 'caterpillar') {                                   // oruga: segmentos que ondulan al arrastrarse
      const L = LARVA[(b.c ?? 0) % LARVA.length], f = b.face ?? 1, s = S * 0.75;
      for (let q = 0; q < 6; q++) {                                       // la onda corre de la cola a la cabeza, según lo que avanzó
        const up = Math.sin(b._d / 0.05 * Math.PI * 2 - (q - 2) * f * 1.3) > 0.55 ? s * 0.6 : 0, X = x + (q - 2.5) * s * 1.1 * f - s * 0.6;
        if (!up) R(X + s * 0.3, y - s * 0.5, s * 0.5, s * 0.5, L[1]);       // las patitas
        R(X, y - s * 1.7 - up, s * 1.2, s * 1.4, q % 2 ? L[1] : L[0]);
        R(X + s * 0.2, y - s * 1.7 - up, s * 0.7, s * 0.4, q % 2 ? L[2] : '#ffffff66');   // el lomo, con luz y pintas
      }
      const hx = x + 4 * s * f - s * 0.7;                                   // la cabecita redonda, con ojo y antenas
      R(hx, y - 2.1 * s, 1.4 * s, 1.6 * s, L[1]); R(hx + (f > 0 ? 0.8 : 0.1) * s, y - 1.7 * s, 0.5 * s, 0.5 * s, '#141018'); R(hx + (f > 0 ? 1 : 0) * s, y - 2.8 * s, 0.4 * s, 0.7 * s, L[1]);
    } else if (b.k === 'cricket') {                                       // grillo: oscuro, con antenas largas; cantando levanta las alas
      const sing = (b.sing ?? 0) > (grid.tickNow ?? 0), ext = b._ext ?? 0;
      show(cricketFrame(ext > 0.5 ? 2 : ext > 0.2 ? 1 : 0, sing && ext <= 0.2 ? 1 + Math.floor(timeMs / 60) % 2 : 0), x, y, b.face ?? 1, S * 0.62, clamp(-(b._vz ?? 0) * 1.6, -0.35, 0.35));
    } else {                                                             // saltamontes de costado
      // en el aire el cuerpo sigue la curva del salto (la cabeza arriba al subir, abajo al caer) y las patas van estiradas;
      // al caer las recoge de a poco (resorte) hasta tenerlas dobladas, listas para el próximo salto
      const ext = b._ext ?? 0;
      show(hopperFrame(b.young, ext > 0.5 ? 2 : ext > 0.2 ? 1 : 0), x, y, b.face ?? 1, S * (b.young ? 0.5 : 0.72), clamp(-(b._vz ?? 0) * 1.6, -0.4, 0.4));
    }
  }
}
