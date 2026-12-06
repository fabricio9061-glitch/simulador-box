// Dibujo de patos, ranas, búhos, murciélagos, peces que saltan y ondas en el agua, a la misma escala de píxel que el resto
// del arte (16 píxeles por casilla). De cerca se ven enteros; de media distancia, los patos son puntitos sobre el lago.
// layer 'ground': lo que está en el agua o en la orilla (antes que árboles y animales, que lo tapan).
// layer 'air': lo que vuela o está posado en lo alto (patos en vuelo, búhos, murciélagos), encima de todo.
import { TILE } from './terrain-render.js';
import { HD_Z, BODY } from './hd.js';
import { outlined } from './sprites.js';
import { hash } from '../core/rng.js';
import { B } from '../world/biomes.js';

const INK = 'rgba(11,17,34,0.8)';
const PAL = {
  G: '#2f7a46', H: '#1f5a32', k: '#141414', Y: '#e8c030', W: '#f4f1ea', C: '#8a4a2a', c: '#6e3820', s: '#c4c0b6', S: '#9c988e', T: '#2a2a2a', b: '#3a5fd0',
  h: '#8a6440', m: '#a8825a', n: '#6e5034', O: '#d08a30', o: '#e88a30',
  y: '#f2d860', u: '#c9a838', r: '#8a6a30',
  f: '#5a9e3c', F: '#2f6a28', e: '#e8c040', w: '#dcdca8',
  q: '#7a5a3a', B: '#4e3826', L: '#e6d0a8', l: '#9a7a54', Q: '#f0c020', t: '#3a3020',
  a: '#2a2030', A: '#4a3a4a',
  v: '#d0dce4', V: '#8a9aa8',
  J: '#8c7b68', j: '#b3a38c', K: '#1e1a18', M: '#ece6da', N: '#3e342c', D: '#5e5044', P: '#d8cdb8',
  E: '#5a3a1e', d: '#7a5230', x: '#f4f1ea', X: '#e8b23a', z: '#1e2a44', Z: '#c8503a', g: '#5f6a78', I: '#8a96a4', i: '#dfe6ec', 1: '#22394f', 2: '#33506b', 3: '#56738c',
  4: '#7a5a3c', 5: '#57402a', 6: '#9c7a52', 7: '#3c3c48', 8: '#f4d03a',
};
// Pato macho (ánade real): cabeza verde, collar blanco, pecho castaño, cuerpo gris, espejo azul en el ala.
const DUCK = {
  swim: ['........GGG...', '.......GGHGG..', '.......GGGkGYY', 'T.......WWW...', 'TTSssssssCCC..', '.TSsssbbsCCCc.', '..SSSSSSScccc.'],
  rest: ['......GGG...', 'T....GGHGs..', 'TTSssssssCC.', '.TSsssbbsCCc', '..SSSSSSccc.'],
  dabble: ['T......', 'TT.....', 'SsS....', '.Sssb..', '..SsssC', '...SSCc'],
  up: ['.....Ss........', '.....sbS.......', '......ssS...GG.', 'TTSsssssssGGkYY', '.TSSsssCCCW....'],
  down: ['............GG.', 'TTSsssssssGGkYY', '.TSSssSCCCW....', '......ssS......', '......sbS......', '.......S.......'],
};
DUCK.walk = [...DUCK.swim, '...SSSSSSccc..', '....o...o.....'];
const BODY_ROW = { up: 3, down: 1 };                                     // fila del cuerpo en cada cuadro del vuelo
// La pata es parda y moteada: el mismo dibujo con otros colores.
const FEM = { G: 'h', H: 'n', Y: 'O', W: 'h', C: 'm', c: 'n', T: 'n', S: 'n' };
const female = rows => rows.map((r, y) => [...r].map((ch, x) => ch === 's' ? ((x * 3 + y * 5) % 4 === 0 ? 'n' : 'm') : FEM[ch] ?? ch).join(''));
const DUCKLING = {
  swim: ['....yyy.', '....ykyo', 'r..yyyy.', 'rrryyyy.', '.uuuuu..'],
  rest: ['....yyy.', '....yuyo', 'r..yyyy.', 'rrryyyy.', '.uuuuu..'],
  dabble: ['r....', 'ry...', '.yyy.', '..uyy'],
};
DUCKLING.walk = [...DUCKLING.swim, '..o..o..'];
const FROG = {
  sit: ['......ek.', '...ffFfff', '.fFfffffw', 'fFFffffww', 'fFFf.fw..', 'ff.ff.ff.'],
  hop: ['........ek.', '...ffFfffff', 'ffFFffffww.', 'f..........'],
};
const OWL = {
  perch: ['B.....B', 'BqqqqqB', 'qQkqkQq', 'qqqOqqq', 'qLlLlLq', 'qLLlLLq', 'BlLLLlB', '.qqqqq.', '..t.t..'],
  blink: ['B.....B', 'BqqqqqB', 'qBBqBBq', 'qqqOqqq', 'qLlLlLq', 'qLLlLLq', 'BlLLLlB', '.qqqqq.', '..t.t..'],
  up: ['Bq.........qB', '.Bqq.....qqB.', '..qqqqqqqqq..', '....qLlLq....', '.....qqq.....'],
  down: ['....qqqqq....', '...qqLlLqq...', '..qqqqqqqqq..', '.Bq.......qB.', 'Bq.........qB'],
};
const BAT = {
  up: ['a.......a', 'Aa.aaa.aA', '.AAaaaAA.', '....a....'],
  down: ['...aaa...', '.AAaaaAA.', 'Aa..a..aA', 'a.......a'],
};
// Águila: parda con cabeza blanca y pico amarillo; planeando, las alas bien abiertas con las puntas separadas.
const EAGLE = {
  perch: ['..xxx..', '.xxkxX.', '..xxx..', '.EEEEE.', 'EEdEEdE', 'EEEdEEE', '.EEEEE.', '..E.E..', '..X.X..'],
  soar: ['E.E...........E.E', '.EEE....x....EEE.', '..EEEEExkXEEEEE..', '....EEEEEEEEE....', '.......EdE.......', '......EE.EE......'],
  flap: ['......xkX......', '...EEEEEEEEE...', '.EEEEEdEdEEEEE.', 'EE.....E.....EE', '.......E.......'],
};
// Oso hormiguero: gris pardo con la banda negra y blanca en diagonal, cola de plumero y el hocico largo como un tubo.
const ANTEATER = {
  body: ['...........jjjjj............', '.jj......jjJMKKJjj..........', 'jJJj...jjJJJJMKKJJj.........', 'jJJJjjjJJJJJJJMKKJJj........',
    'DJJJJJJJJJJJJJJMKKJJj.......', 'DJJJJJJJJJJJJJJJMKKJJjjj....', 'DDJJJJJJJJJJJJJJJMKKJJJkjjj.', 'DDDJJJJJJJJJJJJJJDKKJDDDDDDk',
    '.DDDJJJJJJDDDDDDDDDD........'],
  dig: ['...........jjjjj............', '.jj......jjJMKKJjj..........', 'jJJj...jjJJJJMKKJJj.........', 'jJJJjjjJJJJJJJMKKJJj........',
    'DJJJJJJJJJJJJJJMKKJJj.......', 'DJJJJJJJJJJJJJJJMKKJJj......', 'DDJJJJJJJJJJJJJJJMKKJJJj....', 'DDDJJJJJJJJJJJJJJDKKJJJkjj..',
    '.DDDJJJJJJDDDDDDDDDDDDDDDDjk'],
  a: ['.DDDDDDNND....PP.PP.........', '..D.D.DNN.....PK.PK.........', '.D.D..Dkk.....KK.KK.........'],
  b: ['.DDDDDDDNN...PP..PP.........', '..D.D.D.NN...PK...PK........', '.D.D..D..kk.KK.....KK.......'],
  sleep: ['...DDDDDD....', '.DDjjjjjjDD..', 'DjjJJJJJJjjD.', 'DjJJJMKKJJJjD', 'DJJJJJKKJJJJD', '.DDJJJJJJJJkk', '..NN.DDDD.NN.'],
};
// Golondrina: azul oscuro con la garganta roja y la cola en tijera.
const SWALLOW = {
  up: ['z.......z', '.zz...zz.', '..zzZzz..', '....zi...', '...z.z...'],
  down: ['....Z....', '..zzzzz..', '.zz.i.zz.', 'z..z.z..z'],
};
// Golondrina posada (en el borde del nido), pichón asomando con el pico abierto y el nido de barro.
const SWALLOW_PERCH = ['.....zz..', 'zz..zzzzZ', '.zzzzzzi.', '...ziii..', '....t.t..'];
const SWALLOW_CHICK = { a: ['.77.', '7778', '.88.'], b: ['.77.', '7777', '..8.'] };
const SW_NEST = ['6464646464', '4545454545', '.54545454.', '..554455..', '....55....'];
const FISH = ['V..vvv.', '.Vvvvkv', 'V..VVV.'];
const SEA_FISH = ['b...bbb.', '.bbvvvkb', 'b..VVVV.'];

