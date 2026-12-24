// Cuerpos físicos (como en Rain World): el animal no tiene cuadros dibujados, tiene un cuerpo que se mueve solo según lo
// que quiere hacer su mente y lo que encuentra en el suelo.
// · La columna: anca, lomo y cruz son puntos; la altura y la forma del lomo salen de la postura que pide la mente
//   (parado, al acecho agachado con la cruz alta, echado, comiendo, al galope estirándose y encogiéndose).
// · Las patas: cada pie se apoya en un lugar del suelo y se QUEDA AHÍ mientras el cuerpo avanza (no resbala). Cuando
//   quedó atrás levanta y busca dónde pisar adelante, calculando dónde va a estar el cuerpo cuando baje. La rodilla, el
//   corvejón y la muñeca salen de cinemática inversa: la pata se dobla sola para llegar al pie. En una cuesta los pies
//   pisan más arriba o más abajo y las patas se doblan distinto. Al frenar, acomoda las patas de a una.
// · La cola: una cadena con física (inercia, gravedad, rigidez propia de cada especie y de cada humor). Queda atrás al
//   arrancar, flamea al correr, cae al suelo y se apoya en él, cuelga de una rama, espanta moscas.
// · La cabeza: va con un resorte hacia donde mira la mente (adelante, arriba si algo la alarmó, abajo a comer o tomar
//   agua) y el cuello se estira entre los hombros y la cabeza.
// Todo en píxeles del dibujo, mirando a la derecha (x adelante, y abajo, el suelo en y = 0 bajo el centro del cuerpo).
import { R, px, line, oval, origin, clamp, frac, PI } from './rig-kit.js';
import { hueShadeHex } from './pixel-light.js';

// ---- colores ----
const hex2 = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => '#' + ((1 << 24) | (clamp(Math.round(r), 0, 255) << 16) | (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255)).toString(16).slice(1);
export function mix(a, b, k) { const A = hex2(a), B = hex2(b); return toHex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); }
// Oscurecer o aclarar con hue shifting (pixel-light.js): la sombra se corre al azul y la luz al amarillo, no al negro y al blanco.
const SHADES = new Map();
export const shade = (c, k) => { const key = c + k; let v = SHADES.get(key); if (v === undefined) SHADES.set(key, v = hueShadeHex(c, k)); return v; };
const smooth = k => k * k * (3 - 2 * k);

// ---- estado del cuerpo ----
export function newBody(P) {
  const B = { trk: 0, ph: Math.random(), hgt: P.pose.stand.h, fh: P.pose.stand.f, flex: 0, sag: 0, bob: 0, br: Math.random() * 7,
    head: null, hv: [0, 0], ga: 0, gape: 0, legs: P.legs.map(L => ({ plant: L.x, air: false, timed: false, from: 0, to: 0, t: 0, dur: 0, x: L.x, y: 0, lift: 0 })),
    tail: null, mode: 'stand', settleAt: 0 };
  return B;
}

