// El bioma de cada especie: dónde aparece al crear la isla y adónde se vuelve sola si terminó en uno que no es para ella (la soltaron
// ahí, la corrieron, o se alejó buscando comida). Los animales de verdad eligen dónde vivir por la comida, el reparo y la temperatura; el
// que cae en un mal lugar no se queda a esperar: se va.
//
// Nada les prohíbe un bioma. A cada una el lugar le resulta:
//   'home' el suyo: ahí aparece · 'ok' también vive bien: si llega por su cuenta, se queda
//   'far'  no es para ella: aguanta un rato (según su carácter) y se va · 'bad' la nieve, para el que no es de ahí: se va enseguida
// El curioso que en un lugar ajeno come bien se puede quedar a vivir (likes): deja de ser ajeno para él.
//
// Hacia dónde: wayField calcula, de una sola vez para toda la especie, a cuántos pasos queda el mejor lugar desde cada casilla caminando
// por tierra. Seguir el camino es bajar por ese número. Un lugar suyo pesa más que uno apenas bueno aunque quede más lejos.
import { B, FIRST_LAND } from './biomes.js';
import { MinHeap } from '../core/heap.js';
import { isleTile } from './ice-isle.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=951';
import { feltOf, longing, suits, worseThere, easeText } from './body-heat.js?v=951';

const W = names => names.split(' ').map(n => B[n]);
// [los suyos, del que más le gusta al que menos] · [donde también vive bien]
const LIVES = {
  cow: ['meadow savanna', ''], sheep: ['hills meadow', 'savanna mountain cherry'], goat: ['hills mountain', 'meadow savanna'],
  chicken: ['meadow savanna', 'forest cherry jungle hills'],               // la gallina silvestre vive en el borde del monte
  pig: ['forest meadow cherry', 'jungle savanna hills'], boar: ['forest jungle', 'cherry meadow hills'], cerdoli: ['forest cherry meadow', 'jungle hills savanna'],
  rabbit: ['meadow savanna cherry frost', 'forest hills'], mouse: ['meadow savanna forest cherry', 'desert jungle hills'],
  moose: ['frost', ''], unicorn: ['forest meadow', 'cherry hills savanna jungle'], deer: ['forest cherry meadow', 'hills jungle savanna'], wolf: ['forest hills frost', 'cherry meadow savanna mountain'],
  fox: ['forest cherry meadow frost', 'hills savanna mountain'], bear: ['forest hills', 'mountain cherry meadow'],
  otter: ['meadow forest cherry jungle', 'savanna hills'], aardvark: ['savanna', 'desert meadow hills'], meerkat: ['savanna desert', 'meadow hills'], ratel: ['savanna desert', 'meadow hills forest cherry jungle'],
  socavon: ['hills', 'forest savanna meadow cherry jungle snow'], encono: ['forest', 'savanna meadow hills cherry jungle snow'], raigon: ['forest', 'jungle cherry meadow savanna hills snow'], amasijo: ['jungle', 'forest meadow hills cherry savanna'], engendro: ['forest', 'jungle cherry meadow hills savanna snow'], lobizon: ['forest', 'jungle cherry meadow hills snow'], aracne: ['forest', 'jungle cherry meadow savanna'], sobek: ['jungle meadow', 'savanna forest cherry beach desert hills'], atomo: ['savanna meadow hills', 'forest cherry beach jungle desert'], bigfoot: ['forest', 'cherry frost hills jungle meadow mountain'], coloso: ['jungle', 'forest cherry meadow'], gorilla: ['jungle', 'forest cherry'], lion: ['savanna', 'meadow desert hills'], elephant: ['savanna', 'meadow forest cherry jungle desert hills'],
  snake: ['meadow forest cherry', 'hills jungle'], viper: ['desert', 'savanna'], cobra: ['savanna', 'meadow hills desert'], boa: ['jungle', 'forest cherry'],
  // criaturas chicas
  frog: ['forest meadow jungle', 'savanna cherry hills'], axolotl: ['forest meadow jungle', 'savanna cherry hills mountain'], caiman: ['jungle savanna', 'meadow forest cherry hills'], heron: ['meadow savanna forest jungle', 'cherry hills'],
  scorpion: ['desert', 'savanna'], chameleon: ['jungle savanna meadow', 'forest cherry hills'], lizard: ['hills savanna meadow desert', 'forest cherry beach mountain jungle'], fairy: ['forest cherry meadow', 'hills jungle savanna'], squirrel: ['forest cherry', 'hills meadow frost'], hedgehog: ['savanna', 'meadow desert hills'], mole: ['meadow forest cherry', 'jungle hills savanna frost'],   // el topo de verdad vive hasta en Canadá: en invierno cava bajo la nieve
  spider: ['forest cherry meadow', 'jungle hills savanna'],
  tortoise: ['savanna meadow', 'forest cherry hills jungle desert'], anteater: ['savanna meadow', 'forest cherry hills jungle'],
  monkey: ['jungle', 'forest cherry'], jaguar: ['jungle forest', 'cherry savanna'], sloth: ['jungle', ''], parrot: ['jungle', 'forest'], toucan: ['jungle', 'forest'],
  owl: ['forest cherry', 'jungle hills meadow savanna'], eagle: ['hills mountain', 'forest cherry meadow savanna jungle'],
};
// Estos viven tanto en el bosque como en la tierra nevada: una de sus manadas nace ahí (populate, en main.js). El oso y el ciervo son solo del bosque, y el alce solo de la nieve (v407).
export const NORTHERN = new Set(['wolf', 'fox', 'rabbit']);
const RANK = {};
for (const [id, [home, ok]] of Object.entries(LIVES)) RANK[id] = { home: W(home), ok: ok ? W(ok) : [] };
// El que nació en la nieve es de otra raza a la hora de elegir adónde ir: 'deer~' tiene la nieve por casa y lo demás le queda de paso.
for (const id of NORTHERN) RANK[id + '~'] = { home: [B.frost], ok: [] };
export const kindId = (id, likes) => (likes === B.frost && NORTHERN.has(id) ? id + '~' : id);
export const homesOf = id => RANK[id]?.home ?? null;
export const alsoOf = id => RANK[id]?.ok ?? [];