const memo = new Map();
// Sprite (con contorno) mirando a la derecha (face 1) o a la izquierda (-1).
function sprite(key, rows, face = 1) {
  const id = `${key}:${face}`;
  let c = memo.get(id);
  if (c) return c;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const src = document.createElement('canvas'); src.width = w; src.height = h;
  const x = src.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(face > 0 ? i : w - 1 - i, j, 1, 1); } }));
  c = outlined(src, INK);
  memo.set(id, c);
  return c;
}
// Dibuja el sprite con el centro abajo en (x, y). cut: filas de abajo que no se ven (bajo el agua).
function put(ctx, img, x, y, S, cut = 0) {
  const w = img.width, h = img.height - cut;
  ctx.drawImage(img, 0, 0, w, h, Math.round(x - w * S / 2), Math.round(y - (img.height - 1) * S), Math.ceil(w * S), Math.ceil(h * S));
}
// Todo en píxeles del mismo tamaño que los sprites (P = un píxel en pantalla): nada de óvalos ni líneas lisas.
let PX = 1;
const snap = v => Math.round(v / PX) * PX;
function pxOval(ctx, x, y, rx, ry, fill = true) {                       // óvalo de píxeles (lleno o solo el borde)
  const P = PX, n = Math.max(1, Math.round(ry / P)), cx = snap(x), cy = snap(y);
  let prev = -1;
  for (let j = -n; j <= n; j++) {
    const q = j / (n + 0.5), hw = Math.round(rx / P * Math.sqrt(Math.max(0, 1 - q * q)));
    if (fill) { ctx.fillRect(cx - hw * P, cy + j * P, (2 * hw + 1) * P, P); continue; }
    const k = Math.max(1, Math.abs(hw - (prev < 0 ? hw : prev)));
    ctx.fillRect(cx - hw * P, cy + j * P, k * P, P); ctx.fillRect(cx + (hw - k + 1) * P, cy + j * P, k * P, P);
    if (j === -n || j === n) ctx.fillRect(cx - hw * P, cy + j * P, (2 * hw + 1) * P, P);
    prev = hw;
  }
}
function pxLine(ctx, x0, y0, x1, y1) {                                  // línea de píxeles
  const P = PX, n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / P));
  for (let k = 0; k <= n; k++) ctx.fillRect(snap(x0 + (x1 - x0) * k / n), snap(y0 + (y1 - y0) * k / n), P, P);
}
const shadow = (ctx, x, y, rx, ry, a = 0.2) => { ctx.fillStyle = `rgba(0,0,0,${a})`; pxOval(ctx, x, y, rx, ry); };

