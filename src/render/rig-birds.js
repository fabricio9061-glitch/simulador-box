// Las aves y el murciélago, armados por partes a partir de su dibujo (cabeza, cuerpo, alas, cola) y movidos por lo que
// hacen (ver critter-rig.js):
// · el pato nada cabeceando con cada palada, mira para atrás, se acicala las plumas del lomo, se sacude, estira un ala y
//   menea la cola; come con la cola para arriba pataleando; duerme con la cabeza en el lomo y a veces abre un ojo; en
//   tierra camina bamboleándose y picotea el suelo; vuela con las alas batiendo en un ciclo continuo;
// · el patito hace lo mismo, más ligero;
// · el búho gira la cabeza (a veces casi hasta la espalda), la ladea, parpadea despacio, se esponja y se sacude; come
//   desgarrando lo que tiene entre las garras; vuela con aletazos suaves y planeos, y baja en picada con las garras adelante;
// · el águila y el buitre planean con las puntas de las alas flexionándose y se ladean al girar; suben aleteando y el
//   águila se tira en picada con las alas cerradas; posados miran alrededor, se esponjan y desgarran la presa;
// · la golondrina bate rapidísimo y planea de a ratos; el murciélago aletea a los tumbos.
import { DUCK2, female2, OWL2, EAGLE2, SWALLOW2, VULTURE2, BAT2, DUCKLING2 } from './critter-art.js';
import { C, PI, clamp, frac, q, R, px, line, chain, stamp, warp, tilt, tri, bake, now, blink, foot, stepOn, flap } from './rig-kit.js';

const sgn = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
// El rumbo de vuelo cambia: cuánto gira (para ladearse), suavizado.
function turning(s) {
  const a = Math.atan2(s.vz, s.vx);
  let d = a - (s.head ?? a);
  if (d > PI) d -= 2 * PI; else if (d < -PI) d += 2 * PI;
  s.head = a;
  s.turn = (s.turn ?? 0) + ((s.dt > 0 ? d / s.dt : 0) - (s.turn ?? 0)) * Math.min(1, s.dt * 3);
  return s.turn;
}

// ---- pato ----
const DH = ['.GGG...', 'GgggG..', 'GghkGY.', 'GgggGYY'];
const DB = ['t..........cCCc..', 'tt.sssqsssscCCCc.', 'tsSssbbbsssCCCc..', '.tSSssssSSsssc...', '..SSSSSSSSSSS....'];
const DF = ['..............GG..', 'ttSssssssssscGGkYY', '.tSSssssCCCw......'];
const DUCK = { M: { head: DH, body: DB, fly: DF, rest: DUCK2.rest, dab: DUCK2.dabble }, F: { head: female2(DH), body: female2(DB), fly: female2(DF), rest: female2(DUCK2.rest), dab: female2(DUCK2.dabble) } };
const SHUT_M = { k: 'g' }, SHUT_F = { k: 'B' };

