// Gestos generales (v635): morder, empujar, agarrar, patear, tirar de algo y recibir el golpe (takeBlow, v686).
// Patear: el de pezuñas y el que salta con las patas de atrás se dan vuelta y tiran la coz; el ave salta y pega con las dos patas; el de columnas
// adelanta la mano; la persona, de frente. Tirar: con la boca, clavando las manos y yéndose para atrás; con las manos, de una soga. Se escriben una sola vez y cada cuerpo los hace a su manera.
// Nadie le dice a cada especie cómo se hace: sale de sus medidas (dónde le termina la boca, si tiene manos, pezuñas, trompa o alas, cuánto
// estira el brazo, qué tan alto es) y del otro (a qué distancia está, qué tan alto y qué tan largo es, si es de los suyos).
//   · anatomyOf(P)      lee el cuerpo de un animal (beasts.js) · folkBody(B) lee el de una persona de cualquier raza (rig-human.js, build)
//   · pickWay           con qué le conviene pegar a este cuerpo contra ese otro
//   · beastGesture      la postura de un animal · folkGesture la de una persona · smallLunge la de los chicos, que se mueven enteros
// Un animal nuevo con su cuerpo en beasts.js, o una raza nueva con sus medidas en BUILDS, ya los sabe hacer. Los que tienen golpes propios
// (león, gorila, los de fight-acts.js) siguen con los suyos y usan estos para lo que no tienen.
// El reloj, en ticks: negativo toma envión, 0 llega, después lo sostiene y vuelve. Es solo dibujo: no cambia a quién alcanza ni cuánto daño hace.
import { hasLash, isUpright, pickTall, tallGesture } from './tall-gestures.js?v=857';
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const PRE = 9;
export const SPAN = { bite: 6, shove: 7, grab: 9, kick: 6, tail: 6, clinch: 5 };                       // cuánto dura después de llegar
export const WAYS = ['bite', 'shove', 'grab', 'kick'];
const hash = n => (Math.imul(Math.floor(n) ^ 0x5bd1, 2654435761) >>> 0) / 4294967296;

// ---- leer un cuerpo ----
const SEEN = new WeakMap();
// tip: del centro de la cabeza a la punta de la boca · front: 'hand' (dedos y uñas), 'hoof', 'pillar' o 'none' · arm: cuánto estira la mano ·
// tall: hasta dónde llega la boca parado · top: hasta dónde llega si se levanta · trunk: tiene trompa
export function anatomyOf(P) {
  let A = SEEN.get(P); if (A) return A;
  const k = P.k ?? 1, sn = P.head?.snout, F = P.legs.filter(L => L.front), arm = F.length ? Math.max(...F.map(L => L.a + L.b + L.c)) : 0;
  const hoof = !!P.hoof || !!P.pal?.('#8a7a6a', '#4a3a2a')?.hoof, tip = sn ? sn[0] + sn[2] * (P.baby ? 0.68 : 1) : P.headR * 1.6; let front = !F.length ? 'none' : F[0].pillar ? 'pillar' : hoof ? 'hoof' : 'hand';
  const tube = !!P.head?.tube, jaws = !tube && F.length > 0 && tip > P.shH / k; if (jaws) front = 'none';   // jaws: la boca es más larga que la pata (cocodrilo): las manos no llegan a nada, pega con las fauces · tube: hocico de tubo, sin dientes (los que comen hormigas): pega con las uñas
  const rises = front === 'hand' && P.shX - P.hipX < P.shH * 2.6 && arm > P.r[3] * 0.9;   // el muy largo y petiso no se para en dos patas: se estira
  const H = P.legs.filter(L => !L.front), hind = H.length ? Math.max(...H.map(L => L.a + L.b + L.c)) : 0, hops = front === 'hand' && hind > arm * 1.25;   // hops: las de atrás mucho más largas que las manos (el conejo)
  SEEN.set(P, A = { hind, hops, k, tip, front, arm, rises, jaws, tube, hands: F.length, trunk: !!P.head?.trunk, nx: P.shX + P.neck[0], ny: P.neck[1], shH: P.shH, headR: P.headR, girth: P.r[3], long: P.shX - P.hipX, tall: P.shH - P.neck[1] + P.headR, top: rises ? P.shH + P.legs[0].a * 2 + arm * 0.5 : P.shH * 1.15 - P.neck[1] });
  A.many = P.legs.length > 4; A.upright = isUpright(P, A); A.lash = hasLash(P); A.ape = !A.upright && rises && arm > hind * 1.25 && !tube && P.legs.some(L => L.fist);   // (tall-gestures.js)
  return A;
}
// ---- elegir ---- foe: { d, half, tall, kin } en puntos del dibujo. n: distinto en cada golpe. hunt: es para comérselo.
export function pickWay(A, foe, n, hunt, m = null) {
  if (m && !hunt && !A.jaws && !A.many && hash(n + 77) < (m.nervous - m.bold) * 0.7 && (foe?.tall ?? A.tall) > A.tall * 0.45) return 'shove';   // el nervioso prefiere sacárselo de encima que quedarse prendido
  const r = hash(n), size = (foe?.tall ?? A.tall) / A.tall;               // cuánto más alto o más bajo que él es el otro
  const own = pickTall(A, size, r); if (own) return own;
  if (A.jaws) return r < 0.6 ? 'bite' : 'grab';
  if (A.tube) return r < 0.6 ? 'grab' : 'shove';                          // no tienen con qué morder: se paran, abrazan y clavan las uñas
  if (hunt) return size < 1.1 && r < 0.6 ? 'grab' : 'bite';               // a la presa la sujeta; a la más grande, le tira tarascones
  if (A.front === 'hoof' || A.front === 'pillar') return r < 0.5 ? 'shove' : r < 0.65 ? 'bite' : size < 2 ? 'kick' : 'shove';   // la vaca, el burro y el elefante también patean
  if (A.hops && r > 0.62) return 'kick';                                  // el conejo patea con las de atrás
  if (!A.hands && r > 0.6 && size < 2.5) return 'kick';                   // las aves saltan y pegan con las patas y los espolones
  if (foe?.kin) return r < 0.45 ? 'shove' : r < 0.7 ? 'grab' : 'bite';    // con los suyos, más forcejeo que dientes
  if (A.front === 'none') return r < 0.75 ? 'bite' : 'shove';
  return size > 1.7 ? (r < 0.8 ? 'bite' : 'grab') : r < 0.55 ? 'bite' : r < 0.78 ? 'grab' : 'shove';
}
// En qué momento del golpe está el que tiene esta tarea. null: en ninguno. Sirve cualquier tarea que anote hitAt y next (o nextBite).
export function strikeClock(brain, T, end = 9) {
  const j = brain?.job, f = brain?.fight; if (!j && !f) return null;
  const hit = j?.hitAt ?? -1e9, next = j?.next ?? j?.nextBite ?? 1e12, u = T - hit;
  if (u >= -PRE && u < Math.min(end, Math.max(3, next - hit - PRE + 2))) return u;
  const v = T - next; if (j && v >= -PRE && v < 3) return Math.min(0, v);
  return f?.role === 'def' && T >= f.at && T - f.at < 6 ? T - f.at : null;  // se dio vuelta y le pegó al que lo atacaba (ai/fight.js)
}