const isAir = c => c.k === 'owl' || c.k === 'bat' || c.k === 'eagle' || c.k === 'swallow' || (c.k === 'duck' && (!!c.flock || c.z > 0.25));
const last = { ground: 0, air: 0 };
export function drawCritters(ctx, grid, cam, vw, vh, timeMs, dark, layer = 'ground') {
  const list = grid.critters;
  const dt = Math.min(200, timeMs - last[layer]); last[layer] = timeMs;
  if (!list?.length) return;
  const t = TILE * cam.z, S = t / 16 * BODY;                         // mismo tamaño de píxel que aldeanos y animales
  PX = Math.max(1, S);
  if (cam.z < HD_Z * 0.8) { if (cam.z >= HD_Z * 0.35) drawFar(ctx, list, cam, t, vw, vh, layer); return; }
  const k = 1 - Math.exp(-dt / 70);
  ctx.imageSmoothingEnabled = false;
  if (layer === 'ground') drawSchools(ctx, grid, cam, t, vw, vh, timeMs, dark);
  if (layer === 'ground') for (const c of list) if (c.k === 'ring') drawRing(ctx, c, cam, t, S, timeMs);
  if (layer === 'air') for (const n of grid.swallowNests ?? []) {          // nidos de barro de las golondrinas (antes que los pájaros)
    if (!n.built || n.gone) continue;
    const x = cam.x + n.x * t, y = cam.y + (n.y - n.z) * t;
    if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue;
    put(ctx, sprite('sw-nest', SW_NEST), x, y + 3 * S * 2, S * 2);
  }
  for (const c of list) {
    if (c.k === 'ring' || c.gone || isAir(c) !== (layer === 'air')) continue;
    if ((c.k === 'owl' && c.s === 'roost') || (c.k === 'frog' && c.s === 'under')) { c.rx = null; continue; }
    if (c.rx == null || Math.abs(c.rx - c.x) > 3 || Math.abs(c.ry - c.y) > 3) { c.rx = c.x; c.ry = c.y; c.rz = c.z; }
    else { c.rx += (c.x - c.rx) * k; c.ry += (c.y - c.ry) * k; c.rz += (c.z - c.rz) * k; }
    const x = cam.x + c.rx * t, gy = cam.y + c.ry * t, y = gy - c.rz * t;
    if (x < -40 || x > vw + 40 || y < -40 || gy > vh + 40) continue;
    if (c.k === 'duck') drawDuck(ctx, c, x, gy, y, S, t, timeMs);
    else if (c.k === 'frog') drawFrog(ctx, c, grid, cam, x, gy, y, S, t, timeMs);
    else if (c.k === 'owl') drawOwl(ctx, c, x, gy, y, S, t, timeMs);
    else if (c.k === 'eagle') drawEagle(ctx, c, x, gy, y, S, timeMs);
    else if (c.k === 'swallow') {
      if (c.s === 'roost') {
        if (c.young && c.inNest) { const fr = Math.floor(timeMs / 180 + c.ph * 5) % 2 ? 'a' : 'b'; put(ctx, sprite('swchick-' + fr, SWALLOW_CHICK[fr], c.face ?? 1), x, y, S * 2); }
        else put(ctx, sprite('swallow-perch', SWALLOW_PERCH, c.face ?? 1), x, y, S * 2);
        continue;
      }
      const fr = Math.floor(timeMs / 55 + c.ph * 3) % 2 ? 'up' : 'down';
      shadow(ctx, x, gy, 3 * S, 0.9 * S, 0.14);
      put(ctx, sprite('swallow-' + fr, SWALLOW[fr], c.face ?? 1), x, y, S * 2);
    } else if (c.k === 'shark') drawShark(ctx, c, x, y, S, timeMs);
    else if (c.k === 'anteater') {
      const face = c.face ?? 1, dig = c.s === 'dig';
      shadow(ctx, x, gy, 8 * S, 1.8 * S, 0.22);
      if (c.s === 'sleep') { put(ctx, sprite('anteater-sleep', ANTEATER.sleep, face), x, y, S); continue; }
      const step = dig ? Math.floor(timeMs / 160 + c.ph) % 2 : Math.floor(timeMs / 200 + c.ph) % 2, fr = (dig ? 'd' : 'w') + step;
      put(ctx, sprite('anteater-' + fr, [...(dig ? ANTEATER.dig : ANTEATER.body), ...(step ? ANTEATER.b : ANTEATER.a)], face), x, y, S);
      if (dig && Math.floor(timeMs / 120) % 3 === 0) { ctx.fillStyle = '#e07a8a'; ctx.fillRect(Math.round(face > 0 ? x + 14 * S : x - 16 * S), Math.round(y - 3 * S), Math.max(1, Math.round(2 * S)), Math.max(1, Math.round(S * 0.6))); }   // la lengua
    }
    else if (c.k === 'bat') {
      shadow(ctx, x, gy, 3 * S, S, 0.12);
      put(ctx, sprite('bat-' + (Math.floor(timeMs / 70 + c.ph * 3) % 2 ? 'up' : 'down'), BAT[Math.floor(timeMs / 70 + c.ph * 3) % 2 ? 'up' : 'down']), x, y, S);
    } else if (c.k === 'fish') {
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate((c.p - 0.5) * 1.6 * c.dir);
      put(ctx, sprite(c.sea ? 'fish-sea' : 'fish', c.sea ? SEA_FISH : FISH, c.dir), 0, 1.5 * S, S * 2); ctx.restore();
    }
  }
}