export function duckDraw(c, s, t) {
  const F = c.sex === 'F', K = F ? DUCK.F : DUCK.M, flying = c.flock || c.s === 'fly' || s.z > 0.12;
  const moving = s.v > 0.03, P = { a: 'swim', hx: 0, hy: 0, by: 0, head: 'f', closed: false, sx: 0, tail: 0, wing: 0, feet: 0, legs: null, w: 0 };
  if (flying) { P.a = 'fly'; P.w = flap(s, 3.4, 8); P.w2 = Math.round(Math.sin((s.wing - 0.1) * PI * 2) * 4) / 4; P.by = -Math.round(P.w * 0.8); }
  else if (c.s === 'dabble' && !s.att) { P.a = 'dab'; P.feet = Math.floor(t * 8 + s.q * 5) % 2; P.by = Math.sin(t * 6 + s.q) > 0.6 ? 1 : 0; }
  else if (c.s === 'sleep' || c.s === 'rest' || c.s === 'brood') { P.a = 'rest'; P.closed = c.s !== 'brood' && now(s, 'peek', t, 4, 12, 1.2) < 0; P.by = Math.sin(t * 1.6 + s.q * 4) > 0.75 ? -1 : 0; }
  else if (c.land) {
    if (moving) { P.a = 'walk'; stepOn(s, 5); P.legs = [0, 0.5].map(o => foot(s.ph, o, 0.6, 3, 1).map(Math.round)); P.sx = frac(s.ph) < 0.5 ? 1 : -1; P.by = -Math.round(0.5 - 0.5 * Math.cos(s.ph * PI * 4)); P.hx = frac(s.ph * 2) < 0.5 ? 1 : 0; }
    else { P.a = 'stand'; if (c.s === 'forage' && now(s, 'peck', t, 0.5, 1.6, 0.3) >= 0) P.a = 'peck'; }
  } else {                                                               // en el agua
    P.by = Math.sin(t * 1.7 + s.q * 6) > 0.4 ? 1 : 0;
    if (moving) P.hx = Math.sin(s.dist * 32 / 3) > 0 ? 1 : 0;             // cabecea con cada palada
    else if (now(s, 'preen', t, 6, 16, 2.4) >= 0) { P.head = 'preen'; P.hy = Math.sin(t * 11) > 0 ? 1 : 0; }
    else if (now(s, 'back', t, 3, 9, 1.3) >= 0) P.head = 'back';
    else if (now(s, 'shake', t, 14, 30, 0.5) >= 0) { P.sx = Math.sin(t * 60) > 0 ? 1 : 0; P.hx = P.sx; P.tail = P.sx; }
    else if (now(s, 'stretch', t, 18, 40, 0.9) >= 0) P.a = 'stretch';
    if (now(s, 'wag', t, 5, 14, 0.35) >= 0) P.tail = Math.sin(t * 40) > 0 ? 1 : -1;
  }
  if (!P.closed && P.a !== 'rest') P.closed = blink(s, t, 2, 7);
  const key = `${P.a}${F ? 1 : 0}${P.closed ? 1 : 0}|${P.head}${P.hx},${P.hy},${P.by},${P.sx},${P.tail},${P.feet}|${P.legs ?? ''}|${P.w},${P.w2 ?? ''}`;
  const img = bake(s, key, 26, 24, () => paintDuck(P, K, F));
  const land = c.land && !flying;
  return { img, ax: 13, ay: land ? 14 : 13, water: !flying && !land };   // como el dibujo de antes: en el agua, la panza abajo de la línea
}
function paintDuck(P, K, F) {
  const a = P.a, shut = P.closed ? (F ? SHUT_F : SHUT_M) : null;
  if (a === 'fly') {
    const by = 11 + P.by, back = by + 1;
    const wing = (w, near) => {                                          // ala de costado: la base en el lomo, la punta sube y baja y se va para atrás
      // arriba la punta se va para atrás; abajo barre hacia adelante y se ve más corta (de costado, el ala baja se acorta)
      const ty = back + Math.round(w * (w < 0 ? (near ? 7 : 6) : near ? 5 : 4)), tx = (w < 0 ? 5 + Math.round(w * 2) : 8 + Math.round(w * 2)) + (near ? 0 : 1), x0 = near ? 8 : 9, x1 = 13;
      const at = f => [x0 + (tx - x0) * f, back + (ty - back) * f], at1 = f => [x1 + (tx - x1) * f, back + (ty - back) * f];
      tri(x0, back, x1, back, tx, ty, near ? (F ? C.T : C.s) : (F ? C.B : C.S));
      const [a0, b0] = at(0.62), [a1, b1] = at1(0.62);
      tri(a0, b0, a1, b1, tx, ty, near ? (F ? C.M : C.S) : (F ? C.D : C.t));   // las plumas de la punta, más oscuras
      line(x0, back, ...at(0.45), near ? C.b : (F ? C.M : C.S));        // el espejo azul del ala
    };
    wing(P.w2, false);
    stamp(K.fly, 4, by, shut);
    wing(P.w, true);
    return;
  }
  if (a === 'dab') {                                                     // la cola para arriba, la cabeza bajo el agua, pataleando
    stamp(K.dab, 9, 7 + P.by);
    px(10 + P.feet, 6 + P.by, C.o); px(12 - P.feet, 7 + P.by, C.o);
    return;
  }
  if (a === 'rest') { stamp(K.rest, 5, 8 + P.by, shut); return; }
  const land = a === 'walk' || a === 'stand' || a === 'peck', bx = 4 + P.sx, by = (land ? 7 : 9) + P.by, tl = P.tail;
  if (land) {                                                            // las patas (en el agua no se ven)
    const L = P.legs ?? [[0, 0], [0, 0]];
    for (const [i, x0] of [[0, 10], [1, 13]]) { const [dx, lf] = L[i]; R(x0 + dx, by + 4, 1, 3 - lf, C.o); R(x0 + dx, by + 6 - lf, 2, 1, C.o); }
  }
  if (a === 'walk') tilt(P.sx * 0.1, 12);
  if (a === 'peck') tilt(0.12, 10);
  stamp(K.body, bx, by);
  if (tl) { R(bx, by, 2, 3, C.s); px(bx, by + tl, F ? C.M : C.t); px(bx + 1, by + 1 + tl, F ? C.M : C.t); }   // menea la cola
  if (a === 'stretch') { line(9, by, 6, by - 5, F ? C.B : C.S); line(10, by, 7, by - 5, C.b); line(11, by, 8, by - 4, F ? C.T : C.s); }   // estira un ala
  const hx = bx + 11 + P.hx, hy = by - 5 + P.hy;
  if (P.head === 'preen') { stamp(K.head, bx + 6, by - 2 + P.hy, shut, true); return; }   // la cabeza vuelta sobre el lomo
  if (a === 'peck') { stamp(K.head, hx + 1, hy + 4, shut); R(hx + 1, hy + 3, 2, 1, F ? C.B : C.w); tilt(0); return; }
  stamp(K.head, P.head === 'back' ? hx - 2 : hx, hy, shut, P.head === 'back');
  R(hx + 1, hy + 4, 3, 1, F ? C.B : C.w);                                // el collar
  tilt(0);
}

