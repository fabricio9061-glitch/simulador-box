// Arte 32x24 de los animales para cuando la cámara está cerca (el doble de detalle que el sprite de 16x12).
// Todos miran a la derecha. El dibujo está armado por partes (cola, patas, cuerpo, cuello, cabeza, orejas) para que cada una
// se pueda mover por su cuenta (rig.js): las patas se doblan y pisan, el lomo sube y baja, la cabeza mira, baja a pastar y se
// inclina, las orejas se mueven y la cola se balancea. animalFrame() da cuadros fijos (para el sprite chico, los íconos y los
// cadáveres) que van a caché; paintRig() pinta un cuadro con la pose que calcula rig.js en ese momento.
import { animalPalette } from './sprites.js';

export const ANIMAL_W = 32, ANIMAL_H = 24;
// Lienzo de la animación: un margen alrededor del dibujo para la cabeza estirada, las orejas, las astas y la cola levantada.
// El dibujo queda centrado y apoyado abajo igual que el de 32x24 (la fila 23 del dibujo es la última del lienzo).
export const RIG_W = 40, RIG_H = 30, RIG_OX = 4, RIG_OY = 6;
const cache = new Map();

// Rectángulo con esquinas redondeadas (un píxel menos en cada esquina).
function blob(R, x, y, w, h, col) { R(x + 1, y, w - 2, h, col); R(x, y + 1, w, h - 2, col); }
// El ojo va marcado (EYE, SHUT, GLINT) para que el dibujo achicado lo ponga aparte: al achicar se toma un píxel de cada dos o
// tres y, según cómo se movía la cabeza, a veces caía en el brillo blanco o en la piel y el ojo cambiaba de negro a blanco o
// desaparecía. Achicado queda siempre un píxel oscuro (sin brillo) en el centro del ojo.
export const EYE = 1, SHUT = 2, GLINT = 3;
function eye(R, P, x, y, closed, dead) {
  if (dead) { R(x, y, 1, 1, P.x, EYE); R(x + 1, y + 1, 1, 1, P.x, EYE); R(x + 1, y, 1, 1, P.x, EYE); R(x, y + 1, 1, 1, P.x, EYE); return; }
  if (closed) { R(x, y + 1, 2, 1, P.e, SHUT); return; }
  R(x, y, 2, 2, P.E, EYE); R(x, y, 1, 1, '#ffffff', GLINT);
}

// Una pata con rodilla, de la cadera (fila top, que sube y baja con el lomo) al pie (fila 22, o más arriba si está en el aire).
// Si el pie queda más cerca de la cadera que el largo de la pata, la rodilla se dobla: hacia adelante en las de adelante y
// hacia atrás en las de atrás (el corvejón). dx: cuánto está corrido el pie respecto de la cadera.
function leg(R, x, wd, top, by, dx, lift, col, hoof, bend) {
  const y0 = top + by, y1 = 22 - lift, n = y1 - y0 + 1;
  if (n < 2) { R(x + dx, y1, wd, 1, hoof); return; }
  const L = 22 - top, d = Math.hypot(dx, n - 1), k = d < L ? Math.sqrt(L * L - d * d) / 2 : 0;
  for (let r = 0; r < n; r++) {
    const t = r / (n - 1), off = dx * t + bend * k * (1 - Math.abs(2 * t - 1));
    R(x + Math.round(off), y0 + r, wd, 1, r === n - 1 ? hoof : col);
  }
}

