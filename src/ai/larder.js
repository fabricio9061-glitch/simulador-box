// Lo que sobra de la presa: cada cazador se acuerda de lo que cazó y lo aprovecha. Cazar cansa y es peligroso, así que en
// la vida real casi ninguno mata, come un bocado y sale a cazar otro: se atraca, cuida lo que sobra y vuelve a comer.
// Cada especie a su manera (lo que hace cada una sale de lo que se sabe de ella):
//   lobo: se atraca (hasta un quinto de su peso de una vez) y la manada se echa cerca del cuerpo; vuelven a comer hasta dejar
//         los huesos, a veces durante varios días.
//   oso: come, tapa lo que sobra con tierra, pasto y ramas, y se echa al lado (a veces encima): lo defiende de cualquiera.
//   zorro: lo que sobra lo entierra en un pozo chico, lejos de donde cazó, y se acuerda dónde (despensas desparramadas).
//   serpiente: se traga la presa entera y se queda quieta haciendo la digestión.
//   jaguar: arrastra la presa a un lugar tapado del monte y vuelve a comer dos o tres días, descansando cerca.
//   cocodrilo: lo lleva al agua, come de a poco y se queda cerca cuidándolo; vuelve a comer de nuevo.
//   águila y búho: lo que no terminan lo dejan y vuelven (el búho guarda presas en una rama, sobre todo en invierno).
//   tiburón: vuelve a morder lo que mató mientras flote.
// Lo que queda tapado dura más (no le da el sol ni lo encuentran las moscas) y los buitres no lo ven desde arriba; los que
// cazan con la nariz lo encuentran solo de más cerca. Cualquiera puede robarlo: el dueño, si está cerca, lo defiende (o se
// lo deja al más fuerte).
import { TICKS_PER_DAY } from '../core/time.js';
import { KG, NEED } from './diet.js';
import { floatText, burst } from '../core/fx.js';
import { SPECIES } from '../data/species.js';
import { mindOf } from './mind.js';
import { kin } from './herd.js';

export const KEEP = { wolf: 'stay', bear: 'cover', fox: 'bury', snake: 'whole', jaguar: 'drag', caiman: 'stash', eagle: 'perch', owl: 'perch', shark: 'circle' };
const DAY = TICKS_PER_DAY;
let seq = 1;
const NAME = id => SPECIES[id]?.name?.toLowerCase() ?? ({ jaguar: 'jaguar', caiman: 'cocodrilo', eagle: 'águila', owl: 'búho', shark: 'tiburón', vulture: 'buitre', duck: 'pato', monkey: 'mono', heron: 'garza', turtle: 'tortuga marina', tortoise: 'tortuga de tierra', anteater: 'oso hormiguero', frog: 'rana', crab: 'cangrejo', bat: 'murciélago', swallow: 'golondrina', person: 'aldeano', human: 'aldeano' }[id] ?? id);
const A = id => ({ eagle: 'el águila', human: 'una persona' }[id] ?? `el ${NAME(id)}`);

// El cadáver nuevo (systems/death.js): qué animal era y cuánta carne tenía al morir.
export function marked(car, id) { car.id = id; car.m0 = car.meat; car.kid = seq++ + Math.floor(Math.random() * 1e6) * 1000; return car; }