// D (lo que manda la mente y el mundo): mode, step (cuánto avanzó en este cuadro, píxeles del dibujo), v (píxeles por
// segundo), run, slope (cuesta: lo que sube el suelo por píxel hacia adelante), look [dx, dy] (adónde mira), gape (boca
// abierta 0..1), tear (tirón al comer 0..1), wet (en el agua), z (en el aire: salto, rama).
// El cuerpo por dentro (ai/vitality.js): limp { leg, sev } (renguea: esa pata pisa corto, casi no se levanta y, cuando la
// apoya, el cuerpo sube de ese lado para no cargarla: la cabeza cabecea si es una mano, la cadera se levanta si es una pata;
// quieto, la tiene apenas apoyada en la punta), old 0..1 (el lomo se hunde, la cabeza baja, más lento), shiver 0..1 (tiembla
// de fiebre o de frío), scratch (sentado, se rasca el cuello con la pata de atrás), pant (jadea de calor: respira rápido),
// roll (se revuelca en el barro: echado, se mece y patalea).
export function stepBody(B, P, D, dt) {
  dt = clamp(dt, 0, 1 / 20);
  let pose = P.pose[D.mode] ?? P.pose.stand;
  const g = x => x * (D.slope ?? 0), old = D.old ?? 0;
  if (D.scratch) pose = { ...pose, h: 0.5, f: 1, head: [1, 1], snout: 0.7, legs: null, fx: [0, 0] };   // sentado sobre el anca
  else if (old > 0.05 && pose.legs !== 'fold' && pose.legs !== 'paddle') pose = { ...pose, h: pose.h * (1 - 0.05 * old), sag: (pose.sag ?? 0) + 0.9 * old, head: [pose.head[0], pose.head[1] + Math.round(old * 1.5)] };
  const bad = D.limp ? D.limp.leg % B.legs.length : -1, lame = D.limp?.sev ?? 0;
  B.mode = D.mode;
  const walking = D.v > 2.5 && pose.legs !== 'tuck' && pose.legs !== 'paddle' && !D.wet;
  const gait = D.run ? P.gaits.run : (D.mode === 'stalk' || D.mode === 'climb' || D.mode === 'back') && P.gaits[D.mode] || P.gaits.walk;
  // lo que avanzó el cuerpo (a toda velocidad del juego no más de lo que pueden dar las patas: así no patinan)
  // (un paso negativo es ir para atrás: bajar de un árbol de cola)
  const top = dt * gait.stride * 4.5 / gait.duty, dtrk = clamp(D.step ?? 0, -top, top), back = dtrk < 0 || (dtrk === 0 && !!D.back);
  B.trk += dtrk;
  // postura (con resortes: se agacha o se levanta de a poco)
  const ease = Math.min(1, dt * (pose.fast ? 12 : 5));
  B.hgt += (pose.h - B.hgt) * ease; B.fh += (pose.f - B.fh) * ease; B.sag += ((pose.sag ?? 0) - B.sag) * ease;
  B.br += dt * (D.mode === 'sleep' ? 1.3 : D.pant ? 6.5 : 2.4);   // jadeando: respira rápido y corto
  // ---- patas ----
  let air = 0;
  if (walking) {
    const cyc = gait.stride / gait.duty;
    B.ph += dtrk / cyc;
    B.legs.forEach((L, i) => {
      const u = frac(B.ph + gait.offs[i]), J = P.legs[i];
      if (u >= gait.duty) {
        const k = back ? 1 - (u - gait.duty) / (1 - gait.duty) : (u - gait.duty) / (1 - gait.duty), dir = back ? -1 : 1;
        if (!L.air || L.timed) { L.from = L.air ? L.x + B.trk : L.plant; L.air = true; L.timed = false; }
        const land = B.trk + dir * ((1 - k) * (1 - gait.duty) * cyc + gait.stride / 2) + J.x + (pose.fx?.[J.front ? 1 : 0] ?? 0) - (i === bad ? gait.stride * 0.35 * lame : 0);   // la pata mala pisa corto
        const tr = L.from + (land - L.from) * smooth(k);
        L.x = tr - B.trk; L.lift = Math.sin(PI * k) * gait.lift * (i === bad ? 1 - 0.6 * lame : 1); air++;
      } else {
        if (L.air) { L.air = false; L.plant = L.x + B.trk; }
        L.x = L.plant - B.trk; L.lift = 0;
      }
    });
    const sore = bad >= 0 && !B.legs[bad].air ? lame : 0;               // apoyando la pata mala: sube ese lado para no cargarla
    B.limpK = (B.limpK ?? 0) + (sore - (B.limpK ?? 0)) * Math.min(1, dt * 18);
    B.flex = gait.flex ? Math.sin(B.ph * PI * 2) * gait.flex : 0;
    B.bob = -(0.5 - 0.5 * Math.cos(B.ph * PI * 2 * (gait.beats ?? 2))) * (gait.bob ?? 1);
    B.rock = gait.rock ? Math.sin(B.ph * PI * 2 + 0.8) * gait.rock : 0;   // al galope se mece: el anca arriba cuando bajan las manos
  } else {
    B.flex *= 1 - ease; B.bob *= 1 - ease; B.rock = D.roll ? Math.sin(B.br * 1.6) * 1.3 : D.rub ? Math.sin(B.br * 2.6) * 0.9 : (B.rock ?? 0) * (1 - ease); B.limpK = (B.limpK ?? 0) * (1 - ease);   // revolcándose: se mece de un lado al otro
    // quieto: las patas que quedaron fuera de lugar se acomodan, de a una (o todas a la vez si se echa o se agazapa)
    const all = pose.legs === 'fold' || pose.legs === 'tuck' || pose.legs === 'hang' || pose.legs === 'drape' || pose.legs === 'paddle';
    let busy = B.legs.some(L => L.air);
    B.legs.forEach((L, i) => {
      const J = P.legs[i], want = J.x + (pose.fx?.[J.front ? 1 : 0] ?? 0) + (pose.legs === 'paddle' ? Math.sin(B.br * 2.2 + i * 1.7) * 2 : 0) + (i === bad && !pose.legs ? (J.front ? 1 : 0.6) * lame : 0);   // la pata mala, un poco adelantada
      if (L.air && !L.timed) { L.timed = true; L.from = L.x + B.trk; L.t = 0; L.dur = 0.14; }
      if (L.air) {
        L.t += dt; const k = Math.min(1, L.t / L.dur);
        L.x = L.from + (B.trk + want - L.from) * smooth(k) - B.trk; L.lift = Math.sin(PI * k) * (all ? 0.5 : 1.2);
        if (k >= 1) { L.air = false; L.timed = false; L.plant = L.x + B.trk; L.lift = 0; }
        air++;
      } else {
        L.x = L.plant - B.trk;
        L.lift = i === bad && !all && lame > 0.45 ? 0.9 * lame : 0;         // quieto: la pata mala apenas apoyada en la punta
        if (Math.abs(L.x - want) > (all ? 0.6 : 1.6) && (all || !busy)) { L.air = true; L.timed = true; L.from = L.plant; L.t = 0; L.dur = all ? 0.22 : 0.18; busy = true; }
      }
    });
  }
  // ---- columna ----
  const breathe = walking ? 0 : Math.sin(B.br) * (D.mode === 'sleep' ? 0.45 : D.pant ? 0.5 : 0.3);
  const air2 = D.z ?? 0;
  B.dh = (B.dh ?? 0) + ((pose.dx?.[0] ?? 0) - (B.dh ?? 0)) * ease; B.ds = (B.ds ?? 0) + ((pose.dx?.[1] ?? 0) - (B.ds ?? 0)) * ease;   // erguido: la cruz se corre sobre el anca
  const hipX = P.hipX + B.flex + B.dh, shX = P.shX - B.flex + B.ds;
  const lk = (B.limpK ?? 0) * 1.4, frontBad = bad >= 0 && P.legs[bad].front, shiv = D.shiver && !walking ? Math.sin(B.br * 23) * 0.35 * D.shiver : 0;
  const rk = B.rock ?? 0, hipY = g(hipX) * 0.7 - P.hipH * B.hgt + B.bob - air2 - rk - (frontBad ? 0 : lk) + shiv, shY = g(shX) * 0.7 - P.shH * B.fh + B.bob * 0.8 - air2 + rk - (frontBad ? lk : 0) + shiv;
  const mid = (k, s) => [hipX + (shX - hipX) * k, hipY + (shY - hipY) * k + s];
  B.spine = [[hipX, hipY], mid(0.36, B.sag), mid(0.7, B.sag * 0.7), [shX, shY]];
  B.breathe = breathe;
  // ---- cabeza (resorte hacia donde mira) ----
  const nb = [shX + P.neck[0], shY + P.neck[1]];
  const look = D.look ?? [0, 0];
  let tx = nb[0] + pose.head[0] + look[0], ty = nb[1] + pose.head[1] + look[1] - (frontBad ? lk * 1.3 : 0);   // rengo de una mano: cabecea (sube la cabeza al apoyarla)
  if (pose.ground) ty = Math.min(ty, g(tx) - P.headR - 0.5 - (D.tear ?? 0) * 2); // a ras del suelo (pasto, agua, presa), tirando
  if (pose.ground) tx -= (D.tear ?? 0) * 1.5;
  if (!B.head) B.head = [tx, ty];
  const stiff = pose.fast ? 260 : 90, damp = pose.fast ? 26 : 15;
  B.hv[0] += ((tx - B.head[0]) * stiff - B.hv[0] * damp) * dt; B.hv[1] += ((ty - B.head[1]) * stiff - B.hv[1] * damp) * dt;
  B.head[0] += B.hv[0] * dt; B.head[1] += B.hv[1] * dt;
  B.nb = nb;
  B.ha = clamp((pose.snout ?? 0) + (look[2] ?? 0), -0.9, 3.2);           // hacia dónde apunta el hocico (0 adelante, + abajo)
  B.gape += ((D.gape ?? 0) - B.gape) * Math.min(1, dt * 14);
  // ---- cola (cadena con física) ----
  const root = [hipX + P.tail.root[0], hipY + P.tail.root[1]], n = P.tail.n, len = P.tail.len;
  const rest = pose.tail ?? P.tail.rest;
  if (!B.tail) { B.tail = []; let x = root[0], y = root[1]; for (let i = 0; i <= n; i++) { B.tail.push({ x, y, px: x, py: y }); const a = rest[Math.min(i, rest.length - 1)]; x += Math.cos(a) * len; y += Math.sin(a) * len; } }
  const T = B.tail, pull = (D.wet ? -0.15 : 1) * (P.tail.grav ?? 30) * dt * dt, grav = pull * Math.cos(D.tilt ?? 0), gravX = pull * Math.sin(D.tilt ?? 0), damp2 = P.tail.damp ?? 0.86, stiffT = Math.min(1, dt * (pose.tailK ?? P.tail.k ?? 7));
  T[0].x = root[0]; T[0].y = root[1];
  const wave = D.wet && D.v > 1 ? P.tail.wave ?? 0 : 0;
  for (let i = 1; i <= n; i++) {
    const p = T[i], vx = (p.x - p.px) * damp2, vy = (p.y - p.py) * damp2;
    p.px = p.x - dtrk; p.py = p.y; p.x += vx - dtrk + gravX; p.y += vy + grav;   // el mundo queda atrás: la cola se arrastra con inercia
    const a = rest[Math.min(i - 1, rest.length - 1)] + (B.swish ?? 0) * (i / n) + (wave ? Math.sin(B.br * 5 - i * 0.9) * wave * (i / n) : 0);
    const q = T[i - 1], wx = q.x + Math.cos(a) * len, wy = q.y + Math.sin(a) * len;
    p.x += (wx - p.x) * stiffT * (1 - i / (n + 3)); p.y += (wy - p.y) * stiffT * (1 - i / (n + 3));
  }
  for (let it = 0; it < 3; it++) for (let i = 1; i <= n; i++) {
    const a = T[i - 1], b = T[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - len) / d;
    if (i === 1) { b.x -= dx * k; b.y -= dy * k; } else { a.x += dx * k * 0.5; a.y += dy * k * 0.5; b.x -= dx * k * 0.5; b.y -= dy * k * 0.5; }
    if (!D.wet && !D.perch && pose.legs !== 'hang') { const gy = g(b.x) - 0.5; if (b.y > gy) b.y = gy; }   // la cola no atraviesa el suelo: se apoya
  }
  if (B.swish) B.swish *= Math.max(0, 1 - dt * 4);
  // ---- dónde pisa cada pie (y la pata, con cinemática inversa) ----
  B.legs.forEach((L, i) => {
    const J = P.legs[i], top = J.front ? [shX + J.dx, shY + J.dy] : [hipX + J.dx, hipY + J.dy];
    let fx = L.x, fy = g(L.x) - L.lift;
    if (pose.legs === 'tuck') { fx = top[0] + (J.front ? -2 : -3); fy = top[1] + J.a * 0.6; }   // nadando: las patas pegadas al cuerpo
    else if (pose.legs === 'hang') { fx = top[0] + (J.front ? 1 : -1); fy = top[1] + J.a + J.b + J.c - 0.5 + Math.sin(B.br * 0.7 + i) * 0.4; }   // colgando de la rama
    else if (pose.legs === 'drape') {                                    // echado en una rama: las manos adelante, sobre ella, y la pata de atrás colgando floja
      if (J.front) { fx = top[0] + J.a * (J.near ? 1.5 : 2); fy = 1; }
      else if (J.near) { fx = top[0] + 0.5 + Math.sin(B.br * 0.7) * 0.5; fy = top[1] + J.a + J.b + J.c * 0.8; }
      else { fx = top[0] + J.a; fy = 1; }
    }
    else if (pose.legs === 'paddle') { fy = top[1] + (J.a + J.b) * 0.9 + Math.cos(B.br * 2.2 + i * 1.7) * 1.2; }
    else if (pose.legs === 'dig' && J.front) {                             // escarba: las manos rascan el suelo hacia atrás, una y otra
      const u = B.br * 5 + (i % 2) * PI;
      fx = top[0] + 1 + Math.sin(u) * 2.2; fy = g(fx) - Math.max(0, Math.cos(u)) * 2;
    }
    else if (pose.legs === 'rear') { if (J.front) { fx = top[0] + (pose.hand?.[0] ?? 2.5) + (i % 2 ? 0.8 : 0); fy = top[1] + (pose.hand?.[1] ?? 1.5) + (i % 2 ? 1 : 0); } }   // en dos patas: las manos en el tronco o colgando
    else if (pose.legs === 'leap') { fx = top[0] + (J.front ? 4 : -5); fy = top[1] + (J.a + J.b) * 0.7; }   // en el aire: las manos adelante, las patas atrás
    if (D.roll) { fx += Math.sin(B.br * 1.6 + i * 2.1) * 1.5; fy = Math.min(fy, top[1] + (J.a + J.b) * 0.8 + Math.cos(B.br * 1.6 + i * 2.1) * 1.4); }   // en el barro: patalea panza arriba
    if (D.scratch && i === 1 && !P.legs[i].front) { fx = shX - 1.5 + Math.sin(B.br * 9) * 0.9; fy = shY + 2 + Math.cos(B.br * 9) * 0.6; }   // se rasca: la pata de atrás al cuello, a sacudones
    const rc = D.reach?.[i];
    if (rc) { fx = rc[0]; fy = rc[1]; }                                  // la mano va a algo (la boca, la cabeza, el suelo adelante)
    L.fx = fx; L.fy = fy; L.top = top;
  });
}

