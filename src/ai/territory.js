// Zonas. El zorro, el lobo y el oso marcan su zona con olor (orina, raspones en los árboles: ai/smell.js) y huelen las
// marcas de los otros de su especie. Las del mismo sexo que no son de su familia son de un rival: dónde las olió lo
// recuerda un par de días. Con eso:
// · no se mete en la zona de otro (salvo con hambre): pasea y caza en la suya;
// · si en su propia zona huele marcas de rivales una y otra vez, la zona no es del todo suya: así, comiendo poco, no cría
//   (systems/reproduction.js); comiendo muy bien, sí;
// · la cría, de grande, se va a buscar una zona libre: camina lejos de donde nació hasta un lugar donde no huela marcas
//   de rivales, y se queda ahí. Si en unos días no lo encuentra, se queda donde pueda.
// No sabe cuántos hay en la isla: sabe lo que huele.
import { dislike } from '../world/habitat.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { SPECIES } from '../data/species.js';

export const TERRITORY = { lion: 14, fox: 8, wolf: 11, bear: 14 };             // radio de su zona, alrededor de su querencia (casillas)
// El lugar del nido: la ratona de campo que cría marca con orina alrededor de su cueva, y otra ratona que huele esas marcas
// una y otra vez junto a la suya no entra en celo: ahí no hay lugar para otro nido. Así lo hacen las de verdad: la hembra
// que ya cría en un lugar frena la cría de las que llegan (ver systems/reproduction.js). El lugar que necesita depende de
// cuánto come: bien comida le alcanza con menos (como las ratonas de verdad cuando hay mucha semilla), con hambre necesita más.
// La ratona joven que todavía no tuvo cría, además, tarda en entrar en celo por primera vez donde huele a muchas hembras
// grandes distintas alrededor (como las ratonas de verdad cuando están muy apiñadas: el olor de la orina de las otras les
// atrasa la primera cría; donde hay pocas, no les pasa). Cuenta hembras, no lugares: por el olor de la orina distingue a
// cada una (las ratonas de verdad se reconocen así), y una sola vecina que marcó en varios lugares sigue siendo una.
export const NEST_ZONE = { mouse: 5 };
export const nestR = (id, cond = 0.6) => Math.round((NEST_ZONE[id] ?? 0) * (cond >= 0.8 ? 0.8 : cond < 0.5 ? 1.2 : 1));
export const YOUNG_R = 8, YOUNG_MANY = 4;
export function youngCrowded(b, x, y, tick) {
  const who = new Set();
  for (const m of b.marks ?? []) if (fresh(m, tick) && Math.hypot(m.x - x, m.y - y) <= YOUNG_R) for (const o of m.w ?? [`${m.x},${m.y}`]) who.add(o);
  return who.size >= YOUNG_MANY;
}
export const nestTaken = (b, x, y, id, tick, cond, first = false) => !!NEST_ZONE[id] && (marksNear(b, x, y, nestR(id, cond), tick) >= 3 || (first && youngCrowded(b, x, y, tick)));
// ¿Es una hembra joven que todavía no crió? (nacida hace poco: menos del doble de lo que tarda en ser grande)
export const firstBreeder = (w, e) => w.get(e, 'Sex')?.sex === 'F' && !(w.get(e, 'Family')?.children > 0)
  && (w.get(e, 'Age')?.ticks ?? 1e9) < 2 * (SPECIES[w.get(e, 'Species')?.id]?.adultDays ?? 0) * TICKS_PER_DAY;
const KEEP = 8, FADE = 2 * TICKS_PER_DAY;
const fresh = (m, tick) => tick - m.at < FADE;

