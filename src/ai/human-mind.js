// La mente de cada aldeano: lo que aprendió con su propia experiencia y lo que hace por los demás.
// · Cada uno lleva la cuenta de lo que le rindió cada forma de conseguir comida (pescar, juntar bayas, cazar, sembrar, la
//   miel): comida que trajo por hora, con el viaje. Prefiere lo que a él le funcionó, y prueba de nuevo lo que hace mucho
//   que no intenta.
// · Charlando se cuentan las cosas: dónde vieron un lobo, qué anda rindiendo. A un amigo le creen más que a un extraño.
// · Comparten según la necesidad (como los hadza de verdad): el que tiene comida guardada le lleva a la que está enferma o
//   muy débil; primero la familia, los amigos y quien antes lo ayudó. El que recibe no se olvida.
// · Consuelan al que está de duelo o al borde de una crisis.
// · Los chicos grandes acompañan a su madre o a su padre al trabajo y aprenden el oficio mirando.
// Todo queda en b.hum (con la partida).
import { swatThought } from '../world/swat.js';
import { aimThought, tellAim } from '../world/aims.js?v=933';
import { tellFame } from '../world/prayers.js?v=933';
import { tellWant, WANTS } from '../world/offerings.js?v=933';
import { faithSay, heardFaith, tellFaith } from '../world/faith.js?v=933';
import { FORMS, tellEcon } from '../world/economy.js?v=933';
import { tellIdea, WAYS } from '../world/polity.js?v=933';
import { itch, newsThought, sayNews, tellNews } from '../world/tidings.js?v=933';
import { lifeThought } from '../world/life.js?v=933';
import { ownWayThought } from './own-way.js?v=933';
import { renownThought } from '../world/renown.js?v=933';
import { toxThought } from '../world/mutagen-sick.js?v=933';
import { tellLuck } from '../world/bless.js';
import { tellRisen } from '../world/risen.js';
import { tellBigfoot, bigfootMindText } from '../world/bigfoot-sight.js?v=933';
import { tellFairy, fairyMindText } from '../world/fairy-folk.js?v=933';
import { tellDragon, dragonMindText } from '../world/dragon-folk.js?v=933';
import { tellUni, uniMindText } from '../world/unicorn-folk.js?v=933';
import { blameText, blameThought } from '../world/blame.js?v=933';
import { cannibalText, cannibalThought } from '../world/cannibal.js?v=933';
import { passDoubt } from '../world/whisper.js?v=933';
import { HOUR } from '../core/calendar.js?v=933';
import { TICKS_PER_DAY } from '../core/time.js';
import { biterName } from '../data/snake-kinds.js?v=933';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { floatText } from '../core/fx.js';
import { opinion, bond, FRIEND } from '../world/social.js';
import { zombieThought } from '../world/zombie.js';
import { sawMutant } from '../world/person-mutant.js?v=933';
import { SHY, dread, plagued, plagueThought } from '../world/plague.js';
import { foodIn } from './jobs/villager-jobs.js';
import { SKILLS, practice, skill } from '../world/skills.js';
import { nameOf } from '../world/family.js';
import { remember, mindOf } from './mind.js';
import { GOOD_FOODS } from '../data/harvest.js';
import { basketThought } from '../world/basket.js?v=933';
import { expelScore } from '../world/claims.js?v=933';
import { brawlScores, brawlThought, brawlText } from '../world/brawl.js?v=933';
import { reach } from '../world/economy.js?v=933';
import { homeFood, homeOfOne, pantryOf } from '../world/pantry.js?v=933';
import { shelterScore, shelterThought } from '../world/shelter.js?v=933';
import { mendWish, toMend } from '../world/ruins.js?v=933';
import { orderScores, ordersThought, ordersText } from '../world/orders.js?v=933';
import { pleaText, pleaThought } from '../world/plea.js?v=933';
import { offerText, offerThought } from '../world/proposals.js?v=933';
import { worshipScores, worshipThought } from '../world/worship.js?v=933';
import { togetherScores, togetherThought, togetherText } from '../world/together.js?v=933';
import { carryThought } from './jobs/carry-jobs.js?v=933';
import { captiveThought } from './jobs/captive-jobs.js?v=933';
import { saveThought } from './jobs/save-kid-jobs.js?v=933';
import { unbindThought } from './jobs/unbind-jobs.js?v=933';
import { bowScores, bowThought } from './jobs/bow-jobs.js?v=933';
import { settleScore } from './jobs/settle-jobs.js';
import { lapThought } from './unicorn.js?v=933';
import { forestThought } from './jobs/forest-jobs.js?v=933';
import { botherThought } from '../world/in-the-way.js?v=933';
import { fillThought, fillText } from './jobs/fill-jobs.js';
import { farewellThought } from '../world/farewell.js';
import { quitThought } from '../world/give-up.js?v=933';
import { placeThought } from '../world/safe-place.js?v=933';
import { ownCallThought } from '../world/own-call.js?v=933';
import { chiefThought } from '../world/war-chief.js?v=933';
import { disciplineThought } from '../world/discipline.js?v=933';
import { coalThought } from './jobs/coal-jobs.js';
import { toolThought } from './jobs/tool-trip.js?v=933';
import { alienThought } from '../world/alien-folk.js?v=933';
import { orcThought } from '../world/orc-folk.js?v=933';
import { neanderThought } from '../world/neander-folk.js?v=933';
import { elfThought } from '../world/elf-folk.js?v=933';
import { townThought } from './jobs/town-jobs.js?v=933';
import { dwarfThought } from '../world/dwarf-folk.js?v=933';
import { iceThought } from '../world/ice-folk.js?v=933';
import { shipThought } from '../world/ship-defense.js?v=933';
import { whaleThought } from './jobs/whale-jobs.js?v=933';
import { petPersonThought } from './jobs/pet-jobs.js?v=933';
import { SPECIES } from '../data/species.js';
import { glanceAtWater, lakeNews, fishThought, fishText } from './fisher-mind.js?v=933';