// ---- patito ----
const YH = ['.HH..', 'yyky.', 'yyyoo'];
const YB = ['Y........', 'YyHHHHHyy', '.yyYYyyyy', '.yyyyyyyy', '..YYYYYY.'];
export function ducklingDraw(c, s, t) {
  const moving = s.v > 0.03, P = { a: 'swim', hx: 0, by: 0, back: false, closed: false, legs: null, feet: 0 };
  if (c.s === 'dabble') { P.a = 'dab'; P.feet = Math.floor(t * 10 + s.q * 5) % 2; }
  else if (c.s === 'sleep' || c.s === 'rest') { P.a = 'rest'; P.closed = true; P.by = Math.sin(t * 2 + s.q * 4) > 0.7 ? -1 : 0; }
  else if (c.land) { P.a = 'walk'; if (moving) { stepOn(s, 3, 7); P.legs = [0, 0.5].map(o => foot(s.ph, o, 0.55, 2, 1).map(Math.round)); P.hx = frac(s.ph * 2) < 0.5 ? 1 : 0; } }
  else {
    P.by = Math.sin(t * 2.4 + s.q * 6) > 0.4 ? 1 : 0;
    if (moving) P.hx = Math.sin(s.dist * 32 / 2) > 0 ? 1 : 0;
    else if (now(s, 'back', t, 2, 6, 0.8) >= 0) P.back = true;
  }
  if (!P.closed) P.closed = blink(s, t, 1.5, 5);
  const key = `${P.a}${P.closed ? 1 : 0}${P.back ? 1 : 0}${P.hx},${P.by},${P.feet}|${P.legs ?? ''}`;
  const img = bake(s, key, 16, 14, () => {
    if (P.a === 'dab') { stamp(DUCKLING2.dabble, 5, 5 + P.by); px(6 + P.feet, 4, C.o); return; }
    const by = (P.a === 'walk' ? 5 : 6) + P.by;
    if (P.a === 'walk') { const L = P.legs ?? [[0, 0], [0, 0]]; for (const [i, x0] of [[0, 6], [1, 8]]) { const [dx, lf] = L[i]; R(x0 + dx, by + 4, 1, 2 - lf, C.o); } }
    stamp(YB, 3, by);
    stamp(YH, P.back ? 8 : 9 + P.hx, by - 2, P.closed ? { k: 'y' } : null, P.back);
  });
  const land = c.land;
  return { img, ax: 8, ay: 11, water: !land };
}