const unitOf = (P, A) => P.shH / 11 * (A.upright ? 0.6 : 1);                     // el que anda parado tiene los hombros altos sin ser por eso tan grande
// ---- los animales ----
// → lo que cambia de su postura, como fightMotion: { pose, reach, gape, flat, strike, tilt, trunk, ear }. held: cuánto lo sostiene; pull: cuánto tironea.
export function beastGesture(way, P, u, foe, t, opts) {
  const L = gestureOf(way, P, u, foe, t, opts); if (L?.reach && (way === 'grab' || way === 'clinch')) L.wrap = true; if (L && foe && (way === 'grab' || way === 'bite')) hoist(L, way, P, u, foe, t); return L;   // wrap: el otro queda entre los dos brazos (embrace.js)
}
// Al que es chico al lado suyo no lo deja parado: lo levanta. Con las fauces, cruzado entre los dientes, y lo sacude; el que tiene manos grandes, apretado en el puño (el dueño, 30 dic: «hay que hacer una animación
// para cuando los agarre con la boca, porque quedan parados detrás de su sprite»). Después lo baja y lo suelta. L.hoist: { k: cuánto lo tiene ya (0 a 1), by: 'mouth' o el número de la mano, a: cómo cuelga }.
// El que tiene manos levanta con las manos, nunca con la boca, y la otra mano lo sostiene por atrás.
// Con la boca, el que no es puro hocico solo levanta al que agarra (no al que muerde al pasar). Contra uno grande, nada: tironea, como siempre.
function hoist(L, way, P, u, foe, t) {
  const A = anatomyOf(P), K = unitOf(P, A), tall = Math.max(1, foe.tall), half = foe.half ?? 4, size = tall / A.tall, fist = way === 'grab' && !!L.wrap && !A.jaws && (size < 0.4 || fitsMouth(P, foe)) && A.arm > P.shH * 0.45 && (A.ape || A.upright), n = P.legs.findIndex(J => J.front && J.near);
  if (A.trunk || A.tube || A.many || (way === 'bite' && !A.jaws && !A.lash) || !fist && (way === 'grab' && A.upright && !A.jaws && A.arm > P.shH * 0.45 || !fitsMouth(P, foe))) return;   // el que anda parado y tiene brazos largos no levanta con la boca: agarra con las manos
  const end = SPAN[way], held = end * 0.72; if (u < 0 || u >= end) return; const rise = held * 0.35, up = u < rise ? ease(u / rise) : u < held ? 1 : 1 - ease((u - held) / (end - held)), k = u < 1 ? ease(u) : u < held ? 1 : up, p = L.pose, m = (a, b) => mix(a ?? b, b, up), sway = Math.sin(t * 9);
  if (fist) { const R = L.reach, x = P.shX + A.arm * 0.72, y = -P.shH * (A.ape ? 0.98 : 0.92); L.reach = B => R(B).map((v, i) => (!v ? v : i === n ? [mix(v[0], x + sway * 0.4 * K, up), mix(v[1], y, up), v[2] * (1 - up)] : [mix(v[0], x + tall * 0.22 + sway * 0.4 * K, up), mix(v[1], y + tall * 0.3, up), v[2] * (1 - up)])); L.hoist = { k, by: n, a: 0.1 + sway * 0.1, dy: -(P.legs[n].fist ? P.legs[n].w2 * P.legs[n].fist * 0.7 : 0) - tall * 0.25 }; return; }
  const long = A.jaws, nk = 2.6 * K + P.neckR, C = long ? { h: 1.04, f: 1.16, dx: [(p.dx?.[0] ?? 0) * 0.4, (p.dx?.[1] ?? 0) * 0.4], head: [nk, -nk * 0.9], snout: -0.3 } : { h: 1, f: A.upright ? 0.9 : 1.06, dx: [0, 0], head: [nk * 0.95, -nk * (A.upright ? 0.35 : 0.8)], snout: -0.05 };
  L.pose = { ...p, h: m(p.h ?? 1, C.h), f: m(p.f ?? 1, C.f), dx: [m(p.dx?.[0], C.dx[0]), m(p.dx?.[1], C.dx[1])], fx: [m(p.fx?.[0] ?? 0, 0), m(p.fx?.[1] ?? 0, 0)], head: [m(p.head[0], C.head[0]), m(p.head[1], C.head[1])], snout: m(p.snout ?? 0, C.snout + sway * 0.13), fast: true };
  L.gape = mix(L.gape, 0.32, up); L.reach = null; L.strike = null; inJaws(L, foe, k, sway);   // al que anda parado lo tiene de las piernas: cuelga cabeza abajo; al de cuatro patas, del lomo
}
export const fitsMouth = (P, foe) => { const A = anatomyOf(P), tall = foe.tall, half = foe.half ?? 4; return A.jaws ? half < A.tip * 1.25 && tall < P.shH * 3 : tall < A.tall * 0.5 && half < A.tip * 1.8; };
// Lo tiene entre los dientes. Lo usan también los que lo llevan un rato así (Sobek cuando gira, arrastra o come). Devuelve L.
export function inJaws(L, foe, k, sway) { const tall = foe.tall, stands = tall > (foe.half ?? 4) * 2.6; L.wrap = true; L.hoist = { k, by: 'mouth', a: stands ? 2.55 + sway * 0.35 : 0.15 + sway * 0.25, dy: tall * (stands ? 0.3 : 0.24) }; return L; }
// Dónde lo tiene, en puntos de su dibujo desde los pies: [x, y, cuánto, ángulo, cuánto más abajo le queda el medio del cuerpo]. Se anota en el cuadro (img.front) y embrace.js cuelga al otro de ahí.
export function hangs(img, B, P, L, ox, oy) {                                // ox, oy: dónde caen sus pies en el cuadro
  if (!img.front) return; img.front.foot = [ox + 1, oy + 1]; const H = L?.hoist; if (!H) { img.front.hang = null; return; }
  const J = H.by === 'mouth' ? null : B.legs[H.by], [x, y] = J ? [J.fx, J.fy] : teeth(B, P, L); img.front.hang = [x, y, H.k, H.a, H.dy];
}
// La línea de los dientes: por dónde pasa y con qué ángulo. null: no lo tiene en la boca.
export function teeth(B, P, L) { if (L?.hoist?.by !== 'mouth') return null; const A = anatomyOf(P), d = A.tip * (A.jaws ? 1.02 : 0.9), n = P.headR * 0.3; return [B.head[0] + Math.cos(B.ha) * d - Math.sin(B.ha) * n, B.head[1] + Math.sin(B.ha) * d + Math.cos(B.ha) * n, B.ha]; }
const WRAPS = new Set(['clinch', 'wrestle', 'cling', 'choke', 'throat', 'maul']);   // los golpes propios de cada especie en que también lo abraza
export const embraced = (L, act, foe) => (L && foe?.id != null && (L.wrap || L.reach && !L.sized && WRAPS.has(act)) ? foe.id : null);
function gestureOf(way, P, u, foe, t, opts = {}) {
  const A = anatomyOf(P), K = unitOf(P, A), end = opts.end ?? SPAN[way], held = opts.held ?? end * 0.6;   // K: su tamaño contra el de un lobo
  const tall = Math.max(1, foe?.tall ?? A.tall), half = foe?.half ?? 8 * K, d = foe?.d ?? A.nx + A.tip + half, edge = Math.max(d * 0.4, d - half);   // edge: dónde empieza el cuerpo del otro
  const size = tall / A.tall, wind = u < -2.5 ? ease((u + PRE) / 4) : 0, go = u < -2.5 ? 0 : u < 0 ? ease((u + 2.5) / 2.5) : u < held ? 1 : 1 - ease((u - held) / Math.max(1, end - held));
  const on = u >= 0 && u < held, shake = on ? Math.sin(u * 2.4) : 0, face = A.trunk ? { trunk: 'curl', ear: 1 } : null, ground = -(P.headR + 0.8);
  // Cuánto se agacha o se levanta de adelante para quedar a la altura del otro: contra uno alto, el que tiene manos se para; contra uno bajo, dobla las manos.
  const front = y => { const want = -y + A.ny * 0.6, f = want / A.shH; return A.front === 'pillar' ? clamp(f, 0.93, 1.05) : clamp(f, 0.66, A.rises ? 1.75 : 1.14); };   // la pata de columna casi no se dobla
  // La boca hasta (X, y): primero estira el cuello y lo que falta lo pone el cuerpo, nunca más de lo que da su largo.
  const long = A.upright ? A.shH * 0.7 : A.long, mouth = (X, y, f, r, snout, tip = A.tip) => {
    const nk = 2.6 * K + P.neckR, need = X - Math.cos(snout) * tip - A.nx, hx = clamp(need, 0.5 * K, nk), dx = clamp(need - hx, -long * 0.3, long * 0.6), hy = clamp(y - Math.sin(snout) * tip - (-A.shH * f + A.ny), -nk * 1.4, A.front === 'pillar' ? nk * 0.55 : A.shH * f);
    const up = Math.max(0, f - 1.05);                                    // parado, el pecho queda sobre las patas de atrás
    return { f: mix(1, f, r), dx: [dx * 0.6 * r + up * 2 * K, dx * r - up * 4 * K], fx: up ? [up * 5 * K, 0] : [dx * 0.3 * r, 0], head: [mix(2 * K, hx, r), mix(-1.5 * K, hy, r)], snout: snout * r, fast: true };
  };
  const back = way === 'shove' && A.front !== 'hoof' ? 0.6 : 1, coil = { h: 0.86, f: size > 1.3 && A.rises ? 1.1 : 0.98, dx: [-1.4 * wind * K * back, -2.2 * wind * K * back], head: [1.6 * K, -2.4 * wind * K], snout: -0.25 * wind, fast: true };
  // Las manos sobre el cuerpo del otro: una más arriba y otra más abajo, las dos hasta donde le dan los brazos.
  const palms = (x, y0, y1, r) => B => { const S = B.spine[3], put = (X, Y, a) => { let vx = X - S[0], vy = Y - S[1]; const l = Math.hypot(vx, vy) || 1, m = Math.min(1, A.arm * 0.95 / l); vx *= m; vy *= m; return [S[0] + mix(A.arm * 0.35, vx, r), Math.min(-0.8, S[1] + mix(A.arm * 0.3, vy, r)), a]; }; return P.legs.map((L, i) => (!L.front ? null : L.near ? put(x, y1, 0.35) : put(x + 1.4 * K, y0, 0.1))); };
  const near = P.legs.findIndex(L => L.front && L.near), hand = A.front === 'hand' && near >= 0;
  const L = { flat: true, sized: true, ...face };
  const own = tallGesture(way, { A, P, K, u, go, wind, on, edge, half, tall, size, L, t, n: opts.n }); if (own) return own;

  if (way === 'kick') return A.jaws ? beastGesture(A.lash ? 'tail' : 'bite', P, u, foe, t, opts) : kickOf(A, P, K, u, go, wind, edge, half, tall, L);
  if (A.tube && hand && way !== 'bite') {                                                   // parado, apoyado en la cola, lo abraza y le baja las uñas, una mano y después la otra; la cabeza para atrás, lejos de los dientes del otro
    const f = clamp(1.1 + size * 0.75, 1.2, 1.95), up = (f - 1) / 0.95, y = clamp(-tall * 0.8, -A.top, ground), rake = on && way === 'grab', a = rake ? Math.max(0, Math.sin(u * 1.4)) : 0, b = rake ? Math.max(0, -Math.sin(u * 1.4)) : 0, X = edge - A.arm * 0.6, sh = clamp(X - P.shX, -A.long * 0.7, A.long * 0.5), hip = clamp(X - A.long * (1 - 0.65 * up) - P.hipX, 0, A.long * 0.7), low = tall * 0.45;
    return { ...L, gape: 0, strike: near, pose: { h: 0.98, f: mix(1, f, go), dx: [hip * go, sh * go], fx: [hip * 1.25 * go, 0], head: [2.2 * K, -1.8 * K * go], snout: mix(0.4, 0.1, go), fast: true }, reach: go > 0.2 ? B => [null, null, palms(edge + 2.5 * K, y + a * low, y, go)(B)[2], palms(edge + 2 * K, y, y + b * low, go)(B)[3]] : null };
  }
  if (way === 'bite') {
    const y = clamp(-tall * (size < 0.5 ? 0.5 : 0.72), -A.top, ground);
    if (u < -2.5) return { ...L, gape: 0.3 + 0.7 * wind, pose: coil };
    const f = front(y), sn = size < 0.6 ? 0.75 : size > 1.4 ? -0.2 : 0.2, p = mouth(edge + 1.6 * K, y + shake * 1.1 * K, f, go, sn);
    if (on) { p.dx = p.dx.map(v => v - Math.max(0, Math.sin(u * 1.2)) * 1.2 * K); p.snout += shake * 0.14; }
    return { ...L, gape: u < 0 ? 1 : on ? 0.15 : 0.45, pose: p, strike: hand && f > 1.2 && go > 0.4 ? near : null, reach: hand && f > 1.2 && go > 0.4 ? palms(edge + 1.5 * K, y * 0.72, y * 0.5, go) : null };   // si tuvo que pararse, se apoya en el otro
  }
  if (way === 'shove') {
    if (A.front === 'hoof' || A.front === 'pillar') {                       // con la frente: la baja, choca y empuja con las patas de atrás
      if (u < -2.5) return { ...L, tilt: true, gape: 0, pose: { ...coil, snout: 0.7 * wind } };
      const p = mouth(edge + 0.8 * K, clamp(-tall * 0.6, -A.shH * 1.1, ground), 0.9, go, 1.15, P.headR); return { ...L, tilt: true, gape: 0, pose: { ...p, h: 1 } };
    }
    if (hand && A.arm > A.shH * 0.45) {                                    // con las dos manos en el pecho del otro
      const y = clamp(-tall * 0.62, -A.top, ground), f = A.rises ? clamp(0.95 + size * 0.45, 0.8, 1.7) : 1.02, up = Math.max(0, f - 1.05);
      if (u < -2.5) return { ...L, gape: 0.4, strike: near, pose: { ...coil, f: mix(1, f * 0.94, wind), fx: [up * 4 * K * wind, 0] }, reach: wind > 0.5 ? palms(P.shX + 3 * K, y * 0.9, y * 0.7, 0) : null };
      const lean = clamp(edge - P.shX - A.arm * 0.8 + go * 1.5 * K, -A.long * 0.4, A.long * 0.6);
      return { ...L, gape: 0.35, strike: near, pose: { h: 0.96, f: mix(1, f, go), dx: [up * 2 * K + lean * 0.5 * go, lean * go], fx: [up * 5 * K * go, 0], head: [1.6 * K, -1.8 * K * go], snout: -0.1, fast: true }, reach: go > 0.25 ? palms(edge + (on ? 0.8 : 0) * K, y * 1.05, y * 0.78, go) : null };
    }
    // sin manos que sirvan (alas, patas cortas): con el pecho, la cabeza para atrás
    if (u < -2.5) return { ...L, gape: 0.2, pose: coil };
    const dx = clamp(edge - P.shX - A.girth * 0.8, -A.long * 0.3, A.long * 0.8 + 2 * K); return { ...L, gape: 0.4, pose: { h: 1, f: mix(1, 1.12, go), dx: [dx * 0.8 * go, dx * go], fx: [dx * 0.4 * go, dx * 0.3 * go], head: [mix(2 * K, 0.4 * K, go), -2.4 * K * go], snout: -0.15, fast: true } };
  }
  // grab
  if (A.trunk) {                                                            // con la trompa: la enrolla para atrás, la estira hasta el cuerpo del otro, lo envuelve y tironea
    if (u < -2.5) return { ...L, trunk: 'up', gape: 0.3, pose: coil };
    const hx = 2.6 * K, hy = size < 0.4 ? 2 * K : 0.6 * K, tug = on ? Math.sin(u * 1.3) : 0, q = (P.k ?? 1) ** 2 / 2, dx = clamp(edge - A.nx - hx - 20 * q, -1 * K, 4 * K) * go;
    let tx = (edge + half * 0.5 - (A.nx + dx + hx)) / q - 6.2 - tug * 1.5, ty = (-tall * 0.6 + A.shH * 0.97 - A.ny - hy) / q - 1.6 - Math.max(0, tug) * 3; const l = Math.hypot(tx, ty), m = Math.min(1, 25 / Math.max(1, l)); tx *= m; ty *= m;
    return { ...L, trunk: [mix(6, tx, go), mix(6, ty, go), mix(12, tx * 0.95 + 5, go), mix(-6, ty * 0.25, go)], gape: 0.3, pose: { f: 0.96, head: [hx, hy], dx: [dx * 0.6, dx - tug * 0.6 * K], snout: 0.1, fast: true } };
  }
  if (u < -2.5) return { ...L, gape: 0.6 * wind, strike: hand ? near : null, pose: coil, reach: hand && wind > 0.4 ? palms(P.shX + A.arm * 0.7, -A.shH * 0.9, -A.shH * 0.6, wind) : null };
  const small = size < 0.55, y = clamp(-tall * (small ? 0.6 : 0.78), -A.top, ground), tug = on ? Math.max(0, Math.sin(u * 1.5)) : 0;
  if (hand) {                                                               // lo abraza con las manos; al chico lo aplasta contra el suelo y le pone la boca encima
    const f = small ? 0.74 : front(y), p = mouth(edge + (small ? half * 0.6 : 1.4 * K), y + shake * 0.6 * K, f, go, small ? 0.95 : 0.35); p.dx = p.dx.map(v => v - tug * 0.9 * K);
    return { ...L, gape: u < 0 ? 0.8 : 0.2, strike: near, pose: p, reach: go > 0.2 ? palms(edge + half * (small ? 0.9 : 0.5), small ? -tall * 0.55 : y * 0.95, small ? -tall * 0.3 : y * 0.55, go) : null };
  }
  const p = mouth(edge + 1.8 * K, y + shake * 0.8 * K, size > 1.2 ? 1.05 : 0.88, go, size < 0.6 ? 0.7 : 0.1);   // sin manos: lo prende con la boca, clava las patas y tira para atrás
  p.dx = [p.dx[0] - (0.8 + tug * 2) * K * go, p.dx[1] - tug * 1.2 * K]; p.h = 1 - 0.14 * go; p.fx = [-1 * K * go, 2.4 * K * go];
  return { ...L, gape: u < 0 ? 1 : 0.2, pose: p };
}

