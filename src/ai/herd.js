// La vida en grupo y el clima en el cuerpo, como en los animales de verdad:
// · Jerarquía y líder: en cada manada hay un orden. Manda el más grande, fuerte y valiente; en las manadas de vacas,
//   ovejas, cabras, ciervos y chanchos pesa también la edad: la que guía es la hembra vieja que sabe dónde hay pasto y
//   agua (la matriarca). En la bandada de gallinas manda el gallo; en la manada de lobos, la pareja que cría. La manada
//   pasea detrás de su líder; los de más rango comen primero y los de abajo les dejan el mejor pasto. El macho joven de
//   abajo de todo se termina yendo a buscar su lugar (como los ciervos jóvenes, que dejan el grupo donde nacieron).
// · Caza en equipo (lobos): el que sale a cazar arrastra a los de su manada que andan cerca. Uno corre detrás de la presa y
//   los otros se abren por los costados para cortarle el paso. Como en Yellowstone, hasta cuatro lobos ayudan de verdad;
//   los que sobran se quedan atrás, esperando, para que no los pateen (MacNulty y otros, 2012).
// · Elegir pareja: la hembra elige. No acepta a un macho enfermo, muy rengo o mucho peor que otro que tiene a la vista
//   (el más grande, sano, el que ganó las peleas de celo). Y no se cruzan parientes cercanos (madre, padre, hermanos):
//   se reconocen.
// · Frío y calor: al mediodía de un día de calor todos buscan sombra; los lobos, los zorros y los osos jadean con la boca abierta;
//   el jabalí y el chancho, que no transpiran, se revuelcan en el barro de la orilla (y el barro además les saca los
//   bichos). En la tierra nevada los de manada duermen apiñados (gastan menos) y el que queda solo con la nieve tiembla.
import { friends, kithText } from './kith.js';
import { forceOf } from '../world/mettle.js?v=947';
import { luckOf, times } from '../world/luck.js';
import { dislike } from '../world/habitat.js';
import { hotNow } from '../world/climate.js';
import { HARDY, coldFor } from '../world/frost.js';
import { blazing } from '../world/desert.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, strength } from './mind.js';
import { opinion } from '../world/social.js';
import { senescence, vitalOf } from './vitality.js';
import { ethologyText } from './ethology.js';
import { meerkatText } from './meerkats.js';
import { lionText } from './lions.js?v=947';
import { gorillaText } from './gorillas.js?v=947';
import { colosoText } from './coloso.js?v=947';
import { atomoText } from './atomo.js?v=947';
import { sobekText } from './sobek.js?v=947';
import { lobizonText } from './lobizon.js?v=947';
import { socavonText } from './socavon.js?v=947';
import { enconoText } from './encono.js?v=947';
import { raigonText } from './raigon.js?v=947';
import { amasijoText } from './amasijo.js?v=947';
import { engendroText } from './engendro.js?v=947';
import { aracneText } from './aracne.js?v=947';
import { unicornText } from './unicorn.js?v=947';
import { bigfootText } from './bigfoot.js?v=947';
import { foreign, prideOf } from './pride.js';
import { encounter, view, standing, metRecently, winsText } from './rank.js';
import { kinds } from '../core/kinds.js';
import { kindred } from '../data/cerdoli.js';
import { soloWish, LONER, temperText } from './temper.js';

const MATRIARCH = new Set(['meerkat', 'elephant', 'cow', 'sheep', 'goat', 'deer', 'pig', 'cerdoli', 'boar']);   // guía la hembra vieja
const groupy = sp => !!(sp.herd || sp.pack);
const sameKind = (w, a, b) => kindred(w.get(a, 'Species').id, w.get(b, 'Species').id);