const TPD = TICKS_PER_DAY, BIG_KID = 0.3 * SPECIES.human.adultDays * TPD;   // desde qué edad el chico acompaña al padre al trabajo y va a la fiesta
const VALUE = { berries: 0.12, wheat: 0.16, milk: 0.14, meat: 0.22, egg: 0.12, bread: 0.3, fish: 0.18, honey: 0.2, fat: 0.28, ...GOOD_FOODS };   // cuánto llena cada cosa (como FOODS)
export const FOOD_JOBS = { Forage: 'juntar bayas', PickFruit: 'cosechar los frutales', FishShore: 'pescar desde la orilla', FishBoat: 'pescar en barco', HuntGame: 'cazar', Farm: 'trabajar el campo', Honey: 'buscar miel' };
const JOB_SKILL = { Forage: 'gather', PickFruit: 'gather', PlantOrchard: 'farm', Manure: 'farm', FishShore: 'fish', FishBoat: 'fish', HuntGame: 'hunt', Dry: 'gather', Farm: 'farm', Honey: 'gather', Chop: 'wood', Mine: 'mine', MineIron: 'mine', MineCoal: 'mine', DigClay: 'mine', Build: 'build', Upgrade: 'build', Feed: 'herd', Fodder: 'herd', WaterHerd: 'herd', Milk: 'herd', Shear: 'herd', Tame: 'herd' };
export const humOf = b => (b.hum ??= { y: {} });
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const gap = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 1e9; };
export const foodValue = inv => { let s = 0; if (inv) for (const k of Object.keys(VALUE)) s += VALUE[k] * countOf(inv, k); return s; };
const same = (w, a, b) => (w.get(a, 'Home')?.village ?? 0) === (w.get(b, 'Home')?.village ?? 0);

// ---- aprender de lo que le pasó ----
// Desde systems/ai.js, cuando empieza y cuando termina una tarea.
export function jobStarted(ctx, e, job) {
  if (FOOD_JOBS[job.type] && ctx.w.has(e, 'Person')) job.hum = { at: ctx.tick, food: foodValue(ctx.w.get(e, 'Inventory')) };
}
export function jobEnded(ctx, e, job, r) {
  if (!job.hum || !ctx.w.has(e, 'Person')) return;
  const { w, tick } = ctx, got = Math.max(0, Math.max(foodValue(w.get(e, 'Inventory')), job.hum.gave ?? 0) - job.hum.food), dt = tick - job.hum.at;
  if (dt < 25 || (!got && (r === 'RUNNING' || job.type === 'Farm'))) return;   // lo dejó por algo urgente, o estaba sembrando: no cuenta
  learnYield(w.get(e, 'Brain'), job.type, got / Math.max(dt, 60) * HOUR, tick, 0.3);   // comida por hora
}
function learnYield(b, k, v, tick, rate) {
  const y = humOf(b).y, q = (y[k] ??= { v, n: 0 });
  q.v = Math.round((q.v + (v - q.v) * Math.max(rate, 1 / (q.n + 1))) * 1000) / 1000; q.n = Math.min(99, q.n + 1); q.at = tick;
}
// Lo que más le rinde, según él. { k, v } o null si todavía no probó al menos dos cosas.
export function bestYield(b) {
  const L = Object.entries(b?.hum?.y ?? {}).filter(([, q]) => q.n >= 2).sort((a, c) => c[1].v - a[1].v);
  return L.length >= 2 ? { k: L[0][0], v: L[0][1].v, worst: L.at(-1)[0] } : null;
}

