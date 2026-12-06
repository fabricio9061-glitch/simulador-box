// Dibujo de patos, ranas, búhos, murciélagos, peces que saltan y ondas en el agua, a la misma escala de píxel que el resto
// del arte (16 píxeles por casilla). De cerca se ven enteros; de media distancia, los patos son puntitos sobre el lago.
// layer 'ground': lo que está en el agua o en la orilla (antes que árboles y animales, que lo tapan).
// layer 'air': lo que vuela o está posado en lo alto (patos en vuelo, búhos, murciélagos), encima de todo.
import { TILE } from './terrain-render.js';
import { HD_Z, BODY } from './hd.js';
import { outlined } from './sprites.js';
import { HDPAL, DUCK2, DUCK2_ROW, female2, FROG2, OWL2, OWL2_EYES, EAGLE2, SWALLOW2, VULTURE2, CRAB2, TURTLE2, MONKEY2, JAGUAR2, SHARK2, FISH2 } from './critter-art.js';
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
const DUCKLING = {
  swim: ['....yyy.', '....ykyo', 'r..yyyy.', 'rrryyyy.', '.uuuuu..'],
  rest: ['....yyy.', '....yuyo', 'r..yyyy.', 'rrryyyy.', '.uuuuu..'],
  dabble: ['r....', 'ry...', '.yyy.', '..uyy'],
};
DUCKLING.walk = [...DUCKLING.swim, '..o..o..'];
const BAT = {
  up: ['a.......a', 'Aa.aaa.aA', '.AAaaaAA.', '....a....'],
  down: ['...aaa...', '.AAaaaAA.', 'Aa..a..aA', 'a.......a'],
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
// Golondrina posada (en el borde del nido), pichón asomando con el pico abierto y el nido de barro.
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
// Lo mismo con la paleta sombreada de los iconos (pato, rana, búho, águila y golondrina).
function sprite2(key, rows, face = 1) {
  const id = `hd-${key}:${face}`;
  let c = memo.get(id);
  if (c) return c;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const src = document.createElement('canvas'); src.width = w; src.height = h;
  const x = src.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (HDPAL[ch]) { x.fillStyle = HDPAL[ch]; x.fillRect(face > 0 ? i : w - 1 - i, j, 1, 1); } }));
  c = outlined(src, '#20161a');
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