// ---- búho (de frente) ----
const OB = ['mmeeEeEeemm', 'meEeeEeeEem', 'mmeEeeeEemm', 'MmeeEeEeemM', '.MmmeEemmM.', '..MMmmmMM..'];
function owlHead(x, y, turn, eyes) {                                     // turn: -2..2 de costado; 3: de espaldas
  const tf = Math.round(turn * 0.5);
  px(x + tf, y, C.d); px(x + 10 + tf, y, C.d);                            // los penachos (giran menos que la cara)
  R(x, y + 1, 11, 4, C.m); px(x, y + 1, C.d); px(x + 10, y + 1, C.d);
  if (Math.abs(turn) >= 3) { R(x + 2, y + 2, 7, 2, C.M); px(x + 4, y + 2, C.m); px(x + 7, y + 3, C.m); px(x + 5, y + 1, C.M); return; }   // la nuca
  const cx = x + 5 + turn, cl = (i, j, col) => { if (i >= x && i <= x + 10) px(i, j, col); };
  for (let i = -4; i <= 4; i++) for (let j = 2; j <= 4; j++) cl(cx + i, y + j, Math.abs(i) === 4 && j !== 3 ? C.M : C.w);
  for (let j = 2; j <= 4; j++) cl(cx, y + j, C.Y);                       // el pico
  const open = eyes === 'open', lid = C.M;
  cl(cx - 3, y + 3, open ? C.y : lid); cl(cx - 2, y + 3, open || eyes === 'half' ? C.k : lid);
  cl(cx + 2, y + 3, open || eyes === 'half' ? C.k : lid); cl(cx + 3, y + 3, open ? C.y : lid);
}
export function owlDraw(c, s, t, o) {
  const night = !!o?.night;
  const perch = c.s === 'perch' || c.s === 'eat';
  if (!perch) {                                                          // en vuelo, de frente
    const swoop = c.s === 'swoop';
    const glide = !swoop && now(s, 'glide', t, 1.2, 3, 1.4) >= 0;       // aletazos suaves y planeos
    const w = swoop ? -1 : glide ? 0.25 : flap(s, 2.4, 8);
    const key = `f${w}${swoop ? 1 : 0}`;
    const img = bake(s, key, 26, 22, () => {
      const cx = 13, cy = 9;
      for (const sd of [-1, 1]) {                                        // las alas: del hombro a la muñeca y de ahí a la punta, con retraso
        const sx = cx + sd * 2, wx = sx + sd * 5, wy = cy - Math.round(w * 3.5), tx = wx + sd * 5, ty = wy - Math.round(w * 2.5) + (swoop ? -1 : 1);
        line(sx, cy, wx, wy, C.m, 2); line(wx, wy, tx, ty, C.M, 2); line(sx, cy + 1, wx, wy + 1, C.M);
      }
      R(cx - 2, cy - 2, 5, 5, C.m); R(cx - 1, cy - 3, 3, 1, C.d);
      px(cx - 1, cy - 2, C.w); px(cx, cy - 2, C.k); px(cx + 1, cy - 2, C.w);   // la cara
      R(cx - 1, cy, 3, 2, C.e); px(cx, cy, C.E);
      if (swoop) { px(cx - 1, cy + 3, C.Y); px(cx + 1, cy + 3, C.Y); px(cx - 1, cy + 4, C.Y); px(cx + 1, cy + 4, C.Y); }   // las garras adelante
    });
    return { img, ax: 13, ay: 12, eyes: null };
  }
  // posado: gira la cabeza, la ladea, parpadea, se esponja; comiendo, desgarra lo que tiene entre las garras
  const eat = c.s === 'eat';
  if (t >= (s.turnAt ??= t + 1)) { const r = Math.random(); s.turnTo = r < 0.12 ? (Math.random() < 0.5 ? -3 : 3) : Math.round((Math.random() * 2 - 1) * 2); s.turnAt = t + (Math.abs(s.turnTo) === 3 ? 1.2 : 1.5 + Math.random() * 4); }
  if (eat) s.turnTo = 0;
  s.tv = s.tv ?? 0;
  if (t >= (s.turnStep ?? 0) && s.tv !== s.turnTo) { s.tv += sgn(s.turnTo - s.tv); s.turnStep = t + 0.07; }   // gira de a un píxel, rápido
  const lean = now(s, 'lean', t, 5, 14, 1.5) >= 0 ? (s.q < 0.5 ? 1 : -1) : 0;   // ladea la cabeza, curioso
  const bob = night && !eat && now(s, 'bob', t, 4, 10, 0.8) >= 0 ? (Math.sin(t * 18) > 0 ? 1 : 0) : 0;   // cabecea para calcular la distancia a la presa
  const fluff = now(s, 'fluff', t, 12, 26, 0.7) >= 0;
  const slow = now(s, 'slow', t, 3, 8, 0.45) >= 0, eyes = slow ? (frac(t * 2.2) < 0.5 ? 'half' : 'shut') : blink(s, t, 2.5, 7) ? 'shut' : 'open';
  const tear = eat ? (Math.sin(t * 7 + s.q * 4) > 0.2 ? 3 : 1) : 0;
  const key = `p${s.tv},${lean},${bob},${fluff ? 1 : 0},${eyes},${tear}`;
  const img = bake(s, key, 26, 22, () => {
    const bx = 7, by = 8;
    if (fluff) { R(bx - 1, by + 1, 13, 3, C.m); R(bx, by + 4, 11, 1, C.M); }
    stamp(OB, bx, by);
    px(bx + 3, by + 6, C.Y); px(bx + 7, by + 6, C.Y);                     // las garras
    if (eat) { R(bx + 3, by + 5, 5, 2, C.S); px(bx + 7, by + 5, C.s); px(bx + 2, by + 6, C.S); }   // la presa
    owlHead(bx + lean, 3 + bob + tear, s.tv, eyes);
  });
  return { img, ax: 12, ay: 15, eyes: eyes === 'open' && Math.abs(s.tv) < 3 ? owlEyes(s.tv, lean, bob + tear) : null };
}
const owlEyes = (turn, lean, dy) => { const cx = 12 + turn + lean; return [[cx - 2, 6 + dy], [cx + 2, 6 + dy]]; };   // las pupilas (en el dibujo)