export function rate(id, bio, likes = null) {
  const R = RANK[kindId(id, likes)]; if (!R || bio < FIRST_LAND) return 'ok';           // el agua no cuenta: está de paso
  if (R.home.includes(bio)) return 'home';
  if (R.ok.includes(bio) || bio === likes || bio === B.waste) return 'ok';
  return bio === B.frost ? 'bad' : 'far';
}
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
export const rateAt = (grid, id, x, y, likes = null) => { const i = tileOf(grid, x, y); return i < 0 ? 'ok' : rate(id, grid.map.bio[i], likes); };

// Cuánto menos le gusta ir de (x, y) a (tx, ty) por el bioma que hay allá: 0 si es igual o mejor que donde está. Lo restan los que
// eligen adónde ir a comer o a pasear, así nadie vuelve a entrar en la nieve por un pasto si tiene otro.
const DISLIKE = { home: 0, ok: 0.03, far: 0.2, bad: 1 };
// Al del bosque la nieve no lo mata, pero si puede no se mete.
const SIDE = 0.35;
export function sidePull(grid, id, x, y, tx, ty, likes) {
  if (!NORTHERN.has(id) || likes === B.frost) return 0;                 // (al de la nieve ya se lo dice DISLIKE)
  const i = tileOf(grid, x, y), j = tileOf(grid, tx, ty), to = j >= 0 && grid.map.bio[j] === B.frost;
  return to && !(i >= 0 && grid.map.bio[i] === B.frost) ? SIDE : 0;
}
export const dislike = (grid, id, x, y, tx, ty, likes = null) => Math.max(0, DISLIKE[rateAt(grid, id, tx, ty, likes)] - DISLIKE[rateAt(grid, id, x, y, likes)]) + 0.25 * worseThere(grid, id, tileOf(grid, x, y), tileOf(grid, tx, ty), likes) + sidePull(grid, id, x, y, tx, ty, likes);   // y cuánto más calor o frío pasaría

// Al elegir por dónde pasear: no se mete donde su cuerpo la pasaría peor y, si está lejos de lo suyo, cuantas más ganas tiene de volver más
// lo tira el lado de su casa, aunque todavía no se haya decidido a irse. Se resta de lo que le gusta cada lugar.
export function homesick(grid, id, o, x, y, tx, ty) {
  const worse = 1.2 * worseThere(grid, id, tileOf(grid, x, y), tileOf(grid, tx, ty), o.likes);
  const want = Math.min(1, (o.astray ?? 0) + Math.abs(feltOf(o))); if (want < 0.1 || rateAt(grid, id, x, y, o.likes) !== 'far') return worse;
  const k = kindId(id, o.likes), d = farFrom(grid, k, tx, ty) - farFrom(grid, k, x, y);
  return worse + (Number.isFinite(d) ? Math.max(-1, Math.min(1, d / 8)) * want : 0);
}