const isAir = c => ((c.k === 'monkey' || c.k === 'jaguar') && c.z > 0.3) || c.k === 'owl' || c.k === 'bat' || c.k === 'eagle' || c.k === 'swallow' || (c.k === 'vulture' && c.s !== 'eat' && c.s !== 'wait') || (c.k === 'duck' && (!!c.flock || c.z > 0.25));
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
  if (layer === 'ground') drawShoreMarks(ctx, grid, cam, t, S, vw, vh);   // cuevas de cangrejo y nidos de tortuga
  for (const c of list) {
    if (c.k === 'ring' || c.gone || isAir(c) !== (layer === 'air')) continue;
    if (c.k === 'crab' && (c.s === 'hole' || c.s === 'hib')) { c.rx = null; continue; }
    if ((c.k === 'owl' && c.s === 'roost') || (c.k === 'frog' && (c.s === 'under' || c.s === 'hib'))) {   // escondidos: se ven apenas
      c.rx = null;
      const x = cam.x + c.x * t, y = cam.y + (c.y - c.z) * t;
      if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) continue;
      if (c.k === 'owl') { ctx.globalAlpha = 0.8; put(ctx, sprite2('owl-blink', OWL2.blink, c.face ?? 1), x, y, S); ctx.globalAlpha = 1; continue; }   // dormido entre las hojas
      const hib = c.s === 'hib';
      ctx.globalAlpha = hib ? 0.22 : 0.38;                               // en el fondo del agua (o enterrada en el barro, más tapada)
      put(ctx, sprite2('frog', FROG2.sit, c.face ?? 1), x, y + S, S, hib ? 2 : 0);
      ctx.globalAlpha = 1;
      if (!hib && Math.floor(timeMs / 700 + c.ph * 7) % 5 === 0) {       // burbujitas que suben
        const P = Math.max(1, Math.round(S)), k = (timeMs / 120 + c.ph * 9) % 6;
        ctx.fillStyle = 'rgba(230,245,255,0.75)'; ctx.fillRect(Math.round(x + 2 * P), Math.round(y - (4 + k) * P), P, P);
        if (k > 3) ctx.fillRect(Math.round(x - P), Math.round(y - (2 + k) * P), P, P);
      }
      continue;
    }
    if (c.rx == null || Math.abs(c.rx - c.x) > 3 || Math.abs(c.ry - c.y) > 3) { c.rx = c.x; c.ry = c.y; c.rz = c.z; }
    else { c.rx += (c.x - c.rx) * k; c.ry += (c.y - c.ry) * k; c.rz += (c.z - c.rz) * k; }
    const x = cam.x + c.rx * t, gy = cam.y + c.ry * t, y = gy - c.rz * t;
    if (x < -40 || x > vw + 40 || y < -40 || gy > vh + 40) continue;
    if (c.k === 'duck') drawDuck(ctx, c, x, gy, y, S, t, timeMs);
    else if (c.k === 'frog') drawFrog(ctx, c, grid, cam, x, gy, y, S, t, timeMs);
    else if (c.k === 'owl') drawOwl(ctx, c, x, gy, y, S, t, timeMs);
    else if (c.k === 'eagle') drawEagle(ctx, c, x, gy, y, S, timeMs);
    else if (c.k === 'vulture') {
      const face = c.face ?? 1;
      if (c.s === 'soar' || c.s === 'climb' || (c.s === 'home' && c.rz > 0.5) || (c.s === 'down' && c.rz > 0.5)) { shadow(ctx, x, gy, 8 * S, 2 * S, 0.1); put(ctx, sprite2('vulture-soar', VULTURE2.soar, face), x, y, S); }
      else {
        const pecking = c.s === 'eat' && Math.floor(timeMs / 260 + c.ph * 3) % 3 !== 0;
        if (c.rz < 0.2) shadow(ctx, x, gy, 5 * S, 1.4 * S, 0.2);
        put(ctx, sprite2(pecking ? 'vulture-eat' : 'vulture', pecking ? VULTURE2.eat : VULTURE2.perch, face), x, y, S);
      }
    }
    else if (c.k === 'swallow') {
      if (c.s === 'roost') {
        if (c.young && c.inNest) { const fr = Math.floor(timeMs / 180 + c.ph * 5) % 2 ? 'a' : 'b'; put(ctx, sprite('swchick-' + fr, SWALLOW_CHICK[fr], c.face ?? 1), x, y, S * 2); }
        else put(ctx, sprite2('swallow-perch', SWALLOW2.perch, c.face ?? 1), x, y, S);
        continue;
      }
      const fr = Math.floor(timeMs / 55 + c.ph * 3) % 2 ? 'up' : 'down';
      shadow(ctx, x, gy, 4 * S, 1.2 * S, 0.14);
      put(ctx, sprite2('swallow-' + fr, SWALLOW2[fr], c.face ?? 1), x, y, S);
    } else if (c.k === 'shark') drawShark(ctx, c, x, y, S, timeMs);
    else if (c.k === 'stranded') drawStranded(ctx, c, x, gy, S, timeMs);
    else if (c.k === 'anteater') {
      const face = c.face ?? 1, dig = c.s === 'dig';
      if (!c.young) shadow(ctx, x, gy, 8 * S, 1.8 * S, 0.22);
      if (c.s === 'sleep' || c.young) { put(ctx, sprite('anteater-sleep', ANTEATER.sleep, face), x, y, S); continue; }   // la cría, hecha un ovillo en el lomo de la madre
      const step = dig ? Math.floor(timeMs / 160 + c.ph) % 2 : Math.floor(timeMs / 200 + c.ph) % 2, fr = (dig ? 'd' : 'w') + step;
      put(ctx, sprite('anteater-' + fr, [...(dig ? ANTEATER.dig : ANTEATER.body), ...(step ? ANTEATER.b : ANTEATER.a)], face), x, y, S);
      if (dig && Math.floor(timeMs / 120) % 3 === 0) { ctx.fillStyle = '#e07a8a'; ctx.fillRect(Math.round(face > 0 ? x + 14 * S : x - 16 * S), Math.round(y - 3 * S), Math.max(1, Math.round(2 * S)), Math.max(1, Math.round(S * 0.6))); }   // la lengua
    }
    else if (c.k === 'crab') {
      const s2 = S * (c.young ? 0.6 : 1), moving = c.s === 'walk' || c.s === 'home' || c.s === 'chase';
      shadow(ctx, x, gy, 7 * s2, 1.6 * s2, 0.2);
      const fr = moving ? (Math.floor(timeMs / 90 + c.ph * 3) % 2 ? 'b' : 'a') : (c.s === 'pick' && Math.floor(timeMs / 300 + c.ph * 4) % 3 === 0 ? 'b' : 'a');
      put(ctx, sprite2('crab-' + fr, CRAB2[fr]), x, y, s2);
    } else if (c.k === 'turtle') drawTurtle(ctx, c, grid, x, gy, y, S, timeMs);
    else if (c.k === 'monkey') {
      const face = c.face ?? 1;
      if (c.young && c.mom) { put(ctx, sprite2('monkey-baby', MONKEY2.baby, face), x, y, S); continue; }
      const s2 = c.young ? S * 0.75 : S;
      if (c.z < 0.25) shadow(ctx, x, gy, 4 * s2, 1.2 * s2, 0.2); else shadow(ctx, x, gy, 3 * s2, s2, 0.08);
      if (c.climb) { const fr = Math.floor(timeMs / 150 + c.ph * 3) % 2 ? 'climbB' : 'climbA'; put(ctx, sprite2('monkey-' + fr, MONKEY2[fr], face), x - face * 4 * s2, y, s2); continue; }   // abrazado al tronco
      const going = c.s === 'walk' || c.s === 'jump' || c.s === 'flee' || c.s === 'bed' || c.s === 'up' || c.s === 'down';
      if (going) { const fr = Math.floor(timeMs / 120 + c.ph * 3) % 2 ? 'b' : 'a'; put(ctx, sprite2('monkey-' + fr, MONKEY2[fr], face), x, y, s2); }
      else { const bob = c.s === 'eat' && Math.floor(timeMs / 260 + c.ph * 5) % 2 ? s2 : 0; put(ctx, sprite2('monkey-sit', MONKEY2.sit, face), x, y + bob, s2); }
    }
    else if (c.k === 'jaguar') {
      const face = c.face ?? 1, s2 = S;
      if (c.z < 0.25) shadow(ctx, x, gy, (c.young ? 7 : 12) * s2, 1.8 * s2, 0.22); else shadow(ctx, x, gy, 6 * s2, s2, 0.08);
      if (c.young) { const fr = c.s === 'walk' && Math.floor(timeMs / 140 + c.ph * 3) % 2 ? 'cubB' : 'cub'; put(ctx, sprite2('jaguar-' + fr, JAGUAR2[fr], face), x, y, s2); continue; }
      if (c.s === 'rest' || c.s === 'eat' || c.s === 'stalk') put(ctx, sprite2('jaguar-rest', JAGUAR2.rest, face), x, y + (c.s === 'eat' && Math.floor(timeMs / 300 + c.ph * 5) % 2 ? s2 : 0), s2);
      else { const fr = Math.floor(timeMs / (c.s === 'pounce' ? 60 : 140) + c.ph * 3) % 2 ? 'b' : 'a'; put(ctx, sprite2('jaguar-' + fr, JAGUAR2[fr], face), x, y, s2); }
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
// Los peces que nadan bajo el agua de una casilla en este momento (siempre los mismos: salen de la casilla y la hora).
function schoolAt(grid, tx, ty, timeMs) {
  const W = grid.w, i = ty * W + tx, bio = grid.map.bio;
  if (!grid.lakeWet[i]) return [];
  const L = grid.lakes[grid.lakeId[i]];
  if (!L) return [];
  const h = hash(tx, ty, 61);
  let n = 0;
  const sf = grid.critterState?.seaFish ?? 0.85;                          // en el mar: tantos cardúmenes como peces queden
  if (L.sea) n = (bio[i] === B.shallow ? h < 0.07 * sf : bio[i] === B.ocean && h < 0.03 * sf) ? 2 + Math.floor(hash(tx, ty, 62) * (1 + 2 * sf)) : 0;
  else n = grid.lakeRank[i] >= 2 && L.level >= 15 && h < 0.2 * Math.min(1, (L.fish ?? 0) / Math.max(1, L.fishMax)) ? 1 : 0;
  const out = [];
  for (let k = 0; k < n; k++) {
    const h2 = hash(tx + k * 7, ty, 63), dir = h2 < 0.5 ? 1 : -1, sp = (0.00022 + h2 * 0.00018) * dir;
    const ang = timeMs * sp + h * 60 - k * 0.5, rx = 0.55 + k * 0.08, ry = 0.3 + k * 0.05;
    const fx = tx + 0.5 + Math.cos(ang) * rx, fy = ty + 0.5 + Math.sin(ang) * ry;
    if (!grid.lakeWet[Math.floor(fy) * W + Math.floor(fx)]) continue;  // se metió bajo la orilla: no se ve
    out.push({ x: fx, y: fy, hx: -Math.sin(ang) * rx * dir, h, k, L, sea: !!L.sea, tx, ty, n });
  }
  return out;
}
// El pez que nada más cerca de donde se tocó (para abrir su ficha).
export function swimFishNear(grid, wx, wy, r, timeMs) {
  if (!grid.lakes || !grid.lakeWet) return null;
  let best = null, bd = r;
  for (let ty = Math.floor(wy - r - 1); ty <= Math.ceil(wy + r + 1); ty++) for (let tx = Math.floor(wx - r - 1); tx <= Math.ceil(wx + r + 1); tx++) {
    if (tx < 0 || ty < 0 || tx >= grid.w || ty >= grid.h) continue;
    for (const f of schoolAt(grid, tx, ty, timeMs)) { const d = Math.hypot(f.x - wx, f.y - wy); if (d < bd) { bd = d; best = f; } }
  }
  return best && { ...best, d: bd };
}

function drawSchools(ctx, grid, cam, t, vw, vh, timeMs, dark) {
  if (!grid.lakes || !grid.lakeWet) return;
  const W = grid.w, u = t / 16;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), x1 = Math.min(W - 1, Math.ceil((vw - cam.x) / t) + 1);
  const y0 = Math.max(0, Math.floor(-cam.y / t) - 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1);
  if ((x1 - x0) * (y1 - y0) > 9000) return;
  const a = 0.34 * (1 - (dark ?? 0) * 0.7);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!grid.lakeWet[ty * W + tx]) continue;
    for (const { x: fx, y: fy, hx, h, k, L } of schoolAt(grid, tx, ty, timeMs)) {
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
    const img = sprite2(`d${F ? 'f' : 'm'}-${fr}`, F ? female2(DUCK2[fr]) : DUCK2[fr], face);
    put(ctx, img, x, y + (img.height - 3 - DUCK2_ROW[fr]) * S, S);      // el cuerpo a la misma altura en los dos cuadros
    return;
  }
  const pose = c.s === 'dabble' ? 'dabble' : c.s === 'sleep' || c.s === 'rest' ? 'rest' : c.land ? 'walk' : 'swim';
  const img = young ? sprite(`dy-${pose}`, DUCKLING[pose], face) : sprite2(`d${F ? 'f' : 'm'}-${pose}`, F ? female2(DUCK2[pose]) : DUCK2[pose], face);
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
  put(ctx, sprite2(air ? 'frog-hop' : 'frog', air ? FROG2.hop : FROG2.sit, face), x, y, S);
  if (!air && c.sing && Math.floor(timeMs / 380 + c.ph) % 3 !== 0) {    // buche inflado al croar
    const big = Math.floor(timeMs / 380 + c.ph) % 3 === 1 ? 1 : 0.6;
    ctx.fillStyle = '#eef0c8';
    pxOval(ctx, x + face * 4.5 * S, y - 3 * S, (1.2 + big) * S, (1 + big * 0.8) * S);
  }
  if (c.lick && (grid.tickNow ?? 0) <= c.lick.until) {                 // ¡lengüetazo!
    ctx.fillStyle = '#e0607a'; pxLine(ctx, x + face * 6 * S, y - 5 * S, cam.x + c.lick.x * t, cam.y + c.lick.y * t);
  }
}