// ---- cinemática inversa de dos tramos ----
function ik(x0, y0, x1, y1, a, b, bend) {
  let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 0.001;
  if (d > a + b - 0.01) { const k = (a + b - 0.01) / d; dx *= k; dy *= k; d = a + b - 0.01; }
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), ang = Math.atan2(dy, dx) - bend * Math.acos(ca);
  return [x0 + Math.cos(ang) * a, y0 + Math.sin(ang) * a, x0 + dx, y0 + dy];
}

// ---- pintar ----
// Las piezas del cuerpo: cápsulas (cuerpo y cuello) con lomo oscuro y panza clara; manchas que van pegadas al cuerpo.
function capsules(S, col, spots) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y, r] of S) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
  const L = [0];
  for (let k = 1; k < S.length; k++) L.push(L[k - 1] + Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1]));
  for (let j = Math.floor(y0); j <= Math.ceil(y1); j++) for (let i = Math.floor(x0); i <= Math.ceil(x1); i++) {
    const x = i + 0.5, y = j + 0.5;
    let best = 9, bv = 0, bu = 0, brr = 1;
    for (let k = 0; k < S.length - 1; k++) {
      const [ax, ay, ar] = S[k], [bx, by, br] = S[k + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), cx = ax + dx * t, cy = ay + dy * t, r = ar + (br - ar) * t;
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < best) { best = d; bv = (y - cy) / r; bu = L[k] + (L[k + 1] - L[k]) * t; brr = r; }
    }
    if (best > 1) continue;
    let c = bv < -0.45 ? col.back : bv > (col.bellyAt ?? 0.55) ? col.belly : col.base;   // lomo oscuro arriba, panza clara abajo (sin franjas)
    if (spots) for (const s of spots) {
      const du = bu - s[0], dv = (bv - s[1]) * brr;                     // redondas (en píxeles), no rayas
      const dd = du * du + dv * dv;
      if (dd < s[2]) { c = dd < s[2] * 0.3 && s[3] ? s[3] : col.spot; break; }
    }
    R(i, j, 1, 1, c === col.belly ? volume(c, bv, best, i, j, 1) : volume(c, bv, best, i, j));   // la panza clara no se apaga del todo
  }
}
// Volumen (Codixel: una pieza redonda con una sola luz, de arriba): lo de arriba le da el sol y se aclara, lo de abajo queda
// en sombra fría; en tonos planos con un tramado de un píxel solo donde se juntan dos tonos. bv: dónde cae el píxel de arriba
// (-1) a abajo (1) de la pieza; d: lo lejos del centro (0..1). min: el paso más oscuro permitido.
const VOL = [0.6, 0.78, 1, 1.12, 1.24];                                  // sombra honda, sombra, color, luz, brillo
function volume(c, bv, d, i, j, min = 0) {
  const lit = -bv * 0.75 + Math.sqrt(Math.max(0, 1 - d * d)) * 0.45 - 0.2;   // -1 sombra honda .. 1 luz plena
  const lv = lit * 2.2 + 1.5 + ((i + j) & 1 ? 0.18 : -0.18);
  let step = lv < 0.5 ? 0 : lv < 1.5 ? 1 : lv < 2.5 ? 2 : lv < 3.5 ? 3 : 4;
  if (step < min) step = min;
  return step === 2 ? c : shade(c, VOL[step]);
}
// Óvalo lleno con volumen (la cabeza, el hocico): como oval() pero con luz arriba y sombra abajo.
export function voval(cx, cy, rx, ry, c) {
  if (rx < 1.2 || ry < 1.2) { oval(cx, cy, rx, ry, c); return; }        // muy chico: no entra la luz
  for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
    const dx = (i + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry, d = Math.hypot(dx, dy);
    if (d <= 1) R(i, j, 1, 1, volume(c, dy, d, i, j));
  }
}
// Un trazo grueso con volumen (pata, cola): el trazo y, encima, un hilo de luz del lado de arriba y uno de sombra del de abajo.
function vline(x0, y0, x1, y1, c, w) {
  line(x0, y0, x1, y1, c, w);
  if (w < 2) return;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
  let nx = -dy / L, ny = dx / L;                                         // la normal que apunta hacia abajo
  if (ny < 0) { nx = -nx; ny = -ny; }
  if (ny < 0.35) {                                                        // casi vertical (una pata): la sombra del lado de atrás
    nx = -1; ny = 0;
  }
  const o = (w - 1) / 2;
  line(x0 + nx * o, y0 + ny * o, x1 + nx * o, y1 + ny * o, shade(c, ny < 0.35 ? 0.78 : 0.72), 1);
  if (w >= 3) line(x0 - nx * o, y0 - ny * o, x1 - nx * o, y1 - ny * o, shade(c, 1.16), 1);
}

