// Los de la costa helada (world/seals.js, penguins.js y polar-bears.js), fuera del agua. Nadando, la foca y el pingüino se ven desde arriba
// (from-above.js) y el oso asoma el lomo y la cabeza.
import { birdWeather } from './avian.js?v=945';
import { newBody, stepBody, paintBody, bodyKey, mix as blend } from './body.js?v=945';
import { babyScaled } from './young.js?v=945';
import { deadDef } from './beasts.js?v=945';
import { lookOf } from './bodies.js?v=945';
import { isPup } from '../world/seals.js';
import { fightMotion, boutAt, STANDS_UP } from './fight-acts.js?v=945';
import { foePoints, nowTick } from './jaguar-acts.js?v=945';
import { flesh, limb, voval } from './flesh.js?v=945';
import { embraced, fitBlow, joltPose, takeBlow, clamp, mix, ease, PRE } from './gestures.js?v=945';
import { hugs, bake, now, blink, px, R, line } from './rig-kit.js?v=945';
import { dozing } from '../world/critter-mind.js';

// ---------------------------------------------------------------- oso polar
const plans = new Map();
function plan(k) { if (!plans.has(k)) { const D = deadDef('polar', {}); plans.set(k, k < 1 ? { ...babyScaled(D, k, 'polar'), col: D.col } : D); } return plans.get(k); }
const POLAR = { wait: 'stalk', stalk: 'stalk', pounce: 'run', eat: 'eat', rest: 'lie', took: 'eat' };
// Qué golpe se le ve (ai/fight-moves.js: bout) o cómo caza. null: lo de siempre.
function polarAct(c, s, moving, T) {
  const f = c.spo;
  if (!f) return c.s === 'pounce' && c.near < 1.3 ? 'lunge' : (c.s === 'eat' || c.s === 'took') && c.grip > T ? 'press' : null;
  if (f.st === 'wait') return null;
  const blow = boutAt(f, T); if (blow) return blow[0];
  return f.st === 'fight' || !moving ? 'loom' : f.st === 'come' ? 'drive' : null;
}
export function polarBody(c, s, t, o) {
  const k = c.young ? Math.round(Math.min(0.85, Math.max(0.35, c.sz ?? 0.5)) * 20) / 20 : 1, P = plan(k), moving = s.v > 0.04;
  if (!s.body || s.k !== k) { s.body = newBody(P); s.k = k; }
  const B = s.body, face = c.face ?? 1, spo = c.spo;
  let mode = o?.wet ? 'swim' : POLAR[c.s] ?? 'stand';
  if (mode === 'lie') mode = moving ? 'walk' : dozing(c) ? 'sleep' : 'lie';
  else if (mode === 'stalk' && c.s === 'wait') mode = now(s, 'up', t, 6, 14, 3) >= 0 ? 'alert' : 'low';                      // echado contra el borde; cada tanto levanta la cabeza
  else if (mode === 'stand' && moving) mode = s.v > 1.6 ? 'run' : 'walk';
  else if (mode === 'eat' && moving) mode = 'stalk';
  if (spo?.st === 'wait') mode = 'lie';
  const T = nowTick(o), own = c.young ? null : polarAct(c, s, moving, T), act = o?.wet && (own === 'loom' || own === 'drive' || own === 'press') ? null : own; let L = act && fightMotion(act, 'polar', act === 'lunge' ? { u: Math.max(0, 1 - Math.max(0, c.near - 0.3)) } : spo ?? {}, P, k, foePoints(spo, o), t, T % 1, { reel: spo?.reel }, 'M', s.q);
  if (L && !o?.wet && o?.foe?.tall && act !== 'loom') { const bl = boutAt(spo ?? {}, T); if (bl) L = fitBlow(L, act, P, bl[1], o.foe, P.pose[act], Math.round(T - bl[1]), t); }   // contra uno más bajo o más alto, el golpe va a donde está
  if (L) { mode = act; if (o?.wet && L.pose) L.pose = { ...L.pose, h: Math.min(L.pose.h ?? 1, 1) * 0.66 }; }   // nadando también pega: saca el pecho del agua
  if (mode === 'stand' && (s.att || s.mood === 'freeze' || s.mood === 'air')) mode = 'alert';
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  const tear = mode === 'eat' ? Math.max(0, Math.sin(t * 4 + s.q * 5)) : 0, hurt = mode === 'sleep' ? null : takeBlow(P, o?.hurt, o?.blow, moving), gape = hurt ? Math.max(L?.gape ?? 0, hurt.gape) : L ? L.gape : tear > 0.5 ? 0.5 : c.s === 'pounce' ? 0.6 : mode === 'lie' && now(s, 'yawn', t, 16, 36, 1.4) >= 0 ? 1 : 0;
  const look = L ? [0, 0, 0] : s.att?.behind ? [-1, -1, -0.3] : lookOf(s, t, mode);
  B.flat = !!L?.flat || !!hurt; B.strike = L?.strike ?? null;
  stepBody(B, P, { mode, step: s.step, v: s.v * 32 / k, run: mode === 'run' || mode === 'lunge' || mode === 'drive' && s.v > 1.6, slope: o?.wet ? 0 : o?.slope ?? 0, look, gape, tear, reach: hurt?.down ? null : L?.reach, pose: hurt ? joltPose(P.pose[mode] ?? P.pose.stand, L?.pose, hurt) : L?.pose, wet: !!o?.wet }, s.dt);
  B.shut = !!hurt?.shut || mode === 'sleep' || blink(s, t, 2, 6);
  if (hurt?.r > 0.4 || STANDS_UP.has(mode)) s.tallU = t + 0.8;
  const W = L ? 76 : 58, H = mode === 'rear' || (s.tallU ?? 0) > t ? 48 : 34, ox = L ? 34 : 27, oy = H - 2;
  hugs(hurt?.down || o?.wet ? null : embraced(L, act, o?.foe));
  const img = bake(s, bodyKey(B) + (B.shut ? 1 : 0) + mode, W, H, () => paintBody(B, P, ox, oy, {}), P.col.rim);
  return { img, ax: ox, ay: oy };
}