function drawEagle(ctx, c, x, gy, y, S, timeMs) {
  const face = c.face ?? 1;
  if (c.s === 'nest' || c.s === 'eat') { if (c.s === 'eat') shadow(ctx, x, gy, 3 * S, S, 0.2); put(ctx, sprite2('eagle-perch', EAGLE2.perch, face), x, y, S); return; }
  const fr = c.s === 'dive' ? 'flap' : c.s === 'climb' || c.s === 'home' ? (Math.floor(timeMs / 200 + c.ph) % 2 ? 'flap' : 'soar') : 'soar';
  shadow(ctx, x, gy, 7 * S, 1.8 * S, 0.12);                           // la sombra del águila pasa por el suelo
  put(ctx, sprite2('eagle-' + fr, EAGLE2[fr], face), x, y, S);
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
// Tiburón o pez fuera del agua: vivo, coletea y salta; muerto, queda quieto panza arriba. En agua dulce, medio hundido.
function drawStranded(ctx, c, x, gy, S, timeMs) {
  const shark = c.what === 'shark', img = sprite2(shark ? 'shark-out' : 'fish-out', shark ? SHARK2.a : FISH2.lake, c.face ?? 1);
  const w = img.width * S, h = img.height * S;
  if (!c.fresh) shadow(ctx, x, gy, w * 0.42, 1.6 * S, 0.22);
  const k = Math.floor(timeMs / (shark ? 260 : 180) + c.ph * 3) % 4, hop = !c.dead && k === 1 ? (shark ? 2 : 3) * S : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(gy - h / 2 - hop));
  if (c.dead) { ctx.scale(1, -1); ctx.globalAlpha = 0.85; }
  else ctx.rotate((k === 0 ? -1 : k === 2 ? 1 : 0) * (shark ? 0.12 : 0.3));
  if (c.fresh) ctx.globalAlpha *= 0.75;
  ctx.drawImage(img, -Math.round(w / 2), -Math.round(h / 2), Math.ceil(w), Math.ceil(h));
  ctx.restore();
}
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

