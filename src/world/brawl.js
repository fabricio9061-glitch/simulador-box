// Peleas a golpes entre vecinos. Nadie las sortea: salen de algo que esa persona vivió y le quedó en la cabeza (b.hum.wrong).
// · robo: vio que le sacaban comida. · celos: vio a su pareja muy a gusto con otra persona, más de una vez. · golpe: le pegaron y no se lo olvida.
// · enojo: tiene cerca a alguien que no soporta y anda con los nervios de punta.
// Con eso decide si va a encararlo (rage): pesa lo que le hicieron, su estrés, su coraje, su carácter, lo que lo quiere y si el otro es más fuerte.
// Primero discuten. El otro puede disculparse; si no, se van a las manos hasta que uno afloja, o hasta que los separa alguien que los quiere bien.
// No se mata nadie. Quedan moretones (Bruise), rencor y, el que pegó, más tranquilo. Las tareas están en ai/jobs/brawl-jobs.js.
// No se pelea con chicos, embarazadas, enfermos ni malheridos, y tampoco con la pareja, los hijos, los padres o los hermanos.
import { forceOf } from './mettle.js?v=935';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { mindOf, tickNow } from '../ai/mind.js';
import { opinion, bond, foesOf, FRIEND } from './social.js';
import { nameOf } from './family.js';
import { temperOf } from './society.js?v=935';
import { force } from './claims.js?v=935';
import { struckBy } from './invaders.js?v=935';
import { GOOD_FOOD_LIST } from '../data/harvest.js';
import { calmOf, madOf } from './mad.js';
import { heat, keepK } from '../ai/own-way.js?v=935';

const TPD = TICKS_PER_DAY, BRUISE = 1.5 * TPD, KEEP = 3 * TPD;          // cuánto dura un moretón y cuánto dura la bronca, de media
const keep = (w, e) => KEEP * keepK(w, e);                                // a cada uno le dura distinto (ai/own-way.js)
export const humOf = b => (b.hum ??= { y: {} });
export const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export const gap = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 1e9; };
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
const awake = b => b && !b.asleep && !b.inside && !b.inTavern;
export const kin = (w, a, b) => {
  const f = w.get(a, 'Family'), g = w.get(b, 'Family');
  return f?.partner === b || g?.partner === a || g?.mother === a || g?.father === a || f?.mother === b || f?.father === b || (f?.mother != null && f.mother === g?.mother);
};
// ¿Está para pelear? (o para que lo encaren)
export function fit(w, o) {
  const h = w.get(o, 'Health'), b = w.get(o, 'Brain');
  return !!h && w.has(o, 'Person') && !w.has(o, 'Carcass') && awake(b) && lifeStage(w, o) !== 'young' && !w.has(o, 'Pregnancy') && !(w.get(o, 'Sick')?.severity > 0.2)
    && h.hp > h.max * 0.55 && !w.get(o, 'Mover')?.aloft && !w.get(o, 'Mood')?.break && !madOf(b, tickNow()) && !['FishBoat', 'WhaleHunt', 'Umiak', 'Flee', 'FleeFire', 'Evacuate', 'Rescue', 'Raid', 'March', 'Defend', 'Succor', 'Repel', 'Caravan'].includes(b.job?.type);
}

// Dos caracteres que chocan: dos mandones, uno de mecha corta, uno que no para con otro que se toma todo con calma. Se conocen en el trato: cada rato
// que pasan juntos se caen un poco peor, en vez de hacerse amigos (world/social.js). La familia se aguanta.
// Devuelve cuánto chocan (0: nada; casi nunca pasa de 0,5).
export function clash(w, a, b) {
  if (lifeStage(w, a) === 'young' || lifeStage(w, b) === 'young' || kin(w, a, b)) return 0;
  const p = mindOf(w, a), q = mindOf(w, b), hi = x => Math.max(0, x - 0.5);
  return Math.max(0, hi(p.bold) * hi(q.bold) * 7 + (hi(p.nervous) + hi(q.nervous)) * 0.8 + Math.abs(p.active - q.active) * 0.6 - (p.social + q.social - 1) * 0.3 - 0.36);
}