// La patada. edge, half, tall: dónde empieza el otro, su medio largo y su alto.
function kickOf(A, P, K, u, go, wind, edge, half, tall, L) {
  const far = (B, i, x, y, r) => { const [sx, sy] = B.legs[i].top ?? [P.hipX, -P.hipH], J = P.legs[i], len = (J.a + J.b + J.c) * 0.98; let vx = x - sx, vy = y - sy; const l = Math.hypot(vx, vy) || 1, m = Math.min(1, len / l); return [mix(J.x, sx + vx * m, r), mix(-0.8, sy + vy * m, r), Math.atan2(vy, vx)]; };
  if (A.front === 'pillar') {                                               // la columna: levanta una mano y la planta contra el otro
    const n = P.legs.findIndex(J => J.front && J.near), up = u < -2.5 ? wind : 1 - go; const y = -clamp(tall * 0.45, 2, A.shH * 0.5), near = clamp(edge - P.legs[n].x - A.shH * 0.34, 1.5 * K, 5 * K);
    return { ...L, trunk: 'up', gape: 0.3, pose: { f: 1.03, dx: [mix(-1.2 * K * up, near * 0.6, go), mix(-1.2 * K * up, near, go)], head: [2 * K, -1 * K], snout: 0.1, fast: true }, reach: B => P.legs.map((J, i) => (i !== n || (wind < 0.3 && !go) ? null : [J.x + mix(-1.5 * K, clamp(edge + K - J.x, 0, near + A.shH * 0.45), go), mix(-A.shH * 0.28, y, go)])) };
  }
  if (!A.hands) {                                                          // el ave: se agacha, salta y pega con las dos patas adelante
    if (u < -2.5) return { ...L, gape: 0.6, pose: { h: 1 - 0.3 * wind, f: 1 - 0.2 * wind, dx: [-1.5 * K * wind, -1 * K * wind], head: [2 * K, -2 * K], snout: 0, fast: true } };
    const y = -clamp(tall * 0.5, 1.5, P.hipH * 1.5), dx = clamp(edge - P.hipX - A.hind * 0.7, -2 * K, A.long + 4 * K);
    return { ...L, gape: 0.8, pose: { h: mix(1, 1.75, go), f: mix(1, 2.1, go), dx: [dx * go, dx * 0.55 * go], head: [1.4 * K, -2.6 * K], snout: -0.1, fast: true }, reach: go > 0.15 ? B => P.legs.map((J, i) => far(B, i, edge + 1.5 * K, y - (J.near ? 0 : 1.6 * K), go)) : null };
  }
  // La coz: se da vuelta (turn: el dibujo va espejado, así que adelante es para atrás), carga el peso en las manos, levanta el anca y estira las dos patas.
  const turn = u > -6.5 && u < 5, coil = u < -2.5;
  const y = -clamp(tall * 0.55, 2, P.hipH * 1.05), dx = clamp(-edge - P.hipX + A.hind * 0.72, -5 * K, 4 * K), lift = clamp(-y / P.hipH, 0.5, 1) * 0.3;
  return { ...L, turn, gape: 0.2, pose: { h: coil ? 1 - 0.16 * wind : mix(1, 1 + lift, go), f: 1 - (coil ? 0 : 0.14 * go), dx: [coil ? 1.4 * K * wind : dx * go, coil ? 0.6 * K * wind : dx * 0.6 * go], fx: [0, coil ? 0 : dx * 0.5 * go], head: [2.6 * K, (coil ? -0.5 : 1.6) * K], snout: 0.35, fast: true }, reach: !coil && go > 0.12 ? B => P.legs.map((J, i) => (J.front ? null : far(B, i, -edge - 1.5 * K, y + (J.near ? 0 : 1.4 * K), go))) : null };
}
// Tirar de la presa con la boca: de a ratos clava las manos adelante, baja el anca y se va para atrás a tirones. base: su postura de comer. null: ahora no, o no es de los que tiran.
export function beastPull(P, base, t, q) {
  const A = anatomyOf(P); if (!A.hands || A.tube || A.jaws || A.front !== 'hand' || !base) return null;
  const c = (t * 0.32 + q * 5) % 1, k = c < 0.45 ? Math.sin(c / 0.45 * Math.PI) ** 0.7 : 0; if (k < 0.08) return null;
  const K = P.shH / 11, e = k * (0.72 + 0.28 * Math.sin(t * 11)), dx = base.dx ?? [0, 0], fx = base.fx ?? [0, 0];
  return { gape: 0.15, pose: { ...base, h: (base.h ?? 1) - 0.2 * e, f: (base.f ?? 1) + 0.03 * k, dx: [dx[0] - 3 * K * e, dx[1] - 2.2 * K * e], fx: [fx[0] - 1.6 * K * k, fx[1] + 1.4 * K * k], head: [base.head[0] + 1.6 * K * k, base.head[1]], snout: (base.snout ?? 0) - 0.45 * k, fast: true } };
}