// ---- jerarquía (sale de la memoria de cada uno: ai/rank.js) ----
// Fuerza para medirse: tamaño, salud, que no esté rengo ni enfermo ni gastado. En vacas, ovejas, cabras, ciervos y
// chanchos pesa la edad (en las vacas de verdad, más que el peso); el gallo es mucho más fuerte que las gallinas.
export function rankOf(w, e) {
  if (!w.has(e, 'Age') || lifeStage(w, e) === 'young') return 0;
  const id = w.get(e, 'Species').id, g = w.get(e, 'Genes'), h = w.get(e, 'Health'), a = w.get(e, 'Age'), v = vitalOf(w, e);
  const male = w.get(e, 'Sex')?.sex === 'M', sen = senescence(w, e);
  let r = (g?.size ?? 1) * forceOf(w, e) * (0.6 + 0.4 * h.hp / h.max) * (1 - 0.5 * sen) * (1 - 0.45 * (v?.injury?.sev ?? 0)) * (1 - 0.35 * (v?.ill?.sev ?? 0));
  if (MATRIARCH.has(id)) r *= 1 + 0.8 * Math.min(1, a.ticks / a.max / 0.6);
  if (id === 'chicken' && male) r *= 1.6;
  if (male && (id === 'deer' || id === 'moose' || id === 'unicorn' || id === 'goat' || id === 'boar' || id === 'cerdoli' || id === 'elephant')) r *= 1.25;
  if (male && id === 'gorilla') r *= 1.8;                                 // pesa el doble que ella   // astas, cuernos y colmillos
  return r;
}
// Cuánto sabe del lugar: las aguadas y los pastos que recuerda (cada uno, lo que vivió; los viejos, más y más lejos).
const knows = (b, tick) => { let k = 0; for (const kind of ['water', 'food']) for (const m of b?.mem?.[kind] ?? []) k += strength(m, kind, tick) * (kind === 'water' ? 1.5 : 1); return k; };
const ME = (w, e) => ({ h: w.get(e, 'Brain'), key: e, rhp: rankOf(w, e), bold: mindOf(w, e).bold, submits: false });
const isParent = (w, kid, p) => { const f = w.get(kid, 'Family'); return !!f && (f.mother === p || f.father === p); };
// Los suyos a menos de r casillas (adultos y crías), sin los del corral.
export function groupOf(w, e, r = 10) {
  const p = w.get(e, 'Position'), id = w.get(e, 'Species').id, out = [];
  for (const o of kinds(w, 'kin:' + id, k => kindred(k, id), 'Position', 'Brain')) {
    if (o === e || w.has(o, 'Person') || w.get(o, 'Livestock')?.penned || foreign(w, e, o)) continue;   // el león de otra manada no es de los suyos
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) <= r && Math.abs(q.y - p.y) <= r) out.push(o);
  }
  return out;
}
// Dos del mismo grupo se cruzan comiendo o en el mismo lugar: cada uno decide si cede o se mide (ai/rank.js).
// Cada 20 ticks, de a pares. Devuelve una noticia si el de abajo le ganó el lugar al que mandaba.
const STYLE = { gorilla: '¡Uogh!', lion: '¡Rroaar!', meerkat: '¡Empujón!', chicken: '¡Pic!', cow: '¡Cabezazo!', elephant: '¡Empujón!', goat: '¡Topetazo!', sheep: '¡Topetazo!', deer: '¡Choque de astas!', moose: '¡Choque de astas!', unicorn: '¡Choque de cuernos!', boar: '¡Empujón!', pig: '¡Empujón!', cerdoli: '¡Empujón!', wolf: '¡Grrr!', rabbit: '¡Pum!', mouse: '¡Iii!' };
const BUSY = new Set(['Graze', 'Root', 'EatBerries', 'Drink', 'Loaf', 'Wander', 'Regroup']);
export function rankSystem(w, tick, floatText) {
  if (tick % 20 !== 7) return null;
  w.tickNow = tick;
  const by = new Map();
  for (const e of w.query('Species', 'Position', 'Brain')) {
    if (w.has(e, 'Person') || w.get(e, 'Livestock')?.penned) continue;
    const sp = SPECIES[w.get(e, 'Species').id];
    const job = w.get(e, 'Brain').job;                                   // comiendo, tomando, a la sombra, o en el animal cazado
    if (!groupy(sp) || w.get(e, 'Brain').asleep || !(BUSY.has(job?.type) || job?.type === 'Shelter' || (job?.type === 'Hunt' && job.target != null && w.has(job.target, 'Carcass')))) continue;
    const id = w.get(e, 'Species').id;
    if (!by.has(id)) by.set(id, []);
    by.get(id).push(e);
  }
  let news = null;
  for (const [id, list] of by) for (let i = 0; i < list.length; i++) {
    const a = list[i], pa = w.get(a, 'Position'), ba = w.get(a, 'Brain');
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j], pb = w.get(b, 'Position');
      if (Math.abs(pa.x - pb.x) > 1.3 || Math.abs(pa.y - pb.y) > 1.3) continue;
      if (metRecently(ba.dom, b, tick) || foreign(w, a, b) || friends(w, a, b, tick)) continue;   // dos amigos no se miden (ai/kith.js)
      const A = ME(w, a), B = ME(w, b), ya = lifeStage(w, a) === 'young', yb = lifeStage(w, b) === 'young';
      A.submits = ya || (id === 'wolf' && isParent(w, a, b)); B.submits = yb || (id === 'wolf' && isParent(w, b, a));
      if (ya && yb) continue;
      const r = encounter(A, B, tick, a * 31 + b);
      if (!r) continue;
      const L = w.get(r.lose.key, 'Brain');
      L.yieldFrom = { e: r.win.key, until: tick + 120, hit: r.kind === 'pelea' ? tick : 0 };                // se aparta de ese
      if (r.kind === 'pelea') {
        const q = w.get(r.win.key, 'Position'); floatText?.(q.x, q.y - 1.1, STYLE[id] ?? '¡Ey!', '#f0d080');
        const v = w.get(r.lose.key, 'Vital'); if (v) { v.stress = Math.min(1, v.stress + 0.15); v.why = 'perdió una pelea con uno de los suyos'; }
        if (r.upset && L.lead?.place === 1) news ??= `En una manada de ${SPECIES[id].name.toLowerCase()}s, uno de abajo le ganó el lugar al que mandaba`;
      }
      break;
    }
  }
  return news;
}
// A quién sigue: lo decide cada uno con lo que sabe de los suyos (ver ai/rank.js). null: a nadie en especial.
function trust(w, e, o, id, tick, me) {
  const v = view(w.get(e, 'Brain').dom, o, tick), ao = w.get(o, 'Age'), old = ao ? ao.ticks / ao.max : 0;
  if (id === 'wolf') return isParent(w, e, o) ? 3 : v < -0.1 ? 1 - v : 0;      // a sus padres (la manada es su familia)
  if (MATRIARCH.has(id)) {                                                // a la que sabe más que él (aguadas y pastos que él no conoce)
    const extra = knows(w.get(o, 'Brain'), tick) - knows(w.get(e, 'Brain'), tick);
    if (extra <= 0.3 || old <= me) return 0;                             // si sabe lo mismo que ella, no la necesita
    return extra * (w.get(e, 'Brain').water ? 1 : 2) + old + (v < 0 ? -v * 0.3 : 0);   // sin aguada propia (o se le secó), la sigue más
  }
  if (id === 'gorilla') return w.get(o, 'Sex')?.sex === 'M' && (w.get(e, 'Sex')?.sex === 'F' || old > me) ? 2 + old : 0;   // todos, al lomo plateado
  if (id === 'chicken') return w.get(o, 'Sex')?.sex === 'M' && w.get(e, 'Sex')?.sex === 'F' ? 2 : v < -0.1 ? -v : 0;   // la gallina, al gallo
  return v < -0.1 ? -v : 0;                                              // al que le gana
}
export function leaderOf(w, e, tick) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id], b = w.get(e, 'Brain');
  if (!groupy(sp) || w.has(e, 'Livestock') || !b) return null;
  if (b.lead && tick < b.lead.until) return b.lead.e != null && w.has(b.lead.e, 'Brain') ? b.lead.e : null;
  const grp = groupOf(w, e, 12).filter(o => lifeStage(w, o) !== 'young'), a = w.get(e, 'Age'), me = a ? a.ticks / a.max : 0;
  let best = null, bt = 0;
  if (id !== 'deer') for (const o of grp) { if (id === 'elephant' && w.get(o, 'Sex')?.sex === 'M') continue; const t = trust(w, e, o, id, tick, me); if (t > bt) { bt = t; best = o; } }   // los ciervos no siguen a nadie: se mueve el grupo
  const s = standing(b, grp, tick);
  b.lead = { e: best, until: tick + 300, n: grp.length + 1, place: s.place, s };
  return best;
}
export function rankText(w, e, tick) {
  const sp = SPECIES[w.get(e, 'Species').id];
  if (!groupy(sp) || w.has(e, 'Livestock') || lifeStage(w, e) === 'young') return '';
  leaderOf(w, e, tick);
  const L = w.get(e, 'Brain').lead, fem = w.get(e, 'Sex')?.sex === 'F', id = w.get(e, 'Species').id;
  if (!L || L.n < 2) return '';
  const flock = id === 'gorilla' ? 'la familia' : sp.roosts || sp.eggs ? 'la bandada' : 'la manada', who = L.e != null ? (w.get(L.e, 'Sex')?.sex === 'F' ? 'a una hembra' : 'a un macho') : '';
  const knows = L.s?.known ? `${L.n - 1 === 1 ? 'Con el único que tiene cerca' : `De los ${L.n - 1} que tiene cerca`}: ${winsText(L.s, fem)}` : 'Todavía no se midió con los de su grupo';
  const top = L.s?.known >= 2 && L.s.above === 0;
  const follows = id === 'deer' ? 'Los ciervos no tienen jefe: se mueven cuando la mayoría del grupo se pone en marcha.'
    : L.e != null ? (id === 'wolf' && isParent(w, e, L.e) ? `Sigue a ${w.get(L.e, 'Sex')?.sex === 'F' ? 'su madre' : 'su padre'}: la manada es su familia.`
      : id === 'gorilla' ? 'Sigue al macho de lomo plateado.' : MATRIARCH.has(id) ? (w.get(L.e, 'Sex')?.sex === 'F' ? `Sigue a una más vieja que conoce aguadas y pastos que ${fem ? 'ella' : 'él'} no.` : `Sigue a uno más viejo que conoce aguadas y pastos que ${fem ? 'ella' : 'él'} no.`) : `Sigue ${who} que le gana.`)
    : top ? `Nadie de ${flock} le gana: ${fem ? 'ella' : 'él'} va adelante y los otros le dejan el mejor lugar.` : 'No sigue a nadie en especial.';
  return `${knows}. ${follows}`;
}
// Para la ficha: su lugar en la manada, y cómo le fue buscando pareja.
export function socialText(w, e, tick) {
  const b = w.get(e, 'Brain'), out = [], r = rankText(w, e, tick), et = [ethologyText(w, e, tick), meerkatText(w, e), lionText(w, e, tick), gorillaText(w, e, tick), colosoText(w, e, tick), atomoText(w, e), sobekText(w, e), lobizonText(w, e), engendroText(w, e), raigonText(w, e), amasijoText(w, e), enconoText(w, e), socavonText(w, e), aracneText(w, e), bigfootText(w, e), unicornText(w, e)].filter(Boolean).join(' ');
  if (r) out.push(r);
  if (et) out.push(et);
  const kt = kithText(w, e, tick); if (kt) out.push(kt);
  const tp = temperText(w, e, tick); if (tp) out.push(`${tp}.`);
  if (b?.rutWins) out.push(`Ganó ${b.rutWins === 1 ? 'una pelea' : b.rutWins + ' peleas'} por las hembras.`);
  if (b?.rejected && tick - b.rejected.at < TICKS_PER_DAY * 2)
    out.push(b.rejected.why === 'pariente' ? 'Hace poco una hembra lo rechazó: era de su familia, y no se cruzan entre parientes.'
      : b.rejected.why === 'ajeno' ? w.get(e, 'Species').id === 'gorilla' ? 'Hace poco una hembra lo rechazó: es de otra familia.' : 'Hace poco una leona lo rechazó: no es de su manada.'
      : b.rejected.why === 'flojo' ? 'Hace poco una hembra lo rechazó: lo vio flaco o débil, y busca uno más fuerte.' : 'Hace poco una hembra lo rechazó.');
  return out.join(' ');
}
// Adónde pasea el que sigue a alguien: cerca de él, del lado de atrás. null si no sigue a nadie.
export function followSpot(w, e, tick, rng) {
  const l = leaderOf(w, e, tick);
  if (l == null || soloWish(w, e) >= LONER) return null;
  const q = w.get(l, 'Position');
  return [Math.round(q.x + (rng() - 0.5) * 5), Math.round(q.y + (rng() - 0.5) * 5)];
}
// Los que recuerda que le ganan y están comiendo cerca: a esos les cede el lugar (yieldAt: cuánto le pesa comer ahí).
export function yielders(w, e) {
  const sp = SPECIES[w.get(e, 'Species').id];
  if (!groupy(sp) || w.has(e, 'Livestock')) return [];
  const b = w.get(e, 'Brain'), tick = w.tickNow ?? b.yieldFrom?.until ?? 0, out = [];
  for (const o of groupOf(w, e, 20)) {
    const j = w.get(o, 'Brain').job?.type;
    if ((j === 'Graze' || j === 'Root' || j === 'EatBerries') && (view(b.dom, o, tick) < -0.15 || (b.yieldFrom?.e === o && tick < b.yieldFrom.until))) out.push(w.get(o, 'Position'));
  }
  return out;
}
export function yieldAt(list, tx, ty) {
  let c = 0;
  for (const q of list) { const d = Math.hypot(q.x - tx - 0.5, q.y - ty - 0.5); if (d < 1.8) c += (1.8 - d) * 0.25; }
  return c;
}
// Irse del grupo, decidido por lo que vivió: el macho joven de manada que pierde con casi todos se va a buscar su lugar
// (como los ciervos jóvenes); el lobo joven, macho o hembra, deja la manada de sus padres para formar la suya (los lobos
// se van entre el año y los tres años).
export function disperseSpot(ctx, e, x, y) {
  const { w, tick, grid, rng } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, sp = SPECIES[id], a = w.get(e, 'Age');
  if (b.left || w.has(e, 'Livestock') || lifeStage(w, e) !== 'adult' || a.ticks > sp.adultDays * TICKS_PER_DAY * 2.5) return null;
  leaderOf(w, e, tick); const mi = mindOf(w, e), itch = 0.4 + 0.8 * mi.curious + 0.6 * mi.bold - 0.6 * mi.social + 0.3 * mi.active;   // al curioso y valiente le tira irse; al apegado, quedarse
  const L = b.lead;
  if (id === 'lion' || id === 'gorilla') return null;                                         // el león se va de otra manera, con sus hermanos (ai/lions.js), y el gorila también (ai/gorillas.js)
  if (id === 'meerkat') { if (w.get(e, 'Sex')?.sex !== 'M' || rng() > 0.04 * itch) return null; b.warren = null; }   // el macho grande se va a buscar otro grupo, donde no sean todos sus parientes
  else if (id === 'elephant') { if (w.get(e, 'Sex')?.sex !== 'M' || rng() > 0.08 * itch) return null; }   // el macho siempre se va al hacerse grande; las hembras se quedan con la madre toda la vida
  else if (sp.pack) { if (!L || L.e == null || !isParent(w, e, L.e) || rng() > 0.04 * itch) return null; }
  else {
    if (!sp.herd || w.get(e, 'Sex')?.sex !== 'M' || !L?.s || L.s.above < 2 || L.s.below > 0 || rng() > 0.15 * itch) return null;   // pierde con todos y no le gana a nadie
  }
  b.left = tick;
  for (let k = 0; k < 8; k++) {
    const t = grid.nearbyTile(rng, x, y, sp.pack ? 40 : 26);
    if (t && Math.hypot(t[0] - x, t[1] - y) > 14 && dislike(grid, id, x, y, t[0], t[1]) < 0.15) { b.home = t; return t; }
  }
  return null;
}

