// Gallina, gallo, pollito, ratón y ratoncito dibujados a su tamaño real.
// Antes salían de achicar el dibujo grande de 32x24: en cada cuadro se tomaba un píxel de cada dos (o de cada tres), así que
// las patas finitas, el ojo y la cola aparecían y desaparecían según cómo cayera el cuadro, y el ratón perdía la forma.
// Estos se pintan píxel a píxel a su medida, por partes (cuerpo, cola, patas, cuello y cabeza), y se mueven con la misma
// pose K que rig.js calcula para todos los animales:
// · la gallina cabecea al caminar, estira el cuello para vigilar, baja la cabeza hasta el suelo para picotear o tomar agua
//   (y la cola sube), corre rebotando, aletea cuando huye y duerme echada con la cabeza entre las plumas;
// · el ratón olfatea (la nariz tiembla), se para en dos patas para vigilar, come sentado sosteniendo la semilla, corre
//   estirándose y encogiéndose, menea la cola y duerme hecho un bollo.
// paintSmall(R, especie, sexo, look, K, ancho, alto): R(x, y, ancho, alto, color) en píxeles del lienzo (los pies en la última fila).

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const hasSmall = s => s === 'chicken' || s === 'mouse';

const PALS = new Map();
function palette(species, color, young) {
  const key = `${species}|${color}|${young}`;
  let P = PALS.get(key);
  if (P) return P;
  if (species === 'chicken') {
    const W = young ? mix(color, '#f2d45c', 0.7) : color;               // el pollito es amarillo (más tostado si la raza es oscura)
    P = { W, w: mix(W, '#000000', young ? 0.16 : 0.2), T: mix(W, '#000000', 0.35), H: '#d23a3a', D: '#d23a3a',
      N: young ? '#e8963a' : '#e8b23a', K: young ? '#e8963a' : '#e8b23a', E: '#1a1418', e: mix(W, '#000000', 0.4), G: '#3a7a5a', B: '#2f5f8a' };
    P.k = mix(P.K, '#000000', 0.3);                                       // la pata de atrás, más oscura
  } else {
    P = { W: color, L: mix(color, '#ffffff', 0.3), w: mix(color, '#000000', 0.28), P: '#e88a9a', n: mix('#e88a9a', '#000000', 0.25),
      M: '#f2d8cc', E: '#1a1418', e: mix(color, '#000000', 0.5), c: '#d8b060' };
  }
  PALS.set(key, P);
  return P;
}
// Pinta una plantilla (una fila por texto, una letra por color de la paleta, '.' vacío) con su esquina en (x, y).
function stamp(R, P, rows, x, y) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    for (let i = 0; i < r.length;) {
      const ch = r[i];
      let n = 1;
      while (r[i + n] === ch) n++;
      if (ch !== '.') R(x + i, y + j, n, 1, P[ch]);
      i += n;
    }
  }
}
// Cuello: bolitas de 2x2 desde la base hasta la cabeza (se ve cuando la cabeza se corre: estirada, gacha o picoteando).
function neck(R, col, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let s = 0; s <= n; s++) { const f = n ? s / n : 0; R(Math.round(x0 + (x1 - x0) * f - 1), Math.round(y0 + (y1 - y0) * f - 1), 2, 2, col); }
}