// ---- lo que le hicieron ----
// Se le junta si es la misma persona; si no, se queda con lo que más le duele.
export function wrong(w, e, who, why, tick, k) {
  const b = w.get(e, 'Brain'); if (!b || e === who) return;
  const H = humOf(b), X = H.wrong, old = X && tick - X.at < keep(w, e) ? X : null;
  if (old && old.who !== who && old.k > k) return;
  H.wrong = { who, why, at: tick, k: Math.round(Math.min(1, k + (old?.who === who ? old.k * 0.6 : 0)) * 100) / 100 };
}
// Celos: ve a su pareja charlando muy a gusto con alguien que podría gustarle.
function jealous(ctx, e, H) {
  const { w, tick, grid } = ctx, mate = w.get(e, 'Family')?.partner;
  if (mate == null || tick < (H.jealAt ?? 0) || gap(w, e, mate) > 8) return;
  const L = w.get(mate, 'Brain')?.job, o = L?.type === 'Leisure' && L.kind === 'chat' ? L.mate : null;
  if (o == null || o === e || !w.has(o, 'Health') || gap(w, mate, o) > 2.6 || lifeStage(w, o) === 'young' || kin(w, mate, o) || kin(w, e, o)) return;
  if (w.get(o, 'Sex')?.sex === w.get(mate, 'Sex')?.sex || opinion(w, mate, o) < FRIEND) return;
  H.jealAt = tick + 0.4 * TPD;
  const m = mindOf(w, e);
  if (m.nervous + (1 - m.social) * 0.4 < 0.62) return;                    // el que es seguro de sí mismo ni se fija
  wrong(w, e, o, 'celos', tick, 0.2 + m.nervous * 0.35); bond(w, e, o, -0.08, false); tally(grid, 'celos');
}
// Cuánta bronca le tiene ahora, contando lo que se juega. Arriba de 0,7 lo encara.
export function rage(w, e, o, k) {
  const m = mindOf(w, e), op = opinion(w, e, o), t = temperOf(w, e);
  return k + (w.get(e, 'Mood')?.stress ?? 0) * 0.45 + (m.bold - 0.5) * 0.8 + (t === 'tirano' ? 0.15 : t === 'generoso' ? -0.2 : 0)
    - Math.max(0, op) * 0.6 + Math.max(0, -op) * 0.35 - Math.max(0, force(w, o) - force(w, e)) * 0.5 - (lifeStage(w, e) === 'old' ? 0.2 : 0) + heat(w, e);
}
// Con quién se quiere pelear ahora: { who, why } o null.
export function beef(ctx, e) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), H = humOf(b);
  jealous(ctx, e, H);
  if (H.wrong && (tick - H.wrong.at > keep(w, e) || !w.has(H.wrong.who, 'Health'))) H.wrong = null;
  if (tick < (H.calmAt ?? 0) || calmOf(b, tick) || !fit(w, e)) return null;
  const ok = (o, far) => fit(w, o) && !kin(w, e, o) && gap(w, e, o) < far && tick >= (w.get(o, 'Brain').hum?.calmAt ?? 0);
  const X = H.wrong;
  if (X && ok(X.who, X.why === 'robo' ? 16 : 11) && rage(w, e, X.who, X.k * (1 - (tick - X.at) / keep(w, e) * 0.5)) > 0.7) return { who: X.who, why: X.why };
  if ((w.get(e, 'Mood')?.stress ?? 0) > 0.15) for (const o of foesOf(w, e)) if (ok(o, 5) && rage(w, e, o, 0.38) > 0.6) return { who: o, why: 'enojo' };
  return null;
}

