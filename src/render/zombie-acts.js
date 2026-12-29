// Cómo muerde un zombie (world/zombie.js). Un solo reloj para todos, grandes y chicos, en ticks: 0 es cuando la mordida llega.
//   de -9 a -2.5 se echa para atrás y abre la boca · de -2.5 a 0 se tira encima · de 0 a 9 queda prendido y sacude · de 9 a 12.5 arranca un pedazo
//   hacia atrás · hasta 21 lo mastica. Al contagiar suelta a su presa en ese mismo tick: por eso el gesto sigue aunque ya no tenga a nadie.
// Es solo dibujo: no cambia a quién alcanza ni cuánto daño hace.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const PRE = 9, HELD = 9, RIP = 12.5, END = 21;
// En qué momento de la mordida está. next: cuándo llega la próxima. null: en ninguno.
export function biteAt(T, hitAt, next, going) {
  const u = T - (hitAt ?? -1e9); if (u >= 0 && u < END) return u;
  const v = T - (next ?? 1e12); return !going && v >= -PRE && v < 0 ? v : null;
}
export const biteOf = (brain, T, going) => (brain?.mad?.z && !brain.asleep && T >= brain.mad.rise ? biteAt(T, brain.job?.hitAt, brain.mad.foe != null ? brain.job?.next : null, going) : null);
export const biteOfC = (c, T) => (c.mad?.z && T >= (c.mad.rise ?? 0) ? biteAt(T, c.hitAt, c.mad.foe != null ? c.mad.blow : null) : null);
export const fed = M => !!M && (M.n > 0 || M.hits > 0);                    // ya mordió a alguien: tiene sangre en la boca
// Lo mismo para todos. back: cuánto se echó atrás · on: cuánto está encima · jaw: la boca, de 0 a 1 · shake: el sacudón, de -1 a 1 · tear: el tirón · chunk: lo que le queda en la boca
export function bitePhase(u) {
  if (u < -2.5) { const k = ease((u + PRE) / 4); return { back: k, on: 0, jaw: 0.3 + 0.7 * k, shake: 0, tear: 0, chunk: 0 }; }
  if (u < 0) { const k = (u + 2.5) / 2.5; return { back: 1 - k, on: k, jaw: 1, shake: 0, tear: 0, chunk: 0 }; }
  if (u < HELD) return { back: 0, on: 1, jaw: 0.25, shake: Math.sin(u * 2.4), tear: Math.max(0, Math.sin(u * 1.2)) * 0.35, chunk: 0 };
  if (u < RIP) { const k = ease((u - HELD) / 2); return { back: k * 0.8, on: 1 - k, jaw: 0.3, shake: 0, tear: 1, chunk: 1 }; }
  const k = (u - RIP) / (END - RIP); return { back: 0.8 * (1 - ease(k * 2)), on: 0, jaw: 0.15 + 0.5 * Math.max(0, Math.sin(u * 2.1)), shake: 0, tear: 0, chunk: 1 - k };
}

