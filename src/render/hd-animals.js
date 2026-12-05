// Arte 32x24 de los animales para cuando la cámara está cerca (el doble de detalle que el sprite de 16x12).
// Todos miran a la derecha; al caminar se alternan las patas de cada lado. Se dibujan con rectángulos y van a caché.
import { animalPalette } from './sprites.js';

export const ANIMAL_W = 32, ANIMAL_H = 24;
const cache = new Map();

function canvas() { const c = document.createElement('canvas'); c.width = ANIMAL_W; c.height = ANIMAL_H; return c; }

// Patas: [x, ancho] de las cuatro (atrás lejana, atrás cercana, adelante lejana, adelante cercana) desde top hasta el suelo.
function legs(R, P, list, top, pose, hoof = P.K, far = P.f, near = P.w) {
  const sw = pose === 'stepA' ? 1 : pose === 'stepB' ? -1 : 0;
  list.forEach(([x, wd], i) => {
    const isNear = i % 2 === 1, dx = isNear ? sw : -sw, lift = (isNear ? sw : -sw) > 0 ? 1 : 0;
    const h = 23 - top - lift;
    R(x + dx, top, wd, h - 1, isNear ? near : far);
    R(x + dx, top + h - 1, wd, 1, hoof);
  });
}
// Rectángulo con esquinas redondeadas (un píxel menos en cada esquina).
function blob(R, x, y, w, h, col) { R(x + 1, y, w - 2, h, col); R(x, y + 1, w, h - 2, col); }
function eye(R, P, x, y, closed, dead) {
  if (dead) { R(x, y, 1, 1, P.x); R(x + 1, y + 1, 1, 1, P.x); R(x + 1, y, 1, 1, P.x); R(x, y + 1, 1, 1, P.x); return; }
  if (closed) { R(x, y + 1, 2, 1, P.e); return; }
  R(x, y, 2, 2, P.E); R(x, y, 1, 1, '#ffffff');
}