function legPaint(B, P, L, J, col) {
  const [hx, hy] = L.top, fx = L.fx, fy = L.fy, c = J.c, sw = L.air || L.lift > 0.2;
  let wx, wy;                                                             // corvejón (atrás) o muñeca (adelante)
  if (J.front) { const k = sw ? 0.75 : 0; wx = fx + c * 0.6 * k; wy = fy - c * (1 - 0.3 * k); }
  else { const k = sw ? 0.9 : 0.4; wx = fx - c * 0.45 * (0.6 + k * 0.5); wy = fy - c * 0.9; }
  const [kx, ky, ex, ey] = ik(hx, hy, wx, wy, J.a, J.b, J.front ? -1 : 1);
  const dfx = ex - wx, dfy = ey - wy;                                     // si no llegaba, la pata queda estirada
  vline(hx, hy, kx, ky, col, J.w ?? 2);                                  // muslo con volumen; la caña y el pie, un paso más en sombra
  const low = shade(col, 0.84);
  vline(kx, ky, ex, ey, low, J.w2 ?? 1);
  line(ex, ey, fx + dfx, fy + dfy - 1, low, J.w2 ?? 1);
  R(Math.round(fx + dfx - (J.front ? 0 : 1)), Math.round(fy + dfy - 1), J.paw ?? 2, 1, col === P.col.far ? P.col.farPaw ?? col : P.col.paw ?? col);
}