// ---- las personas ---- Cada raza a su modo. Todo en puntos del dibujo, con el hombro y la cabeza como origen.
//   gente: lo agarra de los hombros con las dos manos y le muerde el cuello · orco: levanta los dos brazos, los baja de un golpe y muerde
//   enano: salta y se le cuelga · elfo: dos zarpazos largos y después muerde · alien: le toma la cabeza con las dos manos, con las antenas ardiendo
// gap: a cuántos puntos tiene al otro; low: si es más bajo que él (0 a 1), se agacha. A: largo del brazo.
// → { step (el cuerpo adelante), lean, crouch, lift (los pies en el aire), hx, hy (la cabeza), jaw (0 a 3), far, near ([x, y] desde el hombro), claw, chunk, glow }
export function folkBite(race, u, A, gap, low) {
  const F = bitePhase(u), on = F.on, b = F.back, shut = u >= 0 && u < RIP, go = clamp(gap - 9, 0, 6), sh = Math.round(F.shake);
  const o = { step: Math.round(go * (on + (shut && on < 1 ? 0.4 : 0)) * 0.6), lean: Math.round(-2 * b + (2 + go * 0.4) * on), crouch: Math.round(low * 6 * Math.max(on, u > 0 ? 0.6 : 0.3) + on), lift: 0, hx: Math.round(-2 * b + 3 * on) + (on === 1 ? sh : 0), hy: Math.round(-1.4 * b + (1.5 + low * 3) * on), jaw: Math.round(F.jaw * 3), far: null, near: null, claw: 0, chunk: Math.ceil(F.chunk * 3), glow: 0, u };
  const grab = [[A * 1.2, -1 + sh * 0.5 + low * 5], [A * 1.12, 3 - sh * 0.5 + low * 5]], rip = [[A * 1.1, 1 + low * 3], [A, 4 + low * 3]], rest = [[A * 0.8, 5], [A * 0.7, 6]], arms = (f, n) => { o.far = f; o.near = n; };
  if (race === 'orc') {
    if (u < -2.5) { arms([1 - 3 * b, -A * (0.4 + 0.65 * b)], [3 * (1 - b), -A * (0.4 + 0.6 * b)]); o.crouch = 0; o.lift = 0; }
    else if (u < 0) { const k = (u + 2.5) / 2.5; arms([mix(-2, A * 1.15, k), mix(-A, 3, k)], [mix(0, A * 1.1, k), mix(-A, 6, k)]); o.lean += Math.round(2 * k); }
    else if (u < HELD) { arms([A * 1.1, 2 + sh + low * 4], [A * 1.05, 6 - sh + low * 4]); o.lean += 2; o.crouch += 1; }
    else if (u < RIP) arms(...rip); else arms(...rest);
  } else if (race === 'dwarf') {
    if (u < -2.5) { o.crouch = Math.round(3 * b); arms([-2 * b + 2, 4], [-3 * b + 2, 3]); }
    else if (u < 0) { const k = (u + 2.5) / 2.5; o.lift = Math.round(6 * k); o.step = Math.round((go + 2) * k); o.crouch = 0; arms([A * 1.2, -3], [A * 1.1, 0]); }
    else if (u < HELD) { o.lift = low > 0.6 ? 0 : 6; o.step = Math.round(go) + 2; o.crouch = Math.round(low * 4); arms([A * 1.2, -3 + low * 5], [A * 1.1, 1 + low * 5]); }
    else if (u < RIP) { const k = (u - HELD) / (RIP - HELD); o.lift = low > 0.6 ? 0 : Math.round(6 * (1 - k)); o.step = Math.round((go + 2) * (1 - k)); arms(...rip); } else arms(...rest);
  } else if (race === 'elf') {
    o.claw = 1;
    if (u < -5) { const k = (u + PRE) / 4; arms([mix(-1, A * 1.35, k), mix(-A * 0.9, 5, k)], [A * 0.5, 4]); }
    else if (u < -1) { const k = (u + 5) / 4; arms([A * 0.8, 6], [mix(-1, A * 1.35, k), mix(-A * 0.9, 6, k)]); o.lean += 1; }
    else if (u < HELD) arms(...grab); else if (u < RIP) arms(...rip); else arms(...rest);
  } else if (race === 'alien') {
    o.glow = u < RIP ? 1 : 0; if (on > 0.5) o.jaw = Math.max(o.jaw, 2);
    if (u < -2.5) arms([A * (0.9 - 0.3 * b), -4 - 4 * b], [A * (0.7 - 0.4 * b), -2 - 4 * b]);
    else if (u < HELD) arms([A * 1.25, -5 + low * 8], [A * 1.2, 1 + low * 7]);
    else if (u < RIP) arms(...rip); else arms(...rest);
  } else if (u < -2.5) arms([A * (0.9 - 0.4 * b), -3 * b], [A * (1 - 0.6 * b), 1 - 4 * b]);
  else if (u < HELD) arms(...grab); else if (u < RIP) arms(...rip); else arms(...rest);
  return o;
}
// Con alguien cerca pero sin llegar todavía: manotea y castañetea. Sin nadie: los brazos estirados y la boca floja.
export function folkGrope(race, t, q, A, foe) {
  const s = Math.sin(t * (foe ? 7 : 2.1) + q * 9), s2 = Math.sin(t * (foe ? 7 : 2.1) + q * 9 + 2.2), h = foe ? 3 : 0;
  return { step: 0, lean: foe ? 2 : 1, crouch: 0, lift: 0, hx: 1, hy: 1, jaw: foe ? (s2 > 0 ? 2 : 1) : 1, far: [A * (1.15 - (foe && s < 0 ? 0.25 : 0)), 1 - h - s * (foe ? 2.6 : 1.2)], near: [A * (1.15 - (foe && s > 0 ? 0.25 : 0)), 3 - h + s * (foe ? 2.6 : 1.2)], claw: race === 'elf' ? 1 : 0, chunk: 0, glow: 0, u: null };
}