// Para las criaturas de cuerpo entero (bodies.js): elige el gesto al tomar envión y lo termina. s: su movimiento · o: { blow: en qué momento va, foe, tick }. null: no está pegando.
export function critterGesture(s, P, o, t) {
  const u = o?.blow; if (u == null) { s.way = null; return null; }
  if (!s.way || (u < 0 && s.wayU >= 0)) s.way = o.way ?? pickWay(anatomyOf(P), o.foe, (o.tick ?? 0) + s.q * 997);
  s.wayU = u; return beastGesture(s.way, P, u, o.foe, t);
}

// ---- los golpes propios ---- (lion-acts.js, gorilla-acts.js, fight-acts.js, jaguar-acts.js)
// Están pensados para uno de su tamaño. Contra otro más bajo pasarían por arriba, y contra uno mucho más alto quedarían cortos: acá se los lleva a donde
// está el cuerpo del otro. Toma envión como siempre, y al bajar el golpe se agacha (o se levanta) lo que haga falta. Si ya le pegaba, no cambia nada.
// L: lo que devolvió su gesto · u: en qué momento va (0 llega) · base: la postura común de ese gesto. Los que chocan de frente (BROW) apuntan con la frente.
const BROW = new Set(['ram', 'lock', 'crash', 'square']), HEADS = new Set(['nip', 'grip', 'gnaw', 'gore', 'hook', 'slash', 'snap', 'crunch', ...BROW]), HANDS = new Set(['maul', 'slam', 'swat', 'swing', 'clinch', 'stomp', 'wrestle']);
export function fitBlow(L, act, P, u, foe, base, n = 0, t = 0) {
  const head = HEADS.has(act); if (!L || !foe?.tall || foe.kin || u == null || !(head || HANDS.has(act))) return L;
  if (P.head?.trunk && foe.tall < anatomyOf(P).tall * 0.6 && hash(n) < 0.6) return beastGesture('grab', P, u, foe, t);   // al que es mucho más bajo que él, el elefante también lo agarra o lo aparta con la trompa
  const r = u < 0 ? ease((u + 3) / 2.4) : u < 2.5 ? 1 : 1 - ease((u - 2.5) / 3); if (r <= 0) return L;
  const A = anatomyOf(P), K = P.shH / 11, p = { f: 1, snout: 0, ...base, ...L.pose }, hd = p.head ?? [2 * K, -K], ground = -(P.headR + 0.8), lo = -foe.tall * 0.88, hi = Math.min(-foe.tall * 0.4, -1), into = y => clamp(y, lo, hi);
  const least = A.front === 'pillar' ? 0.9 : A.front === 'hoof' ? 0.74 : 0.62, most = A.front === 'pillar' ? 1.05 : A.rises ? 1.75 : 1.16;
  if (head) {
    const tusk = A.trunk ? 9 * (P.k ?? 1) ** 2 / 2 : 0, tip = tusk || (BROW.has(act) ? 0 : Math.sin(p.snout) * A.tip), y = -P.shH * p.f + A.ny + hd[1] + tip, want = Math.min(into(y), ground + Math.max(0, tip)), off = (want - y) * r; if (Math.abs(off) < 0.6) return L;   // lo que pega: el hocico, la frente o los colmillos
    const f = clamp(p.f - off * 0.55 / P.shH, Math.min(least, p.f), Math.max(most, p.f)), left = off - (p.f - f) * P.shH, nk = 3.2 * K + P.neckR;
    return { ...L, pose: { ...L.pose, f, head: [hd[0] + (off > 0 ? Math.min(2 * K, off * 0.2) : 0), clamp(hd[1] + left, Math.min(hd[1], -nk), Math.max(hd[1], A.front === 'pillar' ? nk : nk * 1.7))], snout: p.snout + (off > 3 * K && !BROW.has(act) ? 0.3 * r : 0) } };
  }
  // Con las manos: si está más abajo de lo que dan los brazos, baja el pecho; la cabeza lo sigue con la mirada.
  const low = -hi + A.arm * 0.72, f0 = p.f, f = f0 > low / P.shH ? mix(f0, Math.max(least + 0.06, low / P.shH), r) : f0, down = f0 - f, part = down / Math.max(0.01, f0);
  const lean = clamp(foe.d - foe.half - P.shX - A.arm * 0.75, -2 * K, 6 * K) * r * (down > 0.15 ? 1 : 0), dx = p.dx ?? [0, 0];
  const pose = down < 0.02 ? L.pose : { ...L.pose, f, dx: [dx[0] * (1 - part), mix(dx[1], lean, r * Math.min(1, part * 2))], fx: p.fx?.map(v => v * (1 - part)), head: [hd[0] + part * 2 * K, hd[1] + part * 3 * K], snout: p.snout + part * 0.6, legs: f < 1.2 ? null : p.legs };
  const reach = L.reach && (B => L.reach(B)?.map((h, i) => {
    if (!h || !P.legs[i].front) return h; const [sx, sy] = B.spine[3], ty = mix(h[1], into(h[1]), r), far = Math.max(h[0], mix(h[0], foe.d - foe.half + 1.5 * K, down > 0.15 ? r : 0)); let vx = far - sx, vy = ty - sy; const l = Math.hypot(vx, vy) || 1, m = Math.min(1, Math.max(A.arm * 0.96, Math.hypot(h[0] - sx, h[1] - sy)) / l); vx *= m; vy *= m;
    return [sx + vx, Math.min(-0.8, sy + vy), h.length > 2 ? Math.atan2(vy, vx) : undefined];
  }));
  return { ...L, pose, reach };
}