// El cuerpo entero. ox, oy: dónde cae el punto de apoyo en el lienzo. head(B, P, x, y, a): dibuja la cabeza.
export function paintBody(B, P, ox, oy, extra) {
  origin(ox, oy);
  const near = [], far = [];
  B.legs.forEach((L, i) => (P.legs[i].near ? near : far).push(i));
  for (const i of far) legPaint(B, P, B.legs[i], P.legs[i], P.col.far);
  // la cola
  const front = (P.pose[B.mode] ?? P.pose.stand).tailFront;
  if (!front) tail(B, P);
  extra?.under?.();
  // el cuerpo y el cuello
  const S = B.spine.map(([x, y], k) => [x, y, P.r[k] + (k === 1 || k === 2 ? B.breathe : 0)]);
  const H = B.head;
  capsules(S, P.col, P.spots);
  capsules([[B.spine[3][0] - 1, B.spine[3][1], P.r[3] * 0.85], [B.nb[0], B.nb[1], P.neckR], [H[0], H[1], P.neckR * 0.9]], P.col, null);
  for (const i of near) legPaint(B, P, B.legs[i], P.legs[i], P.col.near ?? P.col.base);
  if (front) tail(B, P);                                                  // durmiendo: la cola enroscada por delante
  extra?.over?.();
  P.head(B, P, H[0], H[1], B.ha);
  origin(0, 0);
}