// Adentro de una mancha, no en una puntita suelta ni en el borde: de las 25 casillas de alrededor, 15 son iguales de buenas.
function inner(grid, id, i, r) {
  const x = i % grid.w, y = (i / grid.w) | 0, { bio } = grid.map; let n = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(x + dx, y + dy)) { const q = bio[i + dy * grid.w + dx]; if (q >= FIRST_LAND && (rate(id, q) === r || (r !== 'home' && rate(id, q) === 'home'))) n++; }
  return n >= 15;
}
// ---- dónde aparece al empezar ----
// Una casilla al azar de su bioma (o, si la isla no lo tiene, de uno donde viva bien; nunca en la nieve si no es de ahí). ok: filtro extra.
export function bornAt(grid, rng, id, ok = null) {
  for (const r of ['home', 'ok', 'far']) for (let k = 0; k < 6000; k++) {
    const i = Math.floor(rng() * grid.w * grid.h), b = grid.map.bio[i];
    if (b < FIRST_LAND || isleTile(grid.map, i) || rate(id, b) !== r || !grid.passable(i % grid.w, (i / grid.w) | 0) || (k < 4500 && !inner(grid, id, i, r)) || (ok && k < 5500 && !ok(i))) continue;
    return [i % grid.w, (i / grid.w) | 0];
  }
  return null;
}

// ---- lagos: valen por la tierra que tienen alrededor (la playa no dice nada) ----
export function rateLake(grid, id, L) {
  if (!L || L.sea) return 'far';
  const v = grid.map.version ?? 0;
  if (L._land?.v !== v) {
    const n = {}; let all = 0;
    for (const i of L.shore) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = i % grid.w + dx, y = ((i / grid.w) | 0) + dy; if (!grid.inside(x, y)) continue;
      const b = grid.map.bio[y * grid.w + x]; if (b < FIRST_LAND || b === B.beach) continue;
      n[b] = (n[b] ?? 0) + 1; all++;
    }
    const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    Object.defineProperty(L, '_land', { value: { v, bio: (n[B.frost] ?? 0) > all * 0.12 ? B.frost : top ? +top[0] : B.meadow }, writable: true, configurable: true, enumerable: false });
  }
  return rate(id, L._land.bio);
}
export const WORTH = { home: 3, ok: 2, far: 1, bad: 0 };
// Los lagos que le sirven: los de su bioma; si no hay, los de uno donde viva bien; si no, los que haya, los de la nieve al final.
export function lakesFor(grid, id, list) {
  const best = Math.max(...list.map(L => WORTH[rateLake(grid, id, L)]));
  return best < 2 ? list.filter(L => WORTH[rateLake(grid, id, L)] === best) : list.filter(L => WORTH[rateLake(grid, id, L)] >= 2);
}