// ---- recibir el golpe ---- (v686)
// Le pegan y el cuerpo lo acusa: de frente, la cabeza y el pecho se van para atrás y las patas de atrás se clavan; por la cola, mete el anca y levanta la cabeza. Cuánto,
// sale de lo grande que es el que le pegó contra él: al elefante un lobo apenas lo hace cabecear, y al conejo lo sienta. Si le pega uno enorme y estaba quieto, se cae y se levanta.
// Se suma a lo que esté haciendo, no lo reemplaza: el que corre sigue corriendo y el que estaba por pegar, pega.
// hit: { u: ticks desde que le llegó · k: qué tan fuerte, 0 a 1 y pico · front: 1 si le vino de adelante, -1 de atrás · high: cuánto más alto que él es el que pegó, 0 a 1 }
export const hurtOver = 13;
export const forceOf = size => 0.5 + 0.13 * Math.log2(Math.max(1e-3, size));   // size: lo que mide el que pega contra el que recibe. 1: parejos
const curve = (u, end) => (u < 1.6 ? ease((u + 0.6) / 2.2) : u < end * 0.35 ? 1 : 1 - ease((u - end * 0.35) / (end * 0.65)));
// own: en qué momento de su propio golpe está (null: en ninguno) · going: va caminando. → null si no hay nada que mostrar
export function takeBlow(P, hit, own = null, going = false) {
  if (!hit || hit.u < 0 || hit.u >= hurtOver || !(hit.k > 0.1)) return null;
  const A = anatomyOf(P), K = unitOf(P, A), post = A.front === 'pillar', busy = own != null && own > -3 && own < 3, k = clamp(hit.k - (post ? 0.12 : 0), 0.1, 1), f = hit.front;
  const down = hit.k >= 0.9 && !post && !busy && !going && A.hands > 0, end = down ? hurtOver : 6 + 5 * k, r = curve(hit.u, end) * (busy ? 0.3 : 1) * (0.35 + 0.9 * k); if (r < 0.03) return null;
  const low = hit.high ?? 0, wob = Math.sin(hit.u * 2.2) * Math.max(0, 1 - hit.u / 7) * 0.5, give = post ? 0.45 : 1;   // low: el que viene de arriba lo aplasta; el que viene de abajo, le levanta el pecho
  const o = { r, tall: A.upright ? P.shH : 0, down: down && hit.u > 0.8 && hit.u < 8.5, gape: 0.35 + 0.6 * k, shut: hit.u < 3 && !busy, flat: true, trunk: post && !busy ? 'curl' : null };
  if (f > 0) Object.assign(o, { h: -0.17 * give, f: (0.1 - 0.2 * low) * give, dx: [-1.6 * K * give, -3 * K * give], fx: going ? [0, 0] : [-0.8 * K, 0.6 * K], head: [(-2.6 + wob) * K, (-2.2 + 3.4 * low + wob) * K], snout: -0.5 + 0.8 * low, sag: 0 });
  else Object.assign(o, { h: -0.24 * give, f: 0.05 * give, dx: [2.6 * K * give, 1.4 * K * give], fx: going ? [0, 0] : [1.4 * K, 0.6 * K], head: [(-1.4 + wob) * K, (-3 + wob) * K], snout: -0.45, sag: -1.1 * K * give });
  return o;
}
// Le suma el golpe recibido a la postura. base: la común de lo que está haciendo · over: lo que le cambiaba su gesto (o nada).
export function joltPose(base, over, H) {
  if (!H) return over; const p = { head: [2, 0], snout: 0, ...base, ...over }, r = H.r, add = (a, b) => [(a?.[0] ?? 0) + b[0] * r, (a?.[1] ?? 0) + b[1] * r], lies = p.legs === 'fold' || p.legs === 'tuck' || p.legs === 'paddle';
  if (H.down && !lies && H.tall) return { ...over, h: 0.5, f: 0.5, legs: 'rear', hand: [H.tall * 0.1, H.tall * 0.44], fx: [H.tall * 0.06, 0], dx: [-H.tall * 0.1, H.tall * 0.12], head: [p.head[0], Math.max(0, p.head[1])], snout: 0.5, sag: 0, ground: false, fast: true };   // el que anda parado cae de rodillas, con las manos en el suelo
  if (H.down && !lies) return { ...over, h: 0.44, f: 0.42, legs: 'fold', dx: add(null, H.dx), head: [p.head[0], 1.5], snout: 0.5, sag: 0, ground: false, fast: true };   // cayó: la panza en el suelo y la cabeza gacha
  return { ...over, h: Math.max(lies ? 0 : 0.5, p.h + (lies ? 0 : H.h * r)), f: Math.max(lies ? 0 : 0.5, p.f + (lies ? 0 : H.f * r)), dx: add(p.dx, H.dx), fx: add(p.fx, H.fx), head: add(p.head, H.head), snout: (p.snout ?? 0) + H.snout * r, sag: (p.sag ?? 0) + H.sag * r, ground: false, fast: true };
}
// La persona: de frente se dobla para atrás y se tapa (la cara si le pegó uno alto, la panza si no); de atrás, sale despedida con los brazos abiertos. A quien le pega uno enorme se cae: sentado, o de manos si le vino de atrás.
export function folkHurt(H, hit, own = null, going = false) {
  if (!hit || hit.u < 0 || hit.u >= hurtOver || !(hit.k > 0.1)) return null;
  const k = clamp(hit.k, 0.1, 1), busy = own != null && own > -3 && own < 3, down = hit.k >= 0.9 && !going && !busy, end = down ? hurtOver : 6 + 5 * k, r = curve(hit.u, end) * (busy ? 0.35 : 1) * (0.4 + 0.85 * k); if (r < 0.06) return null;
  const A = H.arm, high = hit.tall > 12, f = hit.front, on = down && hit.u > 0.8 ? 1 - ease((hit.u - 8) / 4) : 0, R = Math.round, o = { step: R(-1.6 * f * r), lean: R(-3 * f * r), crouch: R(1.6 * r + (high ? 0 : 1.2 * r)), lift: 0, hx: R(-1.6 * f * r), hy: R(f > 0 ? (high ? 0 : 1.4 * r) : -0.6 * r), jaw: 0, claw: 0, chunk: 0, glow: 0, living: true, hurt: true };
  if (on > 0.1) { o.crouch = R(mix(o.crouch, H.leg - 1.5, on)); o.seat = on > 0.5 ? f : 0; o.lean = R(-3 * f * on + (f < 0 ? on : 0)); o.step = -2 * f; }
  if (on > 0.1 && f < 0) { o.far = [A * 0.62, A * 0.85]; o.near = [A * 0.42, A * 0.95]; }                  // de rodillas, con las manos en el suelo
  else if (on > 0.1) { o.far = [-A * 0.5, A * 0.8]; o.near = [-A * 0.62, A * 0.9]; }                          // sentado, con las manos apoyadas atrás
  else if (f > 0) { const y = high ? -2.4 : 4.4; o.far = [mix(1.5, high ? 4.2 : 3, r), mix(A * 0.8, y, r)]; o.near = [mix(0, high ? 3.4 : 2.2, r), mix(A * 0.85, y + 1.8, r)]; }
  else { o.far = [mix(1, A * 0.8, r), mix(A * 0.8, -A * 0.45, r)]; o.near = [mix(0, -A * 0.7, r), mix(A * 0.8, -A * 0.1, r)]; }
  return o;
}
// Los que se dibujan enteros: se corren para el otro lado y se inclinan. way: 'hang' (el perezoso: se hamaca de la rama) · 'air' (volando: pierde altura) · 'hop' (ave parada: salta).
export function smallHurt(hit, S, way = null) {
  if (!hit || hit.u >= 8 || !(hit.k > 0.1)) return null; const r = curve(hit.u, 8) * (0.4 + 0.8 * clamp(hit.k, 0, 1)), up = Math.sin(Math.min(1, hit.u / 4) * Math.PI) * r;
  if (way === 'hang') return { dx: 0, dy: 0, tilt: 0.34 * hit.front * Math.sin(hit.u * 1.1) * (1 - hit.u / 8) * (0.5 + hit.k) };
  if (way === 'air') return { dx: -3 * hit.front * r * S, dy: 3 * r * S, tilt: -0.3 * hit.front * r };
  if (way === 'flush' && hit.k > 0.6) return { dx: -4 * hit.front * r * S, dy: -13 * Math.sin(Math.min(1, hit.u / 8) * Math.PI) * S, tilt: -0.3 * Math.sin(Math.min(1, hit.u / 8) * Math.PI) };   // la garza: levanta vuelo un momento y vuelve a posarse
  return { dx: -2.6 * hit.front * r * S, dy: (way === 'hop' && hit.k > 0.4 ? -4 : -0.8) * up * S, tilt: -0.24 * hit.front * r };
}