// Olió la marca de un rival: se acuerda del lugar (las marcas cercanas se juntan en un solo recuerdo, que cuenta las veces)
// y de quién era (por el olor distingue a cada uno: w guarda a quiénes olió ahí).
export function noteMark(b, x, y, tick, who = null) {
  const list = (b.marks = (b.marks ?? []).filter(m => fresh(m, tick))), xi = Math.round(x), yi = Math.round(y);
  const old = list.find(m => Math.abs(m.x - xi) <= 3 && Math.abs(m.y - yi) <= 3);
  if (old) {
    old.at = tick; old.n = Math.min(9, (old.n ?? 1) + 1);
    if (who != null && !(old.w ??= []).includes(who)) { old.w.push(who); if (old.w.length > 6) old.w.shift(); }
    return;
  }
  list.push(who != null ? { x: xi, y: yi, at: tick, n: 1, w: [who] } : { x: xi, y: yi, at: tick, n: 1 });
  if (list.length > KEEP) { list.sort((a, c) => c.at - a.at); list.length = KEEP; }
}
// Cuántas veces olió marcas de rivales estos días a menos de r de (x, y).
export function marksNear(b, x, y, r, tick) {
  let n = 0;
  for (const m of b.marks ?? []) if (fresh(m, tick) && Math.hypot(m.x - x, m.y - y) <= r) n += m.n ?? 1;
  return n;
}
// Su zona está tomada: en su querencia olió marcas de rivales varias veces estos días.
export const zoneTaken = (b, id, tick) => !!b.home && marksNear(b, b.home[0], b.home[1], TERRITORY[id] ?? 0, tick) >= 3;

// La zorra joven que sigue viviendo en la zona de otra más vieja (casi siempre, su madre) no entra en celo: la que manda la tiene a raya, y la
// ayuda a criar o espera a tener zona propia. Con mucha comida a veces cría igual, como las de verdad (wildlifeonline.me.uk: con lo justo
// cría cerca de un tercio de las hembras; con mucha comida y pocas zorras, casi todas).
export function underVixen(w, e) {
  if (w.get(e, 'Species')?.id !== 'fox' || w.get(e, 'Sex')?.sex !== 'F' || w.has(e, 'Livestock')) return false;
  const h = w.get(e, 'Brain')?.home, a = w.get(e, 'Age')?.ticks ?? 0; if (!h || (w.get(e, 'Needs')?.cond ?? 0) > 0.88) return false;
  for (const o of w.query('Species', 'Brain', 'Health', 'Sex')) {
    if (o === e || w.get(o, 'Species').id !== 'fox' || w.get(o, 'Sex').sex !== 'F') continue;
    const q = w.get(o, 'Brain').home, t = w.get(o, 'Age')?.ticks ?? 0;
    if (q && (t > a || (t === a && o < e)) && Math.hypot(q[0] - h[0], q[1] - h[1]) < TERRITORY.fox * 1.6) return true;
  }
  return false;
}

// La cría ya grande se va a buscar una zona propia. Los que ya estaban en la isla al empezar tienen la suya; el lobo
// tranquilo (poco curioso) se queda en la manada de sus padres. Devuelve adónde va (o null si ya tiene zona).
export function seekZone(w, e, id, b, x, y, tick, rng, grid, curious) {
  if (b.settled != null) return null;
  if (w.get(e, 'Family')?.mother == null || (id === 'wolf' && curious < 0.5 && !b.disp)) { b.settled = tick; return null; }
  const R = TERRITORY[id], d = (b.disp ??= { a: Math.round(rng() * 628) / 100, at: tick, x, y });
  // ¿Acá hay lugar? Se alejó de donde nació y no huele marcas de rivales alrededor. Si lleva días buscando, se queda igual.
  if ((Math.hypot(x - d.x, y - d.y) > R * 1.5 && marksNear(b, x, y, R, tick) === 0) || tick - d.at > 4 * TICKS_PER_DAY) {
    b.home = [x, y]; b.settled = tick; b.disp = null;
    return null;
  }
  for (let k = 0; k < 7; k++) {                                          // sigue camino, más o menos para el mismo lado
    const a = d.a + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.6 : 0), step = 10 + 8 * curious;
    const t = grid.nearbyTile(rng, Math.round(x + Math.cos(a) * step), Math.round(y + Math.sin(a) * step), 3);
    if (!t || dislike(grid, id, x, y, t[0], t[1], b.likes) > 0.5 || marksNear(b, t[0], t[1], R * 0.6, tick) > 2) continue;   // agua, o la zona de otro: dobla
    d.a = Math.round(a * 100) / 100;
    return t;
  }
  d.a = Math.round((d.a + Math.PI * 0.75) * 100) / 100;                  // por acá no hay paso: da la vuelta
  return null;
}
export const looking = b => b?.settled == null && !!b?.disp;