// ---- pareja ----
// ¿Son parientes cercanos? (madre, padre, hijos, hermanos)
export function kin(w, a, b) {
  const A = w.get(a, 'Family'), B = w.get(b, 'Family');
  if (!A || !B) return false;
  if (A.mother === b || B.mother === a || A.father === b || B.father === a) return true;
  return (A.mother != null && A.mother === B.mother) || (A.father != null && A.father === B.father);
}
// Lo que la hembra ve en un macho: tamaño, salud, que no esté enfermo ni rengo ni gastado, y si ganó peleas de celo.
export function quality(w, m, tick) {
  const g = w.get(m, 'Genes'), h = w.get(m, 'Health'), v = vitalOf(w, m), b = w.get(m, 'Brain');
  return (g?.size ?? 1) * (0.5 + 0.5 * forceOf(w, m)) * (0.5 + 0.5 * h.hp / h.max) * (1 - 0.6 * (v?.ill?.sev ?? 0)) * (1 - 0.5 * (v?.injury?.sev ?? 0)) * (1 - 0.4 * senescence(w, m))
    * times(luckOf(w, m), 1.2, 0.8) * (b?.rutWonAt != null && tick - b.rutWonAt < 3 * TICKS_PER_DAY ? 1.3 : 1);
}
// ¿Lo acepta ella? Devuelve null si sí, o el porqué si no.
export function refuses(w, f, m, tick) {
  if (kin(w, f, m)) return 'pariente';
  if (prideOf(w, f) != null && foreign(w, f, m)) return 'ajeno';
  const fid = w.get(f, 'Species').id, cross = w.get(m, 'Species').id !== fid;
  const v = vitalOf(w, m);
  if ((v?.ill?.sev ?? 0) > 0.3 || (v?.injury?.sev ?? 0) > 0.5) return 'flojo';
  const sp = SPECIES[w.get(f, 'Species').id], p = w.get(f, 'Position'), mine = quality(w, m, tick);
  for (const o of w.query('Species', 'Position', 'Sex', 'Health')) {     // otro macho mucho mejor, a la vista y libre
    if (o === m || o === f || !sameKind(w, f, o) || w.get(o, 'Sex').sex !== 'M' || w.has(o, 'Person') || lifeStage(w, o) !== 'adult' || kin(w, f, o) || foreign(w, f, o)) continue;
    const q = w.get(o, 'Position');
    if (Math.hypot(q.x - p.x, q.y - p.y) > sp.sight) continue;
    if (cross && w.get(o, 'Species').id === fid) return 'otro';          // teniendo cerca un macho de los suyos, no quiere a uno de otra clase
    if (quality(w, o, tick) > mine * 1.25 && (w.get(o, 'Brain')?.beatenUntil ?? 0) <= tick) return 'otro';
  }
  return null;
}