// ---------------------------------------------------------------- foca
const S_COL = { base: '#aab2b8', back: '#949da5', belly: '#d3d7d6', head: '#4c5058', headF: '#7b828b', harp: '#50555e', harpF: '#78808a', flip: '#5f666f', far: '#454a52', nose: '#16181d', whisk: '#e8eaea', rim: '#2b3038' };
const S_KID = { base: '#b4bbc0', back: '#9ba4ab', belly: '#dcdfdd', head: '#a5adb4', flip: '#737b84', far: '#596069', nose: '#16181d', whisk: '#eef0f0', rim: '#343a42' };
const S_PUP = { base: '#f6f4ec', back: '#ffffff', belly: '#dfe0dc', head: '#fbfaf5', flip: '#d4d4ce', far: '#b9bcba', nose: '#16181d', whisk: '#c4c6c4', rim: '#66717b' };
const SPOTS = [[10, -6], [14, -8.4], [17, -5.6], [21, -9], [13, -3.6], [24, -6], [19, -3.4], [27, -7.6]];
// En tierra pelea con el pecho y el cuello (así lo hacen las focas de verdad): se levanta, echa la cabeza atrás y la descarga con la boca abierta (bite), choca
// pecho contra pecho (shove) o lo prende del cuero y tironea (grab). → hasta dónde van la cabeza y el pecho, en puntos de su dibujo. null: no está pegando.
const SEAL_END = { bite: 6, shove: 7, grab: 9 };
function sealBlow(s, o, G) {
  const u = o?.blow, f = o?.foe; if (u == null || !f) { s.way = null; return null; }
  if (!s.way || (u < 0 && s.wayU >= 0)) { const r = (Math.sin((o.tick ?? 0) * 12.9 + s.q * 78) * 43758.5) % 1, q = Math.abs(r); s.way = f.tall < 7 ? (q < 0.6 ? 'bite' : 'grab') : q < 0.4 ? 'shove' : q < 0.8 ? 'bite' : 'grab'; }
  s.wayU = u; const way = o.way ?? s.way, end = SEAL_END[way]; if (u >= end) return null;
  const held = end * 0.6, wind = u < -2.5 ? ease((u + PRE) / 4) : u < 0 ? 1 - ease((u + 2.5) / 2.5) : 0, go = u < -2.5 ? 0 : u < 0 ? ease((u + 2.5) / 2.5) : u < held ? 1 : 1 - ease((u - held) / (end - held)), on = u >= 0 && u < held;
  const edge = 21 + f.d - f.half, sh = on && way !== 'shove' ? Math.sin(u * 2.6) : 0, tug = on && way === 'grab' ? Math.max(0, Math.sin(u * 1.5)) : 0, y = G - clamp(f.tall * 0.7, 3.4, 16);
  const chest = way === 'shove' ? clamp(edge - 34, -1, 7) * go : clamp(edge - 39, -1, 5) * go, up = (way === 'shove' ? 5.5 : clamp((G - y - 6) * 0.45, 0, 5)) * go + 3 * wind;   // cuánto adelanta y levanta el pecho
  const hx = way === 'shove' ? 32 + chest * 0.9 - 2 * wind : mix(31 - 1.5 * wind, clamp(edge - 1, 33, 45), go) - tug * 2.5, hy = way === 'shove' ? G - 12 - up * 0.9 - 1.5 * wind : mix(G - 11 - 3.5 * wind, y, go) + sh * 1.3;
  return { hx, hy, chest: chest - tug * 1.5 - wind * 1.5, up, g: way === 'shove' ? (go > 0.3 ? 0.5 : 0) : u < 0 ? Math.max(wind * 0.7, go) : on ? 0.35 : 0.6 };
}
// Le pegaron: de adelante, encoge el cuello y levanta el pecho; de atrás, estira la cabeza para arriba.
function sealHurt(h, G) {
  if (!h || !(h.k > 0.1) || h.u >= 9) return null; const r = (h.u < 1.6 ? ease((h.u + 0.6) / 2.2) : h.u < 3.5 ? 1 : 1 - ease((h.u - 3.5) / 5.5)) * clamp(0.4 + 0.8 * h.k, 0, 1.2);
  return { hx: 33.4 - (h.front > 0 ? 5 : -1.5) * r, hy: G - 11 - (h.front > 0 ? 3 : 4.5) * r, chest: -1.8 * h.front * r, up: 2.6 * r, g: 0.8 * r };
}
export function sealBody(c, s, t, o) {
  const pup = isPup(c, o?.tick ?? 0), col = pup ? S_PUP : c.young ? S_KID : S_COL, F = c.sex === 'F', moving = s.v > 0.02;
  const up = moving || s.att || s.mood === 'freeze' || c.s === 'flee' || (pup ? now(s, 'call', t, 4, 10, 2.4) >= 0 : now(s, 'up', t, 7, 18, 4) >= 0), sleep = !up && dozing(c);
  s.nk = (s.nk ?? 0) + ((up ? 1 : 0) - (s.nk ?? 0)) * Math.min(1, s.dt * 5);
  const banana = !moving && !pup && now(s, 'ban', t, 14, 34, 5) >= 0; s.bn = (s.bn ?? 0) + ((banana ? 1 : 0) - (s.bn ?? 0)) * Math.min(1, s.dt * 3);   // cabeza y cola arriba, como una banana
  const p = s.dist * 32 / 7, w = moving ? Math.sin(p * Math.PI * 2) : 0, br = Math.round(Math.sin(t * 1.5 + s.q * 6)) * 0.3, shut = sleep || blink(s, t, 2, 6), call = pup && up && Math.sin(t * 5) > 0.2;
  const scratch = !moving && !sleep && now(s, 'scr', t, 8, 20, 1.6) >= 0 ? Math.round(Math.sin(t * 14)) : 0;
  const Z = pup ? null : sealBlow(s, o, 35) ?? sealHurt(o?.hurt, 35); if (Z) s.bigU = t + 0.6; const big = (s.bigU ?? 0) > t;
  const n = Math.round(Math.max(s.nk, s.bn * 0.8, Z ? 1 : 0) * 6) / 6, b = Math.round(s.bn * 5) / 5, h = Math.round(w * 3) / 3, W = big ? 58 : 46, H = big ? 38 : 26, G = H - 3;
  const img = bake(s, [n, b, h, br, shut ? 1 : 0, call ? 1 : 0, scratch, pup ? 1 : 0, c.young ? 1 : 0, big ? 1 : 0, ...(Z ? [Z.hx, Z.hy, Z.chest, Z.up, Z.g].map(v => Math.round(v * 2)) : [])].join(), W, H, () => {
    const fur = pup ? { n: 0.3, e: 0.7, s: 1.6 } : { n: 0.16, e: 0.1, s: 2.4 }, tl = b * 4, hu = Math.max(0, h) * 2;
    const tx = 6 + Math.max(0, h) * 1.6, ty = G - 2 - tl;
    const cx = Z?.chest ?? 0, cu = Z?.up ?? 0;
    for (const d of [1, 0]) { limb(tx + 1, ty - d * 0.6, tx - 3.6, ty - 1 - d * 1.4 - tl * 0.4, 2, 3, d ? col.far : col.flip); }     // las aletas de atrás, juntas
    limb(26 + cx * 0.6, G - 4 - cu * 0.5, 28.5 + h + cx, G - 0.6, 2, 3, col.far);                    // la aleta del otro lado
    const hx = Z ? Z.hx : 35 - n * 1.6, hy = Z ? Z.hy : G - 3.6 - n * 7.4, r = pup ? 3.3 : 2.9;
    const S = [[tx, ty, 1.7], [11, G - 3.4 - tl * 0.35 - hu * 0.6, 3.2], [17.5, G - 5 - hu - br, 4.7], [24.5 + cx * 0.6, G - 5.2 - n * 0.5 - br - cu * 0.45, 4.9], [Z ? mix(30 + cx, hx, 0.25) : 30.5 - n, Z ? mix(G - 7.4 - cu, hy, 0.3) : G - 4.4 - n * 3, 3.6], [hx - 1, hy + 0.4, 2.6]];
    flesh(S, { base: col.base, back: col.back, belly: col.belly, bellyAt: 0.4 }, { fur });
    if (!pup && !c.young) { const q = F ? col.harpF : col.harp; for (let x = 12; x <= 25; x++) { const u = (x - 12) / 13, y = G - 6.8 - hu - Math.sin(u * Math.PI) * 1.6 + (u < 0.3 ? (0.3 - u) * 6 : 0); R(x, Math.round(y), 1, u > 0.15 && u < 0.9 ? 2 : 1, q); } R(24, Math.round(G - 7.6), 2, 3, q); }   // el arpa oscura del lomo
    else if (!pup) for (const [x, y] of SPOTS) R(x, Math.round(G + y - hu), 1 + (x & 1), 1, '#6d757e');
    voval(hx, hy, r, r * 0.88, { base: pup || c.young ? col.head : F ? col.headF : col.head, back: pup ? '#ffffff' : c.young ? col.back : F ? col.harpF : '#3f434b' }, { seam: true });
    const X = Math.round(hx), Y = Math.round(hy);
    voval(hx + r * 0.75, hy + 0.7, 1.7, 1.3, pup ? '#efeee8' : c.young ? '#c4cacc' : F ? '#9aa1a8' : '#666b74');       // el hocico, corto
    R(X + Math.round(r * 0.75) + 1, Y, 1, 1, col.nose); if (call) R(X + 3, Y + 2, 1, 1, '#a8505a'); if (Z?.g > 0.2) { const m = Z.g > 0.6 ? 2 : 1; R(X + 2, Y + 2, 3, m, '#8c2f3a'); R(X + 4, Y + 2, 1, 1, '#fbf6ec'); R(X + 1, Y + 2 + m, 3, 1, col.head); }
    px(X + 2, Y + 2, col.whisk); px(X + 4, Y + 2, col.whisk);
    if (shut) R(X, Y, 2, 1, pup ? '#8a8f94' : '#22252b'); else { R(X, Y - 1, 2, 2, '#0f1116'); px(X, Y - 1, '#ffffff'); }  // ojos enormes y brillantes
    const fx = 24.5, fy = G - 3.2; limb(fx + cx * 0.6, fy - cu * 0.4, fx + cx * 0.8 - 2.5 + (moving ? h * 2 : 0) + (scratch ? 1 : 0), scratch ? fy - 2.6 + scratch : G - 0.7, 3, 2, col.flip);
  }, col.rim);
  return { img, ax: 21, ay: G };
}