// ---- el camino ----
const START = { home: 0, ok: 70, far: 150 }, FRESH = 1200, N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const LAKES = new Set(['frog', 'caiman']);                                // estas no buscan un campo, buscan la orilla de un lago
export const byLake = id => LAKES.has(id);
function wayField(grid, id) {
  const now = grid.tickNow ?? 0, all = grid._ways ??= Object.defineProperty(grid, '_ways', { value: {}, writable: true, configurable: true, enumerable: false })._ways;
  const F = all[id], v = grid.map.version ?? 0;
  if (F && now >= F.at && now - F.at < (F.v === v ? TICKS_PER_DAY : FRESH)) return F;
  const w = grid.w, h = grid.h, N = w * h, cost = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), q = new MinHeap(), done = new Uint8Array(N), { bio } = grid.map;
  const open = i => grid.passable(i % w, (i / w) | 0, false), put = (i, c) => { if (c < cost[i]) { cost[i] = c; from[i] = -1; q.push(i, c); } };
  if (LAKES.has(id)) { for (const L of grid.lakes ?? []) { const r = L.sea || L.level < 25 ? null : rateLake(grid, id, L); if (r && r !== 'bad') for (const i of L.shore) if (open(i)) put(i, START[r]); } }
  else for (let i = 0; i < N; i++) {
    if (bio[i] < FIRST_LAND || bio[i] === B.snow) continue;
    const r = rate(id, bio[i]); if (r === 'bad' || !open(i) || !inner(grid, id, i, r)) continue;
    put(i, START[r] + (r === 'home' ? RANK[id].home.indexOf(bio[i]) * 5 : 0));
  }
  while (q.size) {
    const i = q.pop(); if (done[i]) continue; done[i] = 1;
    const x = i % w, y = (i / w) | 0, step = rate(id, bio[i]) === 'bad' ? 5 : bio[i] === B.mountain ? 1.8 : 1;
    for (const [dx, dy] of N8) {
      const X = x + dx, Y = y + dy; if (!grid.inside(X, Y)) continue;
      const j = Y * w + X; if (done[j] || !open(j) || (dx && dy && (!open(y * w + X) || !open(Y * w + x)))) continue;
      const c = cost[i] + step * (dx && dy ? 1.414 : 1);
      if (c < cost[j]) { cost[j] = c; from[j] = i; q.push(j, c); }
    }
  }
  return (all[id] = { at: now, v, cost, from });
}
function onField(grid, F, x, y) {
  const i = tileOf(grid, x, y); if (i >= 0 && F.cost[i] < Infinity) return i;
  let best = -1, bd = 1e9;                                               // parado contra algo: la casilla de al lado que sí tenga camino
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = tileOf(grid, x + dx, y + dy), d = Math.hypot(dx, dy); if (j >= 0 && F.cost[j] < Infinity && d < bd) { bd = d; best = j; } }
  return best;
}
// Lo que falta de camino desde ahí (para comparar dos lugares). Infinity: no hay por dónde.
export const farFrom = (grid, id, x, y) => { const F = wayField(grid, id), i = tileOf(grid, x, y); return i < 0 ? Infinity : F.cost[i]; };
// Las casillas del camino, hasta n: vacío si ya llegó, null si no hay adónde ir.
export function trail(grid, id, x, y, n = 12) {
  const F = wayField(grid, id); let i = onField(grid, F, x, y); if (i < 0) return null;
  const out = []; while (F.from[i] >= 0 && out.length < n) { i = F.from[i]; out.push([i % grid.w, (i / grid.w) | 0]); }
  return out;
}
// Dónde termina ese camino: [x, y] o null.
export function goalOf(grid, id, x, y) { const t = trail(grid, id, x, y, 1e5); return t && (t[t.length - 1] ?? [Math.floor(x), Math.floor(y)]); }
// Para las que vuelan: el lugar de los suyos más cerca en línea recta.
export function nearestHome(grid, id, x, y) {
  for (const r of ['home', 'ok']) {
    let best = null, bd = 1e9;
    for (let i = 0; i < grid.w * grid.h; i++) {
      const b = grid.map.bio[i]; if (b < FIRST_LAND || rate(id, b) !== r) continue;
      const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y); if (d < bd && inner(grid, id, i, r)) { bd = d; best = [i % grid.w, (i / grid.w) | 0]; }
    }
    if (best) return best;
  }
  return null;
}

// ---- sentirse fuera de lugar ----
// Las ganas de volver (astray, de 0 a 1), que junta él: lo que extraña, el calor o el frío que siente su cuerpo, si ya comió, y su carácter
// (longing, en body-heat.js). o: donde se guarda (Brain o la criatura). Devuelve true cuando decide irse.
export function outOfPlace(o, r, bio, dt, m, food, id = o.k) {
  if (o.mutant && o.eth?.lair) { o.astray = undefined; return false; }     // el que mutó ya eligió dónde vivir (ai/mutant-mind.js)
  if (r === 'home' || r === 'ok') { if (o.astray) o.astray = Math.max(0, o.astray - dt / 600) || undefined; return false; }
  const north = o.likes === B.frost;                                     // salió de la nieve a comer o corriendo: vuelve en unas horas
  const more = r === 'bad' ? dt / (220 * (0.7 + 0.6 * (m?.curious ?? 0.5))) : dt / TICKS_PER_DAY * longing(o, m, food) * (north || bio === B.desert ? 2 : 1);
  o.astray = Math.round(Math.min(1.2, (o.astray ?? 0) + more) * 1000) / 1000;
  if (o.astray < 1) return false;
  if (r === 'far' && !north && food > 0.7 && (m?.curious ?? 0.5) > 0.75 && suits(id, bio, o)) { o.likes = bio; o.astray = undefined; return false; }   // le gustó y su cuerpo se adapta: se queda
  return true;
}
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export function startHome(grid, o, id, x, y, tick) {
  const g = goalOf(grid, kindId(id, o.likes), x, y); if (!g || Math.hypot(g[0] - x, g[1] - y) < 2) { o.astray = undefined; return false; }   // no hay nada mejor adonde llegar
  const i = g[1] * grid.w + g[0], here = grid.map.bio[tileOf(grid, x, y)];
  o.mv = { a: Math.round(Math.atan2(g[1] - y, g[0] - x) * 100) / 100, at: tick, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, bio: byLake(id) ? -1 : grid.map.bio[i], from: here, cold: here === B.frost ? 1 : 0, felt: Math.sign(Math.round(feltOf(o) * 2)), ate: (o.vf ?? o.fed ?? 0) > 0.65 ? 1 : 0 };
  o.astray = undefined; o.lean = 0; count(grid, 'vuelve_' + id);
  return true;
}
export function endHome(grid, o, id) { o.mv = null; o.lean = 0; o.astray = undefined; count(grid, 'llega_' + id); }
export const goingHome = o => o.mv?.bio != null;