// ---- caza en equipo ----
const PACK_HELP = 4;
// El lobo que sale a cazar llama a los de su manada que andan cerca, despiertos y sin estar comiendo.
export function recruit(ctx, e, t) {
  const { w, tick } = ctx, sp = SPECIES[w.get(e, 'Species').id];
  if (!sp.pack || t == null || w.has(t, 'Carcass')) return 0;
  const lion = w.get(e, 'Species').id === 'lion'; let n = 0;
  if (lion && (SPECIES[w.get(t, 'Species').id].meat ?? 0) < 10) return 0;   // por un conejo no llama a nadie
  for (const o of groupOf(w, e, lion ? 15 : 10)) {
    const b = w.get(o, 'Brain'), nd = w.get(o, 'Needs');
    if (b.asleep || lifeStage(w, o) === 'young' || b.job?.type === 'Hunt' || (nd?.hunger ?? 0) > 0.92 || (vitalOf(w, o)?.injury?.sev ?? 0) > 0.4) continue;
    const m = mindOf(w, o), want = (1 - (nd?.hunger ?? 0.5)) * 0.7 + m.bold * 0.25 + m.social * 0.25 - m.nervous * 0.15 + (isParent(w, o, e) || isParent(w, e, o) ? 0.15 : 0) + 0.2 * opinion(w, o, e) - (1 - (nd?.sleep ?? 1)) * 0.25;
    if (want < 0.3) continue;                                            // no va: está lleno, cansado o no le interesa. Los lobos de verdad también se guardan (pubs.usgs.gov/publication/70037814)
    b.packHunt = { t, by: e, until: tick + 500, want: Math.min(1, want) };
    n++;
  }
  return n;
}
// Cuántos de su manada persiguen esa presa ahora (y en qué lugar llegó él).
export function huntersOn(w, e, t) {
  let n = 0, before = 0;
  for (const o of w.query('Brain', 'Species')) {
    const j = w.get(o, 'Brain').job;
    if (j?.type === 'Hunt' && j.target === t && sameKind(w, e, o) && !foreign(w, e, o)) { n++; if (o < e) before++; }
  }
  return { n, before };
}
// El lobo que flanquea: apunta a un costado de la presa, un poco por delante de hacia donde corre.
export function flankTarget(w, e, t, side) {
  const q = w.get(t, 'Position'), m = w.get(t, 'Mover'), p = w.get(e, 'Position');
  let hx = m?.vx ?? 0, hy = m?.vy ?? 0, hl = Math.hypot(hx, hy);
  if (hl < 0.01) { hx = q.x - p.x; hy = q.y - p.y; hl = Math.hypot(hx, hy) || 1; }
  hx /= hl; hy /= hl;
  return [Math.round(q.x + hx * 2.5 - hy * 3 * side), Math.round(q.y + hy * 2.5 + hx * 3 * side)];
}
export { PACK_HELP };