// ---- gallina (20x15) ----
const HEN_BODY = ['W..........', 'WW....WWWWW', 'WWWWWWWWWWW', 'WWwwwwWWWWW', 'WWWwwwwWWW.', '.wWWWWWWWw.', '..wwwwwww..'];   // en (3, 6)
const HEN_TAIL = ['.T', 'TT', 'TT', 'TT', '.T', '.T'];                                                            // en (1, 4)
const HEN_HEAD = ['.HH...', 'HWWW..', 'WWEWNN', 'WWWWD.', '....D.'];                                             // en (10, 3)
const COCK_TAIL = ['.GGG.', 'G...B', 'G..BB', 'G.BTT', '.BTT.', '.TT..', '.TT..', '..T..', '..T..'];              // en (0, 1): plumas de colores en arco
const COCK_HEAD = ['H.H...', 'HHHW..', 'HWWW..', 'WWEWNN', 'WWWWD.', '....D.', '....D.'];                       // en (10, 2): cresta grande y barbas largas
const WING_UP = ['..WW', '.WWw', 'WWw.'];                                                                        // ala levantada, en (5, 5)
function chicken(R, P, K, male, X, Y) {
  const low = K.low, b = low ? 2 : K.fast && K.by < 0 ? -1 : 0;            // echada: el cuerpo en el suelo; corriendo, rebota
  const peck = K.hy >= 2 ? clamp(K.hy / 10, 0, 1) : 0;                   // cuánto bajó la cabeza (1: el pico en el suelo)
  let hx = clamp(K.hx, -1, 1), hy = K.hy <= -1 ? -1 : 0;                 // mira adelante o atrás, estira el cuello
  if (peck) { hx = Math.round(peck * 3); hy = Math.round(peck * 8); }
  if (low) { hx = K.closed ? -1 : 0; hy = K.closed ? 1 : 0; }            // dormida: la cabeza metida entre las plumas
  stamp(R, P, male ? COCK_TAIL : HEN_TAIL, X + (male ? 0 : 1), Y + (male ? 1 : 4) + b + (K.tdy < 0 ? -1 : 0) + (peck > 0.5 ? -1 : 0));
  if (!low) for (const [i, hip] of [[0, 7], [1, 10]]) {                  // patas: la apoyada se queda atrás, la otra se levanta y se adelanta
    const [dx, lift] = K.legs?.[i] ?? [0, 0], col = i ? P.K : P.k, n = clamp(Math.round(dx / 2), -2, 2);
    if (lift >= 1) R(X + hip + n, Y + 13 + b, 2, 1, col);               // en el aire: el pie recogido bajo el cuerpo
    else { R(X + hip + Math.round(n / 2), Y + 13 + b, 1, 1 - b, col); R(X + hip + n, Y + 14, 2, 1, col); }   // apoyada: canilla y pie
  }
  stamp(R, P, HEN_BODY, X + 3, Y + 6 + b);
  if (K.var === 'f1') stamp(R, P, WING_UP, X + 5, Y + 5 + b);           // huye aleteando
  const head = male ? COCK_HEAD : HEN_HEAD, ay = male ? 2 : 3, bot = male ? 4 : 3;
  const hX = X + 10 + hx, hY = Y + ay + hy + b;
  neck(R, P.W, X + 11.5, Y + 7.5 + b, hX + 1.5, hY + bot + 0.5);
  stamp(R, P, head, hX, hY);
}

// ---- pollito (13x10) ----
const CHICK_BODY = ['W...WWWWW', 'WWWWWWWWW', '.WWwwwWWW', '..wwwwww.'];                                       // en (1, 5)
const CHICK_HEAD = ['.WWW..', 'WWWWW.', 'WWEWNN'];                                                              // en (5, 2)
const CHICK_PECK = ['....WWW......', '.W.WWWWWW....', '.WWWWWWWWW...', '..WwwwWWWWW..', '...wwwWWWWW..', '......WWWEWN.', '........WWNN.'];   // en (0, 3): se agacha redondito y pica el suelo
function chick(R, P, K, X, Y) {
  const low = K.low, b = low ? 1 : 0;
  const peck = K.hy >= 2 ? clamp(K.hy / 10, 0, 1) : 0;
  if (peck >= 0.5 && !low) {                                             // picoteando o tomando agua
    stamp(R, P, CHICK_PECK, X, Y + 3);
    R(X + 4, Y + 8, 1, 1, P.k); R(X + 5, Y + 9, 1, 1, P.K);
    return;
  }
  let hx = clamp(K.hx, -1, 1), hy = 0;                                    // la cabeza va pegada al cuerpo: mira adelante o atrás
  if (peck) { hx = 1; hy = 1; }
  if (low) { hx = K.closed ? -1 : 0; hy = K.closed ? 1 : 0; }
  if (!low) for (const [i, hip] of [[0, 5], [1, 7]]) {                   // patitas (la levantada queda escondida en la pelusa)
    const [dx, lift] = K.legs?.[i] ?? [0, 0];
    if (lift < 1) R(X + hip + (dx >= 1.5 ? 1 : dx <= -1.5 ? -1 : 0), Y + 9, 1, 1, i ? P.K : P.k);
  }
  stamp(R, P, CHICK_BODY, X + 1, Y + 5 + b);
  if (peck > 0.5) R(X + 1, Y + 4 + b, 1, 1, P.W);                        // la colita sube al picotear
  const hX = X + 5 + hx, hY = Y + 2 + hy + b;
  neck(R, P.W, X + 7.5, Y + 5.5 + b, hX + 2.5, hY + 2.5);
  stamp(R, P, CHICK_HEAD, hX, hY);
}