// ---------------------------------------------------------------- foca leopardo
// Larga y flaca, con cuello, la cabeza grande y chata como de reptil, la boca que llega hasta atrás del ojo y el cuerpo salpicado de manchas. La cría es igual.
const L_COL = { base: '#8a97a3', back: '#56636f', belly: '#dfe3e1', head: '#5f6c78', jaw: '#cfd6d8', spot: '#3c4752', pale: '#aab4bc', flip: '#4b5762', far: '#38424c', nose: '#14171c', rim: '#222a33' };
const L_SPOTS = [[11, -5, 0], [15, -7, 0], [18, -4, 0], [21, -9, 1], [24, -5, 0], [27, -8, 0], [29, -4, 0], [32, -9, 1], [34, -6, 0], [37, -4, 0], [39, -8, 0], [42, -6, 0], [16, -3, 0], [26, -3, 0]];
export function leopardBody(c, s, t, o) {
  const moving = s.v > 0.02, call = (c.s === 'pup' || c.s === 'rest') && now(s, 'call', t, 9, 26, 2.2) >= 0, up = moving || s.att || s.mood === 'freeze' || c.s === 'flee' || call || now(s, 'up', t, 8, 20, 4) >= 0, sleep = !up && dozing(c), col = L_COL;
  s.nk = (s.nk ?? 0) + ((up ? 1 : 0) - (s.nk ?? 0)) * Math.min(1, s.dt * 4);
  const p = s.dist * 32 / 9, w = moving ? Math.sin(p * Math.PI * 2) : 0, br = Math.round(Math.sin(t * 1.3 + s.q * 6)) * 0.3, shut = sleep || blink(s, t, 2, 6), yawn = !moving && !sleep && now(s, 'yawn', t, 14, 32, 1.6) >= 0;
  const K = 18, f = o?.foe, Z0 = sealBlow(s, f ? { ...o, foe: { ...f, d: f.d - 9 } } : o, 35) ?? sealHurt(o?.hurt, 35), Z = Z0 && { ...Z0, hx: Z0.hx + K }; if (Z) s.bigU = t + 0.6; const big = (s.bigU ?? 0) > t;
  const n = Math.round(Math.max(s.nk, Z ? 1 : 0) * 6) / 6, h = Math.round(w * 3) / 3, W = big ? 82 : 66, H = big ? 40 : 28, G = H - 3, open = Z ? Z.g : yawn ? 1 : call ? 0.5 : 0;
  const img = bake(s, [n, h, br, shut ? 1 : 0, Math.round(open * 4), big ? 1 : 0, ...(Z ? [Z.hx, Z.hy, Z.chest, Z.up].map(v => Math.round(v * 2)) : [])].join(), W, H, () => {
    const G0 = G, hu = Math.max(0, h) * 2, cx = Z?.chest ?? 0, cu = Z?.up ?? 0, tx = 6 + Math.max(0, h) * 1.6, ty = G0 - 2;
    for (const d of [1, 0]) limb(tx + 1, ty - d * 0.6, tx - 4, ty - 0.6 - d * 1.6, 2, 3, d ? col.far : col.flip);
    limb(39 + cx * 0.6, G - 4 - cu * 0.5, 43 + h + cx, G - 0.6, 3, 3, col.far);
    const hx = Z ? Z.hx : 53.5 - n * 2.6, hy = Z ? Z.hy - 35 + G : G - 3.4 - n * 7.6;
    const S = [[tx, ty, 1.6], [13, G - 3.4 - hu * 0.6, 3], [22, G - 4.9 - hu - br, 4.5], [31, G - 5.4 - hu * 0.6 - br, 5.1], [39 + cx * 0.6, G - 5.3 - n * 0.6 - cu * 0.45, 4.8], [45.5 - n * 0.6 + cx, Z ? mix(G - 7.5 - cu, hy, 0.3) : G - 4.6 - n * 3, 3.7], [hx - 3, hy + 0.5, 3]];
    flesh(S, { base: col.base, back: col.back, belly: col.belly, bellyAt: 0.34 }, { fur: { n: 0.12, e: 0.05, s: 2.4 } });
    for (const [x, y, two] of L_SPOTS) { const k = x < 30 ? hu : hu * 0.5 + (x > 36 ? n * 0.6 + cu * 0.4 : 0); R(x + (x > 34 ? Math.round(cx * 0.6) : 0), Math.round(G + y - k), two ? 2 : 1, 1, y > -5 ? col.flip : col.spot); }
    const X = Math.round(hx), Y = Math.round(hy), gp = Math.round(open * 2.4);
    if (gp) { voval(hx + 3, hy + 1.6 + gp, 3.6, 1.3, col.jaw); R(X + 1, Y + 1, 5, gp + 1, '#8c2f3a'); R(X + 5, Y + 1, 1, 1, '#fbf6ec'); R(X + 4, Y + 1 + gp, 1, 1, '#fbf6ec'); }   // la boca, enorme
    voval(hx, hy, 3.9, 2.9, { base: col.head, back: col.back }, { seam: true });
    voval(hx + 3.6, hy + 0.5, 3, 1.8, { base: col.pale, back: col.head });
    if (!gp) { R(X - 1, Y + 2, 6, 1, '#39434d'); px(X - 2, Y + 1, '#39434d'); R(X, Y + 3, 4, 1, col.jaw); }   // la comisura, que sube hasta atrás del ojo: parece que sonríe
    R(X + 6, Y, 1, 1, col.nose); px(X - 2, Y - 2, col.spot); px(X - 3, Y, col.spot);
    if (shut) R(X + 1, Y - 1, 2, 1, '#22282f'); else { R(X + 1, Y - 1, 2, 1, '#0c0e12'); px(X + 1, Y - 1, '#e9f0f2'); }
    limb(38 + cx * 0.6, G - 3.4 - cu * 0.4, 33.5 + cx * 0.8 + (moving ? h * 2.4 : 0), G - 0.7, 4, 2, col.flip);   // la aleta de adelante, larga
  }, col.rim);
  return { img, ax: 30, ay: G };
}