// Se queda con la presa: se acuerda de ella (en su cabeza: el Brain del animal grande, o la criatura misma).
// own: quién la cazó o se la ganó (para la ficha).
export function claim(w, ce, mind, owner, ownK, tick) {
  const car = w?.get(ce, 'Carcass'), p = w?.get(ce, 'Position');
  if (!car || !p || !mind) return;
  car.m0 ??= car.meat; car.kid ??= seq++;
  if (car.own == null || car.own === owner || tick - (car.ownAt ?? 0) > DAY * 0.5 || !w.has(car.own, 'Position') && !car.ownC) { car.own = owner; car.ownK = ownK; car.ownAt = tick; }
  if (car.own === owner) car.ownAt = tick;
  const old = mind.kill;
  mind.kill = { e: ce, kid: car.kid, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, at: old?.kid === car.kid ? old.at : tick, k: car.id ?? null, seen: tick };
}
// La presa que recuerda, si todavía existe y le queda carne. Si ya no está, se acuerda de qué pasó (para lo que piensa).
export function myKill(w, mind, tick) {
  const k = mind?.kill;
  if (!k || !w) return null;
  const car = w.has(k.e, 'Carcass') ? w.get(k.e, 'Carcass') : null;
  if (!car || car.kid !== k.kid || car.meat <= 1) {
    mind.kill = null;
    mind.lostKill = { at: tick ?? k.seen, k: k.k, why: !car || car.kid !== k.kid ? (tick != null && tick - k.at > 2.5 * DAY ? 'rot' : 'gone') : 'eaten' };
    return null;
  }
  const p = w.get(k.e, 'Position');
  k.x = p.x; k.y = p.y;
  return { e: k.e, car, x: p.x, y: p.y };
}
export const forgetKill = mind => { if (mind) mind.kill = null; };

// Tapada (con tierra, hojas o bajo el agua): dura más y se ve menos. hid: 0 a la vista, 1 tapada del todo.
export function cover(car, how, tick) {
  car.hid = 1; car.how = how;
  if (!car.cool) { car.cool = true; car.rotAt += Math.round((how === 'buried' ? 2.5 : how === 'water' ? 1 : 1.5) * DAY); }   // a la sombra y sin moscas, se pudre más despacio
}
export const uncover = car => { if (car && car.hid) car.hid = 0; };   // la destapa para comer
// ¿La ve un buitre (o un águila) desde el aire?
export const seenFromSky = car => (car.hid ?? 0) < 0.5;
// Cuánto alcanza la nariz para encontrarla: tapada, solo de cerca.
export const smellMul = car => 1 - 0.6 * (car.hid ?? 0);

// Cuánto llena a una criatura (hambre 0..1) un bocado de carne de ese cadáver: según lo que pesa de verdad la presa.
export function fillOf(pred, car, bite) {
  const kg = (KG[car.id] ?? 30) * (bite / Math.max(1, car.m0 ?? car.meat));
  return kg / (NEED[pred] ?? 1) * 0.6;
}
// Come un bocado de un cadáver (criaturas: jaguar, cocodrilo, águila, búho, tiburón). Devuelve lo que comió.
export function biteC(o, car, bite) {
  const b = Math.min(car.meat, bite);
  car.meat -= b;
  o.vf = Math.min(1, (o.vf ?? 0.6) + fillOf(o.k, car, b));
  return b;
}