// Peces bajo el agua: sombras que nadan en círculos lentos (en los lagos, según cuántos peces queden; en el mar, cardúmenes
// de tres o cuatro en las aguas bajas). De vez en cuando uno se ladea y brilla con el sol.
function drawSchools(ctx, grid, cam, t, vw, vh, timeMs, dark) {
  if (!grid.lakes || !grid.lakeWet) return;
  const W = grid.w, bio = grid.map.bio, u = t / 16;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), x1 = Math.min(W - 1, Math.ceil((vw - cam.x) / t) + 1);
  const y0 = Math.max(0, Math.floor(-cam.y / t) - 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1);
  if ((x1 - x0) * (y1 - y0) > 9000) return;
  const a = 0.34 * (1 - (dark ?? 0) * 0.7);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * W + tx;
    if (!grid.lakeWet[i]) continue;
    const L = grid.lakes[grid.lakeId[i]];
    if (!L) continue;
    const h = hash(tx, ty, 61);
    let n = 0;
    if (L.sea) n = (bio[i] === B.shallow ? h < 0.06 : bio[i] === B.ocean && h < 0.025) ? 3 + Math.floor(hash(tx, ty, 62) * 2) : 0;
    else n = grid.lakeRank[i] >= 2 && L.level >= 15 && h < 0.2 * Math.min(1, (L.fish ?? 0) / Math.max(1, L.fishMax)) ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const h2 = hash(tx + k * 7, ty, 63), dir = h2 < 0.5 ? 1 : -1, sp = (0.00022 + h2 * 0.00018) * dir;
      const ang = timeMs * sp + h * 60 - k * 0.5, rx = 0.55 + k * 0.08, ry = 0.3 + k * 0.05;
      const fx = tx + 0.5 + Math.cos(ang) * rx, fy = ty + 0.5 + Math.sin(ang) * ry;
      const j = Math.floor(fy) * W + Math.floor(fx);
      if (!grid.lakeWet[j]) continue;                                 // se metió bajo la orilla: no se ve
      const hx = -Math.sin(ang) * rx * dir, hy = Math.cos(ang) * ry * dir, len = (L.sea ? 4.6 : 6) * u;
      const P = Math.max(1, t / 32), f = hx >= 0 ? 1 : -1, sx = Math.round((cam.x + fx * t) / P) * P, sy = Math.round((cam.y + fy * t) / P) * P;
      const big = L.sea ? 0 : 1, wagP = Math.sin(timeMs / 140 + h * 30 + k) > 0 ? 1 : 0;
      const body = L.sea ? `rgba(160,205,215,${a * 1.6})` : `rgba(150,185,150,${a * 1.6})`, back = `rgba(20,45,60,${a * 1.5})`;
      const px = (dx, dy, w, col) => { ctx.fillStyle = col; ctx.fillRect(f > 0 ? sx + dx * P : sx - (dx + w) * P, sy + dy * P, w * P, P); };
      px(-3, 2, 6 + big, `rgba(6,20,34,${a})`);                           // sombra en el fondo
      px(-2, 0, 5 + big, back); px(-3, 1, 6 + big, body); px(-2, 2, 4 + big, body);   // lomo oscuro y cuerpo
      px(-5, wagP, 2, body); px(-5, 2 - wagP, 1, body);                    // la cola se mueve
      if (Math.sin(timeMs / 900 + h * 50 + k * 2) > 0.96 && (dark ?? 0) < 0.3) px(-1, 1, 2, 'rgba(230,245,255,0.6)');   // destello
    }
  }
}

