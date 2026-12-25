// Las crías con cuerpo propio, con proporciones de bebé (no el adulto achicado):
// · babyScaled: los mamíferos y el jaguar chicos (terneros, potrillos, corderos, lechones, lobeznos, cachorros):
//   cuerpo corto y redondo, cabeza grande, patas largas para su tamaño (un ternero es casi todo patas), cola corta.
//   La gallina chica es un pollito: bola de plumón con patitas cortas y cabeza grande (chickPal le da el amarillo).
// · nestling: los pichones en el nido (búho, águila, buitre, garza, golondrina): bola de plumón con la cabeza grande,
//   el pico de su especie, muñones de ala que sacuden; piden comida con el pico abierto estirando el cuello cuando tienen
//   hambre o cuando llega un padre; dormitan; de noche, duermen.
import { R, px, oval, line, bake, blink } from './rig-kit.js?v=245';

const BABY = new Map();
export function babyScaled(P, k, key) {
  const id = key + k;
  let Q = BABY.get(id);
  if (Q) return Q;
  const chick = key === 'chicken';
  const bx = k * (chick ? 0.7 : 0.8), lk = k * (chick ? 0.7 : 1.18), rk = k * (chick ? 1.25 : 0.98), hk = Math.sqrt(k) * (chick ? 1.35 : 1.15);
  const m = v => v * bx;
  Q = { ...P, hipX: m(P.hipX), shX: m(P.shX), hipH: P.hipH * lk, shH: P.shH * lk, r: P.r.map(v => v * rk), neck: P.neck.map(v => v * k * 0.85), neckR: P.neckR * hk, headR: P.headR * hk,
    legs: P.legs.map(L => ({ ...L, x: m(L.x), dx: m(L.dx), dy: L.dy * lk, a: L.a * lk, b: L.b * lk, c: L.c * lk, w: Math.max(1, Math.round((L.w ?? 2) * k)) })),
    gaits: Object.fromEntries(Object.entries(P.gaits).map(([n, G]) => [n, { ...G, stride: G.stride * lk, lift: G.lift * lk, flex: G.flex && G.flex * bx }])),
    tail: { ...P.tail, root: P.tail.root.map(m), len: P.tail.len * k * (chick ? 0.3 : 0.6), w: P.tail.w.map(w => Math.max(1, Math.round(w * k))) },
    pose: Object.fromEntries(Object.entries(P.pose).map(([n, p]) => [n, { ...p, head: p.head.map(v => v * k), fx: p.fx?.map(m) }])), k: hk, baby: true };
  BABY.set(id, Q);
  return Q;
}
export const chickPal = col => ({ ...col, base: '#f2d24a', back: '#e2b83a', belly: '#f8e68a', far: '#c89a2a', near: '#f0c844', wing: '#e8c040', wing2: '#c89a2a', muzzle: '#e89a3a', tail: '#e2b83a', comb: null, rim: '#9a7a1e' });