// ---- las ganas ----
export function humanMindScores(ctx, e, o) {
  const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), H = humOf(b), job = b.job?.type, stage = lifeStage(w, e), hour = ctx.clock.hour;
  if (stage !== 'young') glanceAtWater(ctx, e, b);                       // al pasar mira cuántos peces hay (fisher-mind.js)
  // Comida: prefiere lo que le viene rindiendo a él. Lo que hace días que no prueba vuelve a parecerle normal.
  const ys = Object.entries(H.y).filter(([, q]) => q.n >= 2);
  if (ys.length >= 2) {
    const avg = ys.reduce((s, [, q]) => s + q.v, 0) / ys.length || 0.001;
    for (const [k, q] of ys) if (o[k] > 0 && o[k] < 1) o[k] *= 1 + Math.max(-0.2, Math.min(0.25, (q.v / avg - 1) * 0.35)) * Math.max(0, 1 - (tick - q.at) / (6 * TPD));
  }
  o.Expel = o.Flee > 0 || o.FleeFire > 0 ? 0 : expelScore(ctx, e, job === 'Expel');   // echar a quien vino a sacar algo (world/claims.js)
  bowScores(ctx, e, o, job);                                             // el que tiene arco: tira desde lejos en vez de correr, o caza patos
  shelterScore(ctx, e, o);                                               // meterse en su casa y cerrar la puerta (world/shelter.js)
  if (o.TakeCover > 0 || o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || o.Defend > 0 || o.Extinguish > 0 || o.Rescue > 0 || w.has(e, 'Sick') && w.get(e, 'Sick').severity > 0.3) return;
  if (stage !== 'young' && !(o.Expel > 0)) brawlScores(ctx, e, o, job);  // pelearse, separar a otros, robar comida (world/brawl.js)
  o.Settle = settleScore(ctx, e);                                        // se va con otros a fundar un pueblo (world/settlers.js)
  if (o.Settle > 0 && o.EatStored > 0 && n.hunger < (w.get(e, 'Brain').job?.type === 'EatStored' ? 0.7 : 0.4) && foodIn(w.get(e, 'Inventory')) > 0) o.EatStored = Math.max(o.EatStored, o.Settle + 0.35);   // lleva comida encima: para un momento y come. Viajaban medio día con hambre y las provisiones en la bolsa (v929)
  const fine = n.hunger > 0.4 && (n.thirst ?? 1) > 0.35 && n.energy > 0.2;
  if (stage === 'young') {                                               // con su madre o su padre al trabajo
    const a = w.get(e, 'Age');
    if (fine && a && a.ticks > BIG_KID && hour >= 7.5 && hour < 17 && (tick >= (H.watchAt ?? 0) || job === 'Watch')) {
      const p = parentAtWork(w, e); if (p != null) o.Watch = job === 'Watch' ? 0.5 : 0.24 + 0.2 * mindOf(w, e).curious;
    }
    if (fine && a && a.ticks > BIG_KID) worshipScores(ctx, e, o, job);   // a la fiesta van los chicos también
    return;
  }
  // Con un hijo chico que tiene hambre, primero come él: le lleva de lo que hay, o sale a buscar. En la gente de verdad los chicos no juntan lo que comen hasta casi grandes: se lo
  // dan los padres y los demás de la casa (Kaplan y otros, 2000, «A theory of human life history evolution»). Hasta la v858 casi todos los hijos de los aldeanos se morían a los cinco días.
  const kid = n.hunger > 0.12 && n.energy > 0.08 ? hungryKid(ctx, e, H) : null;
  if (kid) {
    const s = 1.1 + (0.45 - kid.h) * 1.6 * (0.8 + 0.4 * mindOf(w, e).social);
    if (kid.food) { if (job === 'BringFood' || tick >= (H.kidNo ?? 0)) o.BringFood = s; }
    else if (n.hunger > 0.25) for (const k of ['Forage', 'PickFruit', 'FishShore']) if (o[k] > 0) o[k] = Math.max(o[k], s - (k === 'PickFruit' ? 0 : k === 'Forage' ? 0.04 : 0.1));
  }
  if (!fine) return;
  if (job === 'Mend') o.Mend = 1; else if (tick >= (H.mendAt ?? 0) && hour >= 6.5 && hour < 20) { H.mendAt = tick + 90 + e % 30; const T = toMend(ctx, e); if (T) o.Mend = mendWish(w, e, T); }   // arreglar su casa, una abandonada si no tiene techo, o un edificio que al pueblo le falta
  orderScores(ctx, e, o, job);                                           // el líder pide, y se enoja o no si le dicen que no (world/orders.js)
  worshipScores(ctx, e, o, job);                                         // rezar, el altar y las fiestas (world/worship.js)
  togetherScores(ctx, e, o, job);                                        // dar una mano, ir a la reunión, hacer las paces (world/together.js)
  if (job === 'BringFood') o.BringFood = Math.max(1, o.BringFood ?? 0); else if (tick >= (H.careAt ?? 0)) {
    H.careAt = tick + 40;
    if (whoNeedsFood(ctx, e) != null) o.BringFood = 0.7;
  }
  if (job === 'Comfort') o.Comfort = 0.6; else if (tick >= (H.comfortAt ?? 0) && hour >= 7 && hour < 21.5) {
    H.comfortAt = tick + 60;
    const f = whoNeedsMe(w, e, tick); if (f != null) o.Comfort = 0.3 + 0.2 * mindOf(w, e).social + 0.15 * Math.max(0, opinion(w, e, f));
  }
}
export function parentAtWork(w, c) {
  const mom = w.get(c, 'Family')?.mother, dad = mom != null ? w.get(mom, 'Family')?.partner : null;
  let best = null, bd = 30;
  for (const p of [mom, dad]) {
    if (p == null || !w.has(p, 'Health') || !JOB_SKILL[w.get(p, 'Brain')?.job?.type] || w.get(p, 'Brain').job.type === 'FishBoat') continue;
    const d = gap(w, c, p); if (d < bd) { bd = d; best = p; }
  }
  return best;
}
// Cuánto le importa el otro: la familia, los amigos y el que alguna vez lo ayudó.
export function careFor(w, e, o) {
  const f = w.get(e, 'Family'), g = w.get(o, 'Family');
  const family = f?.partner === o || g?.mother === e || f?.mother === o || (f?.mother != null && f.mother === g?.mother);
  return (family ? 0.7 : 0) + opinion(w, e, o) + (humOf(w.get(e, 'Brain')).thanks?.[o] ? 0.3 : 0);
}
// El hijo chico que más hambre tiene, si no lo está atendiendo otro. food: si hay algo para darle.
function hungryKid(ctx, e, H) {
  const { w, tick } = ctx; if (tick < (H.kidAt ?? 0)) { const K = H.kid; return K && w.has(K.e, 'Needs') && w.get(K.e, 'Needs').hunger < 0.6 ? K : null; }
  H.kidAt = tick + 40; H.kid = null; let best = null, bh = 0.45;
  for (const o of w.query('Person', 'Family', 'Needs')) {
    const f = w.get(o, 'Family'); if ((f.mother !== e && f.father !== e) || w.has(o, 'Carcass') || lifeStage(w, o) !== 'young' || !same(w, e, o)) continue;
    const h = w.get(o, 'Needs').hunger, O = w.get(o, 'Brain').hum; if (h >= bh || (O?.helper != null && O.helper !== e && tick < (O.helperUntil ?? 0))) continue; bh = h; best = o;
  }
  if (best == null) return null; const st = w.get(e, 'Home')?.storage, S = st != null ? w.get(st, 'Inventory') : null;
  return H.kid = { e: best, h: bh, food: foodValue(w.get(e, 'Inventory')) >= 0.1 || homeFood(w, e) > 0 || (S != null && foodValue(S) >= 0.1 && reach(w, ctx.village, best, S, 9, tick) > 0) };
}
export const kidToFeed = (ctx, e) => { const K = humOf(ctx.w.get(e, 'Brain')).kid; return K?.food && ctx.w.has(K.e, 'Needs') && ctx.w.get(K.e, 'Needs').hunger < 0.6 ? K.e : null; };
// ¿Quién necesita que le lleven comida? El que está en cama con hambre, o tan débil que no llega solo.
export function whoNeedsFood(ctx, e) {
  const { w } = ctx, inv = w.get(e, 'Inventory'), st = w.get(e, 'Home')?.storage, stock = foodValue(inv) + foodValue(pantryOf(w, homeOfOne(w, e))) + (st != null ? foodValue(w.get(st, 'Inventory')) : 0);
  if (stock < 0.24) return null;
  let best = null, bs = 0.35;
  for (const o of w.query('Person', 'Health', 'Needs')) {
    if (o === e || !same(w, e, o)) continue;
    const n = w.get(o, 'Needs'), sick = w.has(o, 'Sick') && w.get(o, 'Brain').job?.type === 'SickBed' || w.get(o, 'Brain').job?.type === 'HurtBed', down = w.get(o, 'Mood')?.break?.kind === 'apatia';
    if (!((sick || down) && n.hunger < 0.55) && !(n.hunger < 0.15)) continue;
    if (sick && plagued(w, o) && dread(w, e, o, ctx.tick) > SHY) continue;                                // tiene la peste y no se anima a entrar
    const ob = w.get(o, 'Brain');
    if (ob.hum?.helper != null && ob.hum.helper !== e && ctx.tick < (ob.hum.helperUntil ?? 0)) continue;   // ya va otro
    const s = (1 - n.hunger) + 0.6 * careFor(w, e, o) - gap(w, e, o) * 0.02;   // manda la necesidad; después, el cariño
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}
// ¿A quién le vendría bien compañía? De duelo, en crisis o muy estresado; alguien a quien quiere.
export function whoNeedsMe(w, e, tick) {
  let best = null, bs = 0.45;
  for (const o of w.query('Person', 'Health', 'Mood')) {
    if (o === e || !same(w, e, o) || lifeStage(w, o) === 'young') continue;
    const m = w.get(o, 'Mood'), ob = w.get(o, 'Brain'), sad = m.break ? (m.break.kind === 'furia' ? 0 : 0.9) : w.has(o, 'Grief') ? 0.6 + m.stress * 0.4 : m.stress > 0.55 ? m.stress : 0;
    if (!sad || ob.asleep || ob.inside || tick < (ob.hum?.comfortedAt ?? -1e9) + 0.5 * TPD) continue;
    const s = sad * 0.6 + careFor(w, e, o) * 0.6 - gap(w, e, o) * 0.012;
    if (gap(w, e, o) < 30 && s > bs) { bs = s; best = o; }
  }
  return best;
}
export const jobSkill = t => JOB_SKILL[t] ?? null;

// La charla de todos los días: el que pasa un rato al lado de otro, comiendo, trabajando o antes de dormir, a veces le cuenta algo. Más el sociable. Antes solo se hablaba en un
// rato libre con un amigo, y casi nadie lo tenía: seis pueblos juntos tenían ocho charlas en un día, y las noticias, los rumores y los dioses no pasaban de uno a otro.
const HUSH = /Flee|Cover|Hide|Evac|Retreat|Raid|March|Defend|Stand|Hunt|Mate|Hold|Brawl|Duel|Rescue|Repel|Capture|Labor|Frenzy|Expel|Stalk|Shoot|Swim|Spy|Steal|WarDrum/;
const free = (w, e) => { const b = w.get(e, 'Brain'); return b && !b.asleep && !b.silk && !b.stand && !HUSH.test(b.job?.type ?? '') && w.has(e, 'Health') && lifeStage(w, e) !== 'young'; };
export function smallTalk(ctx, e) {
  const { w, tick, rng } = ctx, b = w.get(e, 'Brain'); if (tick < (humOf(b).toldAt ?? 0) || !free(w, e) || rng() > 0.15 + 0.6 * mindOf(w, e).social) return;
  const p = w.get(e, 'Position'), L = []; for (const o of w.query('Person', 'Brain')) { if (o === e) continue; const q = w.get(o, 'Position'); if (Math.abs(q.x - p.x) < 2.5 && Math.abs(q.y - p.y) < 2.5 && !w.get(o, 'Brain').inside === !b.inside && free(w, o) && opinion(w, e, o) > -0.3) L.push(o); }
  if (L.length) gossip(ctx, e, L[Math.floor(rng() * L.length)]);
}

// ---- charlar: se cuentan cosas ----
// Desde la charla (jobs/human-jobs.js), cada tanto: uno cuenta algo que el otro no sabía.
export function gossip(ctx, e, o) {
  const { w, tick, grid, rng } = ctx, b = w.get(e, 'Brain'), ob = w.get(o, 'Brain');
  if (!b || !ob || tick < (humOf(b).toldAt ?? 0)) return;
  const trust = Math.max(0.15, Math.min(1, 0.45 + opinion(w, o, e) * 0.6)), H = humOf(b), O = humOf(ob);
  const say = (what, txt) => { H.toldAt = tick + 150; O.heard = { from: e, what, at: tick }; const p = w.get(e, 'Position'); floatText(p.x, p.y - 1.3, txt, '#f4e6c8', 'people'); tally(grid, 'cuenta'); return true; };
  if (passDoubt(ctx, e, o, trust)) return say({ t: 'doubt' }, 'Yo no confiaría tanto...');   // le metieron la duda (world/whisper.js)
  const back = tellRisen(w, grid, e, o, tick); if (back) return say(back, '¡Volvió! ¡Lo vi!');
  const want = tellWant(w, grid, e, o, tick); if (want) return say(want, 'Pide algo el de arriba...');   // lo que les pediste (world/offerings.js)
  const wyrm = tellDragon(w, grid, e, o, tick); if (wyrm) return say(wyrm, wyrm.hero ? '¿Y no te comió?' : wyrm.k ? '¿Un dragón? ¿Dónde?' : 'Sería un pájaro grande...');
  const big = tellBigfoot(w, grid, e, o, tick); if (big) return say(big, big.k ? '¿De verdad lo viste?' : 'Eso era un oso...');
  // De lo que piensa (los dioses, cómo gobernarse, de quién son las cosas) habla a veces aunque haya novedades: más el curioso y el sociable. Con guerras cerca siempre
  const uni = tellUni(w, grid, e, o, tick); if (uni) return say(uni, uni.k ? '¿Un unicornio? ¡Contame!' : 'Ja, ja. Un unicornio...');
  const fay = tellFairy(w, grid, e, o, tick); if (fay) return say(fay, fay.k ? '¿Y qué hacían?' : 'Las hadas no existen...');
  // había una noticia nueva, y en un año casi nadie llegaba a contar en qué creía.
  const ideas = () => {
    const god = tellFaith(w, e, o, trust, tick); if (god) return say(god, faithSay(god));       // en qué cree (world/faith.js)
    const way = tellIdea(w, e, o, trust, tick); if (way) return say(way, WAYS[way.k].tell);   // cómo cree que tendrían que gobernarse (world/polity.js)
    const eco = tellEcon(w, e, o, trust, tick); if (eco) return say(eco, FORMS[eco.k].tell);   // de quién tendrían que ser las cosas (world/economy.js)
    const fame = tellFame(w, e, o, trust, tick); if (fame) return say(fame, fame.v > 0 ? 'Alguien nos cuida desde arriba...' : 'Al de arriba hay que tenerle miedo...');   // cómo sos vos (world/prayers.js)
    return null;
  };
  const M = mindOf(w, e), deep = rng() < 0.2 + 0.4 * M.curious + 0.35 * M.social; if (deep && ideas()) return;
  const danger = (b.mem?.danger ?? []).filter(d => tick - d.at < 3 * TPD && !(ob.mem?.danger ?? []).some(x => Math.hypot(x.x - d.x, x.y - d.y) < 5)).sort((a, c) => c.at - a.at)[0];
  const news = () => { const nw = ctx.root && tellNews(w, ctx.root, e, o, tick); return nw ? say({ t: 'news', s: sayNews(nw, nw.t === (w.get(o, 'Home')?.village ?? 0)) }, '¿Te enteraste?') : null; };
  // Avisa primero del peligro si es de recién; si ya pasó un rato y tiene algo más jugoso para contar, eso va antes. Con fieras cerca siempre había un aviso, y nunca se hablaba de otra cosa.
  if (danger && itch(w, e, o, tick) > (0.45 + 0.6 * M.nervous) * Math.exp(-(tick - danger.at) / (0.5 * TPD)) && news()) return;
  if (danger) { remember(ob, 'danger', danger.x, danger.y, tick, 0.7 * trust, danger.k); return say({ t: 'danger', k: danger.k ?? null }, '¡Cuidado por allá!'); }
  const dry = lakeNews(ctx, e, o, trust); if (dry) return say({ t: 'lake', k: dry }, 'Quedan pocos peces...');
  if (news()) return;
  const luck = tellLuck(w, e, o, trust, tick); if (luck) return say(luck, luck.v > 0 ? '¡Qué suerte tiene!' : 'Trae mala suerte...');
  const plan = tellAim(w, e, o, trust, tick); if (plan) return say(plan, 'Podríamos fundar un pueblo...');
  if (!deep && ideas()) return;
  const best = bestYield(b);
  if (best && (O.y[best.k]?.n ?? 0) < H.y[best.k].n) {                    // el que probó menos escucha al que sabe
    const q = O.y[best.k];
    if (!q) O.y[best.k] = { v: best.v, n: 1, at: tick }; else q.v = Math.round((q.v + (best.v - q.v) * 0.25 * trust) * 1000) / 1000, q.at = tick;
    return say({ t: 'food', k: best.k }, { FishShore: '¡Anda picando!', FishBoat: '¡Anda picando!', Forage: 'Hay bayas...', PickFruit: 'Hay fruta madura...', HuntGame: 'Vi buena caza', Farm: 'El campo rinde', Honey: 'Hay miel...' }[best.k]);
  }
  for (const k of Object.keys(SKILLS)) if (skill(w, e, k) > 0.35 && skill(w, e, k) > skill(w, o, k) + 0.2 && rng() < 0.4) {   // le explica cómo se hace
    practice(ctx, o, k, 0.02); return say({ t: 'skill', k }, 'Te explico...');
  }
}

// ---- planes del día ----
// Desde ai/inner.js (makePlan): con poca comida guardada, elige qué le rinde más y arma el día alrededor de eso.
export function foodPlan(ctx, e, S, h, skip) {
  const { w } = ctx, b = w.get(e, 'Brain');
  if (h < 7.5 || h > 15 || w.has(e, 'Soldier') || w.has(e, 'Sick')) return null;
  const opt = Object.keys(FOOD_JOBS).filter(k => k !== skip && !(ctx.tick < b.cooldown?.[k]) && S[k] >= 0.25 && S[k] < 1)
    .sort((a, c) => (b.hum?.y[c]?.v ?? 0.05) - (b.hum?.y[a]?.v ?? 0.05) || S[c] - S[a]);
  if (!opt.length) return null;
  const k = opt[0], known = (b.hum?.y[k]?.n ?? 0) >= 2;
  return { k, text: `Queda poca comida guardada: ${FOOD_JOBS[k]}${known ? ', que es lo que mejor le rinde,' : ''} y llevarlo al almacén` };
}
export function dayPlan(ctx, e, S, mk, h) {
  const opt = foodPlan(ctx, e, S, h), n = ctx.w.get(e, 'Needs');
  return opt && mk([(n.thirst ?? 1) < 0.6 && 'DrinkWater', opt.k, 'Haul', n.hunger < 0.7 && 'EatStored'], opt.text, 0.2);
}

// ---- en palabras ----
export function humanThought(w, e, tick, fem) {
  const b = w.get(e, 'Brain'), j = b.job, H = b.hum;
  const who = o => (o != null && w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'alguien');
  switch (j?.type) {
    case 'BringFood': return j.fed ? `Comé tranquil${w.get(j.to, 'Sex')?.sex === 'F' ? 'a' : 'o'}, ${who(j.to)}: hoy por vos, mañana por mí.` : H?.thanks?.[j.to] ? `${who(j.to)} me ayudó cuando yo estaba mal: ahora le llevo comida.` : `${who(j.to)} no puede ir a buscar comida: le llevo algo.`;
    case 'Comfort': return w.has(j.to, 'Grief') ? `${who(j.to)} perdió a alguien: me quedo un rato a su lado.` : `Veo mal a ${who(j.to)}: voy a ver qué le pasa.`;
    case 'Settle': return lifeStage(w, e) === 'young' ? '¿Falta mucho? Nos mudamos con mi familia.' : j.phase === 'go' ? 'Ya está, nos fuimos. Allá empezamos de cero, a nuestra manera.' : 'Junto lo que puedo cargar: hoy nos vamos a buscar un lugar propio.';
    case 'Watch': return `Miro cómo trabaja ${who(j.to)}: cuando sea grande quiero hacerlo igual.`;
  }
  const hp = w.get(e, 'Health'); if (hp?.venom > 0.5) return `¡Ay, cómo duele! Me picó ${hp.venomBy === 'escorpión' ? 'un escorpión: tengo que mirar dónde piso' : biterName(hp.venomBy)}.`;
  const ct = carryThought(w, e) || saveThought(w, e) || unbindThought(w, e) || captiveThought(w, e); if (ct) return ct;                        // en brazos, o con otro en brazos
  const zt = zombieThought(w, e, tick) || sawMutant(w, e, tick); if (zt) return zt;                // lo mordieron, o vio a uno (world/zombie.js)
  const tx = toxThought(b, tick, true); if (tx) return tx;
  const pl = plagueThought(w, e, tick); if (pl) return pl;
  const cn = cannibalThought(w, e, tick) || blameThought(w, e, tick); if (cn) return cn;
  const ow = ownWayThought(w, e, tick) || lifeThought(w, e, tick) || newsThought(w, e, tick) || aimThought(w, e, tick); if (ow) return ow;
  const ds = farewellThought(w, e, tick) || brawlThought(w, e, tick) || renownThought(w, e, tick) || bowThought(w, e) || basketThought(w, e); if (ds) return ds;
  const sw = swatThought(w, e, tick); if (sw) return sw;                 // una mosca o un mosquito (world/swat.js)
  const pet = petPersonThought(w, e, tick); if (pet) return pet;
  const pt = placeThought(w, e, tick) || quitThought(w, e, tick); if (pt) return pt;
  const sh = shelterThought(w, e); if (sh) return sh;
  const dt = disciplineThought(w, e, tick) || chiefThought(w, e, tick); if (dt) return dt;   // lo que le dijo el jefe de los soldados (world/discipline.js)
  const oc = ownCallThought(w, e, tick); if (oc) return oc;   // lo que decidió por su cuenta (world/own-call.js)
  const od = ordersThought(w, e, tick); if (od) return od;
  const pd = pleaThought(w, e, tick) || offerThought(w, e, tick); if (pd) return pd;
  const wt = worshipThought(w, e, tick); if (wt) return wt;
  const tg = togetherThought(w, e, tick); if (tg) return tg;
  const y = b.yielded;
  if (y && tick - y.at < 1200) return y.to != null && w.has(y.to, 'Person') ? `Bajé las armas y ${who(y.to)} me dejó ir. Quiero volver a casa.` : 'Bajé las armas: no quiero morir acá.';
  const ft = shipThought(w, e) || lapThought(w, e) || townThought(w, e) || fillThought(w, e, tick) || botherThought(w, e, tick) || forestThought(w, e, tick) || toolThought(w, e) || coalThought(w, e) || whaleThought(w, e) || alienThought(w, e, tick) || dwarfThought(w, e, tick) || orcThought(w, e, tick) || neanderThought(w, e, tick) || elfThought(w, e, tick) || iceThought(w, e) || fishThought(w, e, tick); if (ft) return ft;
  if (H?.comfortedBy != null && tick - (H.comfortedAt ?? -1e9) < 200) return `${who(H.comfortedBy)} se quedó conmigo: me siento menos sol${fem ? 'a' : 'o'}.`;
  if (j && FOOD_JOBS[j.type]) {
    const best = bestYield(b);
    if (H?.heard?.what.t === 'food' && H.heard.what.k === j.type && tick - H.heard.at < TPD) return `${who(H.heard.from)} me contó que ${{ FishShore: 'está picando', FishBoat: 'está picando', Forage: 'quedan bayas', PickFruit: 'hay fruta madura', HuntGame: 'hay buena caza', Farm: 'el campo está rindiendo', Honey: 'hay miel' }[j.type]}: pruebo yo.`;
    if (best?.k === j.type) return `De todo lo que probé, ${FOOD_JOBS[j.type]} es lo que más me rinde.`;
  }
  return '';
}
const MYTH = new Set(['dragon', 'fairy', 'uni']);
export function humanMindText(w, e, tick) {
  const b = w.get(e, 'Brain'), H = b?.hum, out = [];
  if (!H) return '';
  const best = bestYield(b);
  if (best) out.push(`Por experiencia sabe que lo que más le rinde es ${FOOD_JOBS[best.k]}${best.worst !== best.k ? ` y lo que menos, ${FOOD_JOBS[best.worst]}` : ''}.`);
  if (H.heard && tick - H.heard.at < 2 * TPD && w.has(H.heard.from, 'Person')) {
    const q = H.heard.what;
    // Lo del dragón, las hadas y el unicornio lo dicen más abajo sus propias frases, con si le creyó o no.
    if (!MYTH.has(q.t)) out.push(`${nameOf(w, H.heard.from)} le contó ${q.t === 'news' ? `una novedad: ${q.s.replace(/^(El|Los|Gente|Hicieron|En) /, c => c.toLowerCase())}` : q.t === 'danger' ? 'de un lugar peligroso' : q.t === 'luck' ? (w.has(q.who, 'Person') ? (q.v > 0 ? `que a ${nameOf(w, q.who)} todo le sale bien` : `que ${nameOf(w, q.who)} trae mala suerte`) : 'algo de un vecino') : q.t === 'back' ? (w.has(q.who, 'Person') ? `que ${nameOf(w, q.who)} volvió de la muerte` : 'algo de un vecino') : q.t === 'big' ? (q.saw ? 'que vio a Pie Grande' : 'que en el monte anda Pie Grande') : q.t === 'aim' ? 'que quiere fundar un pueblo' : q.t === 'way' ? `que quiere ${WAYS[q.k].want}` : q.t === 'faith' ? heardFaith(q) : q.t === 'fame' ? `que quien los mira desde arriba es ${q.v > 0 ? 'bueno' : 'cruel'}` : q.t === 'econ' ? `que prefiere ${FORMS[q.k].want}` : q.t === 'doubt' ? 'que no confía en quien manda' : q.t === 'lake' ? `que en el ${q.k} quedan pocos peces` : q.t === 'food' ? `que conviene ${FOOD_JOBS[q.k]}` : q.t === 'want' ? `que les pediste ${WANTS[q.k]?.of ?? 'algo'}` : SKILLS[q.k] ? `cómo se hace mejor lo de ${SKILLS[q.k].name}` : 'algo que no sabía'}.`);
  }
  const ft = fillText(w, e, tick); if (ft) out.push(ft);
  const bt = brawlText(w, e, tick); if (bt) out.push(bt);
  const pt = fishText(w, e, tick); if (pt) out.push(pt);
  if (H.parted) out.push(`Se metió a separar una pelea ${H.parted === 1 ? 'una vez' : `${H.parted} veces`}.`);
  if (H.gave) out.push(`Le llevó comida a alguien que no podía ${H.gave === 1 ? 'una vez' : `${H.gave} veces`}.`);
  const th = Object.keys(H.thanks ?? {}).filter(o => w.has(+o, 'Person') && w.has(+o, 'Health')); if (th.length) out.push(`No se olvida de que ${th.slice(0, 2).map(o => nameOf(w, +o)).join(' y ')} ${th.length > 1 ? 'le dieron' : 'le dio'} una mano.`);
  const ot = ordersText(w, e, tick); if (ot) out.push(ot);
  const pd = pleaText(w, e, tick); if (pd) out.push(pd); const of = offerText(w, e, tick); if (of) out.push(of);
  const tt = togetherText(w, e, tick); if (tt) out.push(tt);
  const bf = bigfootMindText(w, e, tick); if (bf) out.push(bf);
  const dr = dragonMindText(w, e, tick); if (dr) out.push(dr);
  const fy = fairyMindText(w, e, tick); if (fy) out.push(fy);
  const un = uniMindText(w, e, tick); if (un) out.push(un);
  const cn = cannibalText(w, e, tick); if (cn) out.push(cn); const bl = blameText(w, e, tick); if (bl) out.push(bl);
  if (H.watched) out.push(`Fue a mirar trabajar a los suyos ${H.watched === 1 ? 'una vez' : `${H.watched} veces`}.`);
  return out.join(' ');
}
export { VALUE, tally, gap, FRIEND };
