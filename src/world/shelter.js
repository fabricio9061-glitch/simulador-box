// Refugiarse en casa. El que ve un peligro (o el que oye el grito y se asusta) puede meterse en su casa y cerrar la puerta: adentro los animales no
// lo alcanzan. No es una orden ni le conviene siempre: cada uno mira si la casa le queda cerca, si el peligro está en el camino, y pesa su carácter.
// El miedoso se mete aunque solo haya oído el grito y tarda en salir; el valiente sigue afuera. También los hace entrar una tormenta eléctrica.
import { nerve } from './outing.js?v=947';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { reactTo, threatNear } from '../ai/senses.js';
import { homeOf } from '../ai/bedtime.js';
import { bigfootScare } from './bigfoot-sight.js?v=947';
import { dragonHide } from './dragon-folk.js?v=947';
import { invaderNear } from './invaders.js?v=947';

const at = (w, e) => w.get(e, 'Position'), gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
// ¿La casa se quema, o está por caerle algo encima? Ahí no se queda nadie.
export function homeUnsafe(w, grid, h) {
  const q = at(w, h), x = Math.floor(q.x), y = Math.floor(q.y);
  for (let dy = -3; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(x + dx, y + dy)) { const i = (y + dy) * grid.w + x + dx; if (grid.fire?.[i] || grid.lava?.[i] > 0.02) return true; }
  const near = (o, r) => Math.hypot(o.x - q.x, o.y - q.y) < r, stone = (w.get(h, 'Structure').level ?? 1) >= 3;
  return (grid.falling ?? []).some(f => near(f, 9)) || (!stone && (grid.tornados ?? []).some(T => near(T, 7)));   // la de piedra aguanta el tornado
}
// ¿Hay que correr de ese animal? Un grande mira lo que hace, igual que las presas: del que viene derecho o acecha se escapa de lejos; al que come,
// descansa o pasa de largo lo vigila y sigue con lo suyo. Los chicos corren siempre (salvo muertos de hambre), y el nervioso le da más distancia.
export function scaredOf(w, e, t, tick) {
  const starving = (w.get(e, 'Needs')?.hunger ?? 1) < 0.25;               // muerto de hambre se arrima al almacén igual, aunque ande un lobo cerca (los chicos también)
  if (!t || (lifeStage(w, e) === 'young' && !starving)) return !!t;
  let k = nerve(w, e);                                                  // acompañado se aguanta mejor (world/outing.js)
  if (t.intent === 'oído' && k < 1 && !w.get(e, 'Brain').asleep) {       // lo oyó y no lo ve: entre varios, primero miran qué es (corrían hasta de un león dormido, o de una vaca)
    k *= 0.5; const p = at(w, e), q = at(w, t.e); if (!w.get(e, 'Mover').path.length && Math.abs(q.x - p.x) > 0.3) { p.dir = 'side'; p.face = q.x > p.x ? 1 : -1; }
  }
  return reactTo(w, e, t, (starving ? 4.5 : 7.5 + mindOf(w, e).nervous * 4) * k, tick) === 'flee';
}
// Qué lo hace entrar: { why, x, y } o null.
function scare(ctx, e, b, m) {
  const { w, grid, tick } = ctx, t = threatNear(w, e), p = at(w, e);
  if (scaredOf(w, e, t, tick)) { const q = at(w, t.e); return { why: 'peligro', x: q.x, y: q.y }; }
  const foe = invaderNear(ctx, e, 9); if (foe != null) { const q = at(w, foe); return { why: 'peligro', x: q.x, y: q.y }; }   // gente de otro reino que vino a atacar
  const big = bigfootScare(b, tick); if (big) return { why: 'grande', x: big.x, y: big.y };   // vio a Pie Grande (world/bigfoot-sight.js)
  const wyrm = dragonHide(b, tick); if (wyrm) return { why: 'grande', x: wyrm.x, y: wyrm.y };   // vio un dragón (world/dragon-folk.js)
  if ((b.alertUntil ?? 0) > tick && b.alertAt && (m.nervous - m.bold > 0 || w.has(e, 'Pregnancy'))) return { why: 'grito', x: b.alertAt[0], y: b.alertAt[1] };
  const T = (grid.tornados ?? []).find(o => Math.hypot(o.x - p.x, o.y - p.y) < 16); if (T) return { why: 'tornado', x: T.x, y: T.y };
  const s = grid.storm; if (s && tick >= s.from && tick < s.until && m.bold < 0.62) return { why: 'tormenta', x: null };
  return null;
}
const REACH = { peligro: 13, grande: 24, grito: 14, tornado: 12, tormenta: 22 };
export function shelterScore(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), j = b.job, h = homeOf(w, e), n = w.get(e, 'Needs');
  if (h == null || w.has(e, 'Carcass')) return;
  const S = w.get(h, 'Structure'); if (S.kind !== 'hut' || homeUnsafe(w, grid, h)) return;      // en llamas: que valga escapar
  const m = mindOf(w, e), inside = j?.type === 'TakeCover' && b.inside;
  if (inside) {                                                           // ya está adentro: espera a que se calme, salvo que no dé más de hambre o sed
    if (n.hunger < 0.1 || (n.thirst ?? 1) < 0.1) return;
    const s = tick < j.until ? null : scare(ctx, e, b, m), q = at(w, h);
    // Pasado el susto espía por la puerta: si el animal no está cerca de la casa, o si solo oyó otro grito, sale a hacer lo suyo.
    if (tick < j.until || (s && (s.why === 'grito' ? tick < j.until + calmFor(w, e) : s.why !== 'peligro' || Math.hypot(s.x - q.x, s.y - q.y) < 7))) { o.TakeCover = 2.3; o.Flee = 0; o.Hide = 0; }
    return;
  }
  if (b.asleep || w.has(e, 'Soldier') || (o.FleeFire ?? 0) > 0 || tick < (b.shutAt ?? 0)) return;
  const s = scare(ctx, e, b, m); if (!s || (s.why === 'grito' && tick < (b.heardOut ?? 0))) return;   // el que ya se encerró por un grito y no pasó nada no se encierra por el siguiente
  const p = at(w, e), q = at(w, h), d = gap(p, q);
  if (d > REACH[s.why] + (m.nervous - 0.5) * 6) return;
  if (s.x != null && s.why !== 'tormenta' && Math.hypot(s.x - q.x, s.y - q.y) < Math.max(1.5, d * 0.9)) return;   // el peligro llega antes a la puerta: para ese lado no
  o.TakeCover = s.why === 'peligro' || s.why === 'grande' ? 2.2 - Math.max(0, m.bold - 0.7) : s.why === 'tornado' ? 2 : s.why === 'grito' ? 1.55 + m.nervous * 0.3 : 0.5 + (m.nervous - m.bold) * 0.5 + 0.25;
}
export const shelterWhy = (ctx, e) => scare(ctx, e, ctx.w.get(e, 'Brain'), mindOf(ctx.w, e))?.why ?? 'peligro';
export const calmFor = (w, e) => Math.round(TICKS_PER_DAY * (0.02 + 0.06 * mindOf(w, e).nervous));   // cuánto espera adentro después del último susto
export function shelterThought(w, e) {
  const j = w.get(e, 'Brain').job; if (j?.type !== 'TakeCover') return '';
  return !w.get(e, 'Brain').inside ? 'A casa, rápido, y cierro la puerta.' : { grande: 'La puerta, trabada. Que no entre, que no entre...', peligro: 'Acá adentro no me alcanza. Espero a que se vaya.', grito: 'Escuché el grito. Yo de acá no salgo hasta que se calme.', tornado: 'Que aguante el techo...', tormenta: 'Con estos rayos, mejor bajo techo.' }[j.why];
}