// ---- pichones ----
const NEST = {
  owl: { down: '#ebe5d8', dn: '#cbc3b2', face: '#f6f2ea', beak: '#4a4038', eye: 2, disc: true, nest: false },
  eagle: { down: '#f2eee6', dn: '#cfc8ba', face: '#f2eee6', beak: '#2e2a26', cere: '#e8c040', eye: 1, mask: '#8a8278', nest: true },
  vulture: { down: '#efe8da', dn: '#cdc4b0', face: '#9a8a86', beak: '#3a3230', eye: 1, nest: true },
  heron: { down: '#a2a8b2', dn: '#7e8690', face: '#bcc2ca', beak: '#d8b040', eye: 1, crest: true, long: true, nest: true },
  swallow: { down: '#5a6272', dn: '#3e4452', face: '#c89a8a', beak: '#3a3030', gape: '#f2d040', eye: 1, nest: false, small: true },
};
const TWIG = ['#6a4a2a', '#8a6a42', '#5a3c22', '#a07c4c'];
const tw = (i, y) => TWIG[[0, 1, 0, 2, 1, 0][(Math.floor((i + y * 3) / 3) + y) % 6]];   // ramitas tendidas de costado, no un damero
export function nestling(c, s, t) {
  const N = NEST[c.k] ?? NEST.eagle, hungry = (c.vf ?? 1) < 0.9;
  const night = c.s === 'sleep' || c.s === 'roost' && !hungry && Math.sin(t * 0.25 + s.q * 7) > 0.6;
  const beg = !night && (hungry || s.att) && Math.sin(t * (hungry ? 6 : 3.5) + s.q * 6) > -0.1;
  const up = beg ? (Math.sin(t * 13 + s.q * 3) > 0 ? 2 : 1) : 0, doze = !beg && (night || Math.sin(t * 0.6 + s.q * 5) > 0.4);
  const flapW = !doze && Math.sin(t * 2.1 + s.q * 9) > 0.93 ? 1 : 0, br = Math.sin(t * 3 + s.q * 4) > 0.5 ? 1 : 0;
  const shut = doze || blink(s, t, 1.4, 4), look = s.att ? (s.att.behind ? -1 : 1) : 0;
  const key = `${c.k}${beg ? 1 : 0}${up}${doze ? 1 : 0}${flapW}${br}${shut ? 1 : 0}${look}`;
  const sm = N.small ? 0.7 : 1, W = 18, H = 16, cx = 9, gy = 15;
  const img = bake(s, key, W, H, () => {
    const by = gy - (N.nest ? 4 : 2) - 3 * sm - br * 0.3;
    if (N.nest) for (let i = 1; i < 17; i++) {                            // la parte de atrás del nido (ramitas)
      const yy = gy - 4 + Math.round(Math.abs(i - 9) * 0.18); px(i, yy, tw(i, 0)); px(i, yy + 1, tw(i, 1));
    }
    // el cuerpo: bola de plumón, más clara arriba a la izquierda, con pelusa suelta en el borde
    const rx = 4.4 * sm, ry = 3.6 * sm;
    oval(cx, by, rx, ry, N.dn); oval(cx - 0.6, by - 0.6, rx - 0.8, ry - 0.8, N.down);
    for (let a = 0; a < 10; a++) { const an = a / 10 * Math.PI * 2 + s.q; if (Math.sin(an) > 0.6) continue; px(Math.round(cx + Math.cos(an) * (rx + 0.6)), Math.round(by + Math.sin(an) * (ry + 0.5)), a % 3 ? N.down : N.dn); }   // pelusa
    // los muñones de ala (los sacude de vez en cuando)
    line(Math.round(cx - rx + 1), Math.round(by - (flapW ? 2 : 0)), Math.round(cx - rx - (flapW ? 1 : 0)), Math.round(by + 1 - (flapW ? 3 : 0)), N.dn);
    // la cabeza, grande para el cuerpo; pidiendo, estira el cuello para arriba
    const hr = (N.disc ? 3.1 : 2.6) * sm, hx = cx + 1.2 * sm + look * 0.6, hy = by - ry - hr * 0.55 - up - (doze ? -1.2 : 0);
    if (up) { R(Math.round(hx - 1), Math.round(hy + hr - 1), 2, up + 1, N.down); }
    oval(hx, hy, hr, hr * 0.95, N.disc ? N.dn : N.face === N.down ? N.down : N.dn);
    if (N.disc) oval(hx + 0.4, hy + 0.2, hr - 0.7, hr - 0.9, N.face);    // el disco de la cara del búho
    else if (N.face !== N.down) oval(hx + 0.6, hy, hr - 0.8, hr - 0.9, N.face);
    if (N.crest) { px(Math.round(hx - 1), Math.round(hy - hr - 0.5), N.down); px(Math.round(hx), Math.round(hy - hr - 1), N.dn); px(Math.round(hx + 1), Math.round(hy - hr - 0.5), N.down); }   // el plumón de punta en la coronilla
    if (N.mask) px(Math.round(hx + 0.6), Math.round(hy - 0.3), N.mask);
    // los ojos
    const ex = Math.round(hx + (look < 0 ? -0.4 : 0.6)), ey = Math.round(hy - 0.5);
    if (N.eye === 2) { if (shut) { R(ex - 2, ey, 2, 1, N.dn); R(ex + 1, ey, 2, 1, N.dn); } else { R(ex - 2, ey - 1, 2, 2, '#1a1410'); R(ex + 1, ey - 1, 2, 2, '#1a1410'); px(ex - 2, ey - 1, '#f2e8c8'); px(ex + 1, ey - 1, '#f2e8c8'); } }
    else if (shut) R(ex, ey, 2, 1, N.dn); else { px(ex, ey, '#141018'); px(ex + 1, ey, '#141018'); }
    // el pico: de garza largo, de rapaz ganchudo, de golondrina chato con la comisura amarilla. Abierto si pide.
    const bx0 = Math.round(hx + hr - 0.5), byy = Math.round(hy + (N.disc ? 1 : 0.4));
    if (N.long) { line(bx0, byy, bx0 + 4, byy + (beg ? -1 : 1), N.beak); if (beg) line(bx0, byy + 1, bx0 + 3, byy + 2, N.beak); }
    else if (N.gape) { if (beg) { R(bx0 - 1, byy - 1, 3, 1, N.gape); px(bx0 - 1, byy, N.gape); px(bx0, byy, '#c0402a'); R(bx0 - 1, byy + 1, 2, 1, N.gape); } else { R(bx0, byy, 2, 1, N.beak); px(bx0 - 1, byy, N.gape); } }
    else {
      if (N.cere) px(bx0, byy - 1, N.cere);
      px(bx0, byy, N.beak); px(bx0 + 1, byy + 1, N.beak);
      if (beg) { px(bx0, byy + 2, N.beak); px(bx0 + 1, byy + 1, '#c0402a'); }
    }
    if (N.nest) for (let i = 0; i < 18; i++) {                            // el borde de adelante del nido tapa la panza
      const e = Math.abs(i - 8.5) / 8.5; if (e > 0.98) continue;
      const top = gy - 3 + Math.round(e * e * 1.5), bot = gy - Math.round(e * e * 2.5);   // un cuenco: borde de arriba casi recto, la panza redonda
      for (let y = top; y <= bot; y++) px(i, y, y === top ? (tw(i, y) === TWIG[2] ? TWIG[1] : TWIG[3]) : y === bot ? TWIG[2] : tw(i, y));
      if (i % 5 === 2) px(i, top - 1, TWIG[1]);                              // una ramita que asoma
      if (i === 0 || i === 17) px(i, top, TWIG[3]);
    }
  }, N.dn === '#3e4452' ? '#2a2e38' : '#7a7266');
  return { img, ax: cx, ay: gy };
}