// ---- las ganas ---- (desde ai/human-mind.js)
export function brawlScores(ctx, e, o, job) {
  const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), H = humOf(b);
  if (b.retreat) o.Retreat = tick < b.retreat.until ? 2.4 : 0;            // le están pegando y no se anima: se aleja corriendo
  if (job === 'Brawl') { o.Brawl = 1.7; return; }
  if (b.brawl && tick > b.brawl.until) b.brawl = null;
  if (b.brawl) { o.Brawl = 1.7; return; }                                 // lo encararon, o ya se decidió
  if (job === 'PartFight') { o.PartFight = 1.5; return; }
  if (job === 'Filch') { o.Filch = 1.3; return; }
  if (tick < (H.beefAt ?? 0)) return;
  H.beefAt = tick + 20 + e % 7;
  const X = beef(ctx, e);
  if (X) { b.brawl = { ...X, lead: true, until: tick + 30 }; o.Brawl = 1.05; return; }
  if (toPart(ctx, e)) { o.PartFight = 1.5; return; }
  if (w.get(e, 'Needs').hunger < 0.35 && filchFrom(ctx, e) != null) o.Filch = w.get(e, 'Needs').hunger < 0.2 ? 1.5 : 1.26;   // ya desesperado, ni se fija si hay bayas cerca
}
// Alguien que los quiere bien (o que manda, o que no aguanta ver una pelea) va a separarlos.
export function toPart(ctx, e) {
  const { w, grid, tick } = ctx, L = grid.brawls; if (!L?.length) return null;
  grid.brawls = L.filter(f => tick < f.until);
  if (!fit(w, e)) return null;
  const m = mindOf(w, e);
  for (const f of grid.brawls) {
    if (f.by != null || f.a === e || f.b === e || !f.blows || gap(w, e, f.a) > 10 || !w.has(f.a, 'Health') || !w.has(f.b, 'Health')) continue;
    const near = o => (kin(w, e, o) ? 0.8 : 0) + opinion(w, e, o);
    if ((!f.mad && near(f.a) < -0.3) || near(f.b) < -0.3) continue;                    // a ese que lo separe otro
    if (w.has(e, 'Leader') || Math.max(near(f.a), near(f.b)) + (m.social - 0.5) + (m.bold - 0.5) * 0.6 > (f.mad ? 0.2 : 0.42)) return f;
  }
  return null;
}