function drawDuck(ctx, c, x, gy, y, S, t, timeMs) {
  const F = c.sex === 'F', young = c.young, face = c.face ?? 1;
  const flying = c.flock || c.s === 'fly' || c.rz > 0.12;
  if (flying) {
    const fr = Math.floor(timeMs / 110 + c.ph * 2) % 2 ? 'up' : 'down';
    shadow(ctx, x, gy, 5 * S, 1.5 * S, Math.max(0.06, 0.2 - c.rz * 0.04));
    const img = sprite(`d${F ? 'f' : 'm'}-${fr}`, F ? female(DUCK[fr]) : DUCK[fr], face);
    put(ctx, img, x, y + (img.height - 3 - BODY_ROW[fr]) * S, S);      // el cuerpo a la misma altura en los dos cuadros
    return;
  }
  const pose = c.s === 'dabble' ? 'dabble' : c.s === 'sleep' || c.s === 'rest' ? 'rest' : c.land ? 'walk' : 'swim';
  const rows = young ? DUCKLING[pose] : F ? female(DUCK[pose]) : DUCK[pose];
  const img = sprite(`d${young ? 'y' : F ? 'f' : 'm'}-${pose}`, rows, face);
  if (c.land) { shadow(ctx, x, gy, (young ? 3 : 6) * S, 1.6 * S); put(ctx, img, x, gy, S); return; }
  const bob = pose === 'dabble' ? Math.round(Math.sin(timeMs / 180 + c.ph) * 0.6) * S : 0;
  const moving = Math.hypot(c.x - c.rx, c.y - c.ry) > 0.004 || c.s === 'swim';
  if (moving) {                                                       // estela en V detrás
    const hx = -(c.hx ?? face), hy = -(c.hy ?? 0), len = (young ? 0.4 : 0.7) * t;
    ctx.fillStyle = 'rgba(225,242,255,0.5)';
    pxLine(ctx, x + hx * 3 * S, gy, x + hx * len - hy * len * 0.4, gy + hx * len * 0.25 + hy * len * 0.3);
    pxLine(ctx, x + hx * 3 * S, gy, x + hx * len + hy * len * 0.4, gy - hx * len * 0.25 + hy * len * 0.3);
  }
  put(ctx, img, x, gy + S + bob, S, 2);                                // la panza bajo el agua
  ctx.fillStyle = 'rgba(225,242,255,0.6)';                            // línea de agua alrededor
  const half = (img.width / 2 - 1) * S, wob = Math.round(Math.sin(timeMs / 300 + c.ph) * 0.6) * S;
  ctx.fillRect(Math.round(x - half - wob), Math.round(gy), Math.ceil(half * 2 + 2 * wob), Math.max(1, Math.round(S)));
}