// Las criaturas que caminan solas. Se llama cuando va a decidir adónde ir; clear(x, y): si puede ir derecho hasta ahí.
// Devuelve el próximo punto del camino, o null si está bien donde está.
export function homeward(grid, o, m, tick, clear, n = 8) {
  const id = o.k, dt = Math.min(600, tick - (o.strayAt ?? tick)); o.strayAt = tick;
  const r = rateAt(grid, id, o.x, o.y, o.likes), b = grid.map.bio[tileOf(grid, o.x, o.y)];
  if (!goingHome(o)) { if ((o.mv && r !== 'bad') || !outOfPlace(o, r, b, dt, m, o.vf ?? 1) || !startHome(grid, o, id, o.x, o.y, tick)) return null; }
  const t = trail(grid, id, o.x, o.y, n);
  if (!t?.length || tick - o.mv.at > 8 * TICKS_PER_DAY) { if (t) endHome(grid, o, id); else o.mv = null; return null; }
  for (let k = t.length - 1; k >= 0; k--) { const p = [t[k][0] + 0.5, t[k][1] + 0.6]; if (clear(p[0], p[1])) return p; }
  return [t[0][0] + 0.5, t[0][1] + 0.6];
}

// ---- en palabras ----
const TO = { beach: 'la playa', savanna: 'la sabana', meadow: 'la pradera', forest: 'el bosque', hills: 'las colinas', mountain: 'la montaña', cherry: 'el cerezal', desert: 'el desierto', jungle: 'la selva', frost: 'la nieve', waste: 'otro lado' };
const KEY = Object.fromEntries(Object.entries(B).map(([k, v]) => [v, k]));
const toWhere = m => (m.bio === -1 ? 'otra laguna' : TO[KEY[m.bio]] ?? 'otro lado');
export const homeLabel = m => m.bio === B.frost ? 'Vuelve a la nieve, que es su lugar' : `Este no es su lugar: va hacia ${toWhere(m)}`;
export function homeThought(m) {
  const body = m.felt > 0 && !m.cold ? 'Acá hace demasiado calor para mí' : m.felt < 0 && !m.cold ? 'Acá paso frío' : '';
  if (m.bio === B.frost) return `${body || (m.ate ? 'Ya comí' : 'Me alejé de la nieve')}. Vuelvo a la nieve: allá es donde vivo.`;
  if (body || (m.ate && !m.cold)) return `${body || 'Ya comí, y este no es mi lugar'}. Me vuelvo para ${toWhere(m)}.`;
  const why = m.cold ? 'Acá hay nieve y hace mucho frío: esto no es para mí' : m.bio !== -1 && m.from === B.desert ? 'Acá es todo arena: esto no es para mí' : 'Este lugar no es para mí';
  return `${why}. Me voy para ${toWhere(m)}.`;
}
// Para la ficha: dónde vive su especie y si acá está a gusto. { short, home, ok, now } o null.
const list = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`), big = s => s[0].toUpperCase() + s.slice(1);
export function livesText(grid, id, o, x, y) {
  const R = RANK[id]; if (!R) return null;
  const names = l => list(l.map(b => TO[KEY[b]])), r = rateAt(grid, id, x, y, o?.likes), b = grid.map.bio[tileOf(grid, x, y)];
  return {
    body: easeText(grid, id, o, x, y, hourOf(grid.tickNow ?? 0)),
    short: big(names(R.home)), home: byLake(id) ? `Lagunas y ríos de estas tierras: ${names(R.home)}` : big(names(R.home)), ok: R.ok.length ? big(names(R.ok)) : '',
    now: o && goingHome(o) ? homeLabel(o.mv) : NORTHERN.has(id) && o?.likes === B.frost ? 'Es de la nieve: se crió ahí y ahí vuelve' : b === o?.likes && b >= FIRST_LAND ? `Se acostumbró a ${TO[KEY[b]]} y se quedó a vivir ahí` : r === 'bad' ? 'La nieve no es para su especie: en cuanto pueda se va' : r === 'far' ? `${big(TO[KEY[b]] ?? 'este lugar')} no es su lugar: no se va a quedar mucho` : '',
  };
}