// ---- robar comida ----
// Sin nada para comer, el que se anima le saca a un vecino lo que lleva encima. Nunca a los suyos ni a un amigo: a esos les pediría.
export const FOOD = ['bread', 'meat', 'fish', 'berries', 'egg', 'milk', 'honey', ...GOOD_FOOD_LIST];
export const foodOn = (w, o) => { const inv = w.get(o, 'Inventory'); return inv ? FOOD.find(k => countOf(inv, k) > 0) ?? null : null; };
export function filchFrom(ctx, e) {
  const { w, tick } = ctx, H = humOf(w.get(e, 'Brain')), n = w.get(e, 'Needs').hunger;
  if (tick < (H.filchAt ?? 0) || foodOn(w, e) || lifeStage(w, e) === 'young') return null;
  const st = w.get(e, 'Home')?.storage; if (st != null && w.has(st, 'Inventory') && foodOn(w, st)) return null;
  const nerve = mindOf(w, e).bold * 0.5 + (0.35 - n) * 1.6 + (temperOf(w, e) === 'tirano' ? 0.12 : temperOf(w, e) === 'generoso' ? -0.15 : 0);
  let best = null, bd = 14;
  for (const o of w.query('Person', 'Health', 'Inventory')) {
    if (o === e || lifeStage(w, o) === 'young' || kin(w, e, o) || opinion(w, e, o) > 0.3 || !foodOn(w, o)) continue;
    const b = w.get(o, 'Brain'); if (!b || b.inside || b.inTavern || nerve - Math.min(0, opinion(w, e, o)) * 0.3 < 0.5) continue;
    const d = gap(w, e, o); if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// ---- golpes ----
// Le pega: daño que no baja de `floor` de su vida, y un moretón que se ve en la cara unos días.
export function blow(w, e, o, tick, k, floor = 0.3) {
  const h = w.get(o, 'Health'), was = h.hp;
  h.hp = Math.min(h.hp, Math.max(h.max * floor, h.hp - h.max * k * forceOf(w, e))); h.cause = 'pelea';
  w.add(o, 'Bruise', { until: tick + BRUISE, by: e, at: tick }); struckBy(w, e, o, tick);
  const b = w.get(o, 'Brain'); if (b?.asleep && !b.inside) { b.asleep = false; b.nextThink = tick; }   // nadie sigue durmiendo mientras le pegan; no se vuelve a acostar enseguida (ai/bedtime.js)
  return (was - h.hp) / h.max;
}
// Alguien fuera de sí le pega a otro (Breakdown): queda anotado para que lo vayan a agarrar.
export function rampage(grid, e, o, tick) {
  const L = (grid.brawls ??= []), f = L.find(x => x.mad && x.a === e);
  if (f) { f.b = o; f.blows++; f.until = tick + 200; } else L.push({ a: e, b: o, until: tick + 200, blows: 1, by: null, mad: true });
}
// El gesto (render/entity-render.js lo lee): cuándo tiró la piña.
export const swing = (w, e, tick) => { const b = w.get(e, 'Brain'); if (b) b.swing = tick; };
export const SWING = 9;                                                  // cuánto dura, en ticks; pega en la mitad
// En una crisis de furia agarra lo que tenga en la mano: con cuchillo o lanza lastima más (y sigue sin matar).
export const rageArm = (w, e) => (w.get(e, 'Knife')?.uses > 0 || w.get(e, 'Spear')?.uses > 0);

export function bruiseSystem(w, grid, tick) {
  if (tick % 60) return;
  for (const e of [...w.query('Bruise')]) if (tick > w.get(e, 'Bruise').until) w.remove(e, 'Bruise');
}

// ---- en palabras ----
const G = (w, o, m, f) => (w.get(o, 'Sex')?.sex === 'F' ? f : m);
export const WHY = { robo: 'por comida robada', celos: 'por celos', golpe: 'por una pelea vieja', enojo: 'porque no se soportan', fama: 'para ver quién es más', fe: 'por el altar que volteó', cuerno: 'por el unicornio', cuerpo: 'por lo que hizo con un muerto', muerte: 'por una muerte', voz: 'sin que nadie entienda por qué' };
export function brawlThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, H = b.hum, who = o => (w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'alguien');
  if (j?.type === 'Brawl') {
    if (j.phase === 'off') return `Ya está, ya está... me voy.`;
    if (j.phase === 'fight') return j.lead ? '¡Te lo buscaste!' : '¡Conmigo no te metas!';
    if (!j.lead) return `¿Qué le pasa a ${who(j.foe)}? A mí no me grita.`;
    return { robo: `${who(j.foe)} me sacó la comida. Me va a escuchar.`, celos: `¿Qué tanto se ríe ${who(j.foe)} con mi pareja?`, golpe: `${who(j.foe)} me pegó la otra vez. No me lo olvido.`, fama: `¿Tanto hablan de ${who(j.foe)}? A ver si es para tanto.`, fe: `${who(j.foe)} volteó nuestro altar. Eso no se hace.`, cuerno: `${who(j.foe)} quiere matar al unicornio. Sobre mi cadáver.`, voz: `${who(j.foe)} se ríe de mí. Lo escuché. Lo escuché.` }[j.why] ?? `No soporto más a ${who(j.foe)}.`;
  }
  if (j?.type === 'PartFight') return '¡Basta los dos! Se van a lastimar.';
  if (j?.type === 'Filch') return `Me muero de hambre y ${who(j.to)} tiene comida. Que no me vea...`;
  if (H?.wrong && tick - H.wrong.at < 0.5 * TPD) return { robo: `${who(H.wrong.who)} me robó comida. Que ni se me acerque.`, celos: `No me gusta cómo se miran mi pareja y ${who(H.wrong.who)}.`, golpe: `Todavía me duele. ${who(H.wrong.who)} me las va a pagar.`, fama: `Yo le gano a ${who(H.wrong.who)}. Un día de estos lo pruebo.`, fe: `${who(H.wrong.who)} volteó nuestro altar. No me lo olvido.`, cuerno: `${who(H.wrong.who)} quiso matar al unicornio. ¿Quién hace algo así?` }[H.wrong.why] ?? '';
  if (w.has(e, 'Bruise') && tick - w.get(e, 'Bruise').at < 0.3 * TPD) return 'Me arde toda la cara.';
  return '';
}
export function brawlText(w, e, tick) {
  const H = w.get(e, 'Brain')?.hum, F = H?.fight, out = [];
  if (F && tick - F.at < 6 * TPD && w.has(F.who, 'Person')) out.push(`Se peleó a golpes con ${nameOf(w, F.who)} ${WHY[F.why] ?? ''}: ${{ won: G(w, F.who, 'el otro aflojó', 'la otra aflojó'), lost: 'tuvo que aflojar', parted: 'los separaron' }[F.end]}.`);
  if (H?.wrong && tick - H.wrong.at < keep(w, e) && w.has(H.wrong.who, 'Person')) out.push(`Le tiene bronca a ${nameOf(w, H.wrong.who)}${{ robo: ' porque le sacó comida', celos: ': son celos', golpe: ' porque le pegó', fama: ': le envidia la fama', fe: ' porque volteó su altar', cuerno: ' porque quiso matar al unicornio' }[H.wrong.why] ?? ''}.`);
  return out.join(' ');
}