function drawFrog(ctx, c, grid, cam, x, gy, y, S, t, timeMs) {
  const face = c.face ?? 1, air = (c.s === 'hop' || c.s === 'dive') && c.rz > 0.03;
  if (air) shadow(ctx, x, gy, 3 * S, S, 0.15);
  else shadow(ctx, x, gy, 3.5 * S, 1.1 * S, 0.18);
  put(ctx, sprite(air ? 'frog-hop' : 'frog', air ? FROG.hop : FROG.sit, face), x, y, S);
  if (!air && c.sing && Math.floor(timeMs / 380 + c.ph) % 3 !== 0) {    // buche inflado al croar
    const big = Math.floor(timeMs / 380 + c.ph) % 3 === 1 ? 1 : 0.6;
    ctx.fillStyle = '#eef0c8';
    pxOval(ctx, x + face * 3.5 * S, y - 2 * S, (1.2 + big) * S, (1 + big * 0.8) * S);
  }
  if (c.lick && (grid.tickNow ?? 0) <= c.lick.until) {                 // ¡lengüetazo!
    ctx.fillStyle = '#e0607a'; pxLine(ctx, x + face * 4 * S, y - 3 * S, cam.x + c.lick.x * t, cam.y + c.lick.y * t);
  }
}

function drawEagle(ctx, c, x, gy, y, S, timeMs) {
  const face = c.face ?? 1;
  if (c.s === 'nest' || c.s === 'eat') { if (c.s === 'eat') shadow(ctx, x, gy, 3 * S, S, 0.2); put(ctx, sprite('eagle-perch', EAGLE.perch, face), x, y, S); return; }
  const fr = c.s === 'dive' ? 'flap' : c.s === 'climb' || c.s === 'home' ? (Math.floor(timeMs / 200 + c.ph) % 2 ? 'flap' : 'soar') : 'soar';
  shadow(ctx, x, gy, 6 * S, 1.6 * S, 0.12);                           // la sombra del águila pasa por el suelo
  put(ctx, sprite('eagle-' + fr, EAGLE[fr], face), x, y, S * 2);
}
// Tiburón: de perfil bajo el agua se ve el cuerpo (oscuro, como una sombra azulada) y arriba asoma la aleta, que corta
// el agua con espuma; cuando ataca, nada más rápido y salpica.
const SHARK_BODY = [
  '1.............................',
  '11............................',
  '.111.......1111111111111......',
  '..11111111122222222222221111..',
  '..112222222222222222222222111.',
  '..1133333333333333333333332k21',
  '.11..3333333333333333333333.1.',
  '11.......3311.....33..........',
  '1..........11.................',
];
const SHARK_FIN = ['g......', 'gg.....', '.ggg...', '.gggI..', '..gggI.', '..ggggI', '.gggggI'];
const rawSprite = (key, rows, face) => {
  const id = `raw:${key}:${face}`;
  let c = memo.get(id);
  if (c) return c;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(face > 0 ? i : w - 1 - i, j, 1, 1); } }));
  memo.set(id, c);
  return c;
};
function drawShark(ctx, c, x, y, S, timeMs) {
  const f = (c.hx ?? 1) >= 0 ? 1 : -1, hunt = c.s === 'hunt', k = c.young ? 0.6 : 1, P = S * (c.young ? 1 : 2);   // un tiburón es más largo que una persona
  const bob = Math.round(Math.sin(timeMs / 420 + c.ph) * 0.6) * P;
  ctx.globalAlpha = 0.7;                                                 // el cuerpo: la silueta oscura bajo el agua
  put(ctx, rawSprite('shark-body', SHARK_BODY, f), x, y + 6 * P + bob, P);
  ctx.globalAlpha = 1;
  const fx = x - f * 1 * P;                                            // la aleta, arriba del agua
  put(ctx, sprite('shark-fin', SHARK_FIN, f), fx, y + 0.5 * P + bob, P);
  const ph = Math.floor(timeMs / 140 + c.ph * 5) % 3;                    // espuma en la base de la aleta y la estela
  ctx.fillStyle = 'rgba(240,248,255,0.85)';
  const px = (dx, dy, w = 1) => ctx.fillRect(Math.round(fx + dx * f * P - (f < 0 ? w * P : 0)), Math.round(y + dy * P + bob), Math.ceil(w * P), Math.ceil(P));
  px(-4, 0, 9); px(4, -1, 2);
  for (let q = 0; q < (hunt ? 5 : 3); q++) { const d = 6 + q * 3 + ((ph + q) % 3); px(-d, (q % 2 ? 1 : -1) * (0.5 + q * 0.6), 2); }
  if (hunt) { px(6, -2, 2); px(7, 1, 1); px(-2, -2, 1); }
}