// ---- águila y buitre ----
const EH = EAGLE2.perch.slice(0, 4), EB = EAGLE2.perch.slice(4, 10), ET = EAGLE2.perch.slice(10);
const VH = VULTURE2.perch.slice(0, 4), VB = VULTURE2.perch.slice(4, 12);
// Alas abiertas (de frente): cada columna sube o baja según lo lejos que está del cuerpo (aleteo, alas en V, ladeo al girar).
function wings(rows, x, y, mid, lift, bank, body = 2) {
  warp(rows, x, y, i => { const d = Math.abs(i - mid); if (d <= body) return 0; const k = (d - body) / (mid - body); return Math.round(-(lift + (i < mid ? bank : -bank)) * k); });
}
export function raptorDraw(c, s, t) {
  const vul = c.k === 'vulture', perched = vul ? c.s === 'nest' || c.s === 'eat' || c.s === 'wait' || (c.s === 'home' && s.z < 0.5) || (c.s === 'down' && s.z < 0.5) : c.s === 'nest' || c.s === 'eat';
  if (!perched) {
    const turn = turning(s), bank = clamp(Math.round(turn * 1.2), -2, 2);
    const climbing = c.s === 'climb' || (c.s === 'home' && s.vz > 0.05) || (!vul && c.s === 'home');
    const dive = !vul && c.s === 'dive';
    let lift;
    if (dive) lift = 6;                                                  // en picada: las alas cerradas para arriba
    else if (climbing) lift = flap(s, vul ? 1.6 : 2.2, 8) * -3.5;         // sube aleteando
    else lift = Math.round(Math.sin(t * 0.8 + s.q * 6) * 1.3 + 0.6);      // planea: las puntas se flexionan con el viento
    const rows = vul ? VULTURE2.soar : EAGLE2.soar, mid = vul ? 13 : 12;
    const key = `s${lift},${bank}`;
    const img = bake(s, key, 32, 22, () => wings(rows, 3, 7, mid, lift, dive ? 0 : bank));
    return { img, ax: 3 + mid, ay: 7 + rows.length };
  }
  // posado: mira alrededor, se esponja, mueve la cola; comiendo desgarra la presa (el buitre pica y da saltitos)
  const eat = c.s === 'eat', wait = c.s === 'wait';
  const back = !eat && now(s, 'back', t, 3, 9, 1.4) >= 0, down = !eat && now(s, 'down', t, 4, 11, 1.2) >= 0;
  const rouse = now(s, 'rouse', t, 14, 30, 0.6) >= 0, flick = now(s, 'flick', t, 4, 10, 0.25) >= 0;
  const closed = blink(s, t, 2, 6);
  const tear = eat ? (Math.sin(t * (vul ? 9 : 6) + s.q * 4) > 0.1 ? 1 : 0) : 0;
  const hop = vul && eat && now(s, 'hop', t, 1.5, 4, 0.25) >= 0 ? -1 : 0;
  const key = `p${vul ? 1 : 0}${back ? 1 : 0}${down ? 1 : 0}${rouse ? 1 : 0}${flick ? 1 : 0}${closed ? 1 : 0}${tear}${hop}${wait ? 1 : 0}${eat ? 1 : 0}`;
  const img = bake(s, key, 32, 22, () => {
    const bx = 10, by = 8 + hop, shut = closed ? { k: vul ? 'Q' : 'w' } : null;
    if (rouse || wait) { R(bx - 2, by + 1, 3, 4, vul ? C.K : C.M); R(bx + 9, by + 1, 3, 4, vul ? C.K : C.M); if (wait) { R(bx - 4, by + 2, 2, 3, C.K); R(bx + 12, by + 2, 2, 3, C.K); } }   // se esponja (o se asolea con las alas abiertas)
    if (eat) { R(bx + 6, by + 6, 7, 3, C.D); R(bx + 7, by + 6, 4, 1, C.r); px(bx + 11, by + 7, C.r); }   // la presa (o la carroña)
    if (vul) {
      stamp(VB, bx, by);
      const hx = bx + (eat ? 3 + tear : down ? 1 : 0), hy = by - 4 + (eat ? 3 + tear * 2 : down ? 1 : 0);
      stamp(VH, back ? hx - 3 : hx, hy, shut, back);
    } else {
      stamp(EB, bx, by); stamp(ET, bx + (flick ? -1 : 0), by + 6);
      const hx = bx + (eat ? 2 : down ? 1 : 0), hy = by - 4 + (eat ? 2 + tear * 2 : down ? 1 : 0);
      stamp(EH, back ? hx - 2 : hx, hy, shut, back);
    }
  });
  return { img, ax: vul ? 16 : 15, ay: 16 };
}