// Las herramientas de dibujo de cada parte, según la pose K:
// B cuerpo (sube y baja con el lomo), H cabeza (corrida e inclinada: las columnas de adelante bajan más), E orejas (con la
// cabeza, más su propio movimiento), T cola rígida (corrida), legs patas, neck cuello que une el cuerpo con la cabeza cuando
// la cabeza se movió, chain cola articulada (segmentos con ángulo propio que les da la física de rig.js).
function kit(R, P, K, pivot) {
  const by = K.by, hx = K.hx, hy = K.hy + by, hs = K.hs, moved = hx || K.hy || hs;
  const B = by ? (x, y, w, h, c, k) => R(x, y + by, w, h, c, k) : R;            // k: marca del ojo (se pasa de largo)
  const H = hs ? (x, y, w, h, c, k) => { for (let i = 0; i < w; i++) R(x + i + hx, y + hy + Math.round(hs * Math.max(0, x + i - pivot)), 1, h, c, k); }
    : (x, y, w, h, c, k) => R(x + hx, y + hy, w, h, c, k);
  const E = (x, y, w, h, c, k) => H(x + K.ex, y + K.ey, w, h, c, k);
  const T = (x, y, w, h, c, k) => R(x + K.tdx, y + by + K.tdy, w, h, c, k);
  const legs = (list, top, hoof = P.K, far = P.f, near = P.w) => {
    if (!K.legs) {                                                       // cuadro fijo: paso A o B
      const sw = K.pose === 'stepA' ? 1 : K.pose === 'stepB' ? -1 : 0;
      list.forEach(([x, wd], i) => {
        const isNear = i % 2 === 1, dx = isNear ? sw : -sw, lift = dx > 0 ? 1 : 0, h = 23 - top - lift;
        R(x + dx, top, wd, h - 1, isNear ? near : far); R(x + dx, top + h - 1, wd, 1, hoof);
      });
      return;
    }
    list.forEach(([x, wd], i) => { const [dx, lift] = K.legs[i]; leg(R, x, wd, top, by, dx, lift, i % 2 ? near : far, hoof, i >= 2 ? 1 : -1); });
  };
  const neck = (x0, t0, b0, x1, t1, b1, col, shade) => {
    if (!moved) return;
    const X1 = x1 + hx;
    if (X1 <= x0) return;
    for (let x = x0; x <= X1; x++) {
      const f = (x - x0) / (X1 - x0), top = Math.round(t0 + by + (t1 + hy - t0 - by) * f), bot = Math.round(b0 + by + (b1 + hy - b0 - by) * f);
      R(x, top, 1, bot - top + 1, col);
      if (shade) R(x, bot, 1, 1, shade);
    }
  };
  const chain = (x, y, segs, col, tip) => {
    let px = x + 0.5, py = y + by + 0.5;
    segs.forEach(([len, a, wd], i) => {
      const ang = a + (K.tb ?? 0) + (K.tail?.[i] ?? 0), nx = px + Math.cos(ang) * len, ny = py + Math.sin(ang) * len, n = Math.max(1, Math.ceil(len * 2));
      for (let s = 0; s <= n; s++) {
        const qx = px + (nx - px) * s / n, qy = py + (ny - py) * s / n;
        R(Math.floor(qx - wd / 2 + 0.5), Math.floor(qy - wd / 2 + 0.5), wd, wd, col);
      }
      px = nx; py = ny;
    });
    tip?.(Math.floor(px), Math.floor(py));
  };
  return { R, B, H, E, T, legs, neck, chain };
}

// Dónde empieza la cabeza de cada uno (la columna que no baja al inclinarla).
const PIVOT = { socavon: 22, encono: 22, raigon: 22, amasijo: 22, engendro: 22, lobizon: 22, aracne: 22, sobek: 22, atomo: 22, bigfoot: 22, coloso: 22, lion: 22, gorilla: 22, dog: 21, cat: 21, meerkat: 20, aardvark: 21, otter: 22, ratel: 22, elephant: 22, cow: 23, sheep: 22, chicken: 18, wolf: 21, fox: 21, rabbit: 18, mouse: 20, snake: 23, viper: 23, cobra: 23, boa: 23, deer: 19, moose: 20, unicorn: 20, goat: 20, boar: 21, pig: 21, cerdoli: 21, bear: 22 };
// Cabeza gacha para pastar, tomar agua, hozar o comer del suelo: [corrida adelante, corrida abajo, inclinación].
export const HEAD_DOWN = { socavon: [1, 6, 0.3], encono: [1, 6, 0.3], raigon: [1, 6, 0.3], amasijo: [1, 6, 0.3], engendro: [1, 6, 0.3], lobizon: [1, 6, 0.3], aracne: [1, 6, 0.3], sobek: [1, 6, 0.3], atomo: [1, 6, 0.3], bigfoot: [1, 6, 0.3], coloso: [1, 6, 0.3], lion: [1, 6, 0.3], gorilla: [1, 6, 0.3], cow: [1, 6, 0.35], sheep: [1, 8, 0.3], chicken: [2, 10, 0.4], wolf: [1, 8, 0.3], fox: [1, 8, 0.3], rabbit: [1, 5, 0.3],
  mouse: [1, 3, 0.2], snake: [0, 0, 0], viper: [0, 0, 0], cobra: [0, 0, 0], boa: [0, 0, 0], deer: [1, 8, 0.3], moose: [1, 8, 0.3], unicorn: [1, 8, 0.3], goat: [1, 5, 0.45], boar: [1, 6, 0.3], pig: [1, 6, 0.3], cerdoli: [1, 6, 0.3], bear: [1, 6, 0.3] };