function drawOwl(ctx, c, x, gy, y, S, t, timeMs) {
  const face = c.face ?? 1;
  if (c.s === 'perch' || c.s === 'eat') {
    if (c.s === 'eat') shadow(ctx, x, gy, 3 * S, S, 0.18);
    const blink = Math.floor(timeMs / 140 + c.ph * 7) % 26 === 0;
    put(ctx, sprite(blink ? 'owl-blink' : 'owl', blink ? OWL.blink : OWL.perch, face), x, y, S);
    c.eyes = blink ? null : [x, y];
    return;
  }
  c.eyes = null;
  const fr = c.s === 'swoop' ? 'up' : Math.floor(timeMs / 160 + c.ph) % 2 ? 'up' : 'down';
  shadow(ctx, x, gy, 4 * S, 1.3 * S, 0.14);
  put(ctx, sprite('owl-' + fr, OWL[fr], face), x, y, S);
}

function drawRing(ctx, c, cam, t, S, timeMs) {
  c.ms ??= timeMs;
  const q = (timeMs - c.ms) / (c.life * 100);
  if (q >= 1) return;
  const r = (0.12 + (c.big ? 0.7 : 0.45) * q) * t, x = cam.x + c.x * t, y = cam.y + c.y * t;
  ctx.fillStyle = `rgba(230,244,255,${(0.6 * (1 - q)).toFixed(3)})`; pxOval(ctx, x, y, r, r * 0.45, false);
}

