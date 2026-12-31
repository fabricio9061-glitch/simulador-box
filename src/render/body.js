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
import { joltPose, takeBlow } from './gestures.js?v=858';
import { hurt, badLeg } from './hurt-now.js?v=858';
import { flank, over as wounds, face, BONE, MEAT } from './zombie-hurt.js?v=858';
import { hueShadeHex } from './pixel-light.js?v=858';
import { flesh, limb, voval } from './flesh.js?v=858';
import { R, px, line, oval, origin, clamp, frac, PI, foreground, background } from './rig-kit.js?v=858';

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
// roll (se revuelca en el barro: echado, se mece y patalea), fit (los segundos, si le dio un ataque: pedalea en el aire; el que lo da vuelta es writhe.js).
const FAST = 6.5;
export const jolt = { hit: null };                                         // el golpe que recibió el que se está dibujando (critter-rig.js lo pone y lo saca)
export function stepBody(B, P, D, dt) {
  const real = dt;                                                      // el tiempo de verdad: con pocos cuadros por segundo, el ritmo se mide igual
  dt = clamp(dt, 0, 1 / 20);
  let pose = P.pose[D.mode] ?? P.pose.stand; if (D.pose) pose = { ...pose, ...D.pose };   // D.pose: lo que este momento le cambia a la postura (lion-acts.js)
  if (jolt.hit) { const H = takeBlow(P, jolt.hit, null, D.v > 2.5); if (H) pose = { ...pose, ...joltPose(pose, null, H) }; }   // le acaban de pegar
  const g = x => x * (D.slope ?? 0), old = D.old ?? 0;
  if (D.scratch) pose = { ...pose, h: 0.5, f: 1, head: [1, 1], snout: 0.7, legs: null, fx: [0, 0] };   // sentado sobre el anca
  else if (old > 0.05 && pose.legs !== 'fold' && pose.legs !== 'paddle') pose = { ...pose, h: pose.h * (1 - 0.05 * old), sag: (pose.sag ?? 0) + 0.9 * old, head: [pose.head[0], pose.head[1] + Math.round(old * 1.5)] };
  const zed = hurt(), bad = zed ? badLeg(P) : D.limp ? D.limp.leg % B.legs.length : -1, lame = zed ? 0.8 : D.limp?.sev ?? 0;   // el zombie arrastra una pata (zombie-hurt.js)
  B.mode = D.mode;
  const walking = D.v > 2.5 && pose.legs !== 'tuck' && pose.legs !== 'paddle' && !D.wet;
  const gait = D.run ? P.gaits.run : (D.mode === 'stalk' || D.mode === 'climb' || D.mode === 'back') && P.gaits[D.mode] || P.gaits.walk;
  // lo que avanzó el cuerpo (un paso negativo es ir para atrás: bajar de un árbol de cola)
  const dtrk = D.step ?? 0, back = dtrk < 0 || (dtrk === 0 && !!D.back);
  // Las patas no dan más de FAST ciclos por segundo. A x3 y x10 no alcanza para lo que avanza: en vez de patinar, apoya menos
  // tiempo y vuela más entre apoyo y apoyo (hop: cuánto de eso hay, 0 a 1), como al galope. Lo que toca el suelo queda clavado.
  if (dt > 0) B.spd = (B.spd ?? 0) + (Math.abs(dtrk) / real - (B.spd ?? 0)) * Math.min(1, dt * 12);
  const cyc = Math.max(gait.stride / gait.duty, (B.spd ?? 0) / FAST), duty = gait.stride / cyc, hop = 1 - duty / gait.duty;
  B.trk += dtrk;
  // postura (con resortes: se agacha o se levanta de a poco)
  const ease = Math.min(1, dt * (pose.fast ? 12 : 5));
  B.hgt += (pose.h - B.hgt) * ease; B.fh += (pose.f - B.fh) * ease; B.sag += ((pose.sag ?? 0) - B.sag) * ease;
  B.br += dt * (D.mode === 'sleep' ? 1.3 : D.pant ? 6.5 : 2.4);   // jadeando: respira rápido y corto
  // ---- patas ----
  let air = 0;
  if (walking) {
    const dph = clamp(dtrk / cyc, -0.45, 0.45);
    B.ph += dph;
    B.legs.forEach((L, i) => {
      const u = frac(B.ph + gait.offs[i]), J = P.legs[i];
      const touch = hop > 0.02 && L.air && (back ? 1 - u : u) < Math.abs(dph);   // pisó entre un cuadro y el otro: que se vea la pisada
      if (u >= duty && !touch) {
        const k = back ? 1 - (u - duty) / (1 - duty) : (u - duty) / (1 - duty), dir = back ? -1 : 1;
        if (!L.air || L.timed) { L.from = L.air ? L.x + B.trk : L.plant; L.air = true; L.timed = false; }
        const land = B.trk + dir * ((1 - k) * (1 - duty) * cyc + gait.stride / 2) + J.x + (pose.fx?.[J.front ? 1 : 0] ?? 0) - (i === bad ? gait.stride * 0.35 * lame : 0);   // la pata mala pisa corto
        const tr = L.from + (land - L.from) * smooth(k);
        L.x = tr - B.trk; if (hop > 0.02) { const at = J.x + (pose.fx?.[J.front ? 1 : 0] ?? 0), far = gait.stride * 0.6 + 0.5; L.x = clamp(L.x, at - far, at + far); }   // en el aire no se estira de más
        L.lift = Math.sin(PI * k) * gait.lift * (i === bad ? 1 - 0.6 * lame : 1); air++;
      } else {
        if (L.air) { L.air = false; L.plant = B.trk + (hop > 0.02 ? J.x + (pose.fx?.[J.front ? 1 : 0] ?? 0) + (back ? -1 : 1) * gait.stride * (0.5 - Math.min(1, u / duty)) : L.x); }
        L.x = L.plant - B.trk; L.lift = 0;
      }
    });
    const sore = bad >= 0 && !B.legs[bad].air ? lame : 0;               // apoyando la pata mala: sube ese lado para no cargarla
    B.limpK = (B.limpK ?? 0) + (sore - (B.limpK ?? 0)) * Math.min(1, dt * 18);
    B.flex = gait.flex ? Math.sin(B.ph * PI * 2) * gait.flex : 0;
    B.bob = -(0.5 - 0.5 * Math.cos(B.ph * PI * 2 * (gait.beats ?? 2))) * ((gait.bob ?? 1) + hop * 0.8);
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
  B.gape += (Math.max(D.gape ?? 0, zed?.jaw ?? 0) - B.gape) * Math.min(1, dt * 14);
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
    if (!D.wet && !D.perch && !D.fit && pose.legs !== 'hang') { const gy = g(b.x) - 0.5; if (b.y > gy) b.y = gy; }   // la cola no atraviesa el suelo: se apoya
  }
  if (B.swish) B.swish *= Math.max(0, 1 - dt * 4);
  // ---- dónde pisa cada pie (y la pata, con cinemática inversa) ----
  const reach = typeof D.reach === 'function' ? D.reach(B) : D.reach;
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
    if (D.fit) { const a = J.a + J.b + (J.c ?? 0); fx = top[0] + Math.sin(D.fit * 11 + i * 2.1) * a * 0.42; fy = top[1] + a * (0.74 + 0.2 * Math.cos(D.fit * 9 + i * 1.3)); }   // le dio un ataque: las patas se le mueven solas (writhe.js)
    if (D.scratch && i === 1 && !P.legs[i].front) { fx = shX - 1.5 + Math.sin(B.br * 9) * 0.9; fy = shY + 2 + Math.cos(B.br * 9) * 0.6; }   // se rasca: la pata de atrás al cuello, a sacudones
    const rc = reach?.[i]; L.hand = rc?.[2] ?? null;                      // con un tercer número, la palma apunta hacia ese ángulo (un zarpazo)
    if (rc) { fx = rc[0]; fy = rc[1]; }                                  // la mano va a algo (la boca, la cabeza, el suelo adelante)
    if (zed && i === bad && !pose.legs && !rc && !D.wet) { fx = Math.min(fx, top[0] - (J.front ? 0.2 : 0.55) * J.a) - (walking ? J.a * 0.35 : 0); fy = g(fx); }   // la pata muerta queda atrás, raspando el suelo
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

// ---- pintar (flesh.js) ----
// La pata de columna del elefante: de una sola pieza con el cuerpo. Arriba, el anca y la paleta tienen el mismo tono que el flanco y
// solo se adivinan por la sombra de atrás; se afina hasta la rodilla y se abre apenas en el pie, con las uñas claras.
function pillar(P, L, J, near) {
  const [hx, hy] = L.top, C = P.col, base = near ? C.base : C.far, fy = L.fy, top = J.m / 2, knee = J.w2 / 2, len = Math.max(4, fy - hy), fx = hx + Math.max(-len * 0.4, Math.min(len * 0.4, L.fx - hx)), bend = (L.air || L.lift > 0.2 ? Math.min(3, 1 + L.lift) : 0) * (J.front ? 1 : -0.6);
  const mid = near ? shade(base, 0.97) : base, back = shade(base, near ? 0.76 : 0.86), soft = shade(base, near ? 0.88 : 0.93), lit = near ? mix(base, '#ffffff', 0.07) : base;
  for (let y = Math.round(near ? hy : hy + top); y < Math.round(fy); y++) {
    const t = Math.min(1, Math.max(0, (y + 0.5 - hy) / len)), s = Math.min(1, t / 0.6), e = s * s * (3 - 2 * s), half = top + (knee - top) * e + (t > 0.86 ? 0.5 : 0);
    const cx = hx + (fx - hx) * t ** 1.4 + Math.sin(Math.PI * t) * bend, x0 = Math.round(cx - half), x1 = Math.round(cx + half) - 1;
    for (let x = x0; x <= x1; x++) {
      const u = (x + 0.5 - cx) / half;
      if (t < 0.42 && near) { if (x === x0 && t > 0.12) px(x, y, soft); else if (t > 0.2) px(x, y, u < 0.5 ? base : mid); continue; }   // el anca: se funde con el flanco
      px(x, y, x === x0 ? back : x === x1 ? soft : u < -0.1 && u > -0.6 ? lit : mid);
    }
    if (near && t > 0.42 && (y === Math.round(hy + len * 0.6) || y === Math.round(hy + len * 0.68))) R(Math.round(cx - half * 0.2), y, Math.max(1, Math.round(half * 0.8)), 1, soft);   // las arrugas de la rodilla
  }
  const n = Math.round(J.w2 + 1), x0 = Math.round(fx - n / 2), y = Math.round(fy) - 1;
  R(x0, y, n, 1, near ? soft : shade(base, 0.86)); for (let k = n - 1; k >= n / 2 - 0.5; k -= 2) px(x0 + k, y, near ? C.paw : C.farPaw);   // las uñas, adelante
}
// El brazo o la pata de un gigante (coloso-body.js): tramos redondos de carne y pelo, y el puño (o el pie) entero al final.
function bulk(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, b = near ? 0 : -0.55, c1 = near ? (J.front ? C.limb : C.base) : C.far, c2 = near ? (J.front ? C.limb2 : C.sock) : C.farSock, r = J.w2 * J.fist, up = L.hand != null, hand = up ? [fx, fy] : [fx + r * 0.22, fy - r * 0.74], fur = P.fur;
  flesh([[hx, hy, J.m * 0.5], [kx, ky, J.w * 0.56]], { base: c1, back: c1, belly: c1 }, { bias: b, fur, u: 7 });
  flesh([[kx, ky, J.w * 0.55], [(kx + hand[0]) / 2, (ky + hand[1]) / 2, J.w * 0.6], [hand[0] - (up ? 0 : r * 0.2), hand[1] - (up ? 0 : r * 0.4), J.w2 * 0.46]], { base: c2, back: c2, belly: c2 }, { bias: b, fur, u: 19, seam: near });
  voval(hand[0], hand[1], r, r * (up ? 0.92 : 0.78), near ? C.paw : C.farPaw, { seam: near });
  if (near) for (let i = 0; i < 3; i++) voval(hand[0] + r * (0.18 + i * 0.3), hand[1] + r * (up ? -0.42 + i * 0.4 : 0.34 - i * 0.04), r * 0.26, r * 0.24, C.muzzle);   // los nudillos, o los dedos del pie
}
function legPaint(B, P, L, J, near, bare = false) {
  if (J.pillar) return pillar(P, L, J, near);
  const [hx, hy] = L.top, fx = L.fx, fy = L.fy, c = J.c, sw = L.air || L.lift > 0.2, C = P.col, col = near ? C.near ?? C.base : C.far;
  let wx, wy;                                                             // corvejón (atrás) o muñeca (adelante)
  if (L.hand != null) { wx = fx - Math.cos(L.hand) * c; wy = fy - Math.sin(L.hand) * c; }
  else if (J.front) { const k = sw ? 0.75 : 0; wx = fx + c * 0.6 * k; wy = fy - c * (1 - 0.3 * k); }
  else { const k = sw ? 0.9 : 0.4; wx = fx - c * 0.45 * (0.6 + k * 0.5); wy = fy - c * 0.9; }
  const [kx, ky, ex, ey] = ik(hx, hy, wx, wy, J.a, J.b, J.front ? -1 : 1);
  const dfx = ex - wx, dfy = ey - wy;                                     // si no llegaba, la pata queda estirada
  if (J.draw && !bare) { J.draw(P, L, J, near, hx, hy, kx, ky, ex, ey, fx + dfx, fy + dfy); return; }   // el que pinta sus propios brazos y piernas (bigfoot-body.js)
  if (J.fist && !bare) { bulk(P, L, J, near, hx, hy, kx, ky, ex, ey, fx + dfx, fy + dfy); return; }
  const w = J.w ?? 2, w2 = J.w2 ?? 1, m = J.m ?? (J.front ? w * 1.35 : w * 1.75), sock = near ? C.sock ?? C.near ?? C.base : C.farSock ?? C.sock ?? C.far, dim = near ? 0 : -1;
  if (L.hand != null && near && C.rim && w > 2) { const a = Math.cos(L.hand) * c, b = Math.sin(L.hand) * c; limb(kx, ky, ex, ey, w + 2, w2 + 2, C.rim, 0, false); limb(ex, ey, ex + a, ey + b, w2 + 2, w2 + 2, C.rim, 0, false); R(Math.round(ex + a - 2), Math.round(ey + b - 2), 5, 5, C.rim); }   // el brazo pasa por delante de la melena: su borde lo despega
  // el muslo (o la paleta) ancho arriba, que nace del cuerpo; se afina hasta la rodilla; la caña y el pie, finos
  limb(hx, hy, kx, ky, m, (m + w * 2) / 3, near ? C.limb ?? col : col, dim, near, near ? hy + 0.6 : -99);
  limb(kx, ky, ex, ey, bare ? Math.max(1, w - 1) : w, bare ? Math.max(1, w2 - 1) : w2, bare ? BONE : near ? C.limb2 ?? col : col, bare ? 0 : dim, near);   // bare: la caña pelada hasta el hueso
  if (bare) R(Math.round(kx - w / 2), Math.round(ky - 0.5), Math.max(1, Math.round(w)), 1, MEAT);
  limb(ex, ey, fx + dfx, fy + dfy - 1, w2, w2, sock, dim, false);
  if (L.hand != null) {                                                    // la mano abierta, con las uñas afuera
    const x = Math.round(ex + Math.cos(L.hand) * c - 1), y = Math.round(ey + Math.sin(L.hand) * c - 1), p = near ? C.paw ?? col : C.farPaw ?? col;
    const n = w > 2 ? 3 : 2;
    limb(ex, ey, x + 1, y + 1, w2, w2, sock, dim, false); R(x, y, n, n, p); if (n > 2) { px(x + 3, y, C.claw ?? p); px(x + 3, y + 2, C.claw ?? p); } return;
  }
  const pw = J.paw ?? 2, X = Math.round(fx + dfx + (J.px ?? (J.front ? 0 : -1))), Y = Math.round(fy + dfy - 1);
  R(X, Y, pw, 1, near ? C.paw ?? col : C.farPaw ?? col);
  if (C.hoof && w2 > 1) R(X, Y - 1, Math.min(pw, 2), 1, near ? C.paw : C.farPaw ?? C.paw);
}

// El cuerpo entero. ox, oy: dónde cae el punto de apoyo en el lienzo. head(B, P, x, y, a): dibuja la cabeza.
export function paintBody(B, P, ox, oy, extra) {
  origin(ox, oy);
  const near = [], far = [], zed = hurt(), fore = (i, bare) => { const go = () => legPaint(B, P, B.legs[i], P.legs[i], true, bare); if (P.legs[i].front) foreground(go); else go(); };   // la mano de este lado y la cabeza pasan por delante del que tiene agarrado (embrace.js)
  B.legs.forEach((L, i) => (P.legs[i].near ? near : far).push(i));
  if (B.tuck != null) far.splice(far.indexOf(B.tuck), far.includes(B.tuck) ? 1 : 0);   // la pata que el ave esconde entre las plumas (avian.js)
  for (const i of far) { const go = () => legPaint(B, P, B.legs[i], P.legs[i], false); if (P.legs[i].front) background(go); else go(); }
  // la cola
  const front = (P.pose[B.mode] ?? P.pose.stand).tailFront;
  if (!front) tail(B, P);
  extra?.under?.();
  // el cuerpo y el cuello
  const S = B.spine.map(([x, y], k) => [x, y - (P.bk?.[k] ?? 0) * P.r[k], P.r[k] + (k === 1 || k === 2 ? B.breathe : 0)]);   // bk: el perfil del lomo (la giba del oso, la panza recogida del lobo)
  const H = B.head;
  flesh(S, P.col, { spots: P.spots, fur: P.fur });
  flesh([[B.spine[3][0] - 1, B.spine[3][1], P.r[3] * 0.85], [B.nb[0], B.nb[1], P.neckR], [H[0], H[1], P.neckR * 0.9]], P.neckCol ? { ...P.col, ...P.neckCol, ...(P.neckCol.hackle && P.sex === 'M' ? { base: P.col.hackleC ?? P.col.base } : null) } : P.col, { fur: P.fur, u: 31 });
  const arms = P.giant ? near.filter(i => P.legs[i].front && i !== B.strike) : null;   // el brazo de un gigante sale por encima de la melena (coloso-body.js)
  if (zed) flank(B, P, S);
  for (const i of near) if (i !== B.strike && !arms?.includes(i)) fore(i, zed?.bone && i === badLeg(P));
  if (front) tail(B, P);                                                  // durmiendo: la cola enroscada por delante
  extra?.over?.();
  if (arms) for (const i of arms) fore(i);
  if (zed) wounds(B, P);
  foreground(() => P.head(B, P, H[0], H[1], B.ha));
  if (zed) face(B, P, H[0], H[1], B.ha);
  if (B.strike != null) fore(B.strike);   // la mano que pega va por delante de la cara
  origin(0, 0);
}

function tail(B, P) {
  const T = B.tail, n = T.length - 1, W = P.tail.w;
  for (let i = 1; i <= n; i++) {
    const w = W[Math.min(i - 1, W.length - 1)], w1 = W[Math.min(i, W.length - 1)], c = P.tail.col?.(i, n, P.col) ?? P.col.tail ?? P.col.base;
    limb(T[i - 1].x, T[i - 1].y, T[i].x, T[i].y, w, i === n ? w : (w + w1) / 2, c, 0, false, -99, P.tail.bush ? i : 0);
  }
}

// La llave del cuadro: si nada se movió un píxel, no se vuelve a pintar.
export function bodyKey(B) {
  let k = '' + Math.round(B.head[0] * 2) + ',' + Math.round(B.head[1] * 2) + ',' + Math.round(B.ha * 8) + ',' + Math.round(B.gape * 4) + '|';
  for (const [x, y] of B.spine) k += Math.round(x * 2) + ',' + Math.round(y * 2) + ';';
  k += Math.round(B.breathe * 4) + (B.strike != null ? 's' : '') + (B.flat ? 'f' : '') + '|';
  for (const L of B.legs) k += Math.round(L.fx) + ',' + Math.round(L.fy) + ';';
  for (const p of B.tail) k += Math.round(p.x) + ',' + Math.round(p.y) + ';';
  return k;
}

// Un tramo recto del hocico (o la mandíbula) que se afina: de (x, y) en la dirección a, largo len, ancho w0 → w1.
export function snout(x, y, a, len, w0, w1, c, bias = 0) {
  const ca = Math.cos(a), sa = Math.sin(a);
  if (w0 < 1.5) line(x, y, x + ca * len, y + sa * len, c, 1);
  else flesh([[x, y, w0 / 2], [x + ca * len, y + sa * len, Math.max(0.6, w1 / 2)]], { base: c }, { bias, plain: true });
  return [x + ca * len, y + sa * len];
}
export const rot = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
export { px, R, line, oval, voval, flesh, limb };