// ---- las personas ---- body: build() de su raza. gap: a cuántos puntos empieza el otro; tall: su alto.
// → { step, lean, crouch, lift, hx, hy, jaw, far, near, claw, chunk, glow }: las manos, desde el hombro.
export const folkBody = B => ({ arm: B.arm, sh: B.ank - B.sh, leg: B.leg, head: B.head });
export const PEOPLE = ['shove', 'grab', 'kick'], PULLS = ['haul', 'tug'];   // haul: camina tirando de una soga que le pasa por el hombro · tug: de frente, trae la soga mano sobre mano
// A qué altura le quedan las manos (y): si el otro es más bajo de lo que da el brazo, el resto lo pone doblando las rodillas; si es más alto, en puntas de pie.
export function handsAt(H, tall, part) {
  const want = H.sh - tall * part, y = clamp(want, -H.arm * 0.95, H.arm * 0.6), left = want - y;
  return { y, crouch: clamp(left, 0, H.leg * 0.9), lift: clamp(-left, 0, 1.5) };
}
// Al lado de uno enorme (el Coloso, un elefante) está parado debajo de su cuerpo: gap da negativo, y sin tope las manos se iban para atrás y el brazo se estiraba hasta cinco veces (v708).
// Lo tiene encima: las manos van siempre adelante y nunca más lejos de lo que da el brazo (STRETCH). Lo que no da se le saca a la altura, no al largo: si no, contra uno alto el golpe quedaba pegado a la cara.
const STRETCH = 1.15;
const within = (h, A) => { const m = A * STRETCH, x = clamp(h[0], -m, m), up = Math.sqrt(m * m - x * x); return [x, 1 + clamp(h[1] - 1, -up, up)]; };   // el hombro está en (0, 1)
export function folkGesture(way, H, u, pre, end, gap, tall, opts = null) {
  const o = folkMove(way, H, u, pre, end, Math.max(gap, H.arm * (tall > 28 ? 0.95 : 0.7)), tall, opts); o.far = within(o.far, H.arm); o.near = within(o.near, H.arm); return o;
}
function folkMove(way, H, u, pre, end, gap, tall, opts) {
  const rest = { step: 0, lean: 0, crouch: 0, lift: 0, hx: 0, hy: 0, jaw: 0, claw: 0, chunk: 0, glow: 0, living: true };
  if (way === 'haul') { const p = Math.sin(u * 0.45); return { ...rest, lean: 3, crouch: 1, hx: 1, hy: Math.round(0.5 + p * 0.5), far: [H.arm * 0.35, 2.2], near: [H.arm * 0.6, 3.6 + p * 0.5] }; }   // echado adelante, con la soga agarrada contra el pecho
  if (way === 'tug') { const p = Math.sin(u * 0.4), a = H.arm; return { ...rest, step: p > 0 ? -1 : 0, lean: -3, crouch: 1, hx: Math.round(-0.5 - p * 0.5), far: [mix(a * 0.4, a, 0.5 + p / 2), 2.4], near: [mix(a * 0.4, a, 0.5 - p / 2), 3] }; }   // echado atrás: una mano trae la soga y la otra va a buscar más
  const A = H.arm, wind = u < -1.5 ? ease((u + pre) / Math.max(0.5, pre - 1.5)) : 0, go = u < -1.5 ? 0 : u < 0 ? ease((u + 1.5) / 1.5) : u < end * 0.5 ? 1 : 1 - ease((u - end * 0.5) / (end * 0.5));
  if (opts?.arm && (way === 'clinch' || way === 'caught')) return armedHold(way, H, u, wind, go, end, gap, tall, opts, rest);
  if (way === 'clinch') {                                                   // una mano lo tiene de la ropa; la otra se arma atrás y pega, una vez a la cara y otra a la panza
    const at = handsAt(H, tall, 0.7), step = clamp(gap - A * 0.95, 0, H.leg * 0.8), hit = handsAt(H, tall, hash(Math.round(opts?.n ?? 0)) < 0.6 ? 0.86 : 0.5), s = Math.sin((opts?.t ?? 0) * 0.55) * 0.6, far = [Math.min(A * 1.3, gap - step + 2.5) - Math.max(0, s), at.y + s * 0.5], cock = [mix(-A * 0.15, -A * 0.6, wind), mix(0.5, -0.8, wind)];
    return { ...rest, step: Math.round(step + go), lean: Math.round(0.6 - 1.4 * wind + 2 * go), crouch: Math.round(at.crouch), hx: Math.round(go - wind * 0.6), far, near: [mix(cock[0], Math.min(A * 1.2, gap - step + 1), go), mix(cock[1], hit.y, go)] };
  }
  if (way === 'caught') {                                                   // sujetado: tira para atrás con las piernas y le agarra la muñeca al otro; con la otra mano empuja o le pega. De espaldas: la ropa lo frena y él tira para adelante
    const s = Math.sin((opts?.t ?? 0) * 0.55), tug = Math.max(0, s), f = opts?.front ?? 1, hit = handsAt(H, tall, 0.8);
    if (f < 0) return { ...rest, step: Math.round(1 + tug), lean: Math.round(1 + tug * 1.6), crouch: 1, hx: 1, far: [A * 0.85, -1 + s], near: [A * 0.6, 1 - s] };
    return { ...rest, step: Math.round(-1 - tug * 1.4), lean: Math.round(1 - tug * 2 + go * 1.4), crouch: Math.round(1 + tug), hx: Math.round(-1 - tug + go), far: [Math.min(A * 0.9, gap * 0.5 + 1), -0.6], near: opts?.back || go > 0.05 || wind > 0.05 ? [mix(-A * 0.3 * wind, Math.min(A * 1.15, gap + 2), go), mix(0.5, hit.y, go)] : opts?.blade ? [Math.min(A * 0.95, gap * 0.55 + 1), 2 - s * 0.8] : [Math.min(A * 0.8, gap * 0.45), 1.4 - s * 0.6] };
  }
  if (way === 'kick') {                                                     // levanta la rodilla, se tira apenas para atrás y estira la pierna: al bajito, a ras del suelo
    const y = H.leg - clamp(tall * 0.5, 1.5, H.leg * 1.05), len = H.leg * 1.15, x = Math.sqrt(Math.max(1, len * len - y * y)), step = clamp(gap - x - 1.5, 0, H.leg * 0.9), r = u < -1.5 ? 0 : go;
    return { ...rest, step: Math.round(step * go), lean: Math.round(1 * wind - 2 * go), far: [mix(-1, -A * 0.55, Math.max(wind, go)), A * 0.55], near: [mix(1, A * 0.6, Math.max(wind, go)), A * 0.35], kick: wind + go > 0.15 ? [mix(-2.5 * wind, x, r), mix(H.leg * (1 - 0.35 * wind), y, r)] : null };
  }
  const at = handsAt(H, tall, way === 'grab' ? 0.8 : 0.66), far = Math.min(A * 1.2, gap + 1), step = clamp(gap - A * 1.05, 0, H.leg * 0.8), shake = way === 'grab' && u > 0 ? Math.sin(u * 3) * go : 0;
  const o = { step: Math.round(step * go + (way === 'shove' ? go : 0)), lean: Math.round(-1.4 * wind + (way === 'shove' ? 2.4 : 1.4) * go), crouch: Math.round(at.crouch * Math.max(go, wind * 0.6) + (way === 'shove' ? wind : 0)), lift: 0, hx: Math.round(shake * 1.2), hy: 0, jaw: 0, claw: 0, chunk: 0, glow: 0, living: true };
  const pull = way === 'grab' && u > 0 ? Math.max(0, shake) * 1.6 : 0, reach = r => [mix(A * 0.45, far, r) - pull, mix(2, at.y, r)], [x, y] = reach(go);
  o.far = [x, y - (way === 'grab' ? 1.5 * go : 0) + shake]; o.near = [x * 0.96, y + 1.6 - shake];   // las dos manos: juntas para empujar, una más arriba que la otra para agarrar
  return o;
}
// Sujetar, o que lo sujeten, con un arma en la mano (v715). La mano de atrás hace lo de siempre: lo tiene de la ropa, o le agarra la muñeca al que lo sujeta. La de adelante pega: las hojas y la
// lanza se clavan de cerca, con el codo atrás, o la hoja cae de arriba; lo pesado (hacha, garrote, martillo) solo cae de arriba. → además: arm (qué lleva), aim (el ángulo) y tip (hasta dónde se ve la hoja: lo que entra, no se ve).
const BLADE = { knife: 5, sword: 12, blades: 11, spear: 12, glaive: 18, axe: 11, club: 15, maul: 12, crossbow: 11 }, HEAVY = new Set(['axe', 'club', 'maul']);
function armedHold(way, H, u, wind, go, end, gap, tall, opts, rest) {
  const A = H.arm, held = way === 'caught', L = BLADE[opts.arm] ?? 8, r = hash(Math.round(opts.n ?? 0)), chop = HEAVY.has(opts.arm) || !['spear', 'glaive', 'crossbow'].includes(opts.arm) && r > 0.55, s = Math.sin((opts.t ?? 0) * 0.55), tug = Math.max(0, s), away = held && (opts.front ?? 1) < 0;
  const at = handsAt(H, tall, 0.7), step = held ? Math.round((away ? 1 : -1) - tug * 1.4) : Math.round(clamp(gap - A, 0, H.leg) + go * 0.6), d = Math.max(2, gap - step), aimAt = handsAt(H, tall, chop ? 0.8 : r < 0.3 ? 0.62 : 0.46);
  const idle = { p: [A * 0.2, A * 0.5], a: opts.arm === 'spear' || opts.arm === 'glaive' ? -1.15 : -0.6 }, cock = chop ? { p: [-A * 0.15, -A * 0.85], a: -2.1 } : { p: [-A * 0.6, clamp(aimAt.y, -A * 0.2, A * 0.55)], a: 0 };
  const blow = chop ? { p: [clamp(d - L * 0.6, A * 0.4, A * 0.95), clamp(aimAt.y - 2, -A * 0.6, A * 0.5)], a: 0.45 } : { p: [clamp(d - L + 3, A * 0.25, A * 1.1), clamp(aimAt.y, -A * 0.5, A * 0.55)], a: 0.05 };
  const from = u >= 0 ? idle : go > 0 || wind > 0 ? cock : idle, k = u < -1.5 ? wind : go, a = u < -1.5 ? idle : from, b = u < -1.5 ? cock : blow, near = [mix(a.p[0], b.p[0], k), mix(a.p[1], b.p[1], k)], aim = mix(a.a, b.a, k);
  const far = !held ? [Math.min(A * 1.1, d + 2) - tug * 0.6, at.y + s * 0.3] : away ? [A * 0.85, -1 + s] : [Math.min(A * 0.9, gap * 0.5 + 1), -0.6];
  return { ...rest, step, lean: Math.round(held ? (away ? 1 + tug * 1.6 : 1 - tug * 2 + go * 1.4) : 0.4 - 1.2 * wind + 1.6 * go), crouch: Math.round(held ? 1 + tug : at.crouch), hx: Math.round(held && !away ? go - 1 - tug : go - wind * 0.6), far, near, arm: opts.arm, aim, tip: away || !go ? 99 : Math.max(2, (d + 3 - near[0]) / Math.max(0.3, Math.cos(aim))) };
}
// Con qué golpe va una persona a manos limpias: la piña de siempre, el empujón o agarrarlo.
// Con la gente pesa cómo es cada uno: el corajudo pega y agarra; el nervioso empuja, para sacárselo de encima, o patea sin arrimarse.
export const pickFolk = (n, tall = 21, m = null) => { if (m && tall >= 12) { const d = m.bold - m.nervous, W = [0.42 + d * 0.25, 0.2 - d * 0.22, 0.2 + d * 0.2, 0.18 - d * 0.12].map(v => Math.max(0.04, v)); let r = hash(n) * (W[0] + W[1] + W[2] + W[3]); for (let i = 0; i < 4; i++) if ((r -= W[i]) < 0) return ['punch', 'shove', 'grab', 'kick'][i]; return 'kick'; } return byChance(n, tall); };
const byChance = (n, tall) => { const r = hash(n); return tall < 12 ? (r < 0.6 ? 'kick' : r < 0.8 ? 'punch' : 'grab') : r < 0.42 ? 'punch' : r < 0.62 ? 'shove' : r < 0.82 ? 'grab' : 'kick'; };   // al que le llega a la rodilla, sobre todo a patadas

// ---- los chicos ---- El dibujo entero se corre y se inclina: hasta donde empieza el otro, y según qué tan alto esté.
// gap: a cuántos puntos de su dibujo tiene al otro; drop: cuánto más abajo (+) o más arriba (-) está, en los mismos puntos.
export const smallLunge = (gap, S) => clamp(gap ?? 4 * S, 1.5 * S, 7 * S);
export const smallAim = drop => clamp((drop ?? 0) * 0.05, -0.35, 0.35);