// ---- frío y calor ----
const PANTS = new Set(['cow', 'sheep', 'goat', 'deer', 'moose', 'unicorn', 'ratel', 'lobizon']);   // estos, solo cuando la pasan mal de verdad
const PANT = new Set(['lion', 'dog', 'wolf', 'fox', 'bear', 'boar', 'pig', 'cerdoli', 'chicken']);
// ¿Jadea? Con calor y al sol (o después de correr con calor). Para dibujar.
export function panting(w, e, grid, hour) {
  const id = w.get(e, 'Species').id, c = w.get(e, 'Brain')?.cal ?? 0;
  if (c > 0.22 && (PANT.has(id) || PANTS.has(id)) && !w.get(e, 'Brain').mad?.z) return true;
  const at = w.get(e, 'Position');
  if (!(hotNow(grid, hour) || blazing(grid, at.x, at.y, hour)) || !PANT.has(w.get(e, 'Species').id)) return false;
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  if (b?.mudUntil > (grid.tickNow ?? 0)) return false;
  const i = Math.floor(p.y) * grid.w + Math.floor(p.x);
  return !(grid.tree?.[i] || grid.bush?.[i]) || w.get(e, 'Mover')?.run;
}
// Dónde dormir apiñado: al lado de uno de los suyos que ya duerme (o va a dormir), en la tierra nevada.
export function huddleSpot(w, e, grid) {
  const sp = SPECIES[w.get(e, 'Species').id];
  if (!groupy(sp) || !(coldFor(w, grid, e) || w.get(e, 'Brain').cal < -0.12)) return null;
  const p = w.get(e, 'Position');
  let best = null, bd = 7;
  for (const o of groupOf(w, e, 7)) {
    const b = w.get(o, 'Brain'), q = b.asleep ? w.get(o, 'Position') : b.job?.type === 'Sleep' && b.job.spot ? { x: b.job.spot[0] + 0.5, y: b.job.spot[1] + 0.5 } : null;
    if (!q) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = [Math.floor(q.x), Math.floor(q.y)]; }
  }
  if (!best) return null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) if (grid.passable(best[0] + dx, best[1] + dy)) return [best[0] + dx, best[1] + dy];
  return best;
}
// ¿Duerme apiñado? (uno de los suyos durmiendo pegado)
export function huddled(w, e) {
  const p = w.get(e, 'Position');
  for (const o of groupOf(w, e, 1.6)) if (w.get(o, 'Brain').asleep) { const q = w.get(o, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 1.6) return true; }
  return false;
}
// ¿Tiembla de frío? Despierto, quieto, con nieve, y sin los suyos cerca.
export function shivering(w, e, grid) {
  const B = w.get(e, 'Brain'); if (B?.cal < -0.3 && !B.asleep && !B.mad?.z && !(B.job?.type === 'GetWarm' && B.job.on && B.job.how === 'huddle')) return true;
  if (grid.weather !== 'rain' || !coldFor(w, grid, e) || w.get(e, 'Brain')?.asleep) return false;
  const sp = SPECIES[w.get(e, 'Species').id];
  return !HARDY.has(w.get(e, 'Species').id) && (!groupy(sp) || (w.get(e, 'Needs')?.social ?? 1) < 0.4) && (w.get(e, 'Needs')?.fat ?? 0) < 0.4;
}
export const clamp01 = v => clamp(v, 0, 1);