// Tortuga marina: en el agua se ve el caparazón (y la cabeza cuando sube a respirar); en la playa se arrastra con las aletas.
function drawTurtle(ctx, c, grid, x, gy, y, S, timeMs) {
  const face = c.face ?? 1;
  if (c.young) { shadow(ctx, x, gy, 4 * S, 0.9 * S, 0.2); const fb = Math.floor(timeMs / 160 + c.ph * 3) % 2 ? 'babyB' : 'baby'; put(ctx, sprite2('turtle-' + fb, TURTLE2[fb], face), x, y, S); return; }
  const i = Math.floor(c.y) * grid.w + Math.floor(c.x), wet = grid.lakeWet?.[i] && grid.lakes?.[grid.lakeId[i]]?.sea;
  const s2 = S;
  if (wet) {
    ctx.globalAlpha = 0.85;
    const bob = Math.round(Math.sin(timeMs / 500 + c.ph) * 0.6) * s2;
    put(ctx, sprite2('turtle-a', TURTLE2.a, face), x, y + 3 * s2 + bob, s2, 4);   // las aletas quedan bajo el agua
    ctx.globalAlpha = 1;
    return;
  }
  shadow(ctx, x, gy, 12 * s2, 1.8 * s2, 0.22);
  const moving = c.s === 'crawl' || c.s === 'back' || c.s === 'out';
  const fr = moving ? (Math.floor(timeMs / 420 + c.ph) % 2 ? 'b' : 'a') : c.s === 'dig' ? (Math.floor(timeMs / 250) % 2 ? 'b' : 'a') : 'a';
  put(ctx, sprite2('turtle-' + fr, TURTLE2[fr], face), x, y, s2);
}
// En la arena: la boca de la cueva de cada cangrejo y los nidos de tortuga (un montículo con las huellas).
function drawShoreMarks(ctx, grid, cam, t, S, vw, vh) {
  const P = Math.max(1, Math.round(S));
  for (const c of grid.critters) {
    if (c.k !== 'crab' || c.gone || c.home == null) continue;
    const x = Math.round(cam.x + (c.home % grid.w + 0.5) * t), y = Math.round(cam.y + (((c.home / grid.w) | 0) + 0.6) * t);
    if (x < -10 || x > vw + 10 || y < -10 || y > vh + 10) continue;
    ctx.fillStyle = 'rgba(120,96,60,0.55)'; ctx.fillRect(x - 3 * P, y - P, 6 * P, 2 * P);
    ctx.fillStyle = 'rgba(40,28,18,0.85)'; ctx.fillRect(x - 2 * P, y - P, 4 * P, P); ctx.fillRect(x - P, y, 2 * P, P);
    if (c.s === 'hole' && Math.floor((grid.tickNow ?? 0) / 90 + c.ph * 7) % 4 !== 0) {   // asoma los ojitos desde la cueva
      ctx.fillStyle = '#d04a3a'; ctx.fillRect(x - 2 * P, y - 3 * P, P, 2 * P); ctx.fillRect(x + P, y - 3 * P, P, 2 * P);
      ctx.fillStyle = '#141018'; ctx.fillRect(x - 2 * P, y - 4 * P, P, P); ctx.fillRect(x + P, y - 4 * P, P, P);
    }
  }
  for (const n of grid.critterState?.turtleNests ?? []) {
    const x = Math.round(cam.x + n.x * t), y = Math.round(cam.y + n.y * t);
    if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) continue;
    ctx.fillStyle = 'rgba(150,120,70,0.5)'; ctx.fillRect(x - 5 * P, y - P, 10 * P, 2 * P); ctx.fillRect(x - 3 * P, y - 2 * P, 6 * P, P);
    ctx.fillStyle = 'rgba(110,85,50,0.45)';
    for (let k = 1; k <= 4; k++) { ctx.fillRect(x - 2 * P, y + (k * 2 + 1) * P, P, P); ctx.fillRect(x + 2 * P, y + (k * 2) * P, P, P); }   // las huellas de las aletas hacia el mar
  }
}