function tail(B, P) {
  const T = B.tail, n = T.length - 1;
  for (let i = 1; i <= n; i++) {
    const w = P.tail.w[Math.min(i - 1, P.tail.w.length - 1)], c = P.tail.col?.(i, n) ?? P.col.base;
    if (w >= 2) vline(T[i - 1].x - 0.5, T[i - 1].y - 0.5, T[i].x - 0.5, T[i].y - 0.5, c, w);
    else line(T[i - 1].x, T[i - 1].y, T[i].x, T[i].y, c, 1);
  }
}

// La llave del cuadro: si nada se movió un píxel, no se vuelve a pintar.
export function bodyKey(B) {
  let k = '' + Math.round(B.head[0] * 2) + ',' + Math.round(B.head[1] * 2) + ',' + Math.round(B.ha * 8) + ',' + Math.round(B.gape * 4) + '|';
  for (const [x, y] of B.spine) k += Math.round(x * 2) + ',' + Math.round(y * 2) + ';';
  k += Math.round(B.breathe * 4) + '|';
  for (const L of B.legs) k += Math.round(L.fx) + ',' + Math.round(L.fy) + ';';
  for (const p of B.tail) k += Math.round(p.x) + ',' + Math.round(p.y) + ';';
  return k;
}

// Un tramo recto del hocico (o la mandíbula) que se afina: de (x, y) en la dirección a, largo len, ancho w0 → w1.
export function snout(x, y, a, len, w0, w1, c) {
  const n = Math.max(1, Math.ceil(len)), ca = Math.cos(a), sa = Math.sin(a);
  for (let k = 0; k <= n; k++) {
    const f = k / n, w = w0 + (w1 - w0) * f, cx = x + ca * len * f, cy = y + sa * len * f;
    voval(cx, cy, Math.max(0.5, w / 2), Math.max(0.5, w / 2), c);
  }
  return [x + ca * len, y + sa * len];
}
export const rot = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
export { px, R, line, oval };