// De media distancia: patos como puntitos (blancos los machos, pardos las hembras, amarillos los patitos); en vuelo, oscuros.
function drawFar(ctx, list, cam, t, vw, vh, layer) {
  const u = Math.max(1, Math.round(t * 0.22));
  for (const c of list) {
    if (c.k !== 'duck' || isAir(c) !== (layer === 'air')) continue;
    const x = Math.round(cam.x + c.x * t), y = Math.round(cam.y + (c.y - c.z) * t);
    if (x < -5 || y < -5 || x > vw + 5 || y > vh + 5) continue;
    ctx.fillStyle = layer === 'air' ? '#2a2a30' : c.young ? '#f2d860' : c.sex === 'F' ? '#9a7650' : '#eceae2';
    const s = c.young ? Math.max(1, u - 1) : u;
    ctx.fillRect(x, y, s + (layer === 'air' ? s : 0), s);
    if (layer === 'ground' && !c.young && c.sex !== 'F') { ctx.fillStyle = '#2f7a46'; ctx.fillRect(x + (c.face > 0 ? s : -1), y - 1, Math.max(1, s >> 1), Math.max(1, s >> 1)); }
  }
}

// Después del velo de la noche: los ojos de los búhos brillan un poco en la oscuridad.
export function drawCritterGlow(ctx, grid, cam, dark) {
  if (dark < 0.3 || cam.z < HD_Z * 0.8 || !grid.critters) return;
  const S = TILE * cam.z / 16 * BODY;
  ctx.fillStyle = `rgba(255,214,90,${Math.min(0.9, dark).toFixed(2)})`;
  for (const c of grid.critters) {
    if (c.k !== 'owl' || !c.eyes || c.s !== 'perch') continue;
    const [x, y] = c.eyes, x0 = x - 4.5 * S, y0 = y - 10 * S;   // el sprite con contorno mide 9x11
    ctx.fillRect(Math.round(x0 + 2 * S), Math.round(y0 + 3 * S), Math.ceil(S), Math.ceil(S));
    ctx.fillRect(Math.round(x0 + 6 * S), Math.round(y0 + 3 * S), Math.ceil(S), Math.ceil(S));
  }
}