const PI = Math.PI;

const ART = {
  cow(D, P, K) {
    const { B, H, E } = D, y = K.low ? 4 : 0;
    if (K.tail) D.chain(2, 8 + y, [[2.3, PI / 2, 1], [2.3, PI / 2, 1], [2.3, PI / 2, 1]], P.T, (x, yy) => D.R(x - 1, yy - 1, 3, 2, P.S));   // cola con borla
    else { B(2, 8 + y, 1, 7, P.T); B(1, 14 + y, 3, 2, P.S); }
    if (!K.low) D.legs([[5, 3], [8, 3], [19, 3], [22, 3]], 16);
    blob(B, 3, 7 + y, 23, 10, P.W);
    B(5, 7 + y, 19, 1, P.L); B(4, 15 + y, 21, 2, P.wd);                                     // luz arriba, sombra abajo
    B(7, 9 + y, 5, 4, P.S); B(6, 12 + y, 3, 2, P.S); B(15, 8 + y, 4, 2, P.S); B(16, 12 + y, 4, 3, P.S); B(20, 10 + y, 2, 2, P.S);   // manchas
    if (K.sex === 'F' && !K.low) { B(13, 17, 5, 2, P.U); B(14, 19, 1, 1, P.U); B(16, 19, 1, 1, P.U); }   // ubre
    const hy = 3 + y;
    D.neck(20, 8 + y, 15 + y, 23, hy + 2, hy + 9, P.W, P.wd);
    H(23, hy + 1, 7, 9, P.W); H(24, hy, 5, 1, P.W); H(22, hy + 2, 1, 8, P.w); H(23, hy + 8, 3, 2, P.wd);   // cabeza con cuello sombreado
    H(26, hy + 6, 6, 5, P.M); H(27, hy + 11, 4, 1, P.M); H(30, hy + 7, 1, 1, P.n); H(28, hy + 7, 1, 1, P.n);   // hocico
    E(21, hy + 2, 3, 2, P.A); E(29, hy + 2, 2, 1, P.A);                                     // orejas
    if (K.sex === 'M') { H(24, hy - 2, 1, 2, P.H); H(23, hy - 3, 1, 1, P.H); H(28, hy - 2, 1, 2, P.H); H(29, hy - 3, 1, 1, P.H); }
    else { H(24, hy - 1, 1, 1, P.h); H(28, hy - 1, 1, 1, P.h); }
    eye(H, P, 26, hy + 3, K.closed, K.dead);
    if (K.low) { D.R(6, 20, 4, 2, P.K); D.R(19, 20, 4, 2, P.K); }                          // patas dobladas
  },
  sheep(D, P, K) {
    const { B, H, E } = D, y = K.low ? 4 : 0;
    if (!K.low) D.legs([[7, 2], [9, 2], [18, 2], [20, 2]], 16, P.K, P.f, P.w);
    blob(B, 3, 7 + y, 22, 10, P.L);
    for (const [x, yy] of [[5, 6], [9, 5], [13, 6], [17, 5], [21, 6], [3, 10], [24, 10]]) blob(B, x, yy + y, 4, 3, P.L);   // lana en bollos
    B(4, 15 + y, 20, 2, P.S);
    for (const [x, yy] of [[7, 9], [12, 11], [17, 9], [9, 13], [20, 13], [14, 7]]) B(x, yy + y, 2, 1, P.S);
    const hy = 5 + y;
    D.neck(20, 8 + y, 14 + y, 23, hy + 1, hy + 7, P.L, P.S);                                // cuello de lana
    blob(H, 22, hy, 6, 8, P.W); H(26, hy + 4, 4, 4, P.W); H(29, hy + 5, 1, 1, P.N); H(27, hy + 7, 2, 1, P.M);   // cara oscura con hocico
    E(20, hy + 2, 3, 2, P.A); E(20, hy + 2, 1, 1, P.M);                                    // oreja caída
    blob(H, 22, hy - 2, 4, 3, P.L);                                                         // copete de lana
    eye(H, P, 25, hy + 3, K.closed, K.dead);
    if (K.sex === 'M') { H(21, hy + 2, 2, 3, '#c8b48a'); H(21, hy + 5, 1, 1, '#a8946a'); }   // carnero: cuernos enrulados
    if (K.low) { D.R(7, 20, 3, 2, P.K); D.R(18, 20, 3, 2, P.K); }
  },
  chicken(D, P, K) {
    const { B, H, T, R } = D, y = K.low ? 3 : 0;
    blob(T, 4, 7 + y, 5, 8, P.T); T(3, 6 + y, 2, 3, P.T); if (K.sex === 'M') { T(2, 4 + y, 2, 5, '#3a7a5a'); T(4, 3 + y, 2, 4, '#2f5f8a'); }   // cola (el gallo, de colores)
    if (!K.low) {
      if (!K.legs) {
        const sw = K.pose === 'stepA' ? 1 : K.pose === 'stepB' ? -1 : 0;
        R(12 - sw, 17, 1, 5, P.K); R(16 + sw, 17, 1, 5, P.K); R(11 - sw, 22, 3, 1, P.K); R(15 + sw, 22, 3, 1, P.K);
      } else for (const [i, x] of [[0, 12], [1, 16]]) {                    // patas con talón (se doblan hacia atrás) y dedos
        const [dx, lift] = K.legs[i];
        leg(R, x, 1, 17, K.by, dx, lift, P.K, P.K, -1); R(x - 1 + dx, 22 - lift, 3, 1, P.K);
      }
    }
    blob(B, 7, 9 + y, 14, 9, P.W); B(9, 16 + y, 10, 2, P.w); B(9, 11 + y, 6, 3, P.w); B(10, 11 + y, 4, 1, P.W);   // cuerpo y ala
    const hy = 4 + y;
    D.neck(17, 10 + y, 15 + y, 19, hy + 2, hy + 7, P.W);
    blob(H, 18, hy, 6, 8, P.W);
    H(19, hy - 2, 2, 2, P.H); H(21, hy - 3, 2, 3, P.H); if (K.sex === 'M') H(23, hy - 2, 1, 2, P.H);   // cresta
    H(24, hy + 3, 2, 2, P.N); H(23, hy + 5, 1, 2, P.D);                                    // pico y barbilla
    eye(H, P, 21, hy + 2, K.closed, K.dead);
  },
  canine(D, P, K, fox) {
    const { B, H, E } = D, y = K.low ? 5 : 0;
    if (K.tail) D.chain(5, 11 + y, [[2.6, 3.785, 3], [2.6, 3.785, 2]], P.T, fox ? (x, yy) => D.R(x - 1, yy - 1, 2, 2, '#f4f1ea') : null);   // cola
    else { B(1, 8 + y, 2, 2, P.T); B(2, 9 + y, 3, 3, P.T); B(4, 10 + y, 3, 3, P.T); if (fox) B(1, 7 + y, 2, 2, '#f4f1ea'); }
    if (!K.low) D.legs([[6, 2], [8, 2], [19, 2], [21, 2]], 15);
    blob(B, 5, 9 + y, 19, 7, P.W);
    B(7, 9 + y, 15, 1, P.L); B(6, 14 + y, 17, 2, P.wd);
    const hy = 5 + y;
    D.neck(19, 9 + y, 14 + y, 22, hy + 1, hy + 6, P.W, P.wd);
    if (fox) B(18, 12 + y, 5, 4, '#f4f1ea');                                                // pecho blanco
    H(21, hy + 1, 7, 6, P.W); H(27, hy + 4, 4, 3, P.M); H(30, hy + 4, 1, 1, P.D);          // cabeza y hocico
    if (K.mouth) { H(28, hy + 6, 3, 1, '#6a2a2a'); H(29, hy + 7, 2, 1, P.M); }             // boca abierta (muerde, aúlla)
    E(21, hy - 2, 2, 3, P.A); E(24, hy - 2, 2, 3, P.A); E(21, hy - 1, 1, 1, P.L);         // orejas
    eye(H, P, 25, hy + 2, K.closed, K.dead);
    if (K.low) { D.R(8, 20, 3, 2, P.K); D.R(20, 20, 3, 2, P.K); }
  },
  rabbit(D, P, K) {
    const { B, H, E } = D, y = K.low ? 2 : 0;
    blob(B, 8, 13 + y, 13, 8, P.W); B(10, 13 + y, 8, 1, P.L); B(9, 19 + y, 11, 2, P.wd);
    B(7, 14 + y, 3, 3, '#f4f1ea');                                                          // colita
    if (!K.low) {
      if (K.legs) { const r = K.reach ?? 0; B(9 - Math.round(r * 2), 21 + Math.round(r), 5, 2, P.w); B(17 + Math.round(r * 2), 20, 2, 3, P.w); }   // en el aire: patas estiradas
      else { B(9, 21, 5, 2, P.w); B(17 + (K.pose === 'stepB' ? 1 : 0), 20, 2, 3, P.w); }
    }
    const hy = 9 + y;
    D.neck(17, 14 + y, 19 + y, 19, hy + 2, hy + 6, P.W);
    blob(H, 18, hy, 7, 7, P.W); H(24, hy + 4 + (K.nose ?? 0), 1, 1, P.N);
    E(19, hy - 7, 2, 8, P.W); E(22, hy - 6, 2, 7, P.W); E(19, hy - 6, 1, 5, P.N); E(22, hy - 5, 1, 4, P.N);   // orejas largas
    eye(H, P, 21, hy + 2, K.closed, K.dead);
  },
  // Ratón de campo: orejas redondas, hocico fino con nariz rosada, bigotes y cola larga.
  mouse(D, P, K) {
    const { B, H, E, R } = D, y = K.low ? 2 : 0;
    if (K.tail) D.chain(9, 18 + y, [[3.5, PI, 1], [3, PI + 0.35, 1], [2, PI + 0.9, 1], [2, PI + 1.4, 1]], P.N);   // cola
    else { B(1, 14 + y, 1, 2, P.N); B(2, 16 + y, 1, 1, P.N); B(3, 17 + y, 3, 1, P.N); B(6, 18 + y, 4, 1, P.N); }
    blob(B, 9, 13 + y, 14, 8, P.W); B(11, 13 + y, 9, 1, P.L); B(10, 19 + y, 12, 2, P.wd); B(15, 18 + y, 6, 2, P.M);   // cuerpo y panza clara
    if (!K.low) {
      if (K.legs) { const [a, la] = K.legs[0], [b, lb] = K.legs[1]; R(11 + a, 21 - la, 3, 2, P.N); R(18 + b, 21 - lb, 3, 2, P.N); }
      else { const sw = K.pose === 'stepA' ? 1 : K.pose === 'stepB' ? -1 : 0; R(11 + sw, 21, 3, 2, P.N); R(18 - sw, 21, 3, 2, P.N); }   // patitas
    }
    const hy = 12 + y, wh = K.wh ?? 0;
    blob(H, 20, hy, 8, 7, P.W); H(27, hy + 3, 2, 3, P.W); H(29, hy + 4, 1, 1, P.N); H(26, hy + 5, 2, 1, P.M);   // cabeza, hocico, nariz
    blob(E, 19, hy - 4, 5, 5, P.W); E(20, hy - 3, 3, 3, P.N);                               // oreja redonda
    H(28, hy + 6 + wh, 3, 1, P.L); H(28, hy + 2 - wh, 3, 1, P.L);                           // bigotes
    eye(H, P, 24, hy + 2, K.closed, K.dead);
  },
  // Serpiente: cuerpo en S pegado al suelo con rombos en el lomo, panza clara, la cabeza un poco levantada y la lengua.
  snake(D, P, K) {
    const { R, H, B } = D;
    if (K.low && !K.dead) {                                                                 // enroscada, descansando (respira despacio)
      blob(R, 8, 15, 16, 7, P.w); blob(B, 10, 14, 12, 5, P.W); blob(B, 13, 15, 6, 3, P.w); B(11, 14, 10, 1, P.L);
      for (const x of [10, 14, 18]) B(x, 16, 2, 1, P.S);
      blob(H, 20, 11, 6, 4, P.W); H(21, 11, 4, 1, P.L); H(25, 13, 1, 1, P.D);
      eye(H, P, 22, 12, true, false);
      return;
    }
    const wave = K.legs ? K.wave : K.pose === 'stepA' ? 2 : K.pose === 'stepB' ? -2 : 0, amp = K.legs ? K.amp : 1, base = K.dead ? 20 : 19;
    let prev = null;
    for (let x = 1; x < 24; x++) {                                       // cuerpo continuo: cada columna se une con la anterior
      const yy = base + (K.dead ? 0 : Math.round(Math.sin((x + wave) * 0.45) * 1.3 * amp * Math.min(1, x / 9 + 0.35))), th = x < 4 ? 1 : x < 8 ? 2 : 3;
      const top = prev == null ? yy : Math.min(yy, prev), bot = (prev == null ? yy : Math.max(yy, prev)) + th - 1;
      R(x, top, 1, bot - top + 1, K.dead ? P.M : P.W);
      if (th > 1) R(x, yy + th - 1, 1, 1, K.dead ? P.W : P.M);                               // panza
      if (!K.dead && th > 1) R(x, top, 1, 1, P.L);                                           // luz en el lomo
      if (!K.dead && th === 3 && (x + (K.legs ? 0 : wave) + 8) % 5 < 2) R(x, yy, 1, 2, P.S);   // manchas oscuras (van con la piel, no con la onda)
      prev = yy;
    }
    if (K.dead) { R(23, 19, 5, 3, P.M); eye(R, P, 25, 19, false, true); return; }
    const lift = Math.min(0, K.hy);                                                         // cuello que se levanta (más si levanta la cabeza)
    R(22 + Math.min(K.hx, 1), 16 + lift, 3, 5 - lift, P.W); R(22 + Math.min(K.hx, 1), 19, 3, 1, P.M);
    blob(H, 23, 13, 7, 5, P.W); H(24, 13, 4, 1, P.L); H(29, 15, 1, 1, P.D); H(23, 16, 6, 1, P.M);   // cabeza
    eye(H, P, 26, 14, K.closed, false);
    const tongue = K.legs ? K.tongue : !K.closed && K.pose !== 'stepB';
    if (tongue) { H(30, 16, 1, 1, '#d23a4a'); H(31, 15, 1, 1, '#d23a4a'); H(31, 17, 1, 1, '#d23a4a'); }   // lengua bífida
  },
  deer(D, P, K) {
    const { B, H, E, T } = D, y = K.low ? 6 : 0;
    T(3, 9 + y, 3, 3, '#f4efe6'); T(4, 8 + y, 2, 1, P.T);                                  // colita blanca
    if (!K.low) D.legs([[6, 2], [8, 2], [18, 2], [20, 2]], 14);
    blob(B, 4, 8 + y, 20, 8, P.W);
    B(6, 8 + y, 16, 1, P.L); B(6, 14 + y, 16, 2, P.M);                                    // lomo con luz, panza clara
    for (const [a, b] of [[9, 10], [13, 11], [16, 10], [11, 12]]) if (K.sex !== 'M') B(a, b + y, 1, 1, '#f4efe6');   // pintas claras
    const hy = 6 + y;
    D.neck(18, 8 + y, 13 + y, 20, hy + 3, hy + 8, P.W, P.w);
    H(20, hy + 3, 4, 6, P.W); H(19, hy + 4, 1, 4, P.w);                                    // cuello largo
    blob(H, 21, hy + 1, 6, 6, P.W); H(26, hy + 3, 4, 3, P.W); H(29, hy + 3, 1, 1, P.N); H(26, hy + 5, 3, 1, P.M);   // cabeza y hocico
    E(20, hy, 2, 3, P.A); E(25, hy, 2, 2, P.A);                                             // orejas
    if (K.sex === 'M') {                                                                    // astas ramificadas
      H(22, hy - 5, 1, 5, P.H); H(20, hy - 5, 2, 1, P.H); H(19, hy - 6, 1, 1, P.H); H(23, hy - 3, 2, 1, P.H);
      H(25, hy - 4, 1, 4, P.H); H(26, hy - 6, 1, 2, P.H); H(27, hy - 3, 2, 1, P.H); H(22, hy - 6, 1, 1, P.h); H(26, hy - 6, 1, 1, P.h);
    }
    eye(H, P, 24, hy + 2, K.closed, K.dead);
    if (K.low) { D.R(7, 20, 4, 2, P.K); D.R(18, 20, 4, 2, P.K); }
  },
  goat(D, P, K) {
    const { B, H, E, T } = D, y = K.low ? 5 : 0;
    T(3, 7 + y, 2, 3, P.T);                                                                  // colita parada
    if (!K.low) D.legs([[6, 2], [8, 2], [18, 2], [20, 2]], 15);
    blob(B, 4, 8 + y, 19, 8, P.W);
    B(6, 8 + y, 15, 1, P.L); B(5, 14 + y, 17, 2, P.wd);
    const hy = 4 + y;
    D.neck(18, 8 + y, 13 + y, 21, hy + 2, hy + 7, P.W, P.wd);
    blob(H, 20, hy + 1, 7, 7, P.W); H(25, hy + 4, 4, 3, P.M); H(28, hy + 4, 1, 1, P.N);    // cabeza y hocico
    H(24, hy + 8, 2, 3, P.D); H(25, hy + 11, 1, 1, P.D);                                    // barba
    E(19, hy + 3, 3, 2, P.A);                                                                // oreja de costado
    const hl = K.sex === 'M' ? 5 : 3;                                                        // cuernos hacia atrás (el chivo, más largos)
    for (let k = 0; k < hl; k++) H(22 - Math.floor(k / 2), hy - k, 2, 1, k % 2 ? P.h : P.H);
    eye(H, P, 23, hy + 2, K.closed, K.dead);
    if (K.low) { D.R(7, 20, 3, 2, P.K); D.R(18, 20, 3, 2, P.K); }
  },
  boar(D, P, K) {
    const { B, H, E } = D, y = K.low ? 4 : 0;
    if (K.tail) D.chain(3, 10 + y, [[1.6, PI, 1], [2, PI / 2 + 0.4, 1]], P.T);             // cola fina
    else { B(2, 10 + y, 2, 1, P.T); B(1, 11 + y, 1, 2, P.T); }
    if (!K.low) D.legs([[6, 3], [9, 3], [18, 3], [21, 3]], 17);
    blob(B, 3, 8 + y, 22, 10, P.W);
    for (let x = 6; x < 22; x += 2) B(x, 7 + y - ((x >> 2) & 1), 1, 2, P.S);              // cerdas del lomo
    B(4, 15 + y, 20, 3, P.wd);
    if (K.young) for (const a of [7, 11, 15, 19]) B(a, 10 + y, 2, 5, P.L);                 // rayas del jabato
    const hy = 8 + y;
    D.neck(19, 9 + y, 16 + y, 22, hy + 1, hy + 7, P.W, P.wd);
    blob(H, 21, hy, 7, 8, P.W); H(27, hy + 3, 3, 4, P.M); H(29, hy + 4, 2, 2, P.N);        // cabeza con jeta
    E(22, hy - 2, 2, 3, P.A);                                                                // oreja
    if (K.sex === 'M') { H(26, hy + 6, 1, 2, P.h); H(27, hy + 5, 1, 1, P.h); }             // colmillos
    eye(H, P, 24, hy + 2, K.closed, K.dead);
    if (K.low) { D.R(6, 20, 4, 2, P.K); D.R(18, 20, 4, 2, P.K); }
  },
  pig(D, P, K) {                                                          // el jabalí domesticado: rosado, sin cerdas, cola enrulada y jeta chata
    const { B, H, E } = D, y = K.low ? 4 : 0;
    if (K.tail) D.chain(3, 9 + y, [[1.2, PI, 1], [1.2, -PI / 2, 1], [1.2, 0, 1]], P.T);   // cola en tirabuzón
    else { B(2, 10 + y, 2, 1, P.T); B(1, 8 + y, 1, 2, P.T); B(2, 7 + y, 2, 1, P.T); B(3, 8 + y, 1, 1, P.T); }
    if (!K.low) D.legs([[6, 3], [9, 3], [18, 3], [21, 3]], 17, P.K, P.w, P.W);              // patas rosadas con pezuña oscura
    blob(B, 3, 7 + y, 23, 11, P.W);                                                          // panzón
    B(6, 7 + y, 16, 1, P.L); B(5, 8 + y, 4, 1, P.L); B(4, 16 + y, 21, 2, P.wd);              // luz en el lomo, panza en sombra
    if (K.sex === 'F' && !K.low) for (const a of [10, 13, 16]) B(a, 18, 1, 1, P.w);           // tetillas
    const hy = 7 + y;
    D.neck(19, 8 + y, 16 + y, 22, hy + 1, hy + 8, P.W, P.wd);
    blob(H, 21, hy, 8, 9, P.W); H(22, hy, 5, 1, P.L);                                        // cabeza redonda
    H(28, hy + 4, 3, 4, P.M); H(31, hy + 4, 1, 4, P.N); H(31, hy + 5, 1, 1, P.n); H(31, hy + 7, 1, 1, P.n);   // jeta chata de disco, con las fosas
    H(27, hy + 8, 3, 1, P.w);                                                                // la boca
    E(21, hy - 2, 4, 2, P.w); E(23, hy, 3, 2, P.w); E(25, hy + 2, 2, 1, P.wd);               // oreja grande, caída hacia la cara
    eye(H, P, 25, hy + 4, K.closed, K.dead);
    if (K.low) { D.R(6, 20, 4, 2, P.w); D.R(18, 20, 4, 2, P.w); }
  },
  cerdoli(D, P, K) { ART.boar(D, P, K); },                                // de lejos y sin el cuerpo nuevo, como el jabalí
  bear(D, P, K) {
    const { B, H, E } = D, y = K.low ? 5 : 0;
    if (!K.low) D.legs([[4, 4], [7, 4], [18, 4], [21, 4]], 16);
    blob(B, 2, 6 + y, 24, 12, P.W); blob(B, 8, 4 + y, 9, 4, P.W);                          // cuerpo con joroba
    B(9, 4 + y, 7, 1, P.L); B(3, 6 + y, 6, 1, P.L); B(3, 15 + y, 22, 3, P.wd);
    const hy = 6 + y;
    D.neck(20, 7 + y, 15 + y, 23, hy + 1, hy + 7, P.W, P.wd);
    blob(H, 22, hy, 8, 8, P.W); H(28, hy + 4, 4, 4, P.M); H(31, hy + 4, 1, 2, P.D);
    if (K.mouth) { H(28, hy + 7, 3, 1, '#6a2a2a'); H(29, hy + 8, 2, 1, P.M); }             // boca abierta (ruge, muerde)
    blob(E, 22, hy - 2, 3, 3, P.W); blob(E, 27, hy - 2, 3, 3, P.W); E(23, hy - 1, 1, 1, P.A); E(28, hy - 1, 1, 1, P.A);
    eye(H, P, 26, hy + 2, K.closed, K.dead);
    if (K.low) { D.R(5, 21, 5, 2, P.K); D.R(19, 21, 5, 2, P.K); }
  },
};