// ---- los animales grandes ---- Lo que cambia de su postura (beasts.js), como fightMotion. tip: el largo del hocico.
const PAWS = new Set(['bear', 'lion', 'gorilla', 'cat', 'ratel', 'meerkat', 'aardvark']);
export const TIPS = { bear: 4.6, wolf: 5, dog: 4.6, fox: 4.6, lion: 4.8, deer: 6.4, moose: 7.4, cow: 3.6, sheep: 3.4, goat: 3.6, boar: 5, pig: 4.6, cerdoli: 4.8, elephant: 3.8, chicken: 2.4, rabbit: 2.4, mouse: 2 };
export function beastBite(sp, u, P, k, foe) {
  const F = bitePhase(u), far = foe?.d ?? 30 * k, half = foe?.half ?? 10 * k, meet = Math.max(far * 0.4, far - half - 1 * k), nx = P.shX + P.neck[0], ny = f => -P.shH * f + P.neck[1];
  const y = clamp(-(foe?.tall ?? half * 1.1) * 0.75, -P.shH * 1.5, -P.headR - 0.8 * k);   // a la altura del lomo del otro
  const need = meet + 2 * k - (TIPS[sp] ?? 4) * k - nx, hx = clamp(need, 1 * k, 5.5 * k), dx = clamp(need - hx, -3 * k, 8 * k), paw = PAWS.has(sp) && u > -2.5 && u < HELD;
  const trunk = sp === 'elephant' ? { trunk: 'curl', ear: 1 } : null, f1 = P.shH > 0 ? clamp(0.98 + (-y / P.shH - 1) * 0.35, 0.72, 1.2) : 1;
  if (u < -2.5) return { ...trunk, flat: true, gape: F.jaw, pose: { h: 0.86, f: 1.04, dx: [-1.4 * F.back * k, -2.2 * F.back * k], head: [1.4 * k, -3 * F.back * k], snout: -0.25 * F.back, fast: true } };
  if (u < HELD) {
    const r = F.on, w = F.shake;
    return { ...trunk, flat: true, gape: u < 0 ? 1 : 0.15, strike: paw ? 3 : null, pose: { h: 0.94, f: mix(1.04, f1, r) * (paw ? 1.12 : 1), head: [mix(1.4 * k, hx, r) + w * 0.5 * k, mix(-3 * k, y - ny(f1), r) + w * 1.4 * k], dx: [dx * 0.7 * r - F.tear * k, dx * r - F.tear * 1.2 * k], snout: u < 0 ? -0.1 : 0.4 + w * 0.15, fast: true },
      reach: paw ? B => [null, null, [B.spine[3][0] + 6 * k, B.spine[3][1] + 1.6 * k, 0.3], [B.spine[3][0] + 7.5 * k, B.spine[3][1] - 0.5 * k, 0.2]] : null };
  }
  if (u < RIP) return { ...trunk, flat: true, gape: 0.25, pose: { h: 0.86, f: 1.06, dx: [-2 * F.back * k, -2.8 * F.back * k], head: [2.2 * k, -2.6 * F.back * k], snout: -0.3, fast: true } };
  return { gape: F.jaw, pose: { h: 0.96, f: 0.96, head: [2.4 * k, 1.4 * k], snout: 0.5 } };                                                // mastica con la cabeza gacha
}
// La sangre en el hocico y lo que arrancó, pintados sobre la cabeza ya dibujada. R: el pincel; x, y: el centro de la cabeza; a: hacia dónde apunta el hocico.
export function gore(R, x, y, a, len, k, chunk, u) {
  const mx = x + Math.cos(a) * len, my = y + Math.sin(a) * len + 1.2 * k, X = Math.round(mx), Y = Math.round(my), n = k > 0.75 ? 2 : 1;
  R(X - n, Y, n, 1, '#8c1f22'); R(X, Y - 1, 1, 1, '#a62a2a'); if (k > 0.6) { R(X - n - 1, Y + 1, n, 1, '#6e181c'); R(X - n, Y + 2, 1, 1, '#8c1f22'); }
  if (!chunk) return; const w = Math.max(1, Math.round(chunk * (k > 0.75 ? 1.2 : 0.7))), d = u < RIP ? 1 : 0;
  R(X, Y, w + 1, w, '#a32c2c'); R(X, Y, w, 1, '#d25a4c'); if (w > 1) R(X + w, Y + 1, 1, 1, '#e8ddc4'); if (d) { R(X + w, Y + w, 1, 2, '#8c1f22'); R(X + w + 2, Y + w + 2, 1, 1, '#8c1f22'); }
}