function drawOwl(ctx, c, x, gy, y, S, t, timeMs) {
  const face = c.face ?? 1;
  if (c.s === 'perch' || c.s === 'eat') {
    if (c.s === 'eat') shadow(ctx, x, gy, 3 * S, S, 0.18);
    const blink = Math.floor(timeMs / 140 + c.ph * 7) % 26 === 0;
    put(ctx, sprite2(blink ? 'owl-blink' : 'owl', blink ? OWL2.blink : OWL2.perch, face), x, y, S);
    c.eyes = blink ? null : [x, y];
    return;
  }
  c.eyes = null;
  const fr = c.s === 'swoop' ? 'up' : Math.floor(timeMs / 160 + c.ph) % 2 ? 'up' : 'down';
  shadow(ctx, x, gy, 4 * S, 1.3 * S, 0.14);
  put(ctx, sprite2('owl-' + fr, OWL2[fr], face), x, y, S);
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
    const [x, y] = c.eyes, x0 = x - 6.5 * S, y0 = y - 13 * S;   // el sprite con contorno mide 13x14
    for (const [ex, ey] of OWL2_EYES) ctx.fillRect(Math.round(x0 + (ex + 1) * S), Math.round(y0 + (ey + 1) * S), Math.ceil(S), Math.ceil(S));
  }
}