// ---------------------------------------------------------------- pingüino
const P_COL = { black: '#2a303a', back: '#3a4350', white: '#f4f3ee', shade: '#cfd5da', beak: '#f07a2c', foot: '#f08a34', footD: '#c4641c', rim: '#11151c' };
const DOWN = { base: '#a7aeb5', back: '#8d959e', belly: '#d2d6d8', head: '#5c646e', face: '#e6e8e8', beak: '#4a4a50', rim: '#3a424b' };
export function penguinBody(c, s, t, o) {
  const tick = o?.tick ?? 0, moving = s.v > 0.02, chick = c.young && !c.sea, slide = c.slide && s.v > 0.1, sit = c.s === 'sit' || (chick && c.s === 'nest');
  const sleep = c.s === 'sleep', bow = (c.gift ?? 0) > tick || c.s === 'feed' || (c.nod ?? 0) > tick, cry = !sleep && !bow && ((c.squawk ?? 0) > tick || (!moving && now(s, 'cry', t, 14, 40, 2.6) >= 0)), beg = chick && (c.fedAt ?? -1e9) + 90 > tick;
  const p = s.dist * 32 / 5, w = moving ? Math.sin(p * Math.PI * 2) : 0, shut = sleep || blink(s, t, 2, 6), preen = !moving && !sleep && !cry && !bow && now(s, 'pre', t, 6, 16, 2.4) >= 0;
  const flap = cry || c.s === 'flee' ? Math.round(Math.sin(t * 9) * 2) : !moving && now(s, 'fl', t, 12, 30, 1) >= 0 ? Math.round(Math.sin(t * 20) * 2) : 0, br = Math.round(Math.sin(t * 1.8 + s.q * 6)) * 0.3;
  s.bw = (s.bw ?? 0) + ((bow ? 1 : 0) - (s.bw ?? 0)) * Math.min(1, s.dt * 6); const b = Math.round(s.bw * 5) / 5, nod = b > 0.6 ? Math.round(Math.sin(t * 5)) : 0;
  const st = Math.round(w * 2), turn = s.att?.behind ? -1 : preen ? -0.6 : 0;
  // con calor separa las aletas y se le ponen apenas rosadas por la sangre, y jadea (penguinworld.com, «Thermoregulation»); con frío las pega y hunde la cabeza
  const air = birdWeather(c, s, t), calm = !moving && !cry && !bow && !sleep && !preen, out = calm || moving ? air.hot : 0, gasp = calm && air.pant > 0.6 ? 2 : calm && air.pant ? 1 : 0, sunk = calm && !s.att ? Math.min(2, air.puff) : 0, fat = air.puff * 0.25;
  const key = [out, gasp, sunk, fat, slide ? 1 : 0, sit ? 1 : 0, chick ? 1 : 0, sleep ? 1 : 0, cry ? 1 : 0, beg ? 1 : 0, shut ? 1 : 0, preen ? 1 : 0, flap, br, b, nod, st, turn, c.stone ? 1 : 0].join();
  const W = 34, H = 32, G = 29, cx = 15, K = P_COL;
  const img = bake(s, key, W, H, () => {
    if (slide) {                                                          // de panza por la nieve, empujando con las patas y las aletas
      R(3, G - 3, 3, 2, K.footD); R(2 + (st > 0 ? 1 : 0), G - 2, 3, 2, K.foot);
      flesh([[7, G - 4, 2.6], [13, G - 4.6, 4.1], [20, G - 5, 3.3]], { base: K.black, back: K.back, belly: K.white, bellyAt: 0.18 });
      limb(16, G - 6, 11 + st, G - 4 - Math.abs(st), 3, 2, K.back); headOf(24.5, G - 6.6, 1, shut, 0, K); return;
    }
    if (chick) {
      const d = sit ? 1 : 0;
      if (!sit) { R(cx - 3 + (st > 0 ? 1 : 0), G - 1, 3, 1, '#6a6460'); R(cx + 1 - (st > 0 ? 1 : 0), G - 1, 3, 1, '#7c7670'); }
      flesh([[cx, G - 5 + d, 4.6 + fat], [cx + 0.3, G - 10 + d - br, 4 + fat]], { base: DOWN.base, back: DOWN.back, belly: DOWN.belly }, { fur: { n: 0.4, e: 0.8, s: 1.5 } });
      voval(cx + 1.8, G - 7 + d, 2.4, 3.6, DOWN.belly);
      limb(cx - 1, G - 11 + d, cx - 3 - flap * 0.6 + (beg ? -1.5 : 0) - out, G - 6 + d - Math.abs(flap) - (beg ? 2 : 0), 3, 2, DOWN.back);
      const hx = cx + (sleep ? 1.6 : 0.8), hy = G - 15.5 + d + (sleep ? 1.6 : sunk * 0.7), up = beg || cry; voval(hx, hy, 3.2, 2.9, { base: DOWN.head, back: '#4c545e' }, { seam: true }); voval(hx + 1, hy + 0.6, 1.7, 1.6, DOWN.face);
      const X = Math.round(hx), Y = Math.round(hy); if (shut) R(X, Y, 2, 1, '#3a4048'); else px(X + 1, Y - (up ? 1 : 0), '#101318');
      if (up) line(X + 2, Y - 2, X + 4, Y - 5, DOWN.beak, 1); else line(X + 3, Y + 1, X + 5, Y + 1, DOWN.beak, 1); return;
    }
    const low = sit ? 4 : 0, lean = b * 3.4, f0 = st > 0 ? 1 : 0, f1 = st < 0 ? 1 : 0;
    if (!sit) { R(cx - 3 + f0, G - 1 - f0, 4, 1, K.footD); R(cx + f1, G - 1 - f1, 4, 1, K.foot); R(cx + 1, G - 2 - f1, 2, 1, K.foot); }
    line(cx - 4, G - 3 + (sit ? 1 : 0), cx - 6, G - 1, K.black, 2);       // la cola, como de escoba
    const S = [[cx - 0.4, G - 5.6 + (sit ? 1.4 : 0), (sit ? 5.2 : 4.3) + fat], [cx + lean * 0.35, G - 11 + low * 0.7 - br, 4.5 + fat], [cx + 0.6 + lean * 0.8, G - 16 + low + b, 3.1]];
    flesh(S, { base: K.black, back: K.back }, { fur: { n: 0.12, e: 0, s: 2 } });
    flesh([[cx + 1.9, G - 5 + (sit ? 1.2 : 0), sit ? 3.2 : 2.8], [cx + 2.2 + lean * 0.35, G - 10.5 + low * 0.7 - br, 2.9], [cx + 2 + lean * 0.8, G - 14.6 + low + b, 1.7]], { base: K.white, back: K.white, belly: K.shade });   // la pechera
    const sy = G - 14.6 + low + b, sx = cx - 0.8 + lean * 0.6; { const fx = sx - 1.8 - Math.abs(flap) * 1.4 - (cry ? 1.6 : 0) - out * 1.4 + sunk * 0.5, fy = sy + 7.6 - Math.abs(flap) * 1.4 - (cry ? 1.6 : 0) - (sit ? 1.6 : 0) - out * 0.7; limb(sx, sy, fx, fy, 3, 2, out ? blend(K.back, '#a8747a', out * 0.15) : K.back); }   // la aleta: con calor se tiñe entera, de a poco
    const hx = cx + 1 + lean * 1.7 + (sleep ? 1 : 0) + turn, hy = G - 20.4 + low + b * 4.6 + nod + (sleep ? 2 : 0) + (preen ? 2.4 : 0) + sunk * 0.8;
    headOf(hx, hy, turn < -0.5 ? -1 : 1, shut || sunk > 1 && Math.sin(t * 0.7 + s.q * 6) > 0, cry ? 1 : bow || preen || sleep ? -b * 0.9 - (preen || sleep ? 0.7 : 0) : 0, K, gasp);
    if (c.stone) { const X = Math.round(hx + 6), Y = Math.round(hy + 1); R(X, Y, 2, 2, '#8d8f94'); px(X, Y, '#c2c4c8'); }
  }, chick ? DOWN.rim : K.rim);
  return { img, ax: cx, ay: G, tilt: slide || sit ? 0 : Math.round(w * 9) / 90 };                                       // el bamboleo al caminar
}
// up: 1 el pico al cielo, -1 para abajo.
function headOf(x, y, dir, shut, up, K, gasp = 0) {
  const X = Math.round(x), Y = Math.round(y), a = up > 0 ? -1.15 : -up * 0.9, bx = x + dir * 2.4 * Math.cos(a), by = y + 0.6 + 2.2 * Math.sin(a);
  limb(bx, by, bx + dir * 3.4 * Math.cos(a), by + 3.4 * Math.sin(a), 2, 1, K.beak); if (gasp) { px(Math.round(bx + dir), Math.round(by + 1), '#8a3a3a'); line(bx, by + 1 + gasp * 0.5, bx + dir * 2.4, by + 1.2 + gasp, '#c4601c', 1); }
  voval(x, y, 3.1, 2.8, { base: K.black, back: K.back }, { seam: true });
  px(X + dir, Y - 2, K.white); px(X, Y - 2, K.white); px(X - dir, Y - 2, K.white); px(X + dir, Y - 1, K.white);        // la vincha blanca, de ojo a ojo
  if (shut) R(X + (dir > 0 ? 0 : -1), Y, 2, 1, '#5a6470'); else px(X + dir, Y, '#0a0c10');
}