// ---- ratón (13x10) ----
const MOUSE_BODY = ['..LL...', '.WWWWWW', 'WWWWWWW', 'WWWMMMWW'];                                              // en (3, 5)
const MOUSE_HEAD = ['wW....', 'wPWW..', '...EW.', '...WWP'];                                                    // en (7, 4): oreja, ojo, hocico
const MOUSE_POSE = {
  up: ['.............', '.......wW....', '.......wPW...', '........WEW..', '........WWWP.', '.......WWn...', '.......WMW...', '......WWMW...', '..PPWWWWW....', 'PP....nWn....'],   // parado en dos patas, vigila
  sit: ['.............', '.............', '.............', '........wW...', '.......wPWW..', '......LWWWEW.', '.....WWWWWWWP', '.....WWWMnc..', '..PPWWWWMW...', 'PP...nn.n....'],   // come sentado con la semilla en las manos
  ball: ['.............', '.............', '.............', '.............', '.............', '.............', '.....LLLwW...', '....WWWWWwW..', '...WWWWWWWWW.', '..PPPPWWWWP..'],   // duerme hecho un bollo
  b0: ['.............', '.............', '.............', '.............', '.............', '.....LLLwWW..', '...WWWWWwPWEW', '.PWWWWWWWWWWP', 'P..WWMMMMWW..', '..n.......n..'],   // corre: estirado
  b1: ['.............', '.............', '.............', '.............', '.....LL......', '....WWWWwW...', '...WWWWWwPWEW', '..WWWWWWWWWWP', 'PPWWMMMWW....', '.....nn......'],   // corre: encogido
};
function mouse(R, P, K, X, Y) {
  const pose = MOUSE_POSE[K.var];
  if (pose) { stamp(R, P, pose, X, Y); return; }
  const hx = K.hx < 0 ? -1 : 0, hy = K.hy > 0 ? 1 : 0;                   // mira para atrás o baja el hocico (para vigilar se para en dos patas)
  // cola: se arrastra detrás y se menea (la física de la cadena la da rig.js)
  const t = K.tail ?? [0, 0, 0, 0], tip = clamp(Math.round(t[3] * 1.6), -2, 1), mid = clamp(Math.round(t[1]), -1, 1);
  R(X + 2, Y + 8, 1, 1, P.P); R(X + 1, Y + 8 + Math.min(0, mid), 1, 1, P.P); R(X, Y + 9 + tip, 1, 1, P.P);
  for (const [i, hip] of [[0, 4], [1, 8]]) {                              // patitas: se adelantan de a una
    const [dx, lift] = K.legs?.[i] ?? [0, 0];
    if (lift < 1) R(X + hip + (dx >= 1 ? 1 : dx <= -1 ? -1 : 0), Y + 9, 1, 1, P.n);
  }
  stamp(R, P, MOUSE_BODY, X + 3, Y + 5);
  const hX = X + 7 + hx, hY = Y + 4 + hy;
  neck(R, P.W, X + 9.5, Y + 7, hX + 2.5, hY + 3);
  stamp(R, P, MOUSE_HEAD, hX, hY);
  if (K.wh) R(hX + 5, hY + 3, 1, 1, P.n);                                 // olfatea: la nariz tiembla
}

// ---- ratoncito (8x6) ----
const PUP = ['....ww..', '..LWWWE.', 'PWWWWWWP'];                                                                // en (0, 2)
function pup(R, P, K, X, Y) {
  if (K.low) { stamp(R, P, PUP, X, Y + 3); return; }                     // durmiendo: echado
  for (const [i, hip] of [[0, 2], [1, 5]]) {
    const [dx, lift] = K.legs?.[i] ?? [0, 0];
    if (lift < 1) R(X + hip + (dx >= 1 ? 1 : dx <= -1 ? -1 : 0), Y + 5, 1, 1, P.n);
  }
  stamp(R, P, PUP, X + (K.var === 'b0' ? 1 : 0), Y + 2 + (K.var === 'b1' ? -1 : 0));
}

export function paintSmall(R, species, sex, look, K, w, h) {
  const young = !!K.young, P0 = palette(species, look.color, young), P = K.closed ? { ...P0, E: P0.e } : P0;
  if (species === 'chicken') {
    if (young) chick(R, P, K, Math.round((w - 13) / 2), h - 10);
    else chicken(R, P, K, sex === 'M', Math.round((w - 20) / 2), h - 15);
  } else if (young) pup(R, P, K, Math.round((w - 8) / 2), h - 6);
  else mouse(R, P, K, Math.round((w - 13) / 2), h - 10);
}