// ---- golondrina ----
const SWB = ['zz........', '.zzzzzrrr.', '..zzqqqq..', '....k.k...'], SWH = ['.zzz..', 'zzzkzY'];
const SWF = ['.......zzz.......', 'zzZZZZzzkzzZZZZzz', '.zzZZzzrrrzzZZzz.', '...zz..qqq..zz...', '.......zzz.......', '......z...z......', '.....z.....z.....'];
export function swallowDraw(c, s, t) {
  if (c.s === 'roost') {                                                 // posada: mira, se acicala
    const back = now(s, 'back', t, 2, 6, 0.9) >= 0, preen = !back && now(s, 'preen', t, 6, 14, 1.4) >= 0, closed = blink(s, t, 1.5, 5);
    const nib = preen ? Math.floor(t * 9) % 2 : 0, key = `p${back ? 1 : 0}${preen ? 1 : 0}${closed ? 1 : 0}${nib}`;
    const img = bake(s, key, 14, 9, () => {
      stamp(SWB, 2, 3);
      stamp(SWH, preen ? 4 : back ? 5 : 6, preen ? 3 + nib : 2, closed ? { k: 'z' } : null, back || preen);
    });
    return { img, ax: 7, ay: 7 };
  }
  const glide = now(s, 'glide', t, 0.6, 2, 0.7) >= 0;                   // bate rapidísimo y planea de a ratos
  const lift = glide ? 1 : Math.round(flap(s, 6, 6) * -3);
  const key = `f${lift}`;
  const img = bake(s, key, 20, 14, () => wings(SWF, 1, 4, 8, lift, 0, 1));
  return { img, ax: 9, ay: 10 };
}

// ---- murciélago ----
export function batDraw(c, s, t) {
  const w = flap(s, 7 + s.q * 2, 6);
  const key = `${w}`;
  const img = bake(s, key, 22, 14, () => warp(BAT2.down, 1, 4, i => { const d = Math.abs(i - 9); return d <= 2 ? 0 : Math.round(w * 3 * (d - 2) / 7); }));
  return { img, ax: 10, ay: 11 };
}