const ART = {
  cow(R, P, sex, pose, closed, dead, low) {
    const y = low ? 4 : 0;
    R(2, 8 + y, 1, 7, P.T); R(1, 14 + y, 3, 2, P.S);                                     // cola con borla
    if (!low) legs(R, P, [[5, 3], [8, 3], [19, 3], [22, 3]], 16, pose);
    blob(R, 3, 7 + y, 23, 10, P.W);
    R(5, 7 + y, 19, 1, P.L); R(4, 15 + y, 21, 2, P.wd);                                    // luz arriba, sombra abajo
    R(7, 9 + y, 5, 4, P.S); R(6, 12 + y, 3, 2, P.S); R(15, 8 + y, 4, 2, P.S); R(16, 12 + y, 4, 3, P.S); R(20, 10 + y, 2, 2, P.S);   // manchas
    if (sex === 'F' && !low) { R(13, 17, 5, 2, P.U); R(14, 19, 1, 1, P.U); R(16, 19, 1, 1, P.U); }   // ubre
    const hy = 3 + y;
    R(23, hy + 1, 7, 9, P.W); R(24, hy, 5, 1, P.W); R(22, hy + 2, 1, 8, P.w); R(23, hy + 8, 3, 2, P.wd);   // cabeza con cuello sombreado
    R(26, hy + 6, 6, 5, P.M); R(27, hy + 11, 4, 1, P.M); R(30, hy + 7, 1, 1, P.n); R(28, hy + 7, 1, 1, P.n);   // hocico
    R(21, hy + 2, 3, 2, P.A); R(29, hy + 2, 2, 1, P.A);                                     // orejas
    if (sex === 'M') { R(24, hy - 2, 1, 2, P.H); R(23, hy - 3, 1, 1, P.H); R(28, hy - 2, 1, 2, P.H); R(29, hy - 3, 1, 1, P.H); }
    else { R(24, hy - 1, 1, 1, P.h); R(28, hy - 1, 1, 1, P.h); }
    eye(R, P, 26, hy + 3, closed, dead);
    if (low) { R(6, 20, 4, 2, P.K); R(19, 20, 4, 2, P.K); }                                // patas dobladas
  },
  sheep(R, P, sex, pose, closed, dead, low) {
    const y = low ? 4 : 0;
    if (!low) legs(R, P, [[7, 2], [9, 2], [18, 2], [20, 2]], 16, pose, P.K, P.f, P.w);
    blob(R, 3, 7 + y, 22, 10, P.L);
    for (const [x, yy] of [[5, 6], [9, 5], [13, 6], [17, 5], [21, 6], [3, 10], [24, 10]]) blob(R, x, yy + y, 4, 3, P.L);   // lana en bollos
    R(4, 15 + y, 20, 2, P.S);
    for (const [x, yy] of [[7, 9], [12, 11], [17, 9], [9, 13], [20, 13], [14, 7]]) R(x, yy + y, 2, 1, P.S);
    const hy = 5 + y;
    blob(R, 22, hy, 6, 8, P.W); R(26, hy + 4, 4, 4, P.W); R(29, hy + 5, 1, 1, P.N); R(27, hy + 7, 2, 1, P.M);   // cara oscura con hocico
    R(20, hy + 2, 3, 2, P.A); R(20, hy + 2, 1, 1, P.M);                                    // oreja caída
    blob(R, 22, hy - 2, 4, 3, P.L);                                                         // copete de lana
    eye(R, P, 25, hy + 3, closed, dead);
    if (sex === 'M') { R(21, hy + 2, 2, 3, '#c8b48a'); R(21, hy + 5, 1, 1, '#a8946a'); }   // carnero: cuernos enrulados
    if (low) { R(7, 20, 3, 2, P.K); R(18, 20, 3, 2, P.K); }
  },
  chicken(R, P, sex, pose, closed, dead, low) {
    const y = low ? 3 : 0;
    blob(R, 4, 7 + y, 5, 8, P.T); R(3, 6 + y, 2, 3, P.T); if (sex === 'M') { R(2, 4 + y, 2, 5, '#3a7a5a'); R(4, 3 + y, 2, 4, '#2f5f8a'); }   // cola (el gallo, de colores)
    if (!low) {
      const sw = pose === 'stepA' ? 1 : pose === 'stepB' ? -1 : 0;
      R(12 - sw, 17, 1, 5, P.K); R(16 + sw, 17, 1, 5, P.K); R(11 - sw, 22, 3, 1, P.K); R(15 + sw, 22, 3, 1, P.K);
    }
    blob(R, 7, 9 + y, 14, 9, P.W); R(9, 16 + y, 10, 2, P.w); R(9, 11 + y, 6, 3, P.w); R(10, 11 + y, 4, 1, P.W);   // cuerpo y ala
    const hy = 4 + y;
    blob(R, 18, hy, 6, 8, P.W);
    R(19, hy - 2, 2, 2, P.H); R(21, hy - 3, 2, 3, P.H); if (sex === 'M') R(23, hy - 2, 1, 2, P.H);   // cresta
    R(24, hy + 3, 2, 2, P.N); R(23, hy + 5, 1, 2, P.D);                                    // pico y barbilla
    eye(R, P, 21, hy + 2, closed, dead);
  },
  canine(R, P, sex, pose, closed, dead, low, fox) {
    const y = low ? 5 : 0;
    R(1, 8 + y, 2, 2, P.T); R(2, 9 + y, 3, 3, P.T); R(4, 10 + y, 3, 3, P.T);              // cola
    if (fox) R(1, 7 + y, 2, 2, '#f4f1ea');
    if (!low) legs(R, P, [[6, 2], [8, 2], [19, 2], [21, 2]], 15, pose);
    blob(R, 5, 9 + y, 19, 7, P.W);
    R(7, 9 + y, 15, 1, P.L); R(6, 14 + y, 17, 2, P.wd);
    if (fox) R(18, 12 + y, 5, 4, '#f4f1ea');                                                // pecho blanco
    const hy = 5 + y;
    R(21, hy + 1, 7, 6, P.W); R(27, hy + 4, 4, 3, P.M); R(30, hy + 4, 1, 1, P.D);          // cabeza y hocico
    R(21, hy - 2, 2, 3, P.A); R(24, hy - 2, 2, 3, P.A); R(21, hy - 1, 1, 1, P.L);         // orejas
    eye(R, P, 25, hy + 2, closed, dead);
    if (low) { R(8, 20, 3, 2, P.K); R(20, 20, 3, 2, P.K); }
  },
  rabbit(R, P, sex, pose, closed, dead, low) {
    const y = low ? 2 : 0, hop = pose === 'stepA' ? -2 : 0;
    blob(R, 8, 13 + y + hop, 13, 8, P.W); R(10, 13 + y + hop, 8, 1, P.L); R(9, 19 + y + hop, 11, 2, P.wd);
    R(7, 14 + y + hop, 3, 3, '#f4f1ea');                                                      // colita
    if (!low) { R(9, 21 + hop, 5, 2, P.w); R(17 + (pose === 'stepB' ? 1 : 0), 20 + hop, 2, 3, P.w); }
    const hy = 9 + y + hop;
    blob(R, 18, hy, 7, 7, P.W); R(24, hy + 4, 1, 1, P.N);
    R(19, hy - 7, 2, 8, P.W); R(22, hy - 6, 2, 7, P.W); R(19, hy - 6, 1, 5, P.N); R(22, hy - 5, 1, 4, P.N);   // orejas largas
    eye(R, P, 21, hy + 2, closed, dead);
  },
  // Ratón de campo: orejas redondas, hocico fino con nariz rosada, bigotes y cola larga.
  mouse(R, P, sex, pose, closed, dead, low) {
    const y = low ? 2 : 0, sw = pose === 'stepA' ? 1 : pose === 'stepB' ? -1 : 0;
    R(1, 14 + y, 1, 2, P.N); R(2, 16 + y, 1, 1, P.N); R(3, 17 + y, 3, 1, P.N); R(6, 18 + y, 4, 1, P.N);   // cola
    blob(R, 9, 13 + y, 14, 8, P.W); R(11, 13 + y, 9, 1, P.L); R(10, 19 + y, 12, 2, P.wd); R(15, 18 + y, 6, 2, P.M);   // cuerpo y panza clara
    if (!low) { R(11 + sw, 21, 3, 2, P.N); R(18 - sw, 21, 3, 2, P.N); }                    // patitas
    const hy = 12 + y;
    blob(R, 20, hy, 8, 7, P.W); R(27, hy + 3, 2, 3, P.W); R(29, hy + 4, 1, 1, P.N); R(26, hy + 5, 2, 1, P.M);   // cabeza, hocico, nariz
    blob(R, 19, hy - 4, 5, 5, P.W); R(20, hy - 3, 3, 3, P.N);                               // oreja redonda
    R(28, hy + 6, 3, 1, P.L); R(28, hy + 2, 3, 1, P.L);                                     // bigotes
    eye(R, P, 24, hy + 2, closed, dead);
  },
  // Serpiente: cuerpo en S pegado al suelo con rombos en el lomo, panza clara, la cabeza un poco levantada y la lengua.
  snake(R, P, sex, pose, closed, dead, low) {
    if (low && !dead) {                                                                     // enroscada, descansando
      blob(R, 8, 15, 16, 7, P.w); blob(R, 10, 14, 12, 5, P.W); blob(R, 13, 15, 6, 3, P.w); R(11, 14, 10, 1, P.L);
      for (const x of [10, 14, 18]) R(x, 16, 2, 1, P.S);
      blob(R, 20, 11, 6, 4, P.W); R(21, 11, 4, 1, P.L); R(25, 13, 1, 1, P.D);
      eye(R, P, 22, 12, true, false);
      return;
    }
    const ph = pose === 'stepA' ? 2 : pose === 'stepB' ? -2 : 0, base = dead ? 20 : 19;
    let prev = null;
    for (let x = 1; x < 24; x++) {                                       // cuerpo continuo: cada columna se une con la anterior
      const yy = base + (dead ? 0 : Math.round(Math.sin((x + ph) * 0.45) * 1.3 * Math.min(1, x / 9 + 0.35))), th = x < 4 ? 1 : x < 8 ? 2 : 3;
      const top = prev == null ? yy : Math.min(yy, prev), bot = (prev == null ? yy : Math.max(yy, prev)) + th - 1;
      R(x, top, 1, bot - top + 1, dead ? P.M : P.W);
      if (th > 1) R(x, yy + th - 1, 1, 1, dead ? P.W : P.M);                                 // panza
      if (!dead && th > 1) R(x, top, 1, 1, P.L);                                             // luz en el lomo
      if (!dead && th === 3 && (x + ph + 8) % 5 < 2) R(x, yy, 1, 2, P.S);                    // manchas oscuras
      prev = yy;
    }
    if (dead) { R(23, 19, 5, 3, P.M); eye(R, P, 25, 19, false, true); return; }
    R(22, 16, 3, 5, P.W); R(22, 19, 3, 1, P.M);                                             // cuello que se levanta
    blob(R, 23, 13, 7, 5, P.W); R(24, 13, 4, 1, P.L); R(29, 15, 1, 1, P.D); R(23, 16, 6, 1, P.M);   // cabeza
    eye(R, P, 26, 14, closed, false);
    if (!closed && pose !== 'stepB') { R(30, 16, 1, 1, '#d23a4a'); R(31, 15, 1, 1, '#d23a4a'); R(31, 17, 1, 1, '#d23a4a'); }   // lengua bífida
  },
  deer(R, P, sex, pose, closed, dead, low) {
    const y = low ? 6 : 0;
    R(3, 9 + y, 3, 3, '#f4efe6'); R(4, 8 + y, 2, 1, P.T);                                  // colita blanca
    if (!low) legs(R, P, [[6, 2], [8, 2], [18, 2], [20, 2]], 14, pose);
    blob(R, 4, 8 + y, 20, 8, P.W);
    R(6, 8 + y, 16, 1, P.L); R(6, 14 + y, 16, 2, P.M);                                    // lomo con luz, panza clara
    for (const [a, b] of [[9, 10], [13, 11], [16, 10], [11, 12]]) if (sex !== 'M') R(a, b + y, 1, 1, '#f4efe6');   // pintas claras
    const hy = 6 + y;
    R(20, hy + 3, 4, 6, P.W); R(19, hy + 4, 1, 4, P.w);                                    // cuello largo
    blob(R, 21, hy + 1, 6, 6, P.W); R(26, hy + 3, 4, 3, P.W); R(29, hy + 3, 1, 1, P.N); R(26, hy + 5, 3, 1, P.M);   // cabeza y hocico
    R(20, hy, 2, 3, P.A); R(25, hy, 2, 2, P.A);                                             // orejas
    if (sex === 'M') {                                                                      // astas ramificadas
      R(22, hy - 5, 1, 5, P.H); R(20, hy - 5, 2, 1, P.H); R(19, hy - 6, 1, 1, P.H); R(23, hy - 3, 2, 1, P.H);
      R(25, hy - 4, 1, 4, P.H); R(26, hy - 6, 1, 2, P.H); R(27, hy - 3, 2, 1, P.H); R(22, hy - 6, 1, 1, P.h); R(26, hy - 6, 1, 1, P.h);
    }
    eye(R, P, 24, hy + 2, closed, dead);
    if (low) { R(7, 20, 4, 2, P.K); R(18, 20, 4, 2, P.K); }
  },
  goat(R, P, sex, pose, closed, dead, low) {
    const y = low ? 5 : 0;
    R(3, 7 + y, 2, 3, P.T);                                                                  // colita parada
    if (!low) legs(R, P, [[6, 2], [8, 2], [18, 2], [20, 2]], 15, pose);
    blob(R, 4, 8 + y, 19, 8, P.W);
    R(6, 8 + y, 15, 1, P.L); R(5, 14 + y, 17, 2, P.wd);
    const hy = 4 + y;
    blob(R, 20, hy + 1, 7, 7, P.W); R(25, hy + 4, 4, 3, P.M); R(28, hy + 4, 1, 1, P.N);    // cabeza y hocico
    R(24, hy + 8, 2, 3, P.D); R(25, hy + 11, 1, 1, P.D);                                    // barba
    R(19, hy + 3, 3, 2, P.A);                                                                // oreja de costado
    const hl = sex === 'M' ? 5 : 3;                                                          // cuernos hacia atrás (el chivo, más largos)
    for (let k = 0; k < hl; k++) R(22 - Math.floor(k / 2), hy - k, 2, 1, k % 2 ? P.h : P.H);
    eye(R, P, 23, hy + 2, closed, dead);
    if (low) { R(7, 20, 3, 2, P.K); R(18, 20, 3, 2, P.K); }
  },
  boar(R, P, sex, pose, closed, dead, low, young) {
    const y = low ? 4 : 0;
    R(2, 10 + y, 2, 1, P.T); R(1, 11 + y, 1, 2, P.T);                                      // cola fina
    if (!low) legs(R, P, [[6, 3], [9, 3], [18, 3], [21, 3]], 17, pose);
    blob(R, 3, 8 + y, 22, 10, P.W);
    for (let x = 6; x < 22; x += 2) R(x, 7 + y - ((x >> 2) & 1), 1, 2, P.S);              // cerdas del lomo
    R(4, 15 + y, 20, 3, P.wd);
    if (young) for (const a of [7, 11, 15, 19]) R(a, 10 + y, 2, 5, P.L);                   // rayas del jabato
    const hy = 8 + y;
    blob(R, 21, hy, 7, 8, P.W); R(27, hy + 3, 3, 4, P.M); R(29, hy + 4, 2, 2, P.N);        // cabeza con jeta
    R(22, hy - 2, 2, 3, P.A);                                                                // oreja
    if (sex === 'M') { R(26, hy + 6, 1, 2, P.h); R(27, hy + 5, 1, 1, P.h); }               // colmillos
    eye(R, P, 24, hy + 2, closed, dead);
    if (low) { R(6, 20, 4, 2, P.K); R(18, 20, 4, 2, P.K); }
  },
  bear(R, P, sex, pose, closed, dead, low) {
    const y = low ? 5 : 0;
    if (!low) legs(R, P, [[4, 4], [7, 4], [18, 4], [21, 4]], 16, pose);
    blob(R, 2, 6 + y, 24, 12, P.W); blob(R, 8, 4 + y, 9, 4, P.W);                          // cuerpo con joroba
    R(9, 4 + y, 7, 1, P.L); R(3, 6 + y, 6, 1, P.L); R(3, 15 + y, 22, 3, P.wd);
    const hy = 6 + y;
    blob(R, 22, hy, 8, 8, P.W); R(28, hy + 4, 4, 4, P.M); R(31, hy + 4, 1, 2, P.D);
    blob(R, 22, hy - 2, 3, 3, P.W); blob(R, 27, hy - 2, 3, 3, P.W); R(23, hy - 1, 1, 1, P.A); R(28, hy - 1, 1, 1, P.A);
    eye(R, P, 26, hy + 2, closed, dead);
    if (low) { R(5, 21, 5, 2, P.K); R(19, 21, 5, 2, P.K); }
  },
};

// pose: stand | stepA | stepB | lie | dead.
export function animalFrame(species, sex, look, pose, blink = false, young = false) {
  const key = `${species}|${sex}|${look.color}|${pose}|${blink}|${young && species === 'boar'}`;
  let c = cache.get(key);
  if (c) return c;
  c = canvas();
  const x = c.getContext('2d'), P = animalPalette(species, look), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  P.wd = P.wd ?? P.w;
  const low = pose === 'lie' || pose === 'dead', closed = blink || pose === 'lie', dead = pose === 'dead';
  const art = species === 'wolf' || species === 'fox' ? (...a) => ART.canine(...a.slice(0, 7), species === 'fox') : ART[species];
  art(R, P, sex, pose, closed, dead, low, young);
  if (dead) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(60,60,80,0.35)'; x.fillRect(0, 0, ANIMAL_W, ANIMAL_H); }
  cache.set(key, c);
  return c;
}
export const hasAnimalHD = s => ['cow', 'sheep', 'chicken', 'wolf', 'fox', 'rabbit', 'bear', 'deer', 'goat', 'boar', 'mouse', 'snake'].includes(s);