const PALS = new Map();
function pal(species, look) {
  const k = `${species}|${look.color}`;
  let P = PALS.get(k);
  if (!P) { P = animalPalette(species, look); P.wd = P.wd ?? P.w; PALS.set(k, P); }
  return P;
}
function paint(R, species, sex, look, K) {
  const P = pal(species, look), D = kit(R, P, K, PIVOT[species] ?? 20);
  if (species === 'wolf' || species === 'fox') ART.canine(D, P, K, species === 'fox'); else ART[species](D, P, K);
}
// Pose quieta por defecto (todo en su lugar).
export const restPose = () => ({ pose: 'stand', sex: 'F', low: false, dead: false, closed: false, young: false, legs: null, tail: null, tb: 0,
  by: 0, hx: 0, hy: 0, hs: 0, ex: 0, ey: 0, tdx: 0, tdy: 0, wave: 0, amp: 1, tongue: false, reach: 0, nose: 0, wh: 0, mouth: false });

// pose: stand | stepA | stepB | lie | dead.
export function animalFrame(species, sex, look, pose, blink = false, young = false) {
  const key = `${species}|${sex}|${look.color}|${pose}|${blink}|${young && (species === 'boar' || species === 'cerdoli')}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = ANIMAL_W; c.height = ANIMAL_H;
  const x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const K = restPose(), low = pose === 'lie' || pose === 'dead';
  Object.assign(K, { pose, sex, low, dead: pose === 'dead', closed: blink || pose === 'lie', young, by: species === 'rabbit' && pose === 'stepA' ? -2 : 0 });
  paint(R, species, sex, look, K);
  if (K.dead) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(60,60,80,0.35)'; x.fillRect(0, 0, ANIMAL_W, ANIMAL_H); }
  cache.set(key, c);
  return c;
}
// Un cuadro con la pose K (de rig.js): R(x, y, ancho, alto, color) recibe cada rectángulo en coordenadas del dibujo de 32x24.
export const paintRig = (R, species, sex, look, K) => paint(R, species, sex, look, K);
export const hasAnimalHD = s => ['lion', 'coloso', 'atomo', 'sobek', 'aracne', 'lobizon', 'engendro', 'raigon', 'amasijo', 'encono', 'socavon', 'bigfoot', 'gorilla', 'dog', 'cat', 'meerkat', 'ratel', 'aardvark', 'otter', 'cow', 'elephant', 'sheep', 'chicken', 'wolf', 'fox', 'rabbit', 'bear', 'deer', 'moose', 'unicorn', 'goat', 'boar', 'pig', 'cerdoli', 'mouse', 'snake', 'viper', 'cobra', 'boa'].includes(s);