// El dueño, cerca de su presa, ve si otro se la quiere comer. Al más chico lo echa; al más fuerte se la deja (y se acuerda).
// Devuelve 'lost' si se la dejó, 'shoo' si echó a alguien, o null.
export function guardKill(w, grid, ce, me, tick, rng) {
  if (!w?.has(ce, 'Carcass')) return null;
  const q = w.get(ce, 'Position'), my = strength(w, me), meId = me.ecs != null ? w.get(me.ecs, 'Species').id : me.k;
  let out = null;
  for (const o of w.query('Brain', 'Species', 'Position')) {
    if (o === me.ecs) continue;
    const b = w.get(o, 'Brain'), id = w.get(o, 'Species').id;
    if (b.job?.type !== 'Hunt' || b.job.target !== ce) continue;
    if (id === meId && (SPECIES[id]?.pack || (me.ecs != null && kin(w, me.ecs, o)))) continue;   // los de su manada (o su familia) comen con él
    const p = w.get(o, 'Position'); if (Math.hypot(p.x - q.x, p.y - q.y) > 4) continue;
    const them = strength(w, { ecs: o });
    if (my >= them * 0.8 || (id === meId && my >= them * 0.6)) {          // lo echa
      b.retreat = { x: q.x, y: q.y, until: tick + 220 }; (b.cooldown ??= {}).Hunt = tick + 400; b.fight = { k: meId, at: tick, role: 'robbed' };
      b.job.giveUpAt = 0; b.job.target = null;
      if (rng() < 0.5) floatText(p.x, p.y - 1, `¡${cap(A(meId))} lo echa de su presa!`, '#ffd890');
      out = 'shoo';
    } else {                                                             // el otro es más fuerte: se la deja
      floatText(q.x, q.y - 1.2, `¡${cap(A(id))} le quitó la presa al ${NAME(meId)}!`, '#ffd890');
      const car = w.get(ce, 'Carcass'); car.own = o; car.ownK = id; car.ownAt = tick;
      return 'lost';
    }
  }
  for (const v of grid?.critters ?? []) {                                // los buitres que bajaron: los espanta
    if (v.k !== 'vulture' || v.gone || v.carc !== ce || (v.s !== 'eat' && v.s !== 'wait')) continue;
    if (Math.hypot(v.x - q.x, v.y - q.y) > 3) continue;
    v.s = 'climb'; v.carc = null; v.t = 0; out = 'shoo';
    if (rng() < 0.3) floatText(v.x, v.y - 1, '¡Espanta a los buitres!', '#ffd890');
  }
  return out;
}
function strength(w, me) {
  if (me.ecs != null) {
    const e = me.ecs, id = w.get(e, 'Species').id, sp = SPECIES[id], h = w.get(e, 'Health');
    return (sp.attack ?? 5) * (w.get(e, 'Genes')?.size ?? 1) * Math.sqrt((h?.max ?? 50) / 50) * Math.max(0.2, (h?.hp ?? 1) / (h?.max ?? 1)) * (0.7 + 0.6 * mindOf(w, e).bold);
  }
  return ({ jaguar: 40, caiman: 40, eagle: 8, owl: 4, shark: 60 }[me.k] ?? 10) * (me.vh ?? 1);
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// Para la ficha del animal: su presa guardada, en palabras.
const HOW = { soil: 'tapada con tierra y ramas', buried: 'enterrada', leaves: 'escondida en el monte', water: 'en el agua' };
export function killText(w, mind, x, y, tick, fem = false) {
  const k = myKill(w, mind, tick);
  if (!k) {
    const l = mind?.lostKill;
    if (l && tick - l.at < DAY * 0.6) return l.why === 'rot' ? 'Lo que le quedaba de su presa se pudrió.' : l.why === 'eaten' ? 'Ya se terminó su presa: no quedaron más que los huesos.' : 'Su presa ya no está: se la comieron otros.';
    return '';
  }
  const d = Math.round(Math.hypot(k.x - x, k.y - y)), left = Math.round(k.car.meat / Math.max(1, k.car.m0 ?? k.car.meat) * 100);
  const what = k.car.id ? `un ${NAME(k.car.id)}`.replace(/^un (vaca|oveja|cabra|gallina|serpiente|garza|tortuga|rana|golondrina|águila|carpa|trucha|sardina|caballa|lisa)/, 'una $1') : 'un animal';
  const days = Math.max(0, Math.round((tick - mind.kill.at) / DAY * 10) / 10);
  return `Su presa: ${what}${k.car.hid ? `, ${HOW[k.car.how] ?? 'tapada'}` : ''}, a ${d} ${d === 1 ? 'paso' : 'pasos'}. Le queda ${left}% de la carne${days >= 0.3 ? ` (la cazó hace ${days} ${days === 1 ? 'día' : 'días'})` : ''}. ${fem ? 'Va' : 'Va'} a volver a comer cuando tenga hambre.`;
}
// Para la ficha del cadáver.
export function carcassText(car) {
  const bits = [];
  if (car.own != null && car.ownK) bits.push(`presa de ${A(car.ownK).replace(/^el /, 'un ').replace(/^la /, 'una ')}`);
  if (car.hid) bits.push(HOW[car.how] ?? 'tapada');
  return bits.join(' · ');
}
// Tierra que vuela (tapar, enterrar o arrastrar).
export const dirt = (x, y, rng) => { if (rng() < 0.25) burst(x, y, 'dust'); };