// ---- los chicos ---- Cuánto se corre y se inclina el dibujo entero, y qué gesto suyo sirve para morder.
//   dx, dy: en puntos de su dibujo, hacia adelante y hacia abajo · tilt: radianes, positivo es la cabeza hacia abajo
const FRONTAL = new Set(['owl', 'crab', 'octopus', 'spider', 'urchin', 'clam', 'coral', 'bat', 'sloth', 'turtle']);
export function smallBite(kind, u, S = 1) {
  const F = bitePhase(u), up = FRONTAL.has(kind), n = S;
  if (u < -2.5) return { dx: -2.2 * F.back * n, dy: 0, tilt: up ? 0 : -0.24 * F.back };
  if (u < 0) return { dx: mix(-2.2, 4, F.on) * n, dy: -1.8 * Math.sin(F.on * Math.PI) * n, tilt: up ? 0 : mix(-0.24, 0.3, F.on) };
  if (u < HELD) return { dx: (4 - F.tear * 2 + (up ? F.shake * 0.8 : 0)) * n, dy: up ? 0 : F.shake * 0.3 * n, tilt: up ? F.shake * 0.1 : 0.26 + F.shake * 0.16 };
  if (u < RIP) return { dx: mix(4, -2, (u - HELD) / 2) * n, dy: -0.6 * n, tilt: up ? 0 : -0.26 };
  return { dx: 0, dy: 0, tilt: up ? 0 : 0.12 + 0.1 * Math.max(0, Math.sin(u * 2.1)) };
}
// El gesto propio con que cada uno pega o come, para el momento en que está encima.
const OWN = { heron: 'strike', crab: 'pick', scorpion: 'dash', shark: 'hunt', caiman: 'lunge', monkey: 'eat', penguin: 'feed', chameleon: 'display', tortoise: 'ram', mole: 'eat', anteater: 'dig', hedgehog: 'eat' };
export const ownBite = (c, u) => (u != null && u > -6 && u < HELD ? OWN[c.k] ?? null : null);
// El jaguar y el oso polar tienen golpes de verdad (jaguar-acts.js, fight-acts.js): se les arma el suyo.
export const bigCat = (c, T, foe) => ({ foe, st: c.mad.foe != null || biteOfC(c, T) != null ? 'fight' : 'come', move: c.k === 'jaguar' ? 'crunch' : 'gnaw', did: c.k === 'jaguar' ? 'crunch' : 'gnaw', next: c.mad.foe != null ? c.mad.blow : null, hitAt: c.hitAt });
